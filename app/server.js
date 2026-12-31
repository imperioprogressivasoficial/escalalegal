const express = require('express');
const { Pool } = require('pg');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { promisify } = require('util');
const { gerarEscala, SETORES } = require('./public/scheduler.js');
const { interpretaPagamento } = require('./pagamento.js');
const { criaFila, modelo } = require('./email.js');
const Cadastro = require('./public/cadastro.js');
const Planos = require('./planos.js');

const {
  DATABASE_URL, SESSION_SECRET, ADMIN_USER = 'admin', ADMIN_PASS, WEBHOOK_TOKEN, N8N_WEBHOOK_URL, META_PIXEL_ID,
  LIBERAR_TUDO, PORT = 3000, DOMAIN, SUPORTE_WHATSAPP = '', TRUST_PROXY = '1', NODE_ENV,
  COMISSAO_PERCENT = '10',
} = process.env;
// planos: PRECO_MENSAL (19,90) e PRECO_ANUAL (97,90); links CHECKOUT_URL_MENSAL e CHECKOUT_URL_ANUAL (CHECKOUT_URL antigo = anual)
const PLANOS = Planos.config(process.env);
const CHECKOUT_URL = PLANOS.checkout.anual;
// indicação: 10% (COMISSAO_PERCENT) de cada pagamento de quem veio pelo link, mensal ou anual, sempre que renovar. 0 desliga.
const PCT_COMISSAO = Math.max(0, Math.min(50, +COMISSAO_PERCENT || 0));
const CUPOM_INDICACAO = String(process.env.CUPOM_INDICACAO || 'INDICA10').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 50);
const valorComissao = (valor, plano) => Math.round((+valor || PLANOS[plano] || PLANOS.anual || 0) * PCT_COMISSAO) / 100;
const PRODUCAO = NODE_ENV === 'production';
const APP_URL = (process.env.APP_URL || (DOMAIN ? `https://${DOMAIN}` : `http://localhost:${PORT}`)).replace(/\/$/, '');
// blog e gerador grátis no subdomínio (mesmo app, separado pelo Host): BLOG_DOMAIN ou blog.DOMAIN
const BLOG_HOST = String(process.env.BLOG_DOMAIN || (DOMAIN ? `blog.${String(DOMAIN).replace(/^www\./, '')}` : '')).toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
const BLOG_URL = BLOG_HOST ? (process.env.BLOG_URL || (DOMAIN ? `https://${BLOG_HOST}` : `http://${BLOG_HOST}:${PORT}`)).replace(/\/$/, '') : '';
const SEGREDO = SESSION_SECRET || crypto.randomBytes(32).toString('hex');
if (!SESSION_SECRET) console.warn('AVISO: SESSION_SECRET vazio. Todo reinício vai deslogar os clientes.');
if (PRODUCAO && LIBERAR_TUDO === '1') console.warn('AVISO: LIBERAR_TUDO=1 em produção. Qualquer pessoa gera escala sem pagar.');
// segredos fracos em produção: só avisa (nunca mostra o valor)
if (PRODUCAO && (!ADMIN_PASS || ADMIN_PASS.length < 12)) console.warn('AVISO: ADMIN_PASS curta ou vazia. Use uma senha longa e aleatória (16 caracteres ou mais) para o /admin.');
if (PRODUCAO && (!WEBHOOK_TOKEN || WEBHOOK_TOKEN.length < 16)) console.warn('AVISO: WEBHOOK_TOKEN curto ou vazio. Use um token longo e aleatório (32 caracteres ou mais).');
if (PRODUCAO && SESSION_SECRET && SESSION_SECRET.length < 32) console.warn('AVISO: SESSION_SECRET curto. Use 32 caracteres aleatórios ou mais.');

require('pg').types.setTypeParser(1082, v => v); // datas como texto AAAA-MM-DD
const pool = new Pool({
  connectionString: DATABASE_URL, max: 15, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 8_000,
  options: '-c statement_timeout=15000',
});
pool.on('error', e => console.error('postgres:', e.message));
const q = (sql, p) => pool.query(sql, p);
const fila = criaFila(q);

const app = express();
app.disable('x-powered-by');
// páginas, JS e CSS saem compactados (gzip): a página de vendas cai de ~78 KB para ~20 KB
app.use(require('compression')());
app.set('trust proxy', /^\d+$/.test(TRUST_PROXY) ? +TRUST_PROXY : TRUST_PROXY);
// cabeçalhos de segurança (CSP, anti-iframe, HSTS), copiadores de página, imagens em outro domínio e origem da API
const seg = require('./seguranca.js')({ DOMAIN, APP_URL, PRODUCAO, BLOG_HOST });
app.use(seg.cabecalhos);
app.use(seg.bloqueiaCopiadores);
app.use(seg.protegeArquivos);
app.use(seg.confereOrigem);
// blog + gerador grátis (só responde no Host do blog; o resto segue para o app)
const blog = require('./blog')({ APP_URL, BLOG_URL, BLOG_HOST, PRODUCAO, seg, q });
app.use(blog.rotas);
// o mesmo gerador do blog, para o teste grátis da tela de entrada do app (public/teste.js)
const JS_GERADOR = require('fs').readFileSync(require('path').join(__dirname, 'blog', 'gerador.js'), 'utf8');
app.get('/gerador.js', (_req, res) => res.type('application/javascript').set('Cache-Control', PRODUCAO ? 'public, max-age=600' : 'no-store').send(JS_GERADOR));
// endereço antigo (ou www): páginas vão para o domínio principal. API e webhook seguem funcionando onde chegarem.
// O host do blog nunca é redirecionado.
app.use((req, res, next) => {
  const host = String(req.hostname || '').toLowerCase();
  if (DOMAIN && host && host !== DOMAIN && host !== BLOG_HOST && host.includes('.') && !/^[\d.]+$/.test(host) && req.method === 'GET' && !req.path.startsWith('/api/'))
    return res.redirect(301, `https://${DOMAIN}${req.originalUrl}`);
  next();
});
app.use('/api/blog/posts', express.json({ limit: '1600kb' })); // artigo automático leva a foto junto
app.use(express.json({ limit: '300kb' }));
// ---------- limite por IP ----------
const hits = new Map();
const limite = (max = 20, janela = 60_000) => (req, res, next) => {
  const k = req.ip + ' ' + req.baseUrl + req.route?.path, now = Date.now();
  const h = (hits.get(k) || []).filter(t => now - t < janela);
  if (h.length >= max) return res.status(429).json({ erro: 'Muitas tentativas. Aguarde um pouco e tente de novo.' });
  h.push(now); hits.set(k, h); next();
};
// site público (metas, robots, sitemap, llms, rastreio, 404) antes dos arquivos estáticos
const site = require('./site.js')({ app, APP_URL, BLOG_URL, PRODUCAO, seg, q, limite });
app.use('/img', express.static(path.join(__dirname, 'public', 'img'), { maxAge: '30d' }));
app.use('/video', express.static(path.join(__dirname, 'public', 'video'), { maxAge: '30d' }));
// app Android (Play Store): o site prova que o app com.suaescala5x2.app pode abri-lo em tela cheia (Trusted Web Activity)
const ANDROID = require('./android.json');
app.get('/.well-known/assetlinks.json', (_req, res) => {
  const sha = [...new Set([...ANDROID.sha256, ...String(process.env.ANDROID_SHA256 || '').split(',').map(x => x.trim()).filter(Boolean)])];
  res.set('Cache-Control', 'public, max-age=3600').json([{ relation: ['delegate_permission/common.handle_all_urls'],
    target: { namespace: 'android_app', package_name: ANDROID.pacote, sha256_cert_fingerprints: sha } }]);
});
app.get('/favicon.ico', (_req, res) => res.set('Cache-Control', 'public, max-age=2592000').sendFile(path.join(__dirname, 'public', 'favicon.ico')));
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'], maxAge: PRODUCAO ? '10m' : 0 }));

const limpa = (v, max = 120) => String(v ?? '').trim().slice(0, max);
const emailValido = e => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
const enviar = (url, corpo) => url && fetch(url, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(8000),
}).catch(e => console.error('webhook n8n:', e.message));
const erro = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(e => {
  console.error(req.method, req.path, e);
  if (!res.headersSent) res.status(500).json({ erro: 'Erro inesperado. Tente de novo.' });
});

