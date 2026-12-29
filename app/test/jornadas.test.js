// Todas as jornadas (5x2, plantões e ciclos) e todos os tipos de negócio: a escala sai certa e dentro da regra.
const test = require('node:test');
const assert = require('node:assert');
const E = require('../public/scheduler.js');

const INI = '2027-01-04'; // segunda, sem feriado nas 4 semanas
const dif = (a, b) => Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5);
// como o quiz reveza o grupo: cada pessoa começa (ciclo - trab) dias depois da anterior
const plantaoDe = (r, k) => { const c = E.CICLOS[r]; return E.somaDias(INI, (k * (c.ciclo - c.trab || 1)) % c.ciclo); };
const seguidosMax = linhas => { let c = 0, m = 0; linhas.flat().forEach(x => { if (x === 'T') { c++; m = Math.max(m, c); } else c = 0; }); return m; };

test('jornadas: lista com as escalas mais usadas no Brasil', () => {
  for (const r of ['12x36', '12x60', '24x48', '24x72', '24x96', '2x2', '3x3', '4x2', '6x2', '5x1'])
    assert.ok(E.CICLOS[r], `falta a jornada ${r}`);
  assert.ok(E.ehPlantao('12x36') && E.ehPlantao('24x48') && !E.ehPlantao('6x2') && !E.ehPlantao('2x2'));
  assert.equal(E.mediaSemanal('12x36', 8), 42);
  assert.equal(E.mediaSemanal('6x2', 8), 42);
  assert.equal(E.mediaSemanal('2x2', 8), 42);
  assert.equal(E.mediaSemanal('24x72', 8), 42);
  assert.equal(E.mediaSemanal('5x2'), null);
});

for (const [r, c] of Object.entries(E.CICLOS)) {
  test(`jornada ${r}: segue o ciclo dia a dia, sem buraco na cobertura`, () => {
    const n = c.ciclo; // um em cada dia do ciclo
    const funcionarios = Array.from({ length: n }, (_, k) => ({ nome: `P${k}`, regime: r, plantao: plantaoDe(r, k) }));
    const abertos = [1, 1, 1, 1, 1, 1, 1], minimo = Array(7).fill(c.trab >= 1 ? 1 : 0);
    const { escala } = E.gerarEscala({ funcionarios, abertos, minimo, semanas: 4, inicio: INI });
    funcionarios.forEach((f, i) => {
      for (let dia = 0; dia < 28; dia++) {
        const pos = ((dif(f.plantao, INI) + dia) % c.ciclo + c.ciclo) % c.ciclo;
        assert.equal(escala[Math.floor(dia / 7)][i][dia % 7], pos < c.trab ? 'T' : 'F', `${r} ${f.nome} dia ${dia}`);
      }
    });
    // revezando o grupo, todo dia tem alguém
    for (let dia = 0; dia < 28; dia++) assert.ok(escala[Math.floor(dia / 7)].some(l => l[dia % 7] === 'T'), `${r}: dia ${dia} descoberto`);
    const a = E.analisar({ inicio: INI, semanas: 4, funcionarios: funcionarios.map(f => ({ nome: f.nome, regime: r })), abertos, minimo, dados: escala }, { horasDia: 8, domingoSemanas: 4, ctx: {} });
    assert.ok(a.itens.some(x => x.titulo.includes(c.curto)), `${r}: a análise explica a jornada`);
    assert.ok(!a.itens.some(x => x.titulo === 'Domingo seguido demais'), `${r}: plantão fica fora do rodízio do domingo`);
    assert.ok(!a.itens.some(x => /^Falta/.test(x.titulo)), `${r}: conta a equipe pelos dias do ciclo`);
  });
}

test('jornadas: acima do limite semanal vira aviso de convenção, não fica escondido', () => {
  const funcionarios = [0, 1, 2].map(k => ({ nome: `V${k}`, regime: '24x48', plantao: plantaoDe('24x48', k) }));
  const abertos = [1, 1, 1, 1, 1, 1, 1], minimo = Array(7).fill(1);
  const { escala } = E.gerarEscala({ funcionarios, abertos, minimo, semanas: 4, inicio: INI });
  const a = E.analisar({ inicio: INI, semanas: 4, funcionarios, abertos, minimo, dados: escala }, { horasDia: 8, ctx: {} });
  const it = a.itens.find(x => x.titulo.startsWith('24x48'));
  assert.ok(it && it.ok === null && /convenção/.test(it.texto), '24x48 = 56h na média: avisa da convenção');
});

test('jornadas: equipe misturada (5x2 + 12x36 + 6x2) mantém as 2 folgas de quem é 5x2', () => {
  const funcionarios = [
    ...[0, 1, 2, 3].map(k => ({ nome: `Enf${k}`, regime: '12x36', plantao: plantaoDe('12x36', k) })),
    ...[0, 1, 2, 3].map(k => ({ nome: `Op${k}`, regime: '6x2', plantao: plantaoDe('6x2', k) })),
    ...['Ana', 'Bia', 'Caio', 'Duda', 'Edu'].map(nome => ({ nome })),
  ];
  const abertos = [1, 1, 1, 1, 1, 1, 1], minimo = Array(7).fill(5);
  const { escala } = E.gerarEscala({ funcionarios, abertos, minimo, semanas: 4, inicio: INI, domingoSemanas: 3 });
  escala.forEach((sem, s) => sem.slice(8).forEach((l, i) => assert.equal(l.filter(x => x === 'F').length, 2, `semana ${s + 1}, 5x2 #${i}`)));
  assert.ok(seguidosMax(escala.map(sem => sem[8])) <= 6, 'ninguém em 5x2 passa de 6 dias seguidos');
});

