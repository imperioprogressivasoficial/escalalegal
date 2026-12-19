// Turnos por unidade: posto 24h (3 turnos de 8h), plantão dia/noite de hospital veterinário, aviso quando falta gente.
const test = require('node:test');
const assert = require('node:assert');
const E = require('../public/scheduler.js');

const INI = '2027-01-04';
const montaTurnos = (nomes, qtd) => {
  const funcionarios = [];
  nomes.forEach(n => { for (let i = 0; i < qtd; i++) funcionarios.push({ nome: `${n}${i}`, turno: n }); });
  return funcionarios;
};

test('horasTurno: vira a meia-noite e conta 8h de 22:00 às 06:00', () => {
  assert.equal(E.horasTurno({ inicio: '06:00', fim: '14:00' }), 8);
  assert.equal(E.horasTurno({ inicio: '22:00', fim: '06:00' }), 8);
  assert.equal(E.horasTurno({ inicio: '19:00', fim: '07:00' }), 12);
});

test('turnosComoCriticas: um grupo por turno, dia fechado fica zerado', () => {
  const c = E.turnosComoCriticas([{ id: 'm', nome: 'Manhã', inicio: '06:00', fim: '14:00', minimo: [2, 2, 2, 2, 2, 2, 2] }], [1, 1, 1, 1, 1, 1, 0]);
  assert.equal(c.length, 1);
  assert.equal(c[0].turno, 'm');
  assert.deepEqual(c[0].minimo, [2, 2, 2, 2, 2, 2, 0]);
});

test('posto 24h: cada turno cobre o mínimo todos os dias, nas 4 semanas', () => {
  const turnos = [
    { id: 'm', nome: 'Manhã', inicio: '06:00', fim: '14:00', minimo: Array(7).fill(2) },
    { id: 't', nome: 'Tarde', inicio: '14:00', fim: '22:00', minimo: Array(7).fill(2) },
    { id: 'n', nome: 'Noite', inicio: '22:00', fim: '06:00', minimo: Array(7).fill(1) }];
  const abertos = Array(7).fill(1);
  const funcionarios = [...montaTurnos(['m', 't'], 4), ...montaTurnos(['n'], 3)];
  const grupos = E.gruposDaUnidade(funcionarios, E.turnosComoCriticas(turnos, abertos));
  assert.equal(grupos.length, 3);
  assert.deepEqual(grupos.map(g => g.membros.length), [4, 4, 3]);
  const { escala } = E.gerarEscala({ funcionarios, abertos, minimo: Array(7).fill(5), semanas: 4, inicio: INI, grupos, semRodizio: true });
  for (const sem of escala) for (let d = 0; d < 7; d++) grupos.forEach((g, gi) => {
    const p = g.membros.filter(i => sem[i][d] === 'T').length;
    assert.ok(p >= g.minimo[d], `${g.nome} dia ${d}: ${p} < ${g.minimo[d]}`);
  });
});

test('hospital veterinário: plantão dia (12h) e noite (12h) todo dia, 2 por turno', () => {
  const turnos = [
    { id: 'd', nome: 'Dia', inicio: '07:00', fim: '19:00', minimo: Array(7).fill(2) },
    { id: 'n', nome: 'Noite', inicio: '19:00', fim: '07:00', minimo: Array(7).fill(2) }];
  const abertos = Array(7).fill(1);
  const funcionarios = [...montaTurnos(['d', 'n'], 4)];
  const grupos = E.gruposDaUnidade(funcionarios, E.turnosComoCriticas(turnos, abertos));
  const { escala } = E.gerarEscala({ funcionarios, abertos, minimo: Array(7).fill(4), semanas: 4, inicio: INI, grupos, semRodizio: true });
  for (const sem of escala) for (let d = 0; d < 7; d++) grupos.forEach((g, gi) => assert.ok(g.membros.filter(i => sem[i][d] === 'T').length >= 2, `${g.nome} dia ${d}`));
});

test('turno sem gente suficiente aparece na análise como problema', () => {
  const turnos = [{ id: 'n', nome: 'Noite', inicio: '22:00', fim: '06:00', minimo: Array(7).fill(3) }];
  const abertos = Array(7).fill(1);
  const funcionarios = [{ nome: 'A', turno: 'n' }, { nome: 'B', turno: 'n' }, { nome: 'C', turno: 'x' }];
  const criticas = E.turnosComoCriticas(turnos, abertos);
  const grupos = E.gruposDaUnidade(funcionarios, criticas);
  const r = E.gerarEscala({ funcionarios, abertos, minimo: Array(7).fill(1), semanas: 1, inicio: INI, grupos });
  const an = E.analisar({ inicio: INI, semanas: 1, funcionarios, abertos, minimo: Array(7).fill(1), dados: r.escala }, { criticas, horasDia: 8 });
  const item = (an.itens || an).find(i => /Noite/.test(i.titulo || ''));
  assert.ok(item && item.ok === false, 'deveria avisar que o turno Noite fica descoberto');
});