// ---------- tentativas erradas (senha do login, troca de senha e /admin) ----------
// Conta só as falhas: depois de N erros em 15 minutos, bloqueia aquela chave (e-mail ou IP) por 15 minutos.
const falhas = new Map();
const JANELA_FALHAS = 15 * 60_000;
const contaFalhas = k => (falhas.get(k) || []).filter(t => Date.now() - t < JANELA_FALHAS);
const travado = (k, max) => contaFalhas(k).length >= max;
const falhou = k => { const h = contaFalhas(k); h.push(Date.now()); falhas.set(k, h.slice(-100)); };
const acertou = k => falhas.delete(k);
const MAX_POR_EMAIL = 8, MAX_POR_IP = 30, MAX_ADMIN = 10;
setInterval(() => {
  const now = Date.now();
  for (const [k, h] of hits) if (!h.length || now - h[h.length - 1] > 15 * 60_000) hits.delete(k);
  for (const [k, h] of falhas) if (!h.length || now - h[h.length - 1] > JANELA_FALHAS) falhas.delete(k);
}, 5 * 60_000).unref();

// ---------- senha e sessão ----------
const scrypt = promisify(crypto.scrypt);
async function hashSenha(senha) {
  const sal = crypto.randomBytes(16).toString('hex');
  return sal + ':' + (await scrypt(senha, sal, 64)).toString('hex');
}
const SAL_FALSO = crypto.randomBytes(16).toString('hex');
async function confereSenha(senha, salvo) {
  const [sal, h] = String(salvo || '').split(':');
  if (!sal || !h) { await scrypt(String(senha), SAL_FALSO, 64); return false; } // mesmo tempo com ou sem conta
  const teste = await scrypt(senha, sal, 64);
  return crypto.timingSafeEqual(teste, Buffer.from(h, 'hex'));
}
const assina = v => crypto.createHmac('sha256', SEGREDO).update(v).digest('base64url');
const iguais = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
const DIAS_SESSAO = 30;
function criaSessao(res, u) {
  const exp = Date.now() + DIAS_SESSAO * 864e5, v = `${u.id}.${u.sessao_v || 0}.${exp}`;
  res.setHeader('Set-Cookie', `sid=${v}.${assina(v)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${DIAS_SESSAO * 86400}${PRODUCAO ? '; Secure' : ''}`);
}
function leSessao(req) {
  const m = /(?:^|;\s*)sid=([^;]+)/.exec(req.headers.cookie || '');
  if (!m) return null;
  const [id, ver, exp, sig] = m[1].split('.');
  if (!id || !sig || !(+exp > Date.now()) || !iguais(sig, assina(`${id}.${ver}.${exp}`))) return null;
  return { id: +id, v: +ver };
}
const ACESSO_SQL = `(acesso_liberado and (acesso_ate is null or acesso_ate > now())) acesso_liberado,
  (acesso_liberado and acesso_ate is not null and acesso_ate <= now()) vencido, acesso_ate, plano, plano_status,
  (coalesce(assinatura_id,'') <> '') recorrente`;
const logado = erro(async (req, res, next) => {
  const s = leSessao(req);
  if (!s) return res.status(401).json({ erro: 'Entre na sua conta.' });
  // acesso_liberado já vem "efetivo": plano vencido (acesso_ate passou) conta como não liberado; os dados continuam lidos e exportáveis
  const { rows } = await q(`select id, nome, empresa, email, whatsapp, ${ACESSO_SQL}, sessao_v from usuarios where id=$1`, [s.id]);
  if (!rows[0] || rows[0].sessao_v !== s.v) return res.status(401).json({ erro: 'Entre na sua conta.' });
  req.u = rows[0]; marcaUso(rows[0].id); next();
});
// uso do sistema: no máximo 1 gravação a cada 5 min por pessoa (blocos de uso por dia, para o /admin)
const ultimoUso = new Map();
function marcaUso(id) {
  const agora = Date.now();
  if (agora - (ultimoUso.get(id) || 0) < 5 * 60e3) return;
  ultimoUso.set(id, agora);
  if (ultimoUso.size > 50000) ultimoUso.clear();
  q(`insert into uso_diario (usuario_id, dia) values ($1, (now() at time zone 'America/Sao_Paulo')::date)
     on conflict (usuario_id, dia) do update set blocos = uso_diario.blocos + 1`, [id])
    .then(() => q('update usuarios set ultimo_acesso=now() where id=$1', [id])).catch(() => {});
}
// ---------- links de acesso (criar / redefinir senha) ----------
const hashToken = t => crypto.createHash('sha256').update(t).digest('hex');
async function criaLink(usuarioId, horas) {
  const token = crypto.randomBytes(32).toString('base64url');
  await q('insert into acesso_tokens (token_hash, usuario_id, expira_em) values ($1,$2, now() + make_interval(hours => $3))',
    [hashToken(token), usuarioId, horas]);
  return `${APP_URL}/app?acesso=${token}`;
}
async function tokenValido(token) {
  if (!/^[\w-]{20,80}$/.test(String(token || ''))) return null;
  const { rows } = await q(`select t.token_hash, u.id, u.nome, u.empresa, u.email, u.whatsapp, u.senha_hash is not null tem_senha,
    exists (select 1 from membros m where m.usuario_id=u.id) convidado
    from acesso_tokens t join usuarios u on u.id=t.usuario_id
    where t.token_hash=$1 and t.usado_em is null and t.expira_em > now()`, [hashToken(token)]);
  return rows[0] || null;
}
const primeiroNome = n => String(n || '').trim().split(/\s+/)[0] || '';
const rodapeSuporte = SUPORTE_WHATSAPP ? `Dúvidas? Fale com a gente no WhatsApp: https://wa.me/${SUPORTE_WHATSAPP.replace(/\D/g, '')}` : '';

async function enviaBoasVindas(u) {
  const link = await criaLink(u.id, 24 * 30);
  const oi = primeiroNome(u.nome) ? `Olá, ${primeiroNome(u.nome)}!` : 'Olá!';
  await fila.enfileirar(u.email, 'Sua Escala 5x2: seu acesso chegou', modelo({
    titulo: 'Pagamento confirmado. Seu acesso está liberado.',
    paragrafos: [oi, 'Clique no botão abaixo para criar sua senha e montar a escala 5x2 da sua equipe.', 'Depois, é só entrar com este e-mail e a senha que você criar.'],
    botao: 'Criar minha senha', link, rodape: rodapeSuporte,
  }));
  return link;
}
async function enviaLiberado(u) {
  await fila.enfileirar(u.email, 'Sua Escala 5x2: seu acesso foi liberado', modelo({
    titulo: 'Pagamento confirmado. O gerador de escala já está liberado.',
    paragrafos: [primeiroNome(u.nome) ? `Olá, ${primeiroNome(u.nome)}!` : 'Olá!', 'Entre com seu e-mail e senha para gerar a escala 5x2.'],
    botao: 'Entrar na Sua Escala 5x2', link: `${APP_URL}/app`, rodape: rodapeSuporte,
  }));
}
// no login e no cadastro: no máximo um link a cada 2 minutos por conta (evita encher a caixa de alguém)
// e no máximo MAX_LINKS_DIA por dia: sem isso, um robô pedindo "esqueci a senha" manda 700 e-mails por dia para um cliente
const MAX_LINKS_DIA = 8;
async function podePedirLink(usuarioId) {
  const { rows } = await q(`select count(*) filter (where criado_em > now() - interval '2 minutes')::int agora,
    count(*) filter (where criado_em > now() - interval '24 hours')::int dia from acesso_tokens where usuario_id=$1`, [usuarioId]);
  return !rows[0].agora && rows[0].dia < MAX_LINKS_DIA;
}
async function enviaRedefinirSemRepetir(u) {
  if (await podePedirLink(u.id)) await enviaRedefinir(u);
}
async function enviaRedefinir(u) {
  const link = await criaLink(u.id, 24);
  await fila.enfileirar(u.email, u.senha_hash ? 'Redefinir sua senha da Sua Escala 5x2' : 'Crie sua senha da Sua Escala 5x2', modelo({
    titulo: u.senha_hash ? 'Vamos criar uma senha nova' : 'Crie sua senha',
    paragrafos: ['Recebemos um pedido para acessar sua conta. O link vale por 24 horas.', 'Se não foi você, ignore este e-mail. Nada muda na sua conta.'],
    botao: u.senha_hash ? 'Criar senha nova' : 'Criar minha senha', link, rodape: rodapeSuporte,
  }));
}

