// Funções da unidade: renomear ou remover uma função leva junto a exigência "não pode faltar" (criticas).
// Rode com: DATABASE_URL=postgres://... npm test
const test = require('node:test');
const assert = require('node:assert');

const pular = !process.env.DATABASE_URL && 'defina DATABASE_URL para rodar';
process.env.WEBHOOK_TOKEN ||= 'tk-teste';
process.env.ADMIN_PASS ||= 'adm-teste';
process.env.SESSION_SECRET ||= 'segredo-teste';

test('funções: renomear e remover acompanham a função obrigatória', { skip: pular }, async t => {
  const { app, migrar, pool } = require('../server.js');
  await migrar();
  const srv = app.listen(0);
  const base = `http://127.0.0.1:${srv.address().port}`;
  t.after(async () => { srv.close(); await pool.end(); });
  let ip = 0;
  const chama = async (url, { method = 'GET', body, cookie } = {}) => {
    const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', 'x-forwarded-for': `10.9.${(ip / 250) | 0}.${ip++ % 250}`, ...(cookie && { cookie }) }, body: body && JSON.stringify(body) });
    const txt = await r.text(); let json = null; try { json = JSON.parse(txt); } catch {}
    return { status: r.status, json, cookie: (r.headers.get('set-cookie') || '').split(';')[0] };
  };
  const email = `fn${Date.now()}@t.com`;
  await chama(`/api/webhook/pagamento?token=${process.env.WEBHOOK_TOKEN}`, { method: 'POST', body: { email, nome: 'Dono' } });
  const { rows } = await pool.query('select texto from emails where para=$1 order by id desc limit 1', [email]);
  const sessao = (await chama('/api/senha/definir', { method: 'POST', body: { token: /acesso=([\w-]+)/.exec(rows[0].texto)[1], senha: 'senha123', empresa: 'Hospital' } })).cookie;

  const crit = { nome: 'Funcionário(a)', chave: 'funcionari', cargo: 'Funcionário(a)', minimo: [2, 2, 2, 2, 2, 2, 2] };
  const eq = (await chama('/api/equipes', { method: 'POST', cookie: sessao, body: { nome: 'AB HOSP', setor: 'outro', abertos: [1, 1, 1, 1, 1, 1, 1], minimo: [2, 2, 2, 2, 2, 2, 2], criticas: [crit], funcoes: [{ nome: 'Funcionário(a)', n: 2 }] } })).json;
  assert.equal(eq.criticas.length, 1);

  let r = await chama(`/api/equipes/${eq.id}/funcoes`, { method: 'PUT', cookie: sessao, body: { nomes: ['Enfermagem'], renomear: { de: 'Funcionário(a)', para: 'Enfermagem' } } });
  assert.equal(r.status, 200);
  assert.equal(r.json.criticas.length, 1);
  assert.equal(r.json.criticas[0].nome, 'Enfermagem');
  assert.equal(r.json.criticas[0].cargo, 'Enfermagem');

  r = await chama(`/api/equipes/${eq.id}/funcoes`, { method: 'PUT', cookie: sessao, body: { nomes: [], remover: 'Enfermagem' } });
  assert.equal(r.status, 200);
  assert.equal(r.json.criticas.length, 0);
});
