// Prestador de serviço (6 dias, fora da conta de horas) e plantonista de fim de semana e feriado (soFds).
const test = require('node:test');
const assert = require('node:assert');
const E = require('../public/scheduler.js');

const INI = '2027-01-04'; // segunda
const abertos = [1, 1, 1, 1, 1, 1, 1];
const base = [{ nome: 'A', dias: 5 }, { nome: 'B', dias: 5 }, { nome: 'C', dias: 5 }, { nome: 'D', dias: 5 }];

test('prestador: 6 dias com folga fixa no domingo, sem aviso de folga faltando nem de domingo', () => {
  const funcionarios = [...base, { nome: 'Vet', dias: 6, prestador: true, fixo: [6] }];
  const r = E.gerarEscala({ funcionarios, abertos, minimo: [2, 2, 2, 2, 2, 2, 2], semanas: 4, inicio: INI });
  r.escala.forEach(sem => assert.deepStrictEqual(sem[4], ['T', 'T', 'T', 'T', 'T', 'T', 'F']));
  const a = E.analisar({ inicio: INI, semanas: 4, funcionarios, abertos, minimo: [2, 2, 2, 2, 2, 2, 2], dados: r.escala }, { domingoSemanas: 4 });
  assert.ok(!a.itens.some(i => i.titulo === 'Folga faltando'), JSON.stringify(a.itens));
  assert.ok(!a.itens.some(i => /Domingo seguido/.test(i.titulo) && /Vet/.test(i.texto)));
});

test('só fim de semana e feriado: trabalha sábado, domingo e o feriado aberto; folga no resto', () => {
  const funcionarios = [...base, { nome: 'Plantão', soFds: true, dias: 5 }];
  // feriado aberto na quarta da 1ª semana (dia 2)
  const r = E.gerarEscala({ funcionarios, abertos, minimo: [2, 2, 2, 2, 2, 2, 2], semanas: 2, inicio: INI, feriadosAbertos: [2] });
  assert.deepStrictEqual(r.escala[0][4], ['F', 'F', 'T', 'F', 'F', 'T', 'T']);
  assert.deepStrictEqual(r.escala[1][4], ['F', 'F', 'F', 'F', 'F', 'T', 'T']);
  // feriado fechado: folga como todo mundo
  const f = E.gerarEscala({ funcionarios, abertos, minimo: [2, 2, 2, 2, 2, 2, 2], semanas: 1, inicio: INI, feriadosFechados: [5] });
  assert.strictEqual(f.escala[0][4][5], 'F');
  const a = E.analisar({ inicio: INI, semanas: 2, funcionarios, abertos, minimo: [2, 2, 2, 2, 2, 2, 2], dados: r.escala }, { domingoSemanas: 4 });
  assert.ok(!a.itens.some(i => /Domingo seguido/.test(i.titulo) && /Plantão/.test(i.texto)));
});

test('só fim de semana: um 12x36 continua 12x36 mesmo com a marca', () => {
  const funcionarios = [...base, { nome: 'P', soFds: true, regime: '12x36', plantao: INI }];
  const r = E.gerarEscala({ funcionarios, abertos, minimo: [1, 1, 1, 1, 1, 1, 1], semanas: 1, inicio: INI });
  assert.deepStrictEqual(r.escala[0][4], ['T', 'F', 'T', 'F', 'T', 'F', 'T']);
});
