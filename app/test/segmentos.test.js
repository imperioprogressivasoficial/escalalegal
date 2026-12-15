// A escala se adapta ao segmento: função que não pode faltar (farmacêutico, caixa, cozinha...)
// e regra de domingo (comércio 3 semanas, demais 7).
const test = require('node:test');
const assert = require('node:assert');
const E = require('../public/scheduler.js');

const pular = !process.env.DATABASE_URL && 'defina DATABASE_URL para rodar';
process.env.WEBHOOK_TOKEN ||= 'tk-teste';
process.env.ADMIN_PASS ||= 'adm-teste';
process.env.SESSION_SECRET ||= 'segredo-teste';

test('todo segmento tem dados completos', () => {
  for (const [k, s] of Object.entries(E.SETORES)) {
    assert.ok(s.nome && s.local && s.abre && s.fecha, k);
    assert.equal(s.abertos.length, 7, k); assert.equal(s.minimo.length, 7, k);
    for (const c of s.criticas) { assert.equal(c.minimo.length, 7, k); assert.ok(s.funcoes.some(f => E.casaFuncao(f, c.chave)), `${k}: função ${c.nome} na lista`); }
  }
  assert.equal(E.domingoSemanasDe('farmacia'), 3); assert.equal(E.domingoSemanasDe('mercado'), 3);
  assert.equal(E.domingoSemanasDe('clinica'), 4); assert.equal(E.domingoSemanasDe('seguranca'), 4);
  assert.ok(E.casaFuncao('Farmacêutica', 'farmac')); assert.ok(!E.casaFuncao('Balconista', 'farmac'));
});

test('cada segmento gera escala que respeita a função obrigatória', () => {
  for (const [k, s] of Object.entries(E.SETORES)) {
    if (!s.criticas.length) continue;
    const c = s.criticas[0], precisaFunc = Math.ceil(c.minimo.reduce((a, m) => a + m, 0) / 5);
    const totalMin = s.minimo.reduce((a, m, d) => a + (s.abertos[d] ? m : 0), 0);
    const n = Math.max(Math.ceil(totalMin / 5) + 2, precisaFunc + 3);
    const fs = Array.from({ length: n }, (_, i) => ({ nome: 'P' + i, cargo: i < precisaFunc ? c.nome : s.funcoes.find(f => f !== c.nome) || 'Outro' }));
    const grupos = E.gruposDaUnidade(fs, s.criticas);
    const { escala } = E.gerarEscala({ funcionarios: fs, abertos: s.abertos, minimo: s.minimo, semanas: 6, grupos, domingoSemanas: E.domingoSemanasDe(k) });
    escala.forEach((sem, w) => {
      for (const f of sem) assert.equal(f.filter(x => x === 'F').length, 2, `${k} semana ${w}`);
      for (let d = 0; d < 7; d++) if (s.abertos[d]) assert.ok(grupos[0].membros.filter(i => sem[i][d] === 'T').length >= c.minimo[d], `${k}: ${c.nome} no dia ${d} semana ${w}`);
    });
    const a = E.analisar({ inicio: '2027-02-01', semanas: 6, funcionarios: fs, abertos: s.abertos, minimo: s.minimo, dados: escala },
      { horasDia: 8, criticas: s.criticas, domingoSemanas: E.domingoSemanasDe(k), abre: s.abre, fecha: s.fecha });
    assert.ok(a.itens.some(i => i.ok === true && i.titulo === `${c.nome} em todos os dias`), `${k}: ${a.itens.map(i => i.titulo).join(' | ')}`);
  }
});

test('análise avisa quando ninguém tem a função obrigatória', () => {
  const s = E.SETORES.farmacia, fs = ['A', 'B', 'C', 'D'].map(nome => ({ nome, cargo: 'Balconista' }));
  const { escala } = E.gerarEscala({ funcionarios: fs, abertos: s.abertos, minimo: s.minimo, semanas: 2 });
  const a = E.analisar({ inicio: '2027-02-01', semanas: 2, funcionarios: fs, abertos: s.abertos, minimo: s.minimo, dados: escala }, { criticas: s.criticas });
  assert.ok(a.itens.some(i => i.ok === false && /Ninguém com a função Farmacêutico/.test(i.titulo)));
});

