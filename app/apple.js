// Cobrança pela App Store (app do iPhone, pasta ios/): o app compra com o StoreKit 2 e manda para cá a transação
// ASSINADA PELA APPLE (JWS). O servidor confere a assinatura e a cadeia de certificados até a raiz da Apple, libera o
// plano pelo mesmo caminho do webhook da Kiwify (liberarCompra) e só então o app dá a compra por concluída.
// Não precisa de chave nem de senha: quem prova a compra é a assinatura da Apple.
// Desligado até APPLE_COBRANCA=1 (com os produtos criados e aprovados no App Store Connect).
//
// Produtos (assinatura SEM renovação, "non-renewing subscription"): ids em APPLE_PRODUTO_MENSAL / APPLE_PRODUTO_ANUAL.
// Compra de teste (Sandbox) só vale para os e-mails de APPLE_SANDBOX_EMAILS: é como o revisor da Apple testa a compra. Durante a revisão use * (qualquer e-mail);
// compra de teste só existe em app de teste (TestFlight) ou no aparelho do revisor, nunca no app baixado da loja.
const crypto = require('crypto');

const PACOTE = (env = process.env) => env.APPLE_BUNDLE || 'com.suaescala5x2.app';
const PRODUTOS = (env = process.env) => ({
  mensal: env.APPLE_PRODUTO_MENSAL || 'com.suaescala5x2.app.mensal',
  anual: env.APPLE_PRODUTO_ANUAL || 'com.suaescala5x2.app.anual',
});
const configurado = (env = process.env) => env.APPLE_COBRANCA === '1';
const lista = v => String(v || '').toLowerCase().split(/[\s,]+/).filter(Boolean);

// impressão digital (SHA-256) do certificado "Apple Root CA - G3" (https://www.apple.com/certificateauthority/).
// O workflow iphone.yml baixa o certificado da Apple e confere que é este mesmo.
const RAIZ_APPLE = '63343ABFB89A6A03EBB57E9B3F5FA7BE7C4F5C756F3017B3A8C488C3653E9179';
// marcas que a Apple põe nos certificados que assinam compras: folha (recibo) e intermediário (WWDR)
const oid = texto => { // OID em DER, para procurar dentro do certificado
  const n = texto.split('.').map(Number), b = [n[0] * 40 + n[1]];
  for (const v of n.slice(2)) { const p = [v & 127]; for (let x = Math.floor(v / 128); x; x = Math.floor(x / 128)) p.unshift((x & 127) | 128); b.push(...p); }
  return Buffer.from([6, b.length, ...b]);
};
const temOid = (cert, id) => cert.raw.includes(oid(id));

const nega = msg => Object.assign(new Error(msg), { status: 400 });