// Compra aprovada: libera conta existente ou cria a conta (sem senha) e manda o link por e-mail.
// código de indicação: vem do link (?ind=CODIGO) pelo checkout (src/sck/utm) ou pelo formulário da página de vendas
const codigoInd = v => { const m = /(?:^|[^a-z0-9])ind[_-]?([a-z0-9]{4,16})\b/i.exec(String(v || '')); return m ? m[1].toLowerCase() : null; };
function refDoPayload(obj, prof = 0) {
  if (!obj || typeof obj !== 'object' || prof > 5) return null;
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === 'string' && /^(src|sck|utm_campaign|utm_content|utm_source|ref|ind)$/i.test(k)) { const c = codigoInd(v); if (c) return c; }
    if (v && typeof v === 'object') { const c = refDoPayload(v, prof + 1); if (c) return c; }
  }
  return null;
}
async function registraIndicacao(email, comprador, codigo, { transacao, valor, plano, duplicado } = {}) {
  if (!PCT_COMISSAO || duplicado) return;
  if (!codigo) { const { rows } = await q("select ref from leads where lower(email)=$1 and ref is not null order by id desc limit 1", [email]); codigo = rows[0]?.ref; }
  if (!codigo && comprador.indicado_por) { const { rows } = await q('select ref_codigo from usuarios where id=$1', [comprador.indicado_por]); codigo = rows[0]?.ref_codigo; }
  if (!codigo) return;
  const { rows: af } = await q('select id from usuarios where ref_codigo=$1', [codigo]);
  if (!af[0] || af[0].id === comprador.id) return;
  await q('update usuarios set indicado_por=coalesce(indicado_por,$1) where id=$2', [af[0].id, comprador.id]);
  // uma comissão por pagamento (pedido): a renovação gera outra
  const pedido = `${transacao || email + ":" + new Date().toISOString().slice(0, 10)}:${plano || ""}`;
  await q(`insert into comissoes (afiliado_id, comprador_email, valor, pedido, plano, base) values ($1,$2,$3,$4,$5,$6)
    on conflict (pedido) where pedido is not null do nothing`, [af[0].id, email, valorComissao(valor, plano), pedido, plano || null, +valor || PLANOS[plano] || PLANOS.anual || null]);
}
// Indique e ganhe = desconto: cada pagamento de um indicado libera 10% de desconto no próximo pagamento de quem indicou (cupom CUPOM_INDICACAO).
// Quem indicou paga com o cupom (valor abaixo do preço cheio): gasta o desconto liberado mais antigo.
async function usaDesconto(uid, valor, plano) {
  // só o pagamento com o cupom (≈ 10% a menos) gasta o desconto; o ano inteiro como complemento (R$ 78) não conta
  const cheio = PLANOS[plano], f = +valor / cheio; if (!cheio || !(f >= 0.85 && f <= 0.95)) return;
  await q(`update comissoes set status='paga', pago_em=now() where id=(select id from comissoes where afiliado_id=$1 and status='devida'
    and criado_em < now() - interval '7 days' order by criado_em limit 1)`, [uid]);
}
// um pedido por vez para o mesmo e-mail: o mensal e o ano inteiro (complemento) chegam quase juntos e os dois precisam somar
const filaCompra = new Map();
function liberarCompra(dados) {
  const k = String(dados.email || '').toLowerCase();
  const antes = filaCompra.get(k) || Promise.resolve();
  const agora = antes.catch(() => {}).then(() => liberarCompraJa(dados));
  filaCompra.set(k, agora);
  agora.finally(() => { if (filaCompra.get(k) === agora) filaCompra.delete(k); }).catch(() => {});
  return agora;
}
async function liberarCompraJa({ email, nome, whatsapp, transacao, origem, ref, plano = 'vitalicio', assinatura_id, valor, pago, acesso_ate }) {
  const agora = new Date();
  const { rows: cr } = await q('select status, transacao, pedido_em, acesso_ate, plano from compras where email=$1', [email]);
  const { rows: ur } = await q('select * from usuarios where email=$1', [email]);
  const c = cr[0], atual = ur[0];
  const semFim = !!(atual && atual.acesso_liberado && !atual.acesso_ate && (!atual.plano || atual.plano === 'vitalicio')); // acesso sem vencimento (compra antiga)
  // o mesmo pedido chegando duas vezes (approved + renewed, ou reenvio da plataforma) não soma dois períodos
  const duplicado = plano !== 'vitalicio' && !!transacao && c?.transacao === transacao && c.plano === plano && c.status === 'aprovada' && c.pedido_em && agora - new Date(c.pedido_em) < 2 * 864e5;
  let planoFinal = plano, ate;
  if (acesso_ate !== undefined) ate = acesso_ate;
  else if (plano === 'vitalicio') ate = null;
  else if (semFim) { planoFinal = 'vitalicio'; ate = null; } // quem tem acesso sem vencimento não perde ao assinar
  else if (duplicado) ate = atual?.acesso_ate || c?.acesso_ate || null;
  else ate = Planos.novoVencimento(plano, atual?.acesso_liberado ? atual.acesso_ate : null, agora);
  await q(`insert into compras (email, origem, nome, transacao, whatsapp, status, plano, acesso_ate, assinatura_id, plano_status, pedido_em, pedidos)
    values ($1,$2,$3,$4,$5,'aprovada',$6,$7,$8,'ativa',now(), case when $4::text is null then '{}'::text[] else array[$4::text] end)
    on conflict (email) do update set status='aprovada', atualizado_em=now(), whatsapp=coalesce(nullif(excluded.whatsapp,''), compras.whatsapp),
      transacao=coalesce(nullif(excluded.transacao,''), compras.transacao), nome=coalesce(nullif(excluded.nome,''), compras.nome),
      plano=excluded.plano, acesso_ate=excluded.acesso_ate, assinatura_id=coalesce(nullif(excluded.assinatura_id,''), compras.assinatura_id),
      plano_status='ativa', pedido_em=case when $4::text is null then compras.pedido_em else now() end,
      pedidos=case when $4::text is null or $4::text = any(compras.pedidos) then compras.pedidos else array_append(compras.pedidos, $4::text) end`,
  [email, origem, nome || null, transacao || null, whatsapp || null, planoFinal, ate, assinatura_id || null]);
  let u = atual, novo = false, link = null;
  if (!u) {
    const r = await q(`insert into usuarios (nome, email, whatsapp, acesso_liberado, liberado_em, origem) values ($1,$2,$3,true,now(),$4)
      on conflict (email) do nothing returning *`, [nome || email.split('@')[0], email, whatsapp || null, origem]);
    if (r.rows[0]) { u = r.rows[0]; novo = true; } else u = (await q('select * from usuarios where email=$1', [email])).rows[0];
  }
  const venceuAntes = !!(u.acesso_ate && new Date(u.acesso_ate) <= agora);
  const jaTinha = u.acesso_liberado && !novo && !venceuAntes;
  await q(`update usuarios set acesso_liberado=true, liberado_em=case when acesso_liberado then coalesce(liberado_em, now()) else now() end,
    plano=$2, acesso_ate=$3, assinatura_id=coalesce(nullif($4,''), assinatura_id), plano_status='ativa' where id=$1`, [u.id, planoFinal, ate, assinatura_id || '']);
  if (whatsapp && !u.whatsapp) await q('update usuarios set whatsapp=$1 where id=$2', [whatsapp, u.id]);
  if (origem !== 'manual') await registraIndicacao(email, u, ref, { transacao, valor, plano: planoFinal, duplicado }).catch(e => console.error('indicação:', e.message));
  if (origem !== 'manual' && !duplicado) await usaDesconto(u.id, pago, plano).catch(e => console.error('desconto:', e.message));
  if (!jaTinha) {
    if (!u.senha_hash) link = await enviaBoasVindas(u);
    else await enviaLiberado(u);
    if (!['manual', 'apple'].includes(origem)) site.compraMeta({ email, nome: u.nome || nome, whatsapp: u.whatsapp, transacao, valor }).catch(e => console.error('Meta:', e.message));
    enviar(N8N_WEBHOOK_URL, { evento: 'compra_aprovada', nome: u.nome, email, whatsapp: u.whatsapp || null, conta_nova: novo, plano: planoFinal, link_acesso: link || `${APP_URL}/app` });
  } else if (!duplicado && planoFinal !== 'vitalicio') {
    enviar(N8N_WEBHOOK_URL, { evento: 'assinatura_renovada', email, plano: planoFinal, acesso_ate: ate });
  }
  return { usuario_id: u.id, conta_nova: novo, ja_estava_liberado: jaTinha, link, plano: planoFinal, acesso_ate: ate, ...(duplicado && { duplicado: true }) };
}
// cancelada / atrasada: não mexe no vencimento (quem pagou usa até o fim do período), só registra a situação
async function marcaAssinatura(email, status) {
  await q("update compras set plano_status=$2, atualizado_em=now() where email=$1 and plano in ('mensal','anual')", [email, status]);
  const { rowCount } = await q("update usuarios set plano_status=$2 where email=$1 and plano in ('mensal','anual')", [email, status]);
  return rowCount > 0;
}

