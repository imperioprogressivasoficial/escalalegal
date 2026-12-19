// A escala só aparece a partir do dia em que a nova lei vale (ESCALA_INICIO; em produção 16/12/2026).
const test = require('node:test');
const assert = require('node:assert');
const E = require('../public/scheduler.js');

const pular = !process.env.DATABASE_URL && 'defina DATABASE_URL para rodar';
process.env.WEBHOOK_TOKEN ||= 'tk-teste';
process.env.ADMIN_PASS ||= 'adm-teste';
process.env.SESSION_SECRET ||= 'segredo-teste';
const hojeBR = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
const segundaDe = d => E.somaDias(d, -((new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7));
// início da lei de mentira: quarta-feira da semana que vem (o teste não depende da data de hoje)
const seg = segundaDe(hojeBR()), prox = E.somaDias(seg, 7), INICIO = E.somaDias(prox, 2);
process.env.ESCALA_INICIO = INICIO;

test('escala só aparece a partir do início da lei', { skip: pular }, async t => {
  const { app, migrar, pool } = require('../server.js');
  await migrar();
  const srv = app.listen(0), base = `http://127.0.0.1:${srv.address().port}`;
  t.after(async () => { srv.close(); await pool.end(); });
  const email = `lei${Date.now()}@t.com`;
  const chama = async (url, o = {}) => { const r = await fetch(base + url, { method: o.method || 'GET', headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.9.0.' + (Math.random() * 200 | 0), ...(o.cookie && { cookie: o.cookie }) }, body: o.body && JSON.stringify(o.body) }); return { status: r.status, json: await r.json().catch(() => null), cookie: (r.headers.get('set-cookie') || '').split(';')[0] }; };
  await chama(`/api/webhook/pagamento?token=${process.env.WEBHOOK_TOKEN}`, { method: 'POST', body: { email } });
  const tk = /acesso=([\w-]+)/.exec((await pool.query('select texto from emails where para=$1', [email])).rows[0].texto)[1];
  const c = (await chama('/api/senha/definir', { method: 'POST', body: { token: tk, senha: 'senha123', empresa: 'Loja Lei' } })).cookie;
  const eq = (await chama('/api/equipes', { method: 'POST', cookie: c, body: { nome: 'Loja', setor: 'varejo' } })).json;
  await chama(`/api/equipes/${eq.id}/funcionarios`, { method: 'POST', cookie: c, body: ['Ana', 'Bia', 'Caio', 'Duda', 'Edu', 'Fábio'].map(nome => ({ nome })) });

  // semana inteira antes da lei: 6x1 (1 folga)
  const s0 = (await chama(`/api/equipes/${eq.id}/semana?data=${seg}`, { cookie: c })).json;
  assert.ok(s0.escala, JSON.stringify(s0));
  for (const l of s0.escala.dados[s0.semana]) assert.equal(l.filter(x => x === 'F').length, 1);
  // semana em que a lei começa: 5x2 (2 folgas), sem dia escondido
  const s1 = (await chama(`/api/equipes/${eq.id}/semana?data=${prox}`, { cookie: c })).json;
  for (const l of s1.escala.dados[s1.semana]) { assert.equal(l.filter(x => x === 'F').length, 2); assert.ok(l.every(x => x === 'T' || x === 'F')); }
  // escala antiga da semana de antes, feita em 5x2: é refeita em 6x1, mesmo sendo a semana em curso
  await pool.query(`update escalas set dados = jsonb_set(dados, '{0}', (select jsonb_agg('["F","F","T","T","T","T","T"]'::jsonb) from generate_series(1, 6))) where equipe_id=$1 and inicio=$2`, [eq.id, seg]);
  const s2 = (await chama(`/api/equipes/${eq.id}/semana?data=${seg}`, { cookie: c })).json;
  assert.ok(s2.montada, JSON.stringify({ r: s2.refazerAtual, m: s2.montada }));
  for (const l of s2.escala.dados[s2.semana]) assert.equal(l.filter(x => x === 'F').length, 1);
  // e não fica refazendo a cada abertura
  const s3 = (await chama(`/api/equipes/${eq.id}/semana?data=${seg}`, { cookie: c })).json;
  assert.ok(!s3.montada);
});