test('feriado: a unidade escolhe se abre ou fecha, sem depender do domingo', () => {
  const ctx = cfg => ({ uf: 'BA', config: E.configFeriados(cfg, [1, 1, 1, 1, 1, 1, 0]) });
  assert.equal(E.feriadoAberto('2026-12-25', ctx({})), false, 'fecha no domingo: fecha no feriado');
  assert.equal(E.feriadoAberto('2026-12-25', ctx({ padrao: 'abre' })), true, 'escolheu abrir');
  assert.equal(E.feriadoAberto('2026-12-25', { config: E.configFeriados({ padrao: 'fecha' }, [1, 1, 1, 1, 1, 1, 1]) }), false, 'abre no domingo mas escolheu fechar');
  assert.equal(E.feriadoAberto('2026-12-25', ctx({ padrao: 'abre', fecha: ['2026-12-25'] })), false, 'a escolha da data vence o padrão');
});

// cada tipo de negócio, montado como o quiz monta: 3 pessoas por função, jornada sugerida pelo segmento
for (const [k, s] of Object.entries(E.SETORES)) {
  test(`negócio ${k}: escala de 4 semanas dentro da regra`, () => {
    const funcoes = s.funcoes.length ? s.funcoes : ['Atendimento', 'Caixa'];
    const cont = {};
    const funcionarios = funcoes.flatMap(fn => [0, 1, 2, 3].map(i => {
      const r = s.regimes?.[fn];
      if (!r) return { nome: `${fn} ${i + 1}`, cargo: fn };
      const j = (cont[r] = (cont[r] ?? -1) + 1);
      return { nome: `${fn} ${i + 1}`, cargo: fn, regime: r, plantao: plantaoDe(r, j) };
    }));
    const dias = s.abertos.filter(Boolean).length;
    // mínimo que cabe (como o quiz): metade da equipe 5x2 por dia, mais os plantões
    const cap = Math.floor(funcionarios.reduce((a, f) => a + (E.CICLOS[f.regime] ? E.CICLOS[f.regime].trab / E.CICLOS[f.regime].ciclo * 7 : 5), 0) / dias * 0.8);
    const minimo = s.abertos.map(a => a ? Math.min(cap, Math.max(1, Math.max(...s.minimo))) : 0);
    const ds = E.domingoSemanasDe(k);
    const { escala } = E.gerarEscala({ funcionarios, abertos: s.abertos, minimo, semanas: 4, inicio: INI, domingoSemanas: ds });
    assert.equal(escala.length, 4);
    funcionarios.forEach((f, i) => {
      if (E.ehCiclo(f.regime)) return;
      escala.forEach((sem, w) => assert.ok(sem[i].filter(x => x === 'F').length >= 2, `${k}: ${f.nome} tem 2 folgas na semana ${w + 1}`));
    });
    funcionarios.forEach((f, i) => { if (!E.ehCiclo(f.regime)) assert.ok(seguidosMax(escala.map(sem => sem[i])) <= 6, `${k}: ${f.nome} passa de 6 dias seguidos`); });
    const a = E.analisar({ inicio: INI, semanas: 4, funcionarios, abertos: s.abertos, minimo, dados: escala }, { horasDia: 8, domingoSemanas: ds, ctx: {}, criticas: [] });
    assert.deepEqual(a.foraDaLei, [], `${k}: nada fora da lei (${a.foraDaLei.join(', ')})`);
    assert.ok(!a.itens.some(x => /abaixo do mínimo/.test(x.titulo)), `${k}: nenhum dia abaixo do mínimo`);
  });
}

test('negócio hospital: enfermagem já vem em 12x36', () => {
  assert.equal(E.SETORES.hospital.regimes['Técnico(a) de enfermagem'], '12x36');
  for (const k of ['hospital', 'hotel', 'industria', 'escola', 'logistica', 'callcenter']) assert.ok(E.SETORES[k], `falta o negócio ${k}`);
});

test('horas por setor: unidade em 12h, recepção 5x2 em 8h24 e enfermagem 12x36 não ficam "fora da lei"', () => {
  const funcionarios = [
    ...[0, 1].map(k => ({ nome: `Téc ${k}`, regime: '12x36', plantao: plantaoDe('12x36', k), setor_id: 1 })),
    ...['Mayara', 'Silvana'].map(nome => ({ nome, setor_id: 2 })),
  ];
  const abertos = [1, 1, 1, 1, 1, 1, 1], minimo = Array(7).fill(1);
  const { escala } = E.gerarEscala({ funcionarios, abertos, minimo, semanas: 1, inicio: INI });
  const e = { inicio: INI, semanas: 1, funcionarios, abertos, minimo, dados: escala };
  const sem = E.analisar(e, { horasDia: 12, ctx: {} });
  assert.ok(sem.foraDaLei.some(t => /12h por dia/.test(t)), 'sem as horas do setor, a recepção herda as 12h da unidade');
  const com = E.analisar(e, { horasDia: 12, ctx: {}, horasPessoa: [null, null, 8.4, 8.4], setorPessoa: ['Enfermagem', 'Enfermagem', 'Recepção Hospital', 'Recepção Hospital'] });
  assert.deepEqual(com.foraDaLei, [], 'com 8h24 no setor da recepção, nada fora da lei');
  const outro = E.analisar(e, { horasDia: 8, ctx: {}, horasPessoa: [null, null, 12, null], setorPessoa: [null, null, 'Recepção Hospital', null] });
  assert.ok(outro.foraDaLei.some(t => t.includes('(Recepção Hospital)')), 'o aviso diz qual setor passou');
});
