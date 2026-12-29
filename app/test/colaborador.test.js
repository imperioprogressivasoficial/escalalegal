// Link do colaborador: "Li e estou ciente", aviso quando a escala muda e pedido de troca de folga.
// Precisa de Postgres: DATABASE_URL=postgres://... npm test (sem DATABASE_URL, é pulado)
const test = require('node:test');
const assert = require('node:assert');

const pular = !process.env.DATABASE_URL && 'defina DATABASE_URL para rodar';
process.env.LIBERAR_TUDO = '1';
process.env.ADMIN_PASS ||= 'adm-teste';
process.env.SESSION_SECRET ||= 'segredo-teste';
process.env.WEBHOOK_TOKEN ||= 'tk-teste';

test('colaborador confirma a escala e pede troca de folga', { skip: pular }, async t => {
  const { app, migrar, pool } = require('../server.js');
  await migrar();
  const srv = app.listen(0);
  const base = `http://127.0.0.1:${srv.address().port}`;
  t.after(async () => { srv.close(); await pool.end(); });
  const chama = async (url, { method = 'GET', body, cookie } = {}) => {
    const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', Origin: base, ...(cookie && { cookie }) }, body: body && JSON.stringify(body) });
    return { status: r.status, json: await r.json().catch(() => null), cookie: (r.headers.get('set-cookie') || '').split(';')[0] };
  };
  const email = `colab${Date.now()}@teste.com`;
  const sessao = (await chama('/api/cadastro', { method: 'POST', body: { nome: 'Dono', empresa: 'Loja Link', email, senha: 'senha123' } })).cookie;
  assert.ok(sessao);
  const eq = (await chama('/api/equipes', { method: 'POST', cookie: sessao, body: { nome: 'Loja 1', setor: 'loja' } })).json;
  for (const nome of ['Ana', 'Bia', 'Caio', 'Duda'])
    await chama(`/api/equipes/${eq.id}/funcionarios`, { method: 'POST', cookie: sessao, body: { nome } });
  await chama(`/api/equipes/${eq.id}/semana`, { cookie: sessao }); // monta a escala
  const link = (await chama(`/api/equipes/${eq.id}/link`, { method: 'POST', cookie: sessao, body: {} })).json.link;
  const tok = link.split('/e/')[1];

  let r = await chama(`/api/publico/escala/${tok}`);
  assert.equal(r.status, 200);
  const ana = r.json.pessoas.find(p => p.nome === 'Ana');
  assert.ok(ana.versao); assert.equal(ana.ciente, null);
  assert.equal(ana.id, undefined, 'o link não expõe o id do cadastro');

  // versão velha não confirma; a certa sim
  assert.equal((await chama(`/api/publico/ciencia/${tok}`, { method: 'POST', body: { nome: 'Ana', versao: 'velha' } })).status, 409);
  assert.equal((await chama(`/api/publico/ciencia/${tok}`, { method: 'POST', body: { nome: 'Ninguém', versao: ana.versao } })).status, 400);
  r = await chama(`/api/publico/ciencia/${tok}`, { method: 'POST', body: { nome: 'Ana', versao: ana.versao } });
  assert.equal(r.status, 200);
  r = await chama(`/api/equipes/${eq.id}/ciencias`, { cookie: sessao });
  assert.equal(r.json.pessoas.find(p => p.nome === 'Ana').status, 'ciente');

  // pedido de troca: folga futura → dia de trabalho na mesma semana
  r = await chama(`/api/publico/escala/${tok}`);
  const { dias, hoje } = r.json, p = r.json.pessoas.find(x => x.nome === 'Ana');
  let de = -1, para = -1;
  for (let i = 0; i < 28 && para < 0; i++) {
    if (p.dias[i] !== 'F' || dias[i].data <= hoje || i % 7 === 6) continue; // domingo fica de fora: a regra do domingo pode segurar a troca
    const s = Math.floor(i / 7), j = p.dias.findIndex((c, k) => c === 'T' && dias[k].aberto && dias[k].data > hoje && Math.floor(k / 7) === s);
    if (j >= 0) { de = i; para = j; }
  }
  assert.ok(de >= 0, 'achou uma folga para trocar');
  // dia de trabalho no lugar da folga é recusado
  assert.equal((await chama(`/api/publico/troca/${tok}`, { method: 'POST', body: { nome: 'Ana', de: dias[para].data, para: dias[de].data } })).status, 400);
  r = await chama(`/api/publico/troca/${tok}`, { method: 'POST', body: { nome: 'Ana', de: dias[de].data, para: dias[para].data, motivo: 'consulta' } });
  assert.equal(r.status, 200);
  assert.equal((await chama(`/api/publico/troca/${tok}`, { method: 'POST', body: { nome: 'Ana', de: dias[de].data, para: dias[para].data } })).status, 409, 'não repete o pedido');
  const pedidos = (await chama(`/api/trocas?equipe=${eq.id}`, { cookie: sessao })).json;
  assert.equal(pedidos.length, 1); assert.equal(pedidos[0].status, 'pendente');
  const not = (await chama('/api/notificacoes', { cookie: sessao })).json.itens;
  assert.ok(not.some(n => n.tipo === 'pedido' && /Ana pediu/.test(n.titulo)));

  // aprovar muda a escala; a ciência da Ana vira "mudou" e o link mostra o que ela tinha visto
  assert.equal((await chama(`/api/trocas/${pedidos[0].id}/aprovar`, { method: 'POST', cookie: sessao, body: {} })).status, 200);
  assert.equal((await chama(`/api/trocas/${pedidos[0].id}/aprovar`, { method: 'POST', cookie: sessao, body: {} })).status, 409, 'responde uma vez só');
  r = await chama(`/api/publico/escala/${tok}`);
  const depois = r.json.pessoas.find(x => x.nome === 'Ana');
  assert.equal(depois.dias[de], 'T'); assert.equal(depois.dias[para], 'F');
  assert.equal(depois.ciente, null); assert.ok(depois.antes);
  assert.equal(depois.trocas[0].status, 'aprovada');
  r = await chama(`/api/equipes/${eq.id}/ciencias`, { cookie: sessao });
  assert.equal(r.json.pessoas.find(x => x.nome === 'Ana').status, 'mudou');

  // outra empresa não responde pedido alheio
  const intruso = (await chama('/api/cadastro', { method: 'POST', body: { nome: 'X', empresa: 'Outra', email: 'x' + email, senha: 'senha123' } })).cookie;
  assert.equal((await chama(`/api/trocas/${pedidos[0].id}/recusar`, { method: 'POST', cookie: intruso, body: {} })).status, 404);
});
