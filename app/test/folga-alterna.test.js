// Folga que reveza com a fixa, semana sim, semana não (ex.: veterinário: Qui+Sex numa semana, Sáb+Dom na outra).
const test = require('node:test');
const assert = require('node:assert');
const E = require('../public/scheduler.js');

const pular = !process.env.DATABASE_URL && 'defina DATABASE_URL para rodar';
process.env.WEBHOOK_TOKEN ||= 'tk-teste';
process.env.ADMIN_PASS ||= 'adm-teste';
process.env.SESSION_SECRET ||= 'segredo-teste';

test('motor alterna a folga fixa semana sim, semana não', () => {
  const inicio = '2027-01-04', A = E.semanaAbs(inicio);
  const pessoas = ['Vet 1', 'Vet 2', 'Ana', 'Bia', 'Caio', 'Duda'].map(nome => ({ nome }));
  // Vet 1: Qui+Sex nesta semana, Sáb+Dom na outra; Vet 2 ao contrário
  pessoas[0].fixo = [3, 4]; pessoas[0].fixoAlt = { dias: [5, 6], par: ((0 - A) % 2 + 2) % 2 };
  pessoas[1].fixo = [3, 4]; pessoas[1].fixoAlt = { dias: [5, 6], par: ((1 - A) % 2 + 2) % 2 };
  const r = E.gerarEscala({ funcionarios: pessoas, abertos: [1, 1, 1, 1, 1, 1, 1].map(Boolean), minimo: [2, 2, 2, 2, 2, 2, 2], semanas: 4, inicio });
  const folgas = (s, f) => r.escala[s][f].map((c, d) => c === 'F' ? d : -1).filter(d => d >= 0);
  for (let s = 0; s < 4; s++) {
    assert.deepEqual(folgas(s, 0), s % 2 ? [5, 6] : [3, 4], 'Vet 1 semana ' + s);
    assert.deepEqual(folgas(s, 1), s % 2 ? [3, 4] : [5, 6], 'Vet 2 semana ' + s);
  }
});

test('folga alternada pela API e semana passada refeita quando o cadastro muda', { skip: pular }, async t => {
  const { app, migrar, pool } = require('../server.js');
  await migrar();
  const srv = app.listen(0), base = `http://127.0.0.1:${srv.address().port}`;
  t.after(async () => { srv.close(); await pool.end(); });
  const email = `alt${Date.now()}@t.com`;
  const chama = async (url, o = {}) => { const r = await fetch(base + url, { method: o.method || 'GET', headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.7.0.' + (Math.random() * 200 | 0), ...(o.cookie && { cookie: o.cookie }) }, body: o.body && JSON.stringify(o.body) }); return { status: r.status, json: await r.json().catch(() => null), cookie: (r.headers.get('set-cookie') || '').split(';')[0] }; };
  await chama(`/api/webhook/pagamento?token=${process.env.WEBHOOK_TOKEN}`, { method: 'POST', body: { email } });
  const tk = /acesso=([\w-]+)/.exec((await pool.query('select texto from emails where para=$1', [email])).rows[0].texto)[1];
  const c = (await chama('/api/senha/definir', { method: 'POST', body: { token: tk, senha: 'senha123', empresa: 'Vet' } })).cookie;
  const eq = (await chama('/api/equipes', { method: 'POST', cookie: c, body: { nome: 'Hospital', setor: 'varejo' } })).json;
  const fs = (await chama(`/api/equipes/${eq.id}/funcionarios`, { method: 'POST', cookie: c, body: ['Vet 1', 'Ana', 'Bia', 'Caio', 'Duda', 'Edu'].map(nome => ({ nome })) })).json;
  const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  const seg = E.somaDias(hoje, -((new Date(hoje + 'T12:00:00Z').getUTCDay() + 6) % 7));
  assert.ok((await chama(`/api/equipes/${eq.id}/semana?data=${seg}`, { cookie: c })).json.escala);
  const vet = fs.find(f => f.nome === 'Vet 1');
  const par = ((0 - E.semanaAbs(seg)) % 2 + 2) % 2;
  const up = await chama(`/api/funcionarios/${vet.id}`, { method: 'PUT', cookie: c, body: { nome: 'Vet 1', folga_fixa: [3, 4], folga_alterna: { dias: [5, 6], par } } });
  assert.equal(up.status, 200, JSON.stringify(up.json));
  assert.deepEqual(up.json.folga_alterna, { dias: [5, 6], par });
  // a semana atual não muda sozinha: oferece refazer; refeita, segue a folga fixa e na semana seguinte a outra
  const s0 = (await chama(`/api/equipes/${eq.id}/semana?data=${seg}`, { cookie: c })).json;
  assert.ok(s0.refazerAtual);
  await chama(`/api/equipes/${eq.id}/refazer`, { method: 'POST', cookie: c, body: { de: seg, atual: true } });
  const linha = s => s.escala.dados[s.semana][s.escala.funcionarios.findIndex(f => f.id === vet.id)];
  // semana atual: a quinta da folga fixa (o domingo pode vir da lei, que passa na frente)
  const s1 = (await chama(`/api/equipes/${eq.id}/semana?data=${seg}`, { cookie: c })).json;
  assert.ok(linha(s1)[3] === 'F');
  const s3 = (await chama(`/api/equipes/${eq.id}/semana?data=${E.somaDias(seg, 14)}`, { cookie: c })).json;
  assert.deepEqual(linha(s3).map((x, d) => x === 'F' ? d : -1).filter(d => d >= 0), [3, 4]);
  const s2 = (await chama(`/api/equipes/${eq.id}/semana?data=${E.somaDias(seg, 7)}`, { cookie: c })).json;
  assert.deepEqual(linha(s2).map((x, d) => x === 'F' ? d : -1).filter(d => d >= 0), [5, 6]);
  // sem folga fixa, a folga alternada não vale
  const up2 = await chama(`/api/funcionarios/${vet.id}`, { method: 'PUT', cookie: c, body: { nome: 'Vet 1', folga_fixa: [], folga_alterna: { dias: [5, 6], par } } });
  assert.equal(up2.json.folga_alterna, null);
});