// confere o JWS e devolve o conteúdo da transação; qualquer coisa fora do lugar lança erro 400
function confereJws(jws, { raiz = RAIZ_APPLE, agora = Date.now() } = {}) {
  const partes = String(jws || '').split('.');
  if (partes.length !== 3 || partes.some(p => !/^[\w-]+$/.test(p))) throw nega('Compra inválida.');
  let cab, corpo, certs;
  try {
    cab = JSON.parse(Buffer.from(partes[0], 'base64url')); corpo = JSON.parse(Buffer.from(partes[1], 'base64url'));
    certs = (cab.x5c || []).map(c => new crypto.X509Certificate(Buffer.from(c, 'base64')));
  } catch { throw nega('Compra inválida.'); }
  if (cab.alg !== 'ES256' || certs.length !== 3) throw nega('Compra inválida.');
  const [folha, meio, topo] = certs;
  if (topo.fingerprint256.replace(/:/g, '') !== raiz) throw nega('A compra não veio da Apple.');
  // na data da assinatura (ou agora, se não veio), os três certificados tinham de estar valendo
  const quando = Math.min(+corpo.signedDate || agora, agora);
  for (const c of certs) if (quando < Date.parse(c.validFrom) || quando > Date.parse(c.validTo)) throw nega('Certificado da compra fora da validade.');
  if (!meio.ca || !folha.verify(meio.publicKey) || !meio.verify(topo.publicKey) || !topo.verify(topo.publicKey)
    || !folha.checkIssued(meio) || !meio.checkIssued(topo)) throw nega('A compra não veio da Apple.');
  if (!temOid(folha, '1.2.840.113635.100.6.11.1') || !temOid(meio, '1.2.840.113635.100.6.2.1')) throw nega('A compra não veio da Apple.');
  const ok = crypto.verify('sha256', Buffer.from(`${partes[0]}.${partes[1]}`), { key: folha.publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(partes[2], 'base64url'));
  if (!ok) throw nega('A assinatura da compra não confere.');
  return corpo;
}

function rotas({ app, q, erro, limite, logado, limpa, emailValido, liberarCompra, PLANOS, env = process.env, confere = confereJws }) {
  async function processa({ email, nome, whatsapp, jws }) {
    const t = confere(String(jws || '').slice(0, 20000));
    if (t.bundleId !== PACOTE(env)) throw nega('Essa compra é de outro app.');
    const prods = PRODUTOS(env), plano = Object.keys(prods).find(k => prods[k] === t.productId);
    if (!plano) throw nega('Produto inválido.');
    if (t.environment !== 'Production' && !(t.environment === 'Sandbox' && [email, '*'].some(x => lista(env.APPLE_SANDBOX_EMAILS).includes(x)))) throw nega('Compra de teste não libera acesso.');
    if (t.revocationDate) throw Object.assign(new Error('Essa compra foi reembolsada.'), { status: 402 });
    const id = String(t.transactionId || '');
    if (!/^\d{1,40}$/.test(id)) throw nega('Compra inválida.');
    // a mesma compra não vale duas vezes; repetir para o mesmo e-mail só confirma
    const novo = await q('insert into apple_compras (transacao, ambiente, email, produto) values ($1,$2,$3,$4) on conflict (transacao) do nothing returning 1', [id, t.environment, email, plano]);
    if (!novo.rows[0]) {
      const { rows } = await q('select email from apple_compras where transacao=$1', [id]);
      if (rows[0]?.email !== email) throw Object.assign(new Error('Essa compra já foi usada em outra conta.'), { status: 409 });
      return { ok: true, repetido: true, plano };
    }
    let r;
    try {
      r = await liberarCompra({ email, nome, whatsapp, transacao: `apple:${id}`, origem: 'apple', plano, valor: PLANOS[plano] });
    } catch (e) { await q('delete from apple_compras where transacao=$1', [id]).catch(() => {}); throw e; }
    await q('insert into pagamentos_eventos (email, acao, evento, plataforma, payload) values ($1,$2,$3,$4,$5)', [email, 'liberar', 'apple_compra', 'app_store',
      JSON.stringify({ order_id: id, product_name: plano === 'anual' ? 'Sua Escala 5x2: 1 ano (App Store)' : 'Sua Escala 5x2: 1 mês (App Store)', payment_method: 'app_store', order_status: 'paid', ambiente: t.environment,
        approved_date: new Date(+t.purchaseDate || Date.now()).toISOString(), valor_pago: +t.price ? t.price / 1000 : PLANOS[plano] })]).catch(e => console.error('evento apple:', e.message));
    return { ok: true, plano, acesso_ate: r.acesso_ate, conta_nova: r.conta_nova };
  }
  const trata = quem => erro(async (req, res) => {
    if (!configurado(env)) return res.status(503).json({ erro: 'A compra pela App Store ainda não está disponível.' });
    try { res.json(await processa({ ...quem(req), jws: req.body?.token })); } catch (e) {
      if (!e.status) console.error('apple:', e);
      res.status(e.status || 500).json({ erro: e.status ? e.message : 'Não consegui concluir a compra. Fale com o suporte.' });
    }
  });
  // quem já tem conta: a compra vai para o e-mail de quem está logado
  app.post('/api/apple/renovar', logado, limite(20), trata(req => ({ email: String(req.u.email).toLowerCase(), nome: req.u.nome })));
  // quem ainda não tem conta (fim do teste grátis): cria a conta e manda o link de criar a senha, igual às outras compras
  app.post('/api/apple/comprar', limite(10), trata(req => {
    const b = req.body || {}, email = limpa(b.email, 160).toLowerCase();
    if (!emailValido(email)) throw nega('Informe um e-mail válido.');
    return { email, nome: limpa(b.nome), whatsapp: limpa(b.whatsapp, 20).replace(/\D/g, '') };
  }));
  // os botões só aparecem com a cobrança ligada; a loja da Apple decide se é compra real ou de teste
  return { config: () => (configurado(env) ? { produtos: PRODUTOS(env) } : null) };
}

module.exports = { rotas, confereJws, configurado, PRODUTOS, PACOTE, RAIZ_APPLE, oid };