// ---- pela API, como o quiz manda ----
const pular = !process.env.DATABASE_URL && 'defina DATABASE_URL para rodar';
process.env.WEBHOOK_TOKEN ||= 'tk-teste';
process.env.ADMIN_PASS ||= 'adm-teste';
process.env.SESSION_SECRET ||= 'segredo-teste';

async function sobe(t, fim) {
  const { app, migrar, pool } = require('../server.js');
  await migrar();
  const srv = app.listen(0), base = `http://127.0.0.1:${srv.address().port}`;
  t.after(async () => { srv.close(); if (fim) await pool.end(); });
  const email = `turno${Date.now()}${Math.random().toString(36).slice(2, 6)}@t.com`;
  const chama = async (url, o = {}) => { const r = await fetch(base + url, { method: o.method || 'GET', headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.9.0.' + (Math.random() * 250 | 0), ...(o.cookie && { cookie: o.cookie }) }, body: o.body && JSON.stringify(o.body) }); return { status: r.status, json: await r.json().catch(() => null), cookie: (r.headers.get('set-cookie') || '').split(';')[0] }; };
  await chama(`/api/webhook/pagamento?token=${process.env.WEBHOOK_TOKEN}`, { method: 'POST', body: { email } });
  const tk = /acesso=([\w-]+)/.exec((await pool.query('select texto from emails where para=$1', [email])).rows[0].texto)[1];
  const c = (await chama('/api/senha/definir', { method: 'POST', body: { token: tk, senha: 'senha123', empresa: 'Posto Teste' } })).cookie;
  return { chama, c, pool };
}

test('API: posto com 3 turnos — grava, atribui pessoas, a escala cobre cada turno e o horário vem do turno', { skip: pular }, async t => {
  const { chama, c, pool } = await sobe(t);
  const ab = [1, 1, 1, 1, 1, 1, 1];
  const turnos = [
    { id: 'manha', nome: 'Manhã', inicio: '06:00', fim: '14:00', minimo: Array(7).fill(2) },
    { id: 'tarde', nome: 'Tarde', inicio: '14:00', fim: '22:00', minimo: Array(7).fill(2) },
    { id: 'noite', nome: 'Noite', inicio: '22:00', fim: '06:00', minimo: Array(7).fill(1) }];
  const pessoas = [
    ...[1, 2, 3, 4].map(k => ({ nome: `Manhã ${k}`, cargo: 'Frentista', turno: 'manha' })),
    ...[1, 2, 3, 4].map(k => ({ nome: `Tarde ${k}`, cargo: 'Frentista', turno: 'tarde' })),
    ...[1, 2, 3].map(k => ({ nome: `Noite ${k}`, cargo: 'Frentista', turno: 'noite' })),
    { nome: 'Turno inexistente', cargo: 'Caixa', turno: 'zzz' }];
  const ini = '2027-01-04';
  const r = await chama('/api/onboarding', { method: 'POST', cookie: c, body: { unidade: { nome: 'Posto 24h', setor: 'posto', abertos: ab, minimo: Array(7).fill(5), horas_dia: 8, abre: '00:00', fecha: '23:59', criticas: [], funcoes: [], turnos }, pessoas, inicio: ini, semanas: 4 } });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(r.json.equipe.turnos.length, 3);
  const id = r.json.equipe.id;
  const { rows: fs } = await pool.query('select nome, turno, entrada, saida from funcionarios where equipe_id=$1 order by nome', [id]);
  const noite = fs.find(f => f.nome === 'Noite 1'), manha = fs.find(f => f.nome === 'Manhã 1');
  assert.deepEqual([manha.turno, manha.entrada, manha.saida], ['manha', '06:00', '14:00']);
  assert.deepEqual([noite.turno, noite.entrada, noite.saida], ['noite', '22:00', '06:00']);
  assert.equal(fs.find(f => f.nome === 'Turno inexistente').turno, null, 'turno que não existe é ignorado');
  // a escala sai cobrindo cada turno
  const e = r.json.escala;
  assert.ok(e, 'gerou a escala');
  const idx = turno => e.funcionarios.map((f, i) => (f.turno === turno ? i : -1)).filter(i => i >= 0);
  for (const [turno, min] of [['manha', 2], ['tarde', 2], ['noite', 1]])
    for (const sem of e.dados) for (let d = 0; d < 7; d++) assert.ok(idx(turno).filter(i => sem[i][d] === 'T').length >= min, `${turno} dia ${d}`);
  // trocar uma pessoa de turno copia o horário e a escala fica desatualizada para refazer
  const fid = (await pool.query("select id from funcionarios where equipe_id=$1 and nome='Manhã 4'", [id])).rows[0].id;
  const mv = await chama(`/api/funcionarios/${fid}/turno`, { method: 'PUT', cookie: c, body: { turno_id: 'noite' } });
  assert.equal(mv.status, 200, JSON.stringify(mv.json));
  assert.deepEqual([mv.json.turno, mv.json.entrada, mv.json.saida], ['noite', '22:00', '06:00']);
  const ruim = await chama(`/api/funcionarios/${fid}/turno`, { method: 'PUT', cookie: c, body: { turno_id: 'nao-existe' } });
  assert.equal(ruim.status, 400);
  const sem = (await chama(`/api/equipes/${id}/semana?data=${E.somaDias(ini, 14)}`, { cookie: c })).json;
  assert.ok(sem.escala.funcionarios.find(f => f.nome === 'Manhã 4').turno === 'noite' || sem.refazerFuturo || sem.montada, 'a semana que vem acompanha o turno novo');
  // mudar o horário do turno leva as pessoas dele junto; tirar o turno solta as pessoas
  const eq = (await chama('/api/equipes', { cookie: c })).json.find(x => x.id === id);
  const novos = eq.turnos.map(t => (t.id === 'manha' ? { ...t, inicio: '05:30' } : t)).filter(t => t.id !== 'tarde');
  const up = await chama(`/api/equipes/${id}`, { method: 'PUT', cookie: c, body: { ...eq, turnos: novos } });
  assert.equal(up.status, 200, JSON.stringify(up.json));
  const dep = (await pool.query('select nome, turno, entrada from funcionarios where equipe_id=$1', [id])).rows;
  assert.equal(dep.find(f => f.nome === 'Manhã 1').entrada, '05:30');
  assert.equal(dep.find(f => f.nome === 'Tarde 1').turno, null, 'turno apagado solta a pessoa');
});

test('API: turnos inválidos são limpos (sem nome, horário igual, mais de 6)', { skip: pular }, async t => {
  const { chama, c } = await sobe(t, true);
  const lixo = [{ id: 'a', nome: '', inicio: '08:00', fim: '12:00' }, { id: 'b', nome: 'Igual', inicio: '08:00', fim: '08:00' }, { id: 'c', nome: 'Hora ruim', inicio: '25:00', fim: '12:00' },
    ...Array.from({ length: 8 }, (_, i) => ({ id: 'ok' + i, nome: 'Turno ' + i, inicio: '08:00', fim: '12:00' }))];
  const r = await chama('/api/equipes', { method: 'POST', cookie: c, body: { nome: 'Unidade lixo', setor: 'loja', turnos: lixo } });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.ok(r.json.turnos.length <= 6 && r.json.turnos.every(x => x.nome && x.inicio && x.fim && x.inicio !== x.fim));
  assert.equal(new Set(r.json.turnos.map(x => x.id)).size, r.json.turnos.length, 'ids únicos');
});

test('plantão 12x36 por turno: 4 no dia e 4 na noite dão 2 em cada turno, todo dia', () => {
  const turnos = [
    { id: 'dia', nome: 'Dia', inicio: '07:00', fim: '19:00', minimo: Array(7).fill(2) },
    { id: 'noite', nome: 'Noite', inicio: '19:00', fim: '07:00', minimo: Array(7).fill(2) }];
  const abertos = Array(7).fill(1);
  const funcionarios = [];
  ['dia', 'noite'].forEach(tn => { for (let k = 0; k < 4; k++) funcionarios.push({ nome: `${tn}${k}`, turno: tn, regime: '12x36', plantao: E.somaDias(INI, k % 2) }); });
  const grupos = E.gruposDaUnidade(funcionarios, E.turnosComoCriticas(turnos, abertos));
  const { escala } = E.gerarEscala({ funcionarios, abertos, minimo: Array(7).fill(4), semanas: 4, inicio: INI, grupos });
  for (const sem of escala) for (let d = 0; d < 7; d++) grupos.forEach(g => assert.equal(g.membros.filter(i => sem[i][d] === 'T').length, 2, `${g.nome} dia ${d}`));
});