// ---------- conta ----------
const infoPlanos = () => ({ mensal: PLANOS.mensal, anual: PLANOS.anual, por_mes_anual: PLANOS.por_mes_anual, economia: PLANOS.economia, economia_pct: PLANOS.economia_pct });
app.get('/api/config', erro(async (req, res) => {
  // com a compra do Google Play em teste, só as contas de PLAY_TESTE_EMAILS recebem os botões
  const s = playMod.emTeste() ? leSessao(req) : null;
  const dono = s ? (await q('select email, sessao_v from usuarios where id=$1', [s.id])).rows[0] : null;
  res.json({ play: playMod.config(dono && dono.sessao_v === s.v ? dono.email : ''), apple: appleMod.config(), avisos_iphone: require('./avisos-iphone.js').configurado(), checkout: CHECKOUT_URL, checkouts: PLANOS.checkout, planos: infoPlanos(), setores: SETORES, suporte: SUPORTE_WHATSAPP.replace(/\D/g, ''), comissao: PCT_COMISSAO });
}));

app.post('/api/cadastro', limite(8), erro(async (req, res) => {
  const b = req.body || {};
  const nome = limpa(b.nome), empresa = limpa(b.empresa), email = limpa(b.email, 160).toLowerCase();
  const whatsapp = limpa(b.whatsapp, 20).replace(/\D/g, ''), senha = String(b.senha || '');
  const contador = b.tipo === 'contador';
  if (!nome || (!empresa && !contador)) return res.status(400).json({ erro: contador ? 'Informe seu nome.' : 'Informe seu nome e o nome da empresa.' });
  if (!emailValido(email)) return res.status(400).json({ erro: 'Informe um e-mail válido.' });
  if (senha.length < 6 || senha.length > 200) return res.status(400).json({ erro: 'A senha precisa ter pelo menos 6 caracteres.' });
  const { rows: existe } = await q('select id, nome, email, senha_hash from usuarios where email=$1', [email]);
  if (existe[0]) {
    if (!existe[0].senha_hash) { // comprou antes de criar a conta: a senha é criada pelo link do e-mail
      await enviaRedefinirSemRepetir(existe[0]);
      return res.status(409).json({ erro: 'Este e-mail já tem acesso comprado. Enviamos um link para você criar sua senha. Confira sua caixa de entrada e o spam.' });
    }
    return res.status(409).json({ erro: 'Este e-mail já tem conta. Use "Entrar".' });
  }
  const { rows: compra } = await q("select 1 from compras where email=$1 and status='aprovada'", [email]);
  // conta de empresa só nasce de uma compra aprovada (o webhook cria a conta e manda o link de criar a senha).
  // Contador continua se cadastrando sozinho: é grátis e só vê as empresas que liberarem o acesso para ele.
  if (!contador && !compra[0] && LIBERAR_TUDO !== '1')
    return res.status(403).json({ erro: 'A conta da empresa é criada depois da compra. Assim que o pagamento é aprovado, o acesso chega no seu e-mail. Já comprou? Use "Esqueci minha senha" com o e-mail da compra.', comprar: '/' });
  try {
    const { rows } = await q(`insert into usuarios (nome, empresa, email, whatsapp, senha_hash, acesso_liberado, liberado_em, origem, ultimo_acesso)
      values ($1,$2,$3,$4,$5,$6, case when $6 then now() end, $7, now()) returning id, sessao_v`,
    [nome, empresa || null, email, whatsapp, await hashSenha(senha), !!compra[0], contador ? 'contador' : 'cadastro']);
    if (compra[0]) await q(`update usuarios u set plano=c.plano, acesso_ate=c.acesso_ate, assinatura_id=c.assinatura_id, plano_status=c.plano_status
      from compras c where c.email=u.email and u.id=$1`, [rows[0].id]);
    const ind = codigoInd('ind_' + limpa(b.ref, 20));
    if (ind) await q('update usuarios set indicado_por=(select id from usuarios where ref_codigo=$1 and id<>$2) where id=$2', [ind, rows[0].id]).catch(() => {});
    criaSessao(res, rows[0]);
    enviar(N8N_WEBHOOK_URL, { evento: contador ? 'cadastro_contador' : 'cadastro', nome, empresa, email, whatsapp, pago: !!compra[0] });
    res.json({ ok: true });
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ erro: 'Este e-mail já tem conta. Use "Entrar".' });
    throw e;
  }
}));

app.post('/api/login', limite(10), erro(async (req, res) => {
  const email = limpa(req.body?.email, 160).toLowerCase(), senha = String(req.body?.senha || '').slice(0, 200);
  const kEmail = 'login:' + email, kIp = 'login-ip:' + req.ip;
  if (travado(kEmail, MAX_POR_EMAIL) || travado(kIp, MAX_POR_IP))
    return res.status(429).json({ erro: 'Muitas tentativas com senha errada. Espere 15 minutos ou use "Esqueci minha senha".' });
  const { rows } = await q('select id, nome, email, senha_hash, sessao_v from usuarios where email=$1', [email]);
  const u = rows[0];
  if (u && !u.senha_hash) {
    await enviaRedefinirSemRepetir(u);
    return res.status(401).json({ erro: 'Você ainda não criou sua senha. Enviamos um link para o seu e-mail agora.' });
  }
  if (!(await confereSenha(senha, u?.senha_hash)) || !u) {
    falhou(kEmail); falhou(kIp);
    return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
  }
  acertou(kEmail);
  q('update usuarios set ultimo_acesso=now() where id=$1', [u.id]).catch(() => {});
  criaSessao(res, u); res.json({ ok: true });
}));

app.post('/api/sair', (_req, res) => { res.setHeader('Set-Cookie', `sid=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${PRODUCAO ? '; Secure' : ''}`); res.json({ ok: true }); });
// escolha do aviso de cookies na conta (sem login: devolve vazio e o navegador guarda sozinho)
async function usuarioDaSessao(req) {
  const s = leSessao(req); if (!s) return null;
  const { rows } = await q('select id, sessao_v, cookies from usuarios where id=$1', [s.id]);
  return rows[0] && rows[0].sessao_v === s.v ? rows[0] : null;
}
app.get('/api/cookies', erro(async (req, res) => {
  const u = await usuarioDaSessao(req);
  res.set('Cache-Control', 'no-store').json({ escolha: u?.cookies || null, logado: !!u });
}));
app.post('/api/cookies', erro(async (req, res) => {
  const escolha = ['sim', 'nao'].includes(req.body?.escolha) ? req.body.escolha : null;
  if (!escolha) return res.status(400).json({ erro: 'Escolha inválida.' });
  const u = await usuarioDaSessao(req);
  if (u) await q('update usuarios set cookies=$1 where id=$2', [escolha, u.id]);
  res.json({ ok: true, salvo: !!u });
}));
app.get('/api/eu', logado, erro(async (req, res) => {
  const { sessao_v, ...u } = req.u;
  const { rows } = await q(`select m.conta_id id, coalesce(c.empresa, c.nome) empresa, m.papel from membros m
    join usuarios c on c.id=m.conta_id where m.usuario_id=$1 order by c.empresa`, [u.id]);
  const { rows: o } = await q(`select origem, vistos, criado_em, escalinha, (select count(*)::int from uso_diario d where d.usuario_id=usuarios.id) dias_uso
    from usuarios where id=$1`, [u.id]);
  const plano = u.plano || (u.acesso_liberado || u.vencido ? 'vitalicio' : null);
  res.json({ ...u, plano, acesso_liberado: u.acesso_liberado || LIBERAR_TUDO === '1', checkout: PLANOS.checkout[plano === 'mensal' || plano === 'anual' ? plano : 'anual'],
    checkouts: PLANOS.checkout, planos: infoPlanos(),
    contador: o[0]?.origem === 'contador' || rows.some(r => r.papel === 'contador'),
    vistos: o[0]?.vistos || {}, criado_em: o[0]?.criado_em || null, dias_uso: o[0]?.dias_uso || 0,
    escalinha: require('./escalinha.js').liberadaPara({ email: u.email, escalinha: o[0]?.escalinha }, process.env),
    contas: [{ id: u.id, empresa: u.empresa || u.nome, papel: 'dono' }, ...rows] });
}));

// marca um pop-up como visto (novidades, indicação), para não aparecer de novo em nenhum aparelho
app.post('/api/eu/visto', logado, erro(async (req, res) => {
  const chave = String(req.body?.chave || '');
  if (!/^[a-z0-9_-]{1,40}$/i.test(chave)) return res.status(400).json({ erro: 'Chave inválida.' });
  await q(`update usuarios set vistos = vistos || jsonb_build_object($2::text, now()) where id=$1 and not (vistos ? $2::text)`, [req.u.id, chave]);
  res.json({ ok: true });
}));

