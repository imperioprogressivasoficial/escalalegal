// Cobrança pelo Google Play (app da Play Store, Trusted Web Activity): o app Android chama a Digital Goods API,
// o Google cobra e entrega um purchaseToken. Aqui o servidor CONFERE a compra direto no Google (conta de serviço),
// libera o plano pelo mesmo caminho do webhook da Kiwify (liberarCompra) e consome a compra, para poder comprar de novo.
// Desligado até existir GOOGLE_PLAY_SA_JSON (chave da conta de serviço, JSON ou base64) e os produtos no Play Console.
//
// Produtos do Play Console (compra única, "produto de compra única"): ids em PLAY_PRODUTO_MENSAL / PLAY_PRODUTO_ANUAL
// (padrão plano_mensal e plano_anual). Mensal soma 1 mês e anual 1 ano, igual à Kiwify (planos.novoVencimento).
const crypto = require('crypto');

const PACOTE = () => process.env.PLAY_PACKAGE || 'com.suaescala5x2.app';
const PRODUTOS = () => ({
  mensal: process.env.PLAY_PRODUTO_MENSAL || 'plano_mensal',
  anual: process.env.PLAY_PRODUTO_ANUAL || 'plano_anual',
});
const ESCOPO = 'https://www.googleapis.com/auth/androidpublisher';
const API = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications';

// chave da conta de serviço: JSON puro ou base64 do JSON. Nunca vai para a tela nem para o log.
function credencial(env = process.env) {
  const bruto = String(env.GOOGLE_PLAY_SA_JSON || '').trim();
  if (!bruto) return null;
  try {
    const j = JSON.parse(bruto.startsWith('{') ? bruto : Buffer.from(bruto, 'base64').toString('utf8'));
    return j.client_email && j.private_key ? { email: j.client_email, chave: j.private_key } : null;
  } catch { return null; }
}
const configurado = (env = process.env) => !!credencial(env);
// Compra de teste antes de abrir para todos: com PLAY_TESTE_EMAILS (e-mails de login separados por vírgula),
// só essas contas veem os botões e conseguem comprar. Sem a variável, vale para todo mundo.
function podeComprar(email, env = process.env) {
  if (!configurado(env)) return false;
  const lista = String(env.PLAY_TESTE_EMAILS || '').toLowerCase().split(/[,;\s]+/).filter(Boolean);
  return !lista.length || lista.includes(String(email || '').trim().toLowerCase());
}

