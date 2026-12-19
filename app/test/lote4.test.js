// Lote 4: aviso "fora da lei" separado do amarelo, e as outras datas do ano (pontos facultativos e comércio)
const test = require('node:test');
const assert = require('node:assert');
const E = require('../public/scheduler.js');

test('semana sem as 2 folgas vira "fora da lei"; dia com menos gente não', () => {
  const base = { inicio: '2027-01-04', semanas: 1, funcionarios: [{ nome: 'Ana' }, { nome: 'Bia' }], abertos: [1, 1, 1, 1, 1, 1, 0].map(Boolean), minimo: [1, 1, 1, 1, 1, 1, 0] };
  const ruim = E.analisar({ ...base, dados: [[['T', 'T', 'T', 'T', 'T', 'T', 'F'], ['F', 'F', 'T', 'T', 'T', 'T', 'F']]] }, { horasDia: 8 });
  assert.deepStrictEqual(ruim.foraDaLei, ['Folga faltando']);
  const pouca = E.analisar({ ...base, minimo: [2, 2, 2, 2, 2, 2, 0], dados: [[['T', 'T', 'T', 'T', 'T', 'F', 'F'], ['F', 'F', 'T', 'T', 'T', 'T', 'T']]] }, { horasDia: 8 });
  assert.ok(pouca.problemas > 0);
  assert.deepStrictEqual(pouca.foraDaLei, []);
});

test('outras datas: Dia das Mães, Dia dos Pais, Black Friday e Carnaval nas datas certas', () => {
  const d = ano => Object.fromEntries(E.outrasDatas(ano).map(x => [x.nome, x.data]));
  const a = d(2026), b = d(2027);
  assert.strictEqual(a['Dia das Mães'], '2026-05-10');
  assert.strictEqual(a['Dia dos Pais'], '2026-08-09');
  assert.strictEqual(a['Black Friday'], '2026-11-27');
  assert.strictEqual(a['Carnaval (terça)'], '2026-02-17');
  assert.strictEqual(b['Dia das Mães'], '2027-05-09');
  assert.strictEqual(b['Black Friday'], '2027-11-26');
  assert.ok(E.outrasDatas(2027).every(x => !E.feriado(x.data)), 'nenhuma outra data é feriado nacional');
});