// minha conta: nome, WhatsApp, nome da empresa (da própria conta) e senha
app.put('/api/eu', logado, erro(async (req, res) => {
  const b = req.body || {};
  const nome = limpa(b.nome) || req.u.nome, whatsapp = limpa(b.whatsapp, 20).replace(/\D/g, '') || null;
  const empresa = b.empresa === undefined ? req.u.empresa : (limpa(b.empresa) || req.u.empresa);
  await q('update usuarios set nome=$1, whatsapp=$2, empresa=$3 where id=$4', [nome, whatsapp, empresa, req.u.id]);
  res.json({ ok: true });
}));
app.post('/api/eu/senha', logado, limite(10), erro(async (req, res) => {
  const atual = String(req.body?.atual || ''), nova = String(req.body?.nova || '');
  const k = 'troca:' + req.u.id;
  if (travado(k, MAX_POR_EMAIL)) return res.status(429).json({ erro: 'Muitas tentativas com senha errada. Espere 15 minutos.' });
  const { rows } = await q('select senha_hash from usuarios where id=$1', [req.u.id]);
  if (!(await confereSenha(atual, rows[0].senha_hash))) { falhou(k); return res.status(400).json({ erro: 'A senha atual não confere.' }); }
  acertou(k);
  if (nova.length < 6 || nova.length > 200) return res.status(400).json({ erro: 'A senha nova precisa ter pelo menos 6 caracteres.' });
  // troca a senha e derruba as outras sessões (outros celulares/computadores)
  const { rows: u } = await q('update usuarios set senha_hash=$1, sessao_v=sessao_v+1 where id=$2 returning id, sessao_v', [await hashSenha(nova), req.u.id]);
  // links de criar/redefinir senha que ainda estavam valendo deixam de valer
  await q('update acesso_tokens set usado_em=now() where usuario_id=$1 and usado_em is null', [req.u.id]);
  criaSessao(res, u[0]);
  res.json({ ok: true });
}));

// esqueci a senha: sempre responde igual (não revela se o e-mail existe)
app.post('/api/senha/esqueci', limite(5), erro(async (req, res) => {
  const email = limpa(req.body?.email, 160).toLowerCase();
  if (!emailValido(email)) return res.status(400).json({ erro: 'Informe um e-mail válido.' });
  const { rows } = await q('select u.id, u.nome, u.email, u.senha_hash from usuarios u where u.email=$1', [email]);
  if (rows[0]) await enviaRedefinirSemRepetir(rows[0]);
  res.json({ ok: true });
}));
app.get('/api/senha/token', limite(20), erro(async (req, res) => {
  const t = await tokenValido(req.query.t);
  if (!t) return res.status(404).json({ erro: 'Este link expirou ou já foi usado. Peça um novo em "Esqueci minha senha".' });
  res.json({ email: t.email, nome: t.nome, empresa: t.empresa, whatsapp: t.whatsapp, tem_senha: t.tem_senha, convidado: t.convidado });
}));
app.post('/api/senha/definir', limite(10), erro(async (req, res) => {
  const b = req.body || {};
  const t = await tokenValido(b.token);
  if (!t) return res.status(404).json({ erro: 'Este link expirou ou já foi usado. Peça um novo em "Esqueci minha senha".' });
  const senha = String(b.senha || '');
  if (senha.length < 6 || senha.length > 200) return res.status(400).json({ erro: 'A senha precisa ter pelo menos 6 caracteres.' });
  const nome = limpa(b.nome) || t.nome, empresa = limpa(b.empresa) || t.empresa;
  const whatsapp = limpa(b.whatsapp, 20).replace(/\D/g, '') || t.whatsapp;
  // o nome da empresa e o resto do cadastro vêm logo depois, no cadastro completo da empresa (dentro do app)
  const { rowCount } = await q('update acesso_tokens set usado_em=now() where token_hash=$1 and usado_em is null', [t.token_hash]);
  if (!rowCount) return res.status(404).json({ erro: 'Este link já foi usado.' });
  const { rows } = await q(`update usuarios set senha_hash=$1, nome=$2, empresa=$3, whatsapp=$4, sessao_v=sessao_v+1, ultimo_acesso=now()
    where id=$5 returning id, sessao_v`, [await hashSenha(senha), nome, empresa, whatsapp, t.id]);
  await q('update acesso_tokens set usado_em=now() where usuario_id=$1 and usado_em is null', [t.id]);
  criaSessao(res, rows[0]);
  res.json({ ok: true });
}));

// CEP -> estado (sempre, pelas faixas dos Correios) e cidade/endereço (ViaCEP, quando responde)
const ceps = new Map();
app.get('/api/cep/:cep', logado, limite(40), erro(async (req, res) => {
  const cep = String(req.params.cep || '').replace(/\D/g, '');
  const uf = Cadastro.ufDoCep(cep);
  if (!uf) return res.status(400).json({ erro: 'CEP não encontrado. Confira os 8 números.' });
  if (ceps.has(cep)) return res.json(ceps.get(cep));
  let r = { cep, uf, cidade: null, endereco: null };
  try {
    const v = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: AbortSignal.timeout(3500) }).then(x => x.ok ? x.json() : null);
    if (v && !v.erro && v.uf) {
      r = { cep, uf: v.uf, cidade: v.localidade || null, endereco: [v.logradouro, v.bairro].filter(Boolean).join(', ') || null };
      if (ceps.size > 5000) ceps.clear();
      ceps.set(cep, r);
    }
  } catch { /* sem internet ou ViaCEP fora: fica só o estado, a pessoa escreve a cidade */ }
  res.json(r);
}));

// ---------- gestão: equipes, funcionários, escalas, ocorrências, acessos, relatórios ----------
require('./gestao.js')({ app, q, pool, erro, limpa, logado, limite, LIBERAR_TUDO, CHECKOUT_URL, CHECKOUTS: PLANOS.checkout, criaLink, fila, modelo, APP_URL, rodapeSuporte, PCT_COMISSAO, CUPOM_INDICACAO });

// ---------- pagamento: webhook do checkout ----------
// URL para colar na plataforma (Kiwify, Hotmart, Eduzz, Cakto, Ticto, Clickmax, n8n...):
//   https://SEU_DOMINIO/api/webhook/pagamento?token=WEBHOOK_TOKEN
// Também aceita o token no cabeçalho "x-webhook-token" ou "Authorization: Bearer ...".
app.post('/api/webhook/pagamento', express.urlencoded({ extended: true, limit: '300kb' }), erro(async (req, res) => {
  const recebido = req.query.token || req.get('x-webhook-token') || (req.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!WEBHOOK_TOKEN || !iguais(recebido, WEBHOOK_TOKEN)) return res.status(401).json({ erro: 'Token inválido.' });
  const p = interpretaPagamento(req.body, req.headers);
  const registra = (acao, extra) => q('insert into pagamentos_eventos (email, acao, evento, plataforma, payload) values ($1,$2,$3,$4,$5)',
    [p.email || null, acao, p.evento || null, p.plataforma, JSON.stringify({ ...req.body, ...extra })]).catch(e => console.error('evento pagamento:', e.message));

  if (!emailValido(p.email)) {
    await registra('erro', { _motivo: 'sem e-mail' });
    // 200 para a plataforma não ficar reenviando um evento que nunca vai ter e-mail (ex.: teste vazio)
    return res.json({ ok: false, erro: 'E-mail do comprador não encontrado no corpo.' });
  }
  // order bumps (Kit RH, Calculadora, Plaquinhas): pedido só de extras não cria conta nem libera o app
  const pedido = extrasMod.classificaPedido(req.body);
  if (pedido.soExtras) {
    if (p.acao === 'ignorar') { await registra('ignorar', { _extras: pedido.extras }); return res.json({ ok: true, acao: 'ignorar', evento: p.evento, extras: pedido.extras }); }
    if (p.acao === 'bloquear') {
      const removidos = await extrasMod.revogar(p.email, pedido.extras, p.transacao);
      await registra('bloquear', { _extras: pedido.extras });
      return res.json({ ok: true, acao: 'bloquear', extras: pedido.extras, extras_removidos: removidos });
    }
    const novos = await extrasMod.liberar(p.email, pedido.extras, { transacao: p.transacao, origem: p.plataforma });
    await registra('liberar', { _extras: pedido.extras });
    return res.json({ ok: true, acao: 'liberar', extras: pedido.extras, extras_novos: novos });
  }
  if (p.acao === 'ignorar') {
    // assinatura cancelada ou atrasada: o acesso segue até o vencimento já gravado (acesso_ate); só registramos a situação
    const marcada = p.assinatura ? await marcaAssinatura(p.email, p.assinatura) : false;
    await registra('ignorar', p.assinatura ? { _assinatura: p.assinatura } : undefined);
    if (marcada && p.assinatura === 'cancelada') enviar(N8N_WEBHOOK_URL, { evento: 'assinatura_cancelada', email: p.email });
    return res.json({ ok: true, acao: 'ignorar', evento: p.evento, ...(p.assinatura && { assinatura: p.assinatura, atualizada: marcada }) });
  }
  if (p.acao === 'bloquear') {
    const { rows } = await q('select transacao, pedidos from compras where email=$1', [p.email]);
    // só tira o acesso se o reembolso for da mesma compra (quando as duas têm código). Em assinatura vale qualquer cobrança já registrada.
    if (rows[0]?.transacao && p.transacao && rows[0].transacao !== p.transacao && !(rows[0].pedidos || []).includes(p.transacao)) {
      await registra('ignorar', { _motivo: 'reembolso de outra transação' });
      return res.json({ ok: true, acao: 'ignorar', motivo: 'outra transação' });
    }
    await q("update compras set status='reembolsada', plano_status='reembolsada', acesso_ate=null, atualizado_em=now() where email=$1", [p.email]);
    const { rowCount } = await q("update usuarios set acesso_liberado=false, liberado_em=null, acesso_ate=null, plano_status='reembolsada' where email=$1", [p.email]);
    await q("update comissoes set status='cancelada' where comprador_email=$1 and status='devida' and ($2::text is null or pedido is null or pedido like $2 || ':%')", [p.email, p.transacao || null]);
    // bumps que vieram no mesmo pedido saem junto
    if (pedido.extras.length) await extrasMod.revogar(p.email, pedido.extras, p.transacao);
    await extrasMod.revogarDaTransacao(p.email, p.transacao);
    await registra('bloquear');
    enviar(N8N_WEBHOOK_URL, { evento: 'compra_reembolsada', email: p.email });
    return res.json({ ok: true, acao: 'bloquear', conta_bloqueada: rowCount > 0 });
  }
  const r = await liberarCompra({ email: p.email, nome: p.nome, whatsapp: p.whatsapp, transacao: p.transacao, origem: p.plataforma, plano: p.plano, assinatura_id: p.assinatura_id,
    valor: p.plano === 'mensal' ? PLANOS.mensal : p.plano === 'anual' ? PLANOS.anual : undefined, pago: p.pago, ref: refDoPayload(req.body) || codigoInd(req.query.ref) });
  const extrasNovos = pedido.extras.length ? await extrasMod.liberar(p.email, pedido.extras, { transacao: p.transacao, origem: p.plataforma }) : [];
  await registra('liberar', pedido.extras.length ? { _extras: pedido.extras } : undefined);
  const { link, ...resto } = r;
  res.json({ ok: true, acao: 'liberar', ...resto, ...(pedido.extras.length && { extras: pedido.extras, extras_novos: extrasNovos }) });
}));

