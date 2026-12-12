const test = require('node:test');
const assert = require('node:assert');
const { gerarEscala, SETORES } = require('../public/scheduler.js');

test('toda pessoa tem exatamente 2 folgas por semana em todos os setores', () => {
  for (const [nome, s] of Object.entries(SETORES)) {
    for (const n of [1, 3, 7, 15, 40]) {
      const funcionarios = Array.from({ length: n }, (_, i) => ({ nome: 'F' + i, fixo: i === 0 ? [2] : [] }));
      const { escala } = gerarEscala({ funcionarios, abertos: s.abertos, minimo: s.minimo, semanas: 4 });
      assert.equal(escala.length, 4, nome);
      for (const semana of escala) for (const f of semana) {
        assert.equal(f.length, 7);
        assert.equal(f.filter(c => c === 'F').length, 2, `${nome} com ${n} pessoas`);
      }
    }
  }
});

test('equipe com gente suficiente cobre o mínimo todos os dias', () => {
  const s = SETORES.varejo;
  const funcionarios = Array.from({ length: 8 }, (_, i) => ({ nome: 'F' + i }));
  const { escala } = gerarEscala({ funcionarios, abertos: s.abertos, minimo: s.minimo, semanas: 4 });
  for (const semana of escala) for (let d = 0; d < 7; d++) {
    assert.ok(semana.filter(f => f[d] === 'T').length >= s.minimo[d], `dia ${d}`);
  }
});

test('ninguém trabalha mais de 6 dias seguidos, nem na virada entre uma escala e a seguinte', () => {
  const { estadoAnterior } = require('../public/scheduler.js');
  for (const [nome, s] of Object.entries(SETORES)) {
    const total = s.minimo.reduce((a, m, d) => a + (s.abertos[d] ? m : 0), 0);
    for (const sobra of [1, 3]) {
      const funcionarios = Array.from({ length: Math.ceil(total / 5) + sobra }, (_, i) => ({ id: i + 1, nome: 'F' + i }));
      const base = { funcionarios, abertos: s.abertos, minimo: s.minimo, semanas: 4 };
      const a = gerarEscala(base);
      const anteriores = estadoAnterior({ funcionarios, abertos: s.abertos, dados: a.escala }, 3, funcionarios.map(f => f.id));
      const b = gerarEscala({ ...base, anteriores });
      funcionarios.forEach((_, f) => {
        let c = 0, pior = 0;
        for (const sem of [...a.escala, ...b.escala]) for (const x of sem[f]) { if (x === 'T') { c++; pior = Math.max(pior, c); } else c = 0; }
        assert.ok(pior <= 6, `${nome}: ${pior} dias seguidos`);
      });
    }
  }
  // o rodízio do domingo continua de onde parou: quem vinha de 2 domingos trabalhados folga no primeiro domingo da escala nova
  const s = SETORES.varejo, fs = Array.from({ length: 8 }, (_, i) => ({ id: i + 1, nome: 'F' + i }));
  const r = gerarEscala({ funcionarios: fs, abertos: s.abertos, minimo: s.minimo, semanas: 1, domingoSemanas: 3,
    anteriores: fs.map((_, i) => ({ domingos: i === 5 ? 2 : i % 2, seguidos: 0 })) });
  assert.equal(r.escala[0][5][6], 'F');
});

test('gera 200 funcionários x 8 semanas rápido', () => {
  const t0 = Date.now();
  gerarEscala({ funcionarios: Array.from({ length: 200 }, (_, i) => ({ nome: 'F' + i })), abertos: SETORES.varejo.abertos, minimo: SETORES.varejo.minimo, semanas: 8 });
  assert.ok(Date.now() - t0 < 2000);
});

test('motor: 12x36 trabalha dia sim, dia não, conta na cobertura e fica fora do rodízio do domingo', () => {
  const fs = [{ nome: 'Ana', regime: '12x36', plantao: '2026-12-07' }, { nome: 'Bia', regime: '12x36', plantao: '2026-12-08' }, { nome: 'Caio' }, { nome: 'Dani' }, { nome: 'Edu' }];
  const r = gerarEscala({ funcionarios: fs, abertos: [1, 1, 1, 1, 1, 1, 1], minimo: [2, 2, 2, 2, 2, 2, 2], semanas: 4, inicio: '2026-12-07' });
  assert.deepEqual(r.alertas, []);
  const linha = f => r.escala.flatMap(s => s[f]).join('');
  assert.equal(linha(0), 'TF'.repeat(14)); // segue a paridade entre as semanas (domingo T, segunda F)
  assert.equal(linha(1), 'FT'.repeat(14));
  for (const s of r.escala) for (const f of [2, 3, 4]) assert.equal(s[f].filter(c => c === 'F').length, 2, '5x2 continua com 2 folgas');
  for (const s of r.escala) for (let d = 0; d < 7; d++) assert.ok(s.filter(x => x[d] === 'T').length >= 2, 'cobertura conta os plantonistas');
  // bloco seguinte continua a paridade pelo primeiro plantão
  const r2 = gerarEscala({ funcionarios: fs, abertos: [1, 1, 1, 1, 1, 1, 1], minimo: [1, 1, 1, 1, 1, 1, 1], semanas: 1, inicio: '2027-01-04' });
  assert.equal(r2.escala[0][0].join(''), 'TFTFTFT');
  // dia fechado: sem plantão
  const r3 = gerarEscala({ funcionarios: fs, abertos: [1, 1, 1, 1, 1, 1, 0], minimo: [1, 1, 1, 1, 1, 1, 0], semanas: 1, inicio: '2026-12-07' });
  assert.equal(r3.escala[0][0][6], 'F');
});

test('motor: a escala começa no dia da nova lei (aPartirDe); antes disso fica P e não conta', () => {
  const Escala = require('../public/scheduler.js');
  assert.equal(Escala.INICIO_5X2, '2026-12-16');
  const fs = Array.from({ length: 6 }, (_, i) => ({ nome: 'P' + i }));
  const r = Escala.gerarEscala({ funcionarios: fs, abertos: [1, 1, 1, 1, 1, 1, 1], minimo: [2, 2, 2, 2, 2, 2, 2], semanas: 2, inicio: '2026-12-14', aPartirDe: '2026-12-16' });
  for (const l of r.escala[0]) {
    assert.deepEqual(l.slice(0, 2), ['P', 'P']); // seg 14 e ter 15: antes da lei
    assert.ok(l.slice(2).filter(c => c === 'F').length >= 1); // folga proporcional nos 5 dias que sobram
    assert.ok(l.slice(2).every(c => c === 'T' || c === 'F'));
  }
  for (const l of r.escala[1]) assert.equal(l.filter(c => c === 'F').length, 2); // semana cheia: 2 folgas
  assert.ok(!r.alertas.some(a => /Semana 1, (Seg|Ter)/i.test(a)), r.alertas.join(' | '));
  const a = Escala.analisar({ inicio: '2026-12-14', semanas: 1, funcionarios: fs, abertos: [1, 1, 1, 1, 1, 1, 1], minimo: [2, 2, 2, 2, 2, 2, 2], dados: [r.escala[0]] }, {}); // semana 2 tem o Natal
  assert.ok(a.itens.filter(i => i.ok === false).every(i => !/Folga faltando|abaixo do mínimo/.test(i.titulo)), JSON.stringify(a.itens));
});
