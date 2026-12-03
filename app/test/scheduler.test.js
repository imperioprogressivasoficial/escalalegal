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