// ---------- leads (formulário da página de vendas) ----------
app.post('/api/leads', seg.soDaNossaPagina, limite(10), erro(async (req, res) => {
  const b = req.body || {};
  if (b.origem === 'blog-gerador' || b.origem === 'app-teste') return leadDoGerador(req, res, b);
  const nome = limpa(b.nome), whatsapp = limpa(b.whatsapp, 20).replace(/\D/g, '');
  if (!nome || whatsapp.length < 10) return res.status(400).json({ erro: 'Informe nome e WhatsApp com DDD.' });
  const utm = b.utm && typeof b.utm === 'object' && !Array.isArray(b.utm)
    ? Object.fromEntries(Object.entries(b.utm).slice(0, 10).map(([k, v]) => [limpa(k, 40), limpa(v, 200)])) : {};
  const { rows } = await q('insert into leads (nome, empresa, whatsapp, email, setor, funcionarios, utm, ip, ref) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id',
    [nome, limpa(b.empresa), whatsapp, limpa(b.email, 160).toLowerCase(), limpa(b.setor, 40), Math.max(0, Math.min(100000, +b.funcionarios || 0)), utm, req.ip, codigoInd('ind_' + limpa(b.ref, 20))]);
  enviar(N8N_WEBHOOK_URL, { evento: 'lead', id: rows[0].id, nome, whatsapp, email: limpa(b.email, 160), empresa: limpa(b.empresa) });
  res.json({ ok: true });
}));

// teste grátis (blog-gerador = blog; app-teste = tela de entrada do app, utm.fonte android|web): nome, WhatsApp e e-mail antes de ver a escala, com autorização expressa (LGPD); a escala da semana vai por e-mail
async function leadDoGerador(req, res, b) {
  const origem = b.origem === 'app-teste' ? 'app-teste' : 'blog-gerador';
  const email = limpa(b.email, 160).toLowerCase();
  if (!emailValido(email)) return res.status(400).json({ erro: 'Informe um e-mail válido.' });
  const nome = limpa(b.nome, 80).replace(/[<>@:/]/g, '').trim(), whatsapp = limpa(b.whatsapp, 20).replace(/\D/g, '');
  if (nome.length < 2) return res.status(400).json({ erro: 'Informe o seu nome.' });
  if (whatsapp.length < 10 || whatsapp.length > 13) return res.status(400).json({ erro: 'Informe o WhatsApp com DDD.' });
  if (b.consentimento !== true) return res.status(400).json({ erro: 'Marque a caixa autorizando o contato.' });
  const utm = b.utm && typeof b.utm === 'object' && !Array.isArray(b.utm)
    ? Object.fromEntries(Object.entries(b.utm).slice(0, 10).map(([k, v]) => [limpa(k, 40), limpa(v, 200)])) : {};
  const e = b.escala && typeof b.escala === 'object' ? b.escala : {};
  const inicio = /^\d{4}-\d{2}-\d{2}$/.test(e.inicio || '') ? e.inicio : null;
  const linhas = (Array.isArray(e.linhas) ? e.linhas : []).slice(0, 10)
    // o nome da linha é só o rótulo da função ("Caixa 1"): sem ponto, dois-pontos ou @, para o e-mail não levar link nem recado de terceiros
    .map(l => ({ nome: limpa(l?.nome, 40).replace(/[^\p{L}\p{N} ()\/-]/gu, '').trim(), dias: limpa(l?.dias, 7).toUpperCase().replace(/[^TF-]/g, '') }))
    .filter(l => l.nome && l.dias.length === 7);
  const novidades = b.novidades === true;
  // teste grátis: no máximo TESTES_GRATIS_MAX (5) escalas por pessoa (mesmo e-mail ou WhatsApp) e TESTES_GRATIS_MAX_IP (3x) por IP em 24h
  const MAX = +process.env.TESTES_GRATIS_MAX || 5;
  const { rows: [uso] } = await q(`select count(*) filter (where email=$1 or whatsapp=$2)::int pessoa,
      count(*) filter (where ip=$3 and criado_em > now() - interval '24 hours')::int ip
    from leads where origem in ('blog-gerador','app-teste') and (email=$1 or whatsapp=$2 or ip=$3)`, [email, whatsapp, req.ip]);
  if (uso.pessoa >= MAX || uso.ip >= (+process.env.TESTES_GRATIS_MAX_IP || MAX * 3)) return res.status(429).json({ limite: true, max: MAX, erro: `Você já usou os ${MAX} testes grátis.` });
  await q(`insert into leads (nome, empresa, whatsapp, email, setor, funcionarios, utm, ip, ref, origem, consentimento_em, novidades, escala)
    values ($1,'',$10,$2,$3,$4,$5,$6,$7,$11,now(),$8,$9)`,
    [nome, email, limpa(b.setor, 40), linhas.length, utm, req.ip, codigoInd('ind_' + limpa(b.ref, 20)), novidades, { inicio, linhas }, whatsapp, origem]);
  // no máximo 3 escalas por dia para o mesmo e-mail (o formulário é aberto: não pode virar jeito de encher a caixa de alguém)
  const { rows: [ja] } = await q("select count(*)::int n from emails where para=$1 and criado_em > now() - interval '24 hours'", [email]);
  if (linhas.length && inicio && ja.n < 3) {
    const D = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'], br = d => d.slice(8) + '/' + d.slice(5, 7);
    const fim = new Date(inicio + 'T12:00:00Z'); fim.setUTCDate(fim.getUTCDate() + 6);
    const doApp = origem === 'app-teste', android = doApp && utm.fonte === 'android';
    const site = doApp ? `${APP_URL}/?utm_source=${android ? 'app-android' : 'app'}&utm_medium=email&utm_campaign=teste-app` : `${APP_URL}/?utm_source=blog&utm_medium=email&utm_campaign=gerador#preco`;
    await fila.enfileirar(email, `Sua escala 5x2 da semana de ${br(inicio)}`, modelo({
      titulo: `Escala 5x2 da semana de ${br(inicio)} a ${br(fim.toISOString().slice(0, 10))}`,
      paragrafos: [
        ...linhas.map(l => { const f = [...l.dias].map((c, i) => c === 'F' ? D[i] : '').filter(Boolean); return `${l.nome}: folga ${f.join(' e ') || '—'}`; }),
        `Feita no teste grátis ${doApp ? 'do app' : 'do blog'} Sua Escala 5x2: 1 semana, sem nomes. Confira com o seu contador.`,
        'Quer o mês inteiro, com os nomes, faltas, férias, envio pelo WhatsApp e acesso do contador? A Sua Escala 5x2 completa faz tudo isso.',
      ],
      botao: 'Conhecer a versão completa', link: site,
      rodape: 'Você recebeu este e-mail porque pediu a escala no gerador grátis.' + (novidades ? '' : ' Não vamos mandar outros e-mails sem a sua autorização.'),
    }));
  }
  enviar(N8N_WEBHOOK_URL, { evento: 'lead', origem, fonte: utm.fonte || '', nome, whatsapp, email, novidades });
  res.json({ ok: true });
}