test('farmácia pelo primeiro acesso: farmacêutico garantido todo dia', { skip: pular }, async t => {
  const { app, migrar, pool } = require('../server.js');
  await migrar();
  const srv = app.listen(0), base = `http://127.0.0.1:${srv.address().port}`;
  t.after(async () => { srv.close(); await pool.end(); });
  const email = `farm${Date.now()}@t.com`;
  const chama = async (url, o = {}) => { const r = await fetch(base + url, { method: o.method || 'GET', headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.6.0.' + (Math.random() * 250 | 0), ...(o.cookie && { cookie: o.cookie }) }, body: o.body && JSON.stringify(o.body) }); return { status: r.status, json: await r.json().catch(() => null), cookie: (r.headers.get('set-cookie') || '').split(';')[0] }; };
  await chama(`/api/webhook/pagamento?token=${process.env.WEBHOOK_TOKEN}`, { method: 'POST', body: { email } });
  const tk = /acesso=([\w-]+)/.exec((await pool.query('select texto from emails where para=$1', [email])).rows[0].texto)[1];
  const s = (await chama('/api/senha/definir', { method: 'POST', body: { token: tk, senha: 'senha123', empresa: 'Drogaria Teste' } })).cookie;
  const seg = E.SETORES.farmacia;
  const pessoas = [['Ana', 'Farmacêutico(a)'], ['Bia', 'Farmacêutico(a)'], ['Caio', 'Farmacêutico(a)'], ['Duda', 'Balconista'], ['Edu', 'Balconista'], ['Fábio', 'Caixa'], ['Gil', 'Caixa']].map(([nome, cargo]) => ({ nome, cargo }));
  const r = await chama('/api/onboarding', { method: 'POST', cookie: s, body: { empresa: { nome: 'Drogaria Teste', porte: 'me', uf: 'BA' },
    unidade: { nome: 'Drogaria Centro', setor: 'farmacia', abertos: seg.abertos, minimo: seg.minimo, abre: '07:00', fecha: '22:00', horas_dia: 8, criticas: seg.criticas }, pessoas, inicio: '2027-03-01', semanas: 4 } });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(r.json.equipe.abre, '07:00'); assert.equal(r.json.equipe.criticas[0].chave, 'farmac');
  const esc = r.json.escala, membros = esc.funcionarios.map((f, i) => /Farmac/.test(f.cargo) ? i : -1).filter(i => i >= 0);
  assert.equal(membros.length, 3);
  esc.dados.forEach((sem, s) => { for (let d = 0; d < 7; d++) if (!(esc.feriados || []).includes(E.somaDias(esc.inicio, s * 7 + d))) assert.ok(membros.filter(i => sem[i][d] === 'T').length >= 2, `dia ${d}`); });
  // unidade sem crítica informada pega a do segmento
  const r2 = await chama('/api/onboarding', { method: 'POST', cookie: s, body: { unidade: { nome: 'Drogaria Bairro', setor: 'farmacia' }, pessoas: [{ nome: 'Zé', cargo: 'Farmacêutico' }] } });
  assert.equal(r2.json.equipe.criticas[0].nome, 'Farmacêutico(a)');
  // quiz por números: a equipe vem contada por função ("Caixa 1", "Caixa 2"...), o cargo é a função
  const mer = E.SETORES.mercado, contas = [['Caixa', 3], ['Repositor(a)', 2], ['Açougue', 1], ['Entregador', 1]];
  const porFuncao = contas.flatMap(([f, n]) => Array.from({ length: n }, (_, i) => ({ nome: `${f.replace(/\(a\)/g, '')} ${i + 1}`, cargo: f,
    dias_semana: f === 'Açougue' ? 4 : 5, entrada: '07:00', saida: '16:00', intervalo_min: 60, folga_pref: f === 'Repositor(a)' ? [0, 1] : [], folga_fixa: [] })));
  const r3 = await chama('/api/onboarding', { method: 'POST', cookie: s, body: { unidade: { nome: 'Mercado', setor: 'mercado', abertos: mer.abertos, minimo: mer.minimo, abre: mer.abre, fecha: mer.fecha, horas_dia: 8,
      criticas: [{ ...mer.criticas[0], cargo: 'Caixa' }],
      funcoes: contas.map(([nome, n]) => ({ nome, n, dias: 5, entrada: '07:00', saida: '16:00', intervalo: 60, folga: { modo: 'rodizio', dias: [] }, minimo: nome === 'Caixa' ? 1 : 0 })) },
    pessoas: porFuncao, inicio: '2027-03-01', semanas: 4 } });
  assert.equal(r3.status, 200, JSON.stringify(r3.json));
  const fsMer = (await pool.query('select nome, cargo from funcionarios where equipe_id=$1 order by nome', [r3.json.equipe.id])).rows;
  assert.deepEqual(fsMer.map(f => f.nome).sort(), ['Açougue 1', 'Caixa 1', 'Caixa 2', 'Caixa 3', 'Entregador 1', 'Repositor 1', 'Repositor 2'].sort());
  assert.equal(fsMer.length, 7);
  assert.equal(r3.json.equipe.funcoes.length, 4); assert.equal(r3.json.equipe.criticas[0].cargo, 'Caixa');
  const acou = (await pool.query("select dias_semana, entrada, saida, intervalo_min from funcionarios where equipe_id=$1 and cargo='Açougue'", [r3.json.equipe.id])).rows[0];
  assert.deepEqual(acou, { dias_semana: 4, entrada: '07:00', saida: '16:00', intervalo_min: 60 });
  const iA = r3.json.escala.funcionarios.findIndex(f => f.cargo === 'Açougue');
  const e3 = r3.json.escala; e3.dados.forEach((sem, s) => assert.equal(sem[iA].filter((c, d) => c === 'F' && !(e3.feriados || []).includes(E.somaDias(e3.inicio, s * 7 + d))).length, 3, 'açougue trabalha 4 dias'));
  assert.ok(Array.isArray(r3.json.escala.ajustes)); assert.ok(fsMer.some(f => f.nome === 'Repositor 2' && f.cargo === 'Repositor(a)'));
  const caixas = r3.json.escala.funcionarios.map((f, i) => f.cargo === 'Caixa' ? i : -1).filter(i => i >= 0);
  assert.equal(caixas.length, 3);
  e3.dados.forEach((sem, s) => { for (let d = 0; d < 7; d++) if (!(e3.feriados || []).includes(E.somaDias(e3.inicio, s * 7 + d))) assert.ok(caixas.some(i => sem[i][d] === 'T'), `caixa no dia ${d}`); });
  await pool.query('delete from usuarios where email=$1', [email]);
});

test('função obrigatória sem mínimo não vira aviso', () => {
  const s = E.SETORES.farmacia, fs = ['A', 'B', 'C', 'D'].map(nome => ({ nome, cargo: 'Balconista' }));
  const { escala } = E.gerarEscala({ funcionarios: fs, abertos: s.abertos, minimo: s.minimo, semanas: 1 });
  const crit = s.criticas.map(c => ({ ...c, minimo: [0, 0, 0, 0, 0, 0, 0] }));
  const a = E.analisar({ inicio: '2027-02-01', semanas: 1, funcionarios: fs, abertos: s.abertos, minimo: s.minimo, dados: escala }, { criticas: crit });
  assert.ok(!a.itens.some(i => /Farmacêutico/.test(i.titulo)));
});

test('horas por dia como no relógio: 08:24, 8h24 e 8,24 são 8h24', () => {
  for (const v of ['08:24', '8:24', '8h24', '8,24', '8,4', '8.4']) assert.ok(Math.abs(E.horasRelogio(v) - 8.4) < 1e-9, v);
  assert.equal(E.horasRelogio('8'), 8); assert.equal(E.horasRelogio(8.4), 8.4);
  assert.ok(Number.isNaN(E.horasRelogio('8:75'))); assert.ok(Number.isNaN(E.horasRelogio('abc')));
});

test('"Funcionário(a)" nunca vira função obrigatória', () => {
  const s = E.SETORES.outro, fs = ['A', 'B', 'C'].map(nome => ({ nome, cargo: 'Esteticista' }));
  const { escala } = E.gerarEscala({ funcionarios: fs, abertos: s.abertos, minimo: s.minimo, semanas: 1 });
  const crit = [{ nome: 'Funcionário(a)', chave: 'funcionari', cargo: 'Funcionário(a)', minimo: [1, 1, 1, 1, 1, 1, 0] }];
  const a = E.analisar({ inicio: '2027-02-01', semanas: 1, funcionarios: fs, abertos: s.abertos, minimo: s.minimo, dados: escala }, { criticas: crit });
  assert.ok(!a.itens.some(i => /Funcionário/.test(i.titulo)));
  assert.equal(E.gruposDaUnidade(fs, crit).length, 0);
});
