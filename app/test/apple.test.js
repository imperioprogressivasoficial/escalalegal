// Compra pela App Store: assinatura da Apple conferida com certificados de mentira, liberação única e avisos no iPhone.
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const express = require('express');
const Apple = require('../apple.js');
const Avisos = require('../avisos-iphone.js');

// cadeia igual à da Apple (raiz > intermediário > folha, curva P-256), feita na hora com o openssl
function cadeia({ marcas = true } = {}) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'apple-')), o = (...a) => execFileSync('openssl', a, { cwd: d, stdio: 'pipe' });
  for (const n of ['raiz', 'meio', 'folha']) o('ecparam', '-name', 'prime256v1', '-genkey', '-noout', '-out', `${n}.key`);
  o('req', '-x509', '-new', '-key', 'raiz.key', '-subj', '/CN=Raiz de teste', '-days', '30', '-out', 'raiz.pem', '-addext', 'keyUsage=critical,keyCertSign');
  fs.writeFileSync(path.join(d, 'meio.ext'), `basicConstraints=critical,CA:TRUE\nkeyUsage=critical,keyCertSign\n${marcas ? '1.2.840.113635.100.6.2.1=DER:0500\n' : ''}`);
  fs.writeFileSync(path.join(d, 'folha.ext'), `basicConstraints=CA:FALSE\nkeyUsage=critical,digitalSignature\n${marcas ? '1.2.840.113635.100.6.11.1=DER:0500\n' : ''}`);
  for (const [n, pai] of [['meio', 'raiz'], ['folha', 'meio']]) {
    o('req', '-new', '-key', `${n}.key`, '-subj', `/CN=${n}`, '-out', `${n}.csr`);
    o('x509', '-req', '-in', `${n}.csr`, '-CA', `${pai}.pem`, '-CAkey', `${pai}.key`, '-CAcreateserial', '-days', '30', '-extfile', `${n}.ext`, '-out', `${n}.pem`);
  }
  const le = n => new crypto.X509Certificate(fs.readFileSync(path.join(d, n + '.pem')));
  const certs = ['folha', 'meio', 'raiz'].map(le), chave = crypto.createPrivateKey(fs.readFileSync(path.join(d, 'folha.key')));
  fs.rmSync(d, { recursive: true, force: true });
  return { x5c: certs.map(c => c.raw.toString('base64')), chave, raiz: certs[2].fingerprint256.replace(/:/g, '') };
}
const C = cadeia();
const b = o => Buffer.from(JSON.stringify(o)).toString('base64url');
function assina(corpo, { c = C, alg = 'ES256' } = {}) {
  const t = `${b({ alg, x5c: c.x5c })}.${b(corpo)}`;
  return `${t}.${crypto.sign('sha256', Buffer.from(t), { key: c.chave, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const compra = (o = {}) => ({ bundleId: 'com.suaescala5x2.app', productId: 'com.suaescala5x2.app.anual', transactionId: '2000000123', environment: 'Production', purchaseDate: Date.now(), signedDate: Date.now(), price: 97900, currency: 'BRL', ...o });

test('assinatura: aceita a cadeia certa e recusa conteúdo trocado, outra raiz, sem as marcas da Apple e vencida', () => {
  const jws = assina(compra());
  assert.equal(Apple.confereJws(jws, { raiz: C.raiz }).transactionId, '2000000123');
  assert.throws(() => Apple.confereJws(jws), /não veio da Apple/, 'a raiz de verdade é a da Apple');
  const [h, , s] = jws.split('.');
  assert.throws(() => Apple.confereJws(`${h}.${b(compra({ transactionId: '9' }))}.${s}`, { raiz: C.raiz }), /assinatura/);
  const sem = cadeia({ marcas: false });
  assert.throws(() => Apple.confereJws(assina(compra(), { c: sem }), { raiz: sem.raiz }), /não veio da Apple/);
  // folha de uma cadeia com o meio e a raiz de outra
  const outra = cadeia(), mista = { x5c: [outra.x5c[0], C.x5c[1], C.x5c[2]], chave: outra.chave };
  assert.throws(() => Apple.confereJws(assina(compra(), { c: mista }), { raiz: C.raiz }), /não veio da Apple/);
  assert.throws(() => Apple.confereJws(assina(compra({ signedDate: Date.now() - 400 * 864e5 })), { raiz: C.raiz }), /validade/);
  for (const ruim of ['', 'a.b', 'a.b.c', assina(compra(), { alg: 'none' })]) assert.throws(() => Apple.confereJws(ruim, { raiz: C.raiz }));
});

async function sobe(env = {}) {
  const app = express(); app.use(express.json());
  const db = { compras: new Map(), liberacoes: [], eventos: [] };
  const q = async (sql, p) => {
    if (sql.startsWith('insert into apple_compras')) { if (db.compras.has(p[0])) return { rows: [] }; db.compras.set(p[0], p[2]); return { rows: [{}] }; }
    if (sql.startsWith('select email from apple_compras')) return { rows: db.compras.has(p[0]) ? [{ email: db.compras.get(p[0]) }] : [] };
    if (sql.startsWith('delete from apple_compras')) { db.compras.delete(p[0]); return { rows: [] }; }
    if (sql.startsWith('insert into pagamentos_eventos')) { db.eventos.push(p); return { rows: [] }; }
    throw new Error('sql inesperado: ' + sql);
  };
  const mod = Apple.rotas({ app, q, erro: fn => (a, r, n) => Promise.resolve(fn(a, r, n)).catch(n), limite: () => (_a, _b, n) => n(),
    logado: (req, _r, n) => { req.u = { email: 'Dona@Empresa.com', nome: 'Dona' }; n(); }, limpa: (v, m = 120) => String(v ?? '').trim().slice(0, m), emailValido: e => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e),
    liberarCompra: async d => { db.liberacoes.push(d); return { acesso_ate: '2027-12-30', conta_nova: false }; }, PLANOS: { mensal: 19.9, anual: 97.9 },
    env: { APPLE_COBRANCA: '1', ...env }, confere: j => Apple.confereJws(j, { raiz: C.raiz }) });
  const srv = await new Promise(r => { const s = app.listen(0, () => r(s)); });
  const post = (rota, corpo) => fetch(`http://127.0.0.1:${srv.address().port}${rota}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) }).then(async r => ({ status: r.status, corpo: await r.json() }));
  return { post, db, mod, fecha: () => srv.close() };
}