// ---------- admin ----------
function adminAuth(req, res, next) {
  const k = 'admin:' + req.ip;
  if (travado(k, MAX_ADMIN)) return res.status(429).type('text/plain').send('Muitas tentativas erradas. Espere 15 minutos.');
  const cab = req.headers.authorization || '';
  const [u, ...resto] = Buffer.from(cab.split(' ')[1] || '', 'base64').toString().split(':');
  if (ADMIN_PASS && iguais(u, ADMIN_USER) && iguais(resto.join(':'), ADMIN_PASS)) return next();
  if (cab) { falhou(k); console.warn('admin: senha errada de', req.ip); }
  res.set('WWW-Authenticate', 'Basic realm="admin", charset="UTF-8"').status(401).send('Acesso restrito');
}
const admin = [limite(120), adminAuth];
// materiais extras (order bumps): /api/extras, download e /api/admin/extras
const playMod = require('./play.js').rotas({ app, q, erro, limite, logado, limpa, emailValido, liberarCompra, PLANOS });
// compra pela App Store no app do iPhone (StoreKit), desligada até APPLE_COBRANCA=1
const appleMod = require('./apple.js').rotas({ app, q, erro, limite, logado, limpa, emailValido, liberarCompra, PLANOS });
const extrasMod = require('./extras.js')({ app, q, erro, limpa, logado, fila, modelo, APP_URL, rodapeSuporte, admin, emailValido });
// excluir a conta dentro do app (pedido pelas lojas e pela LGPD)
require('./conta.js')({ app, pool, erro, logado, limite, confereSenha, travado, falhou, acertou, MAX_POR_EMAIL, PRODUCAO });
// suporte: dúvidas frequentes, assistente de IA (n8n) e chamados no /admin
require('./suporte.js')({ app, q, erro, limpa, logado, limite, admin, LIBERAR_TUDO, seg });
// artigos automáticos do blog (tabela blog_posts): publicação com BLOG_TOKEN e controle no /admin
require('./blog/posts.js')({ app, q, limite, admin, erro, blog, slugsFixos: new Set(require('./blog/artigos.js').map(a => a.slug)) });
// API de Conversões da Meta: o token fica guardado no banco (nunca volta para a tela)
app.get('/api/admin/meta', admin, erro(async (_req, res) => {
  const t = await site.tokenMeta();
  res.json({ pixel: site.PIXEL, token_configurado: !!t, pelo_env: !!process.env.META_CAPI_TOKEN });
}));
app.put('/api/admin/meta', admin, erro(async (req, res) => {
  const token = String(req.body?.token || '').trim();
  if (token && !/^[A-Za-z0-9_-]{40,600}$/.test(token)) return res.status(400).json({ erro: 'Esse token não parece um token da Meta.' });
  if (token) await q(`insert into config (chave, valor) values ('meta_capi_token', $1) on conflict (chave) do update set valor=$1, atualizado_em=now()`, [token]);
  else await q("delete from config where chave='meta_capi_token'");
  site.limpaCacheMeta();
  res.json({ ok: true, token_configurado: !!token });
}));
app.post('/api/admin/meta/teste', admin, erro(async (req, res) => res.json(await site.testeMeta(String(req.body?.codigo || '').replace(/[^\w]/g, '').slice(0, 40)))));
app.get('/admin', admin, (_req, res) => res.sendFile(path.join(__dirname, 'views', 'admin.html')));
app.get('/api/admin/clientes', admin, erro(async (_req, res) => {
  const { rows } = await q(`select u.id, u.criado_em, u.nome, u.empresa, u.email, u.whatsapp, u.acesso_liberado, u.liberado_em, u.plano, u.acesso_ate, u.plano_status,
    (u.acesso_liberado and u.acesso_ate is not null and u.acesso_ate <= now()) vencido,
    u.origem, u.ultimo_acesso, u.senha_hash is not null tem_senha,
    c.razao_social, c.cnpj, c.porte, c.segmento, c.cidade, c.uf, c.telefone, c.responsavel, c.responsavel_cargo,
    c.funcionarios_qtd, c.unidades_qtd, c.como_conheceu, c.como_conheceu_outro, c.cadastro_em,
    (select count(*)::int from equipes e where e.usuario_id=u.id) equipes,
    (select count(*)::int from escalas s join equipes e on e.id=s.equipe_id where e.usuario_id=u.id) escalas,
    (select array_agg(x.extra order by x.extra) from extras_compras x where x.email=u.email and x.status='aprovada') extras
    from usuarios u left join empresa_config c on c.conta_id=u.id
    where u.origem is distinct from 'empresa_extra' order by u.criado_em desc limit 5000`);
  res.json(rows);
}));
app.patch('/api/admin/clientes/:id', admin, erro(async (req, res) => {
  const b = req.body || {};
  const { rows } = await q('select * from usuarios where id=$1', [+req.params.id || 0]);
  if (!rows[0]) return res.status(404).json({ erro: 'Cliente não encontrado.' });
  const u = rows[0];
  // estender: { estender: 'mensal' | 'anual' | 'vitalicio' | dias } soma o período a partir do maior entre hoje e o vencimento
  if (b.estender !== undefined) {
    const e = b.estender, dias = +e;
    const agora = new Date(), base = u.acesso_liberado && u.acesso_ate && new Date(u.acesso_ate) > agora ? new Date(u.acesso_ate) : agora;
    let plano = u.plano && u.plano !== 'vitalicio' ? u.plano : 'mensal', ate;
    if (e === 'vitalicio') { plano = 'vitalicio'; ate = null; }
    else if (e === 'mensal' || e === 'anual') { plano = e; ate = Planos.novoVencimento(e, base, agora); }
    else if (dias > 0 && dias <= 3650) ate = Planos.somaDias(base, dias);
    else return res.status(400).json({ erro: 'Informe mensal, anual, vitalicio ou um número de dias.' });
    const r = await liberarCompra({ email: u.email, nome: u.nome, origem: 'manual', plano, acesso_ate: ate });
    return res.json({ ok: true, plano: r.plano, acesso_ate: r.acesso_ate });
  }
  // liga ou desliga a Escalinha (conversa com IA) só para esta conta
  if (typeof b.escalinha === 'boolean') { await q('update usuarios set escalinha=$2 where id=$1', [u.id, b.escalinha]); return res.json({ ok: true, escalinha: b.escalinha }); }
  if (b.acesso_liberado) await liberarCompra({ email: u.email, nome: u.nome, origem: 'manual' }); // liberar à mão = sem vencimento
  else await q("update usuarios set acesso_liberado=false, liberado_em=null where id=$1", [u.id]);
  res.json({ ok: true });
}));
// indicações: quanto cada afiliado tem a receber (só conta como liberado para pagar depois de 7 dias em espera)
app.get('/api/admin/indicacoes', admin, erro(async (_req, res) => {
  const { rows } = await q(`select u.id, u.nome, u.email, u.whatsapp, u.pix, u.ref_codigo,
      count(*) filter (where c.status<>'cancelada')::int vendas,
      coalesce(sum(c.valor) filter (where c.status='devida' and c.criado_em < now() - interval '7 days'), 0) liberado,
      coalesce(sum(c.valor) filter (where c.status='devida' and c.criado_em >= now() - interval '7 days'), 0) em_espera,
      coalesce(sum(c.valor) filter (where c.status='paga'), 0) pago
    from comissoes c join usuarios u on u.id=c.afiliado_id group by u.id order by liberado desc, vendas desc`);
  res.json({ percentual: PCT_COMISSAO, cupom: CUPOM_INDICACAO, afiliados: rows });
}));
app.post('/api/admin/indicacoes/:id/pagar', admin, erro(async (req, res) => {
  const { rows } = await q(`update comissoes set status='paga', pago_em=now() where afiliado_id=$1 and status='devida'
    and criado_em < now() - interval '7 days' returning valor`, [+req.params.id || 0]);
  res.json({ ok: true, pagas: rows.length, total: rows.reduce((t, r) => t + +r.valor, 0) });
}));

