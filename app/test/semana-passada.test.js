// Semana que já passou, montada antes de a equipe mudar: oferece "Incluir nesta semana" e só refaz quando pedem.
const test = require('node:test');
const assert = require('node:assert');
const E = require('../public/scheduler.js');

const pular = !process.env.DATABASE_URL && 'defina DATABASE_URL para rodar';
process.env.WEBHOOK_TOKEN ||= 'tk-teste';
process.env.ADMIN_PASS ||= 'adm-teste';
process.env.SESSION_SECRET ||= 'segredo-teste';
const hojeBR = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
const segundaDe = d => E.somaDias(d, -((new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7));

test('semana passada inclui pessoas novas só quando o dono pede', { skip: pular }, async t => {
  const { app, migrar, pool } = require('../server.js');
  await migrar();
  const srv = app.listen(0), base = `http://127.0.0.1:${srv.address().port}`;
  t.after(async () => { srv.close(); await pool.end(); });
  const email = `pass${Date.now()}@t.com`;
  const chama = async (url, o = {}) => { const r = await fetch(base + url, { method: o.method || 'GET', headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.8.0.' + (Math.random() * 200 | 0), ...(o.cookie && { cookie: o.cookie }) }, body: o.body && JSON.stringify(o.body) }); return { status: r.status, json: await r.json().catch(() => null), cookie: (r.headers.get('set-cookie') || '').split(';')[0] }; };
  await chama(`/api/webhook/pagamento?token=${process.env.WEBHOOK_TOKEN}`, { method: 'POST', body: { email } });
  const tk = /acesso=([\w-]+)/.exec((await pool.query('select texto from emails where para=$1', [email])).rows[0].texto)[1];
  const c = (await chama('/api/senha/definir', { method: 'POST', body: { token: tk, senha: 'senha123', empresa: 'Hospital' } })).cookie;
  const eq = (await chama('/api/equipes', { method: 'POST', cookie: c, body: { nome: 'Hospital', setor: 'varejo' } })).json;
  await chama(`/api/equipes/${eq.id}/funcionarios`, { method: 'POST', cookie: c, body: ['Ana', 'Bia', 'Caio', 'Duda', 'Edu'].map(nome => ({ nome })) });
  const seg = segundaDe(hojeBR()), antes = E.somaDias(seg, -7);
  // escala da semana passada, feita quando a equipe tinha 5 pessoas
  assert.ok((await chama(`/api/equipes/${eq.id}/semana?data=${seg}`, { cookie: c })).json.escala);
  await pool.query('update escalas set inicio=$2, semanas=1 where equipe_id=$1', [eq.id, antes]);
  await chama(`/api/equipes/${eq.id}/funcionarios`, { method: 'POST', cookie: c, body: [{ nome: 'Fábio' }] });
  const s0 = (await chama(`/api/equipes/${eq.id}/semana?data=${antes}`, { cookie: c })).json;
  assert.equal(s0.novos, 1, JSON.stringify({ m: s0.motivo, i: s0.escala?.inicio, n: s0.escala?.funcionarios?.length, antes })); assert.ok(s0.refazerPassada); assert.ok(!s0.montada);
  assert.equal(s0.escala.funcionarios.length, 5);
  // sem pedir, refazer não toca a semana passada
  const r0 = (await chama(`/api/equipes/${eq.id}/refazer`, { method: 'POST', cookie: c, body: { de: antes } })).json;
  assert.ok(!r0.refeito || r0.de > antes);
  const r1 = (await chama(`/api/equipes/${eq.id}/refazer`, { method: 'POST', cookie: c, body: { de: antes, passada: true } })).json;
  assert.ok(r1.refeito, JSON.stringify(r1)); assert.equal(r1.de, antes);
  const s1 = (await chama(`/api/equipes/${eq.id}/semana?data=${antes}`, { cookie: c })).json;
  assert.equal(s1.novos, 0); assert.ok(!s1.refazerPassada);
  assert.ok(s1.escala.funcionarios.some(f => f.nome === 'Fábio'));
  assert.equal(s1.escala.inicio, antes);
});
