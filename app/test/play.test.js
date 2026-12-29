// Cobrança pelo Google Play: conferência no Google (simulada), liberação pelo mesmo caminho do webhook, compra que não vale duas vezes.
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
const express = require('express');
const Play = require('../play.js');

const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const SA = JSON.stringify({ client_email: 'conta@projeto.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) });

test('sem chave da conta de serviço, a cobrança fica desligada', () => {
  assert.equal(Play.configurado({}), false);
  assert.equal(Play.configurado({ GOOGLE_PLAY_SA_JSON: 'lixo' }), false);
  assert.equal(Play.configurado({ GOOGLE_PLAY_SA_JSON: SA }), true);
  assert.equal(Play.configurado({ GOOGLE_PLAY_SA_JSON: Buffer.from(SA).toString('base64') }), true);
});

test('o JWT para o Google é RS256 e assinado com a chave da conta', () => {
  const cred = Play.credencial({ GOOGLE_PLAY_SA_JSON: SA });
  const [h, c, s] = Play.jwt(cred, 1_700_000_000_000).split('.');
  assert.equal(JSON.parse(Buffer.from(h, 'base64url')).alg, 'RS256');
  const corpo = JSON.parse(Buffer.from(c, 'base64url'));
  assert.equal(corpo.iss, 'conta@projeto.iam.gserviceaccount.com');
  assert.match(corpo.scope, /androidpublisher/);
  assert.equal(corpo.exp - corpo.iat, 3600);
  assert.ok(crypto.createVerify('RSA-SHA256').update(`${h}.${c}`).verify(crypto.createPublicKey(privateKey), s, 'base64url'));
});

// Google de mentira: guarda as chamadas e devolve a compra combinada
function googleFalso(compra) {
  const chamadas = [];
  const f = async (url, op = {}) => {
    chamadas.push(`${op.method || 'GET'} ${String(url).replace(/^https:\/\/[^/]+/, '')}`);
    const json = body => ({ ok: true, status: 200, json: async () => body });
    if (String(url).includes('oauth2')) return json({ access_token: 'tk', expires_in: 3600 });
    if (String(url).endsWith(':consume') || String(url).endsWith(':acknowledge')) return json({});
    if (!compra) return { ok: false, status: 404, json: async () => ({}) };
    return json(compra);
  };
  return { f, chamadas };
}

async function sobe(compra) {
  const g = googleFalso(compra);
  const env = { GOOGLE_PLAY_SA_JSON: SA };
  Object.assign(process.env, env);
  const db = { compras: new Map(), liberacoes: [], eventos: [] };
  const q = async (sql, p = []) => {
    if (/insert into play_compras/.test(sql)) { if (db.compras.has(p[0])) return { rows: [] }; db.compras.set(p[0], { email: p[2], produto: p[3] }); return { rows: [{ '?column?': 1 }] }; }
    if (/select email from play_compras/.test(sql)) return { rows: [db.compras.get(p[0])].filter(Boolean) };
    if (/delete from play_compras/.test(sql)) { db.compras.delete(p[0]); return { rows: [] }; }
    if (/insert into pagamentos_eventos/.test(sql)) { db.eventos.push(p); return { rows: [] }; }
    return { rows: [] };
  };
  const app = express(); app.use(express.json());
  const logado = (req, _res, next) => { req.u = { email: 'dona@empresa.com', nome: 'Dona' }; next(); };
  Play.rotas({ app, q, erro: fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next), limite: () => (_r, _s, n) => n(), logado,
    limpa: (v, m = 120) => String(v ?? '').trim().slice(0, m), emailValido: e => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e),
    liberarCompra: async d => { db.liberacoes.push(d); return { acesso_ate: '2027-01-17', conta_nova: false }; }, PLANOS: { mensal: 19.9, anual: 97.9 },
    cliente: Play.criaCliente({ env, fetch: g.f }) });
  const srv = await new Promise(r => { const s = app.listen(0, () => r(s)); });
  const post = (rota, corpo) => fetch(`http://127.0.0.1:${srv.address().port}${rota}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) }).then(async r => ({ status: r.status, corpo: await r.json() }));
  return { post, db, g, fecha: () => srv.close() };
}
const TOKEN = 'abcdefghijklmnopqrstuvwxyz0123456789.AO-J1Ox';

test('compra paga no Google libera o plano e consome a compra', async () => {
  const s = await sobe({ purchaseState: 0, consumptionState: 0, acknowledgementState: 0, orderId: 'GPA.1234-5678', purchaseTimeMillis: '1700000000000' });
  try {
    const r = await s.post('/api/play/renovar', { produto: 'anual', token: TOKEN });
    assert.equal(r.status, 200); assert.equal(r.corpo.plano, 'anual');
    assert.deepEqual(s.db.liberacoes.map(l => [l.email, l.plano, l.origem, l.transacao]), [['dona@empresa.com', 'anual', 'play', 'play:GPA.1234-5678']]);
    assert.ok(s.g.chamadas.some(c => c.startsWith('POST') && c.endsWith(':consume')), 'tem que consumir a compra');
    assert.equal(s.db.eventos.length, 1);
    // a mesma compra de novo, pela mesma pessoa, só confirma: não soma outro período
    const de = await s.post('/api/play/renovar', { produto: 'anual', token: TOKEN });
    assert.equal(de.status, 200); assert.equal(de.corpo.repetido, true); assert.equal(s.db.liberacoes.length, 1);
  } finally { s.fecha(); }
});

test('compra sem conta: o e-mail informado recebe a conta (como a compra da Kiwify) e outra conta não reaproveita o token', async () => {
  const s = await sobe({ purchaseState: 0, consumptionState: 0, orderId: 'GPA.9', purchaseTimeMillis: '1700000000000' });
  try {
    const r = await s.post('/api/play/comprar', { email: 'novo@empresa.com', nome: 'Novo', produto: 'mensal', token: TOKEN });
    assert.equal(r.status, 200); assert.equal(s.db.liberacoes[0].email, 'novo@empresa.com'); assert.equal(s.db.liberacoes[0].plano, 'mensal');
    const outro = await s.post('/api/play/comprar', { email: 'outro@empresa.com', produto: 'mensal', token: TOKEN });
    assert.equal(outro.status, 409); assert.equal(s.db.liberacoes.length, 1);
    assert.equal((await s.post('/api/play/comprar', { email: 'ruim', produto: 'mensal', token: TOKEN })).status, 400);
  } finally { s.fecha(); }
});

test('compra pendente, cancelada, inexistente ou com produto inventado não libera nada', async () => {
  for (const [compra, status] of [[{ purchaseState: 2 }, 402], [{ purchaseState: 1 }, 402], [null, 400]]) {
    const s = await sobe(compra);
    try {
      const r = await s.post('/api/play/renovar', { produto: 'mensal', token: TOKEN });
      assert.equal(r.status, status); assert.equal(s.db.liberacoes.length, 0); assert.equal(s.db.compras.size, 0);
    } finally { s.fecha(); }
  }
  const s = await sobe({ purchaseState: 0 });
  try {
    assert.equal((await s.post('/api/play/renovar', { produto: 'vitalicio', token: TOKEN })).status, 400);
    assert.equal((await s.post('/api/play/renovar', { produto: 'mensal', token: 'curto' })).status, 400);
    assert.equal(s.db.liberacoes.length, 0);
  } finally { s.fecha(); }
});

test('se a liberação falha, a compra não fica presa e dá para tentar de novo', async () => {
  const s = await sobe({ purchaseState: 0, orderId: 'GPA.7' });
  try {
    const orig = s.db.liberacoes.push.bind(s.db.liberacoes); let falhou = false;
    s.db.liberacoes.push = d => { if (!falhou) { falhou = true; throw new Error('banco fora'); } return orig(d); };
    assert.equal((await s.post('/api/play/renovar', { produto: 'mensal', token: TOKEN })).status, 500);
    assert.equal(s.db.compras.size, 0);
    assert.equal((await s.post('/api/play/renovar', { produto: 'mensal', token: TOKEN })).status, 200);
  } finally { s.fecha(); }
});

test('em teste, só os e-mails de PLAY_TESTE_EMAILS veem os botões e compram; sem a variável, todos', async () => {
  const env = { GOOGLE_PLAY_SA_JSON: SA, PLAY_TESTE_EMAILS: 'Teste@Empresa.com, outra@empresa.com' };
  assert.equal(Play.podeComprar('teste@empresa.com', env), true);
  assert.equal(Play.podeComprar('cliente@empresa.com', env), false);
  assert.equal(Play.podeComprar('', env), false);
  assert.equal(Play.podeComprar('cliente@empresa.com', { GOOGLE_PLAY_SA_JSON: SA }), true);
  assert.equal(Play.podeComprar('teste@empresa.com', { PLAY_TESTE_EMAILS: 'teste@empresa.com' }), false);
  const s = await sobe({ purchaseState: 0, orderId: 'GPA.11' });
  process.env.PLAY_TESTE_EMAILS = 'teste@empresa.com';
  try {
    assert.equal((await s.post('/api/play/renovar', { produto: 'mensal', token: TOKEN })).status, 503);
    assert.equal((await s.post('/api/play/comprar', { email: 'cliente@empresa.com', produto: 'mensal', token: TOKEN })).status, 503);
    assert.equal(s.db.liberacoes.length, 0);
    process.env.PLAY_TESTE_EMAILS = 'dona@empresa.com';
    assert.equal((await s.post('/api/play/renovar', { produto: 'mensal', token: TOKEN })).status, 200);
  } finally { delete process.env.PLAY_TESTE_EMAILS; s.fecha(); }
});