const b64 = o => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
function jwt(cred, agora = Date.now()) {
  const iat = Math.floor(agora / 1000);
  const corpo = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: cred.email, scope: ESCOPO, aud: 'https://oauth2.googleapis.com/token', iat, exp: iat + 3600 })}`;
  return `${corpo}.${crypto.createSign('RSA-SHA256').update(corpo).sign(cred.chave, 'base64url')}`;
}

// cliente da API do Google. fetch e relógio entram de fora para o teste não depender da internet
function criaCliente({ env = process.env, fetch: f = globalThis.fetch, agora = () => Date.now() } = {}) {
  let acesso = null; // { token, ate }
  async function token() {
    if (acesso && acesso.ate > agora() + 60e3) return acesso.token;
    const cred = credencial(env);
    if (!cred) throw Object.assign(new Error('Cobrança pelo Google Play não está configurada.'), { status: 503 });
    const r = await f('https://oauth2.googleapis.com/token', {
      method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt(cred, agora()) }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.access_token) throw Object.assign(new Error('Não consegui falar com o Google Play.'), { status: 502, detalhe: j.error || r.status });
    acesso = { token: j.access_token, ate: agora() + (j.expires_in || 3600) * 1000 };
    return acesso.token;
  }
  const url = (produto, tk, acao = '') => `${API}/${encodeURIComponent(PACOTE())}/purchases/products/${encodeURIComponent(produto)}/tokens/${encodeURIComponent(tk)}${acao}`;
  async function chama(metodo, u) {
    const r = await f(u, { method: metodo, headers: { authorization: `Bearer ${await token()}`, 'content-type': 'application/json' }, ...(metodo === 'POST' ? { body: '{}' } : {}) });
    const j = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, dados: j };
  }
  return {
    // compra paga (purchaseState 0) e ainda não consumida; devolve { orderId, ... } ou lança erro com status 400
    async confere(produto, tk) {
      const r = await chama('GET', url(produto, tk));
      if (!r.ok) throw Object.assign(new Error('Não encontrei essa compra no Google Play.'), { status: r.status === 404 || r.status === 400 ? 400 : 502 });
      const d = r.dados;
      if (d.purchaseState !== 0) throw Object.assign(new Error(d.purchaseState === 2 ? 'O pagamento ainda está pendente no Google Play. Assim que for aprovado, o plano é liberado.' : 'Essa compra foi cancelada.'), { status: 402 });
      return { orderId: d.orderId || null, consumida: d.consumptionState === 1, reconhecida: d.acknowledgementState === 1, comprouEm: d.purchaseTimeMillis ? new Date(+d.purchaseTimeMillis) : null };
    },
    // consumir já reconhece a compra; se não der, tenta só reconhecer (o Google devolve o dinheiro de quem não é reconhecido em 3 dias)
    async fecha(produto, tk) {
      const c = await chama('POST', url(produto, tk, ':consume'));
      if (c.ok) return 'consumida';
      const a = await chama('POST', url(produto, tk, ':acknowledge'));
      return a.ok ? 'reconhecida' : 'pendente';
    },
  };
}

// rotas. liberarCompra = a mesma função do webhook (server.js); PLANOS = preços (para o Meta e o histórico)
function rotas({ app, q, erro, limite, logado, limpa, emailValido, liberarCompra, PLANOS, cliente = criaCliente() }) {
  async function processa({ email, nome, whatsapp, produto, token }) {
    const plano = ['mensal', 'anual'].includes(produto) ? produto : null;
    if (!plano) throw Object.assign(new Error('Produto inválido.'), { status: 400 });
    const tk = limpa(token, 600);
    if (tk.length < 20 || /[^\w.\-]/.test(tk)) throw Object.assign(new Error('Compra inválida.'), { status: 400 });
    const sku = PRODUTOS()[plano];
    const c = await cliente.confere(sku, tk);
    // a mesma compra não vale duas vezes (o token é único); repetir para o mesmo e-mail só confirma
    const novo = await q(`insert into play_compras (token, order_id, email, produto) values ($1,$2,$3,$4) on conflict (token) do nothing returning 1`, [tk, c.orderId, email, plano]);
    if (!novo.rows[0]) {
      const { rows } = await q('select email from play_compras where token=$1', [tk]);
      if (rows[0]?.email !== email) throw Object.assign(new Error('Essa compra já foi usada em outra conta.'), { status: 409 });
      if (!c.consumida) await cliente.fecha(sku, tk).catch(() => {});
      return { ok: true, repetido: true, plano };
    }
    let r;
    try {
      r = await liberarCompra({ email, nome, whatsapp, transacao: `play:${c.orderId || tk.slice(0, 24)}`, origem: 'play', plano, valor: PLANOS[plano] });
    } catch (e) { await q('delete from play_compras where token=$1', [tk]).catch(() => {}); throw e; }
    await q('insert into pagamentos_eventos (email, acao, evento, plataforma, payload) values ($1,$2,$3,$4,$5)', [email, 'liberar', 'play_compra', 'google_play',
      JSON.stringify({ order_id: c.orderId, product_name: plano === 'anual' ? 'Sua Escala 5x2: 1 ano (Google Play)' : 'Sua Escala 5x2: 1 mês (Google Play)', payment_method: 'google_play', order_status: 'paid', approved_date: (c.comprouEm || new Date()).toISOString(), valor_pago: PLANOS[plano] })]).catch(e => console.error('evento play:', e.message));
    const fim = await cliente.fecha(sku, tk).catch(() => 'pendente');
    await q('update play_compras set situacao=$2 where token=$1', [tk, fim]).catch(() => {});
    return { ok: true, plano, acesso_ate: r.acesso_ate, conta_nova: r.conta_nova };
  }
  const responde = (res, e) => res.status(e.status || 500).json({ erro: e.status ? e.message : 'Não consegui concluir a compra. Fale com o suporte.' });

  // quem já tem conta (renovar ou levar o ano): a compra vai para o e-mail de quem está logado
  app.post('/api/play/renovar', logado, limite(10), erro(async (req, res) => {
    if (!podeComprar(req.u.email)) return res.status(503).json({ erro: 'Cobrança pelo Google Play ainda não está disponível.' });
    try { res.json(await processa({ email: req.u.email, nome: req.u.nome, produto: req.body?.produto, token: req.body?.token })); } catch (e) { if (!e.status) console.error('play renovar:', e); responde(res, e); }
  }));
  // quem ainda não tem conta: compra primeiro; o servidor cria a conta e manda o link de criar a senha por e-mail,
  // igual a uma compra aprovada na Kiwify
  app.post('/api/play/comprar', limite(6), erro(async (req, res) => {
    const b = req.body || {}, email = limpa(b.email, 160).toLowerCase();
    if (!podeComprar(email)) return res.status(503).json({ erro: 'Cobrança pelo Google Play ainda não está disponível.' });
    if (!emailValido(email)) return res.status(400).json({ erro: 'Informe um e-mail válido.' });
    try { res.json(await processa({ email, nome: limpa(b.nome), whatsapp: limpa(b.whatsapp, 20).replace(/\D/g, ''), produto: b.produto, token: b.token })); } catch (e) { if (!e.status) console.error('play comprar:', e); responde(res, e); }
  }));
  // /api/config mostra isto: o app só oferece o botão quando está configurado
  return { config: email => (podeComprar(email) ? { produtos: PRODUTOS() } : null), emTeste: () => configurado() && !podeComprar('') };
}

module.exports = { rotas, criaCliente, credencial, configurado, podeComprar, jwt, PRODUTOS };