// recomeçar do zero (demonstração, cliente que quer refazer): apaga unidades (e com elas colaboradores, escalas e
// ocorrências), o cadastro da empresa e os pop-ups já vistos. Login, senha, plano e acesso continuam.
app.post('/api/admin/clientes/:id/recomecar', admin, erro(async (req, res) => {
  const { rows: [u] } = await q('select id, email from usuarios where id=$1', [+req.params.id || 0]);
  if (!u) return res.status(404).json({ erro: 'Cliente não encontrado.' });
  const { rowCount: unidades } = await q('delete from equipes where usuario_id=$1', [u.id]);
  await q('delete from empresa_config where conta_id=$1', [u.id]);
  await q('delete from fechamentos where conta_id=$1', [u.id]);
  await q('delete from notificacoes where conta_id=$1', [u.id]);
  await q("update usuarios set vistos='{}'::jsonb where id=$1", [u.id]);
  res.json({ ok: true, unidades });
}));
// liberar alguém que pagou por fora (Pix direto, cortesia)
app.post('/api/admin/acessos', admin, erro(async (req, res) => {
  const email = limpa(req.body?.email, 160).toLowerCase();
  if (!emailValido(email)) return res.status(400).json({ erro: 'E-mail inválido.' });
  const r = await liberarCompra({ email, nome: limpa(req.body?.nome), origem: 'manual' });
  res.json({ ok: true, ...r });
}));
// gera um link novo de criar/redefinir senha (para mandar no WhatsApp) e, se pedir, manda por e-mail
app.post('/api/admin/clientes/:id/link', admin, erro(async (req, res) => {
  const { rows } = await q('select * from usuarios where id=$1', [+req.params.id || 0]);
  if (!rows[0]) return res.status(404).json({ erro: 'Cliente não encontrado.' });
  if (req.body?.email) { await (rows[0].senha_hash ? enviaRedefinir(rows[0]) : enviaBoasVindas(rows[0])); return res.json({ ok: true, enviado: true }); }
  res.json({ ok: true, link: await criaLink(rows[0].id, 72) });
}));
app.get('/api/admin/resumo', admin, erro(async (_req, res) => {
  const [eventos, emails] = await Promise.all([
    q('select id, criado_em, email, acao, evento, plataforma from pagamentos_eventos order by id desc limit 100'),
    q(`select count(*) filter (where enviado_em is not null)::int enviados,
      count(*) filter (where enviado_em is null and tentativas < 8)::int pendentes,
      count(*) filter (where enviado_em is null and tentativas >= 8)::int falharam,
      (select erro from emails where erro is not null order by id desc limit 1) ultimo_erro from emails`),
  ]);
  res.json({ eventos: eventos.rows, emails: { ...emails.rows[0], smtp: fila.configurado }, webhook: `${APP_URL}/api/webhook/pagamento?token=SEU_WEBHOOK_TOKEN` });
}));

// painel Uso do sistema: ativos, cadastros, escalas e quem mais usa (só contas de verdade, sem empresa extra)
// leads: teste grátis do blog e formulário da página de vendas
app.get('/api/admin/leads', admin, erro(async (_req, res) => {
  const { rows } = await q(`select l.id, l.criado_em, l.nome, l.empresa, l.whatsapp, l.email, l.setor, l.funcionarios, coalesce(l.origem,'pagina') origem,
      case when l.origem='app-teste' then 'app-' || coalesce(nullif(l.utm->>'fonte',''),'web') else coalesce(l.origem,'pagina') end fonte,
      l.novidades, l.consentimento_em is not null consentiu, l.utm, l.escala,
      exists(select 1 from usuarios u where lower(u.email)=lower(l.email) and l.email<>'' and u.acesso_liberado) comprou
    from leads l order by l.id desc limit 500`);
  const { rows: [t] } = await q(`select count(*)::int total, count(*) filter (where origem in ('blog-gerador','app-teste'))::int gerador,
      count(*) filter (where criado_em > now() - interval '24 hours')::int hoje, count(*) filter (where criado_em > now() - interval '7 days')::int semana from leads`);
  res.json({ ...t, leads: rows });
}));
app.get('/api/admin/uso', admin, erro(async (_req, res) => {
  const HOJE = "(now() at time zone 'America/Sao_Paulo')::date";
  const [tot, dias, rank, parados] = await Promise.all([
    q(`select
      (select count(*)::int from usuarios where origem is distinct from 'empresa_extra') contas,
      (select count(*)::int from usuarios where origem is distinct from 'empresa_extra' and acesso_liberado and (acesso_ate is null or acesso_ate > now())) pagas,
      (select count(distinct usuario_id)::int from uso_diario where dia = ${HOJE}) ativos_hoje,
      (select count(distinct usuario_id)::int from uso_diario where dia > ${HOJE} - 7) ativos_7,
      (select count(distinct usuario_id)::int from uso_diario where dia > ${HOJE} - 30) ativos_30,
      (select count(*)::int from usuarios where origem is distinct from 'empresa_extra' and criado_em > now() - interval '7 days') novos_7,
      (select count(*)::int from escalas where criado_em > now() - interval '7 days') escalas_7,
      (select count(*)::int from escalas) escalas,
      (select count(*)::int from funcionarios) colaboradores,
      (select count(*)::int from equipes) unidades`),
    q(`select to_char(d, 'YYYY-MM-DD') dia,
      (select count(*)::int from uso_diario x where x.dia = d) ativos,
      (select count(*)::int from usuarios u where origem is distinct from 'empresa_extra' and (u.criado_em at time zone 'America/Sao_Paulo')::date = d) cadastros,
      (select count(*)::int from escalas s where (s.criado_em at time zone 'America/Sao_Paulo')::date = d) escalas
      from generate_series(${HOJE} - 29, ${HOJE}, interval '1 day') g(g0), lateral (select g0::date d) z order by z.d`),
    q(`select u.id, u.nome, u.empresa, u.email, u.whatsapp, u.ultimo_acesso, u.plano,
      sum(x.blocos)::int blocos, count(*)::int dias,
      (select count(*)::int from escalas s join equipes e on e.id=s.equipe_id where e.usuario_id=u.id or e.usuario_id in (select conta_id from membros where usuario_id=u.id)) escalas,
      (select count(*)::int from funcionarios f join equipes e on e.id=f.equipe_id where e.usuario_id=u.id) colaboradores
      from uso_diario x join usuarios u on u.id=x.usuario_id
      where x.dia > ${HOJE} - 30 group by u.id order by blocos desc, dias desc limit 30`),
    q(`select u.id, u.nome, u.empresa, u.email, u.whatsapp, u.criado_em, u.ultimo_acesso, u.senha_hash is not null tem_senha
      from usuarios u where u.origem is distinct from 'empresa_extra' and u.acesso_liberado
      and not exists (select 1 from equipes e join escalas s on s.equipe_id=e.id where e.usuario_id=u.id)
      order by u.criado_em desc limit 50`),
  ]);
  res.json({ ...tot.rows[0], dias: dias.rows, ranking: rank.rows, parados: parados.rows });
}));

const BUILD_ID = String(Date.now()); // muda a cada vez que o servidor sobe (cada publicação)
app.get('/api/health', erro(async (_req, res) => { await q('select 1'); res.json({ ok: true, v: BUILD_ID }); }));
app.get('/e/:token', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'escala.html')));
app.get(['/app', '/app/*'], (_req, res) => res.sendFile(path.join(__dirname, 'public', 'app.html')));
app.use(site.naoEncontrado);
app.use((err, req, res, _next) => { // JSON inválido, corpo grande demais etc.
  if (err.type === 'entity.parse.failed') return res.status(400).json({ erro: 'Corpo da requisição inválido.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ erro: 'Dados grandes demais.' });
  console.error(req.method, req.path, err);
  res.status(500).json({ erro: 'Erro inesperado. Tente de novo.' });
});

async function migrar() {
  const sql = fs.readFileSync(path.join(__dirname, 'db', 'schema.sql'), 'utf8');
  for (let i = 0; i < 30; i++) {
    try { await q(sql); return; } catch (e) { console.log('aguardando banco...', e.message); await new Promise(r => setTimeout(r, 2000)); }
  }
  throw new Error('Banco indisponível');
}

process.on('unhandledRejection', e => console.error('unhandledRejection:', e));
if (require.main === module) {
  migrar().then(() => {
    const server = app.listen(PORT, () => console.log(`Sua Escala 5x2 rodando na porta ${PORT} (${APP_URL})`));
    server.keepAliveTimeout = 65_000; server.headersTimeout = 66_000;
    fila.processar();
    const parar = sinal => {
      console.log(`${sinal}: encerrando...`);
      server.close(() => pool.end().then(() => process.exit(0)));
      setTimeout(() => process.exit(0), 10_000).unref();
    };
    process.on('SIGTERM', parar); process.on('SIGINT', parar);
  }).catch(e => { console.error(e); process.exit(1); });
}

module.exports = { app, migrar, pool };
