// Primeiro acesso (quiz) pela API, como o app manda: hospital com plantão 12x36, gente 5x2 que não trabalha no feriado
// e a unidade que abre nos feriados. A escala tem que sair certa já na primeira vez.
const test = require('node:test');
const assert = require('node:assert');
const E = require('../public/scheduler.js');

const pular = !process.env.DATABASE_URL && 'defina DATABASE_URL para rodar';
process.env.WEBHOOK_TOKEN ||= 'tk-teste';
process.env.ADMIN_PASS ||= 'adm-teste';
process.env.SESSION_SECRET ||= 'segredo-teste';

test('quiz: hospital com 12x36, feriado aberto e quem folga no feriado', { skip: pular }, async t => {
  const { app, migrar, pool } = require('../server.js');
  await migrar();
  const srv = app.listen(0), base = `http://127.0.0.1:${srv.address().port}`;
  t.after(async () => { srv.close(); await pool.end(); });
  const email = `quiz${Date.now()}@t.com`;
  const chama = async (url, o = {}) => { const r = await fetch(base + url, { method: o.method || 'GET', headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.8.0.' + (Math.random() * 250 | 0), ...(o.cookie && { cookie: o.cookie }) }, body: o.body && JSON.stringify(o.body) }); return { status: r.status, json: await r.json().catch(() => null), cookie: (r.headers.get('set-cookie') || '').split(';')[0] }; };
  await chama(`/api/webhook/pagamento?token=${process.env.WEBHOOK_TOKEN}`, { method: 'POST', body: { email } });
  const tk = /acesso=([\w-]+)/.exec((await pool.query('select texto from emails where para=$1', [email])).rows[0].texto)[1];
  const c = (await chama('/api/senha/definir', { method: 'POST', body: { token: tk, senha: 'senha123', empresa: 'Hospital Teste' } })).cookie;

  const ini = '2026-12-21'; // semana do Natal (sexta, 25/12)
  const plantao = k => E.somaDias(ini, k % 2);
  const pessoas = [
    ...[0, 1, 2, 3].map(k => ({ nome: `Téc ${k + 1}`, cargo: 'Técnico(a) de enfermagem', regime: '12x36', plantao_inicio: plantao(k), entrada: '07:00', saida: '19:00', intervalo_min: 60 })),
    ...['Ana', 'Bia', 'Caio', 'Duda'].map((nome, k) => ({ nome, cargo: 'Recepção', dias_semana: 5, entrada: '08:00', saida: '17:00', intervalo_min: 60, sem_feriado: k < 2 })),
  ];
  const unidade = { nome: 'Recepção Hospital', setor: 'hospital', abertos: [1, 1, 1, 1, 1, 1, 1], minimo: [3, 3, 3, 3, 3, 3, 3], horas_dia: 8, abre: '07:00', fecha: '19:00',
    criticas: [{ nome: 'Técnico(a) de enfermagem', chave: 'tecnico', cargo: 'Técnico(a) de enfermagem', minimo: [2, 2, 2, 2, 2, 2, 2] }], funcoes: [], feriados_config: { padrao: 'abre' } };
  const r = await chama('/api/onboarding', { method: 'POST', cookie: c, body: { unidade, pessoas, inicio: ini, semanas: 2 } });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(r.json.equipe.feriados_config.padrao, 'abre', 'guarda que a unidade abre nos feriados');
  const { rows: fs } = await pool.query('select nome, regime, sem_feriado from funcionarios where equipe_id=$1 order by nome', [r.json.equipe.id]);
  assert.equal(fs.filter(f => f.regime === '12x36').length, 4);
  assert.deepEqual(fs.filter(f => f.sem_feriado).map(f => f.nome).sort(), ['Ana', 'Bia']);

  const s = (await chama(`/api/equipes/${r.json.equipe.id}/semana?data=2026-12-25`, { cookie: c })).json;
  const e = s.escala, sem = e.dados[s.semana], linha = nome => sem[e.funcionarios.findIndex(f => f.nome === nome)];
  assert.ok(!(e.feriados || []).includes('2026-12-25'), 'Natal com a unidade aberta não é dia fechado');
  // Natal: quem não trabalha no feriado folga, e continua com as 2 folgas da semana
  for (const nome of ['Ana', 'Bia']) { assert.equal(linha(nome)[4], 'F', `${nome} folga no Natal`); assert.equal(linha(nome).filter(x => x === 'F').length, 3); }
  for (const nome of ['Caio', 'Duda']) assert.equal(linha(nome).filter(x => x === 'F').length, 2, `${nome}: 2 folgas`);
  // plantão: dia sim, dia não, e todo dia tem 2 técnicos
  for (let d = 0; d < 7; d++) assert.equal(['Téc 1', 'Téc 2', 'Téc 3', 'Téc 4'].filter(n => linha(n)[d] === 'T').length, 2, `dia ${d}: 2 técnicos`);
  assert.deepEqual(linha('Téc 1').map(x => x === 'T'), [0, 1, 2, 3, 4, 5, 6].map(d => d % 2 === 0), 'Téc 1: dia sim, dia não');

  // trocar o padrão para "fecha" pelo Funcionamento: no Natal todos folgam
  const eq = (await chama('/api/equipes', { cookie: c })).json.find(x => x.id === r.json.equipe.id);
  const up = await chama(`/api/equipes/${r.json.equipe.id}`, { method: 'PUT', cookie: c, body: { ...eq, feriados_config: { ...eq.feriados_config, padrao: 'fecha' } } });
  assert.equal(up.status, 200, JSON.stringify(up.json));
  assert.equal(up.json.feriados_config.padrao, 'fecha');

  // horas por setor: grava, aceita vírgula e volta para a da unidade com vazio
  const st = (await chama(`/api/equipes/${r.json.equipe.id}/setores`, { method: 'POST', cookie: c, body: { nome: 'Recepção Hospital' } })).json;
  const h1 = await chama(`/api/setores/${st.id}`, { method: 'PUT', cookie: c, body: { horas_dia: '8,4' } });
  assert.equal(+h1.json.horas_dia, 8.4, JSON.stringify(h1.json));
  const h2 = await chama(`/api/setores/${st.id}`, { method: 'PUT', cookie: c, body: { horas_dia: '' } });
  assert.equal(h2.json.horas_dia, null);
});
