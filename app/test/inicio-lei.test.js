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

  // semana inteira antes da lei: nada
  const s0 = (await chama(`/api/equipes/${eq.id}/semana?data=${seg}`, { cookie: c })).json;
  assert.equal(s0.motivo, 'antes_lei'); assert.equal(s0.escala, null);
  // semana em que a lei começa: seg e ter ficam 'P', o resto tem trabalho e folga
  const s1 = (await chama(`/api/equipes/${eq.id}/semana?data=${prox}`, { cookie: c })).json;
  assert.ok(s1.escala, JSON.stringify(s1));
  for (const l of s1.escala.dados[s1.semana]) {
    assert.deepEqual(l.slice(0, 2), ['P', 'P']);
    assert.ok(l.slice(2).every(x => x === 'T' || x === 'F'));
  }
  // link da equipe: começa na semana da lei, e os dias de antes vêm vazios
  const { link } = (await chama(`/api/equipes/${eq.id}/link`, { method: 'POST', cookie: c, body: {} })).json;
  const pub = (await chama(`/api/publico/escala/${link.split('/e/')[1]}`)).json;
  assert.equal(pub.dias[0].data, prox);
  for (const p of pub.pessoas) { assert.equal(p.dias[0], ''); assert.equal(p.dias[1], ''); assert.ok(['T', 'F'].includes(p.dias[2])); }
});