test('compra assinada pela Apple libera o plano uma vez só', async () => {
  const s = await sobe();
  try {
    const token = assina(compra());
    const r = await s.post('/api/apple/renovar', { token });
    assert.equal(r.status, 200, JSON.stringify(r.corpo)); assert.equal(r.corpo.plano, 'anual');
    assert.deepEqual(s.db.liberacoes.map(l => [l.email, l.plano, l.origem, l.transacao]), [['dona@empresa.com', 'anual', 'apple', 'apple:2000000123']]);
    assert.equal(JSON.parse(s.db.eventos[0][4]).valor_pago, 97.9);
    assert.equal((await s.post('/api/apple/renovar', { token })).corpo.repetido, true);
    assert.equal((await s.post('/api/apple/comprar', { email: 'outra@empresa.com', token })).status, 409);
    assert.equal(s.db.liberacoes.length, 1);
  } finally { s.fecha(); }
});

test('não libera: outro app, produto inventado, reembolso, teste de quem não é testador e cobrança desligada', async () => {
  const s = await sobe({ APPLE_SANDBOX_EMAILS: 'revisor@empresa.com' });
  try {
    for (const [o, st] of [[{ bundleId: 'com.outro' }, 400], [{ productId: 'x' }, 400], [{ revocationDate: Date.now() }, 402], [{ environment: 'Sandbox' }, 400], [{ environment: 'Xcode' }, 400], [{ transactionId: 'abc' }, 400]])
      assert.equal((await s.post('/api/apple/renovar', { token: assina(compra(o)) })).status, st, JSON.stringify(o));
    assert.equal(s.db.liberacoes.length, 0);
    assert.equal((await s.post('/api/apple/comprar', { email: 'revisor@empresa.com', token: assina(compra({ environment: 'Sandbox', transactionId: '77' })) })).status, 200);
    assert.equal((await s.post('/api/apple/comprar', { email: 'ruim', token: assina(compra({ transactionId: '78' })) })).status, 400);
  } finally { s.fecha(); }
  // durante a revisão da Apple: qualquer e-mail pode testar a compra
  const r = await sobe({ APPLE_SANDBOX_EMAILS: '*' });
  try { assert.equal((await r.post('/api/apple/comprar', { email: 'novo@empresa.com', token: assina(compra({ environment: 'Sandbox', transactionId: '79' })) })).status, 200); } finally { r.fecha(); }
  const d = await sobe({ APPLE_COBRANCA: '' });
  try { assert.equal(d.mod.config(), null); assert.equal((await d.post('/api/apple/renovar', { token: assina(compra()) })).status, 503); } finally { d.fecha(); }
});

test('avisos no iPhone: desligado sem chave; com chave, manda para a Apple e devolve os aparelhos que sumiram', async t => {
  assert.equal(Avisos.configurado({}), false);
  assert.deepEqual(await Avisos.envia(['a'], { titulo: 'x' }, { env: {} }), []);
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const env = { APNS_CHAVE_P8: Buffer.from(privateKey.export({ type: 'pkcs8', format: 'pem' })).toString('base64'), APNS_CHAVE_ID: 'ABC123', APPLE_TIME_ID: 'TIME1' };
  const recebidos = [], srv = require('http2').createServer();
  srv.on('stream', (st, h) => {
    let c = ''; st.setEncoding('utf8'); st.on('data', d => { c += d; });
    st.on('end', () => { recebidos.push({ h, c: JSON.parse(c) }); const morto = h[':path'].endsWith('dead'); st.respond({ ':status': morto ? 410 : 200 }); st.end(morto ? '{"reason":"Unregistered"}' : ''); });
  });
  await new Promise(r => srv.listen(0, r)); t.after(() => srv.close());
  const mortos = await Avisos.envia(['aa11', 'dead'], { titulo: 'Troca de folga', texto: 'Ana pediu', link: 'colaboradores' }, { env, host: `http://127.0.0.1:${srv.address().port}` });
  assert.deepEqual(mortos, ['dead']); assert.equal(recebidos.length, 2);
  const { h, c } = recebidos.find(x => x.h[':path'] === '/3/device/aa11');
  assert.equal(h['apns-topic'], 'com.suaescala5x2.app'); assert.equal(c.aps.alert.title, 'Troca de folga'); assert.equal(c.link, 'colaboradores');
  const [a, b2, s] = h.authorization.replace('bearer ', '').split('.');
  assert.ok(crypto.verify('sha256', Buffer.from(`${a}.${b2}`), { key: publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url')));
});
