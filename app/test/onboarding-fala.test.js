// Lote de 15/12/2026: Escalinha por áudio (normaliza a resposta do n8n), folgas separadas no motor e CNPJ de cada unidade.
const test = require('node:test');
const assert = require('node:assert');
const E = require('../public/scheduler.js');
const Cadastro = require('../public/cadastro.js');
const { normaliza, urlDe } = require('../escalinha.js');

test('escalinha: normaliza a resposta do n8n e descarta o que não serve', () => {
  const r = normaliza({
    abertos: [true, true, true, true, true, true, false], feriados: 'talvez', folgas_separadas: true, abre: '08:00', fecha: '25:99',
    funcoes: [
      { nome: 'Balconista', quantidade: 3, entrada: null, saida: null, pessoas: [{ nome: 'Ana', nao_trabalha: [0, 9, 0, 3, 4] }, { nome: 'Carla', nao_trabalha: [2], regime: 'xyz' }] },
      { nome: 'balconista', quantidade: 1, pessoas: [] },
      { nome: 'Enfermagem', pessoas: [{ nome: 'Bia', regime: '12x36' }] },
      { nome: '', quantidade: 2 },
    ],
    resumo: '  ok  ', duvidas: ['a', '', 'b'],
  }, E.CICLOS);
  assert.deepEqual(r.abertos, [1, 1, 1, 1, 1, 1, 0]);
  assert.equal(r.feriados, null);
  assert.equal(r.folgas_separadas, true);
  assert.equal(r.fecha, null);
  assert.equal(r.funcoes.length, 2, 'função repetida e sem nome saem');
  const b = r.funcoes[0];
  assert.equal(b.pessoas.length, 3, 'completa até a quantidade');
  assert.deepEqual(b.pessoas[0].nao_trabalha, [0, 3], 'no máximo 2 dias válidos');
  assert.equal(b.pessoas[1].regime, '', 'jornada fora da lista vira 5x2');
  assert.equal(r.funcoes[1].pessoas[0].regime, '12x36');
  assert.deepEqual(r.duvidas, ['a', 'b']);
  // aceita os formatos que o n8n pode devolver
  assert.equal(urlDe({}), null);
  assert.match(urlDe({ SUPORTE_N8N_URL: 'https://n8n.exemplo/webhook/suporte' }), /^https:\/\/n8n\.exemplo\/webhook\/escalinha-/);
  assert.equal(urlDe({ ESCALINHA_N8N_URL: 'https://x/y' }), 'https://x/y');
});

const seguidas = semana => semana.some((d, i) => i > 0 && d === 'F' && semana[i - 1] === 'F');

test('motor: folgas separadas nunca ficam em dias seguidos na semana', () => {
  const funcionarios = Array.from({ length: 6 }, (_, k) => ({ nome: 'P' + k }));
  const abertos = [1, 1, 1, 1, 1, 1, 1], minimo = [3, 3, 3, 3, 3, 3, 3];
  const sep = E.gerarEscala({ funcionarios, abertos, minimo, semanas: 4, inicio: '2027-01-04', folgasSeparadas: true }).escala;
  sep.forEach((sem, s) => sem.forEach((linha, i) => {
    assert.equal(linha.filter(x => x === 'F').length, 2, `semana ${s} P${i} com 2 folgas`);
    assert.ok(!seguidas(linha), `semana ${s} P${i}: ${linha.join('')}`);
  }));
  const juntas = E.gerarEscala({ funcionarios, abertos, minimo, semanas: 4, inicio: '2027-01-04' }).escala;
  assert.ok(juntas.flat().some(seguidas), 'sem a opção, o motor junta as folgas quando dá');
});

test('cadastro: CNPJ de cada unidade é opcional, mas se vier tem de ser válido', () => {
  assert.deepEqual(Cadastro.cnpjsUnidades(['11.222.333/0001-81', '', 'abc']), ['11222333000181', '', '']);
});

test('Escalinha: conversa só para quem foi liberado no /admin ou pela lista de e-mails', () => {
  const { liberadaPara, urlDo } = require('../escalinha.js');
  assert.equal(liberadaPara({ email: 'a@b.com', escalinha: false }, { ESCALINHA_TODOS: '0' }), false);
  assert.equal(liberadaPara({ email: 'a@b.com', escalinha: false }, {}), true);
  assert.equal(liberadaPara({ email: 'a@b.com', escalinha: true }, { ESCALINHA_TODOS: '0' }), true);
  assert.equal(liberadaPara({ email: 'Bruno@Gmail.com' }, { ESCALINHA_TODOS: '0', ESCALINHA_EMAILS: 'x@y.com, bruno@gmail.com' }), true);
  assert.equal(liberadaPara(null, { ESCALINHA_TODOS: '0', ESCALINHA_EMAILS: 'bruno@gmail.com' }), false);
  assert.equal(urlDo({ SUPORTE_N8N_URL: 'https://n8n.exemplo.com/webhook/suporte' }, 'chat'), 'https://n8n.exemplo.com/webhook/escalinha-chat-5x2-9e2c47d1b6');
  assert.equal(urlDo({}, 'audio'), null);
});

test('Escalinha: o conhecimento traz a lei, as telas do app e as regras do motor', () => {
  const { conhecimento } = require('../suporte/escalinha-conhecimento.js');
  const c = conhecimento();
  for (const t of ['16/12/2026', '42h', 'Lei 10.101', 'CLT art. 386', 'Ausências', 'Férias', 'Farmácia', '12x36', 'Recomeçar do zero', 'Nunca diga "vitalício"'])
    assert.ok(c.includes(t), 'falta: ' + t);
  assert.ok(!/\{\{[A-Z_]+\}\}/.test(c), 'sobrou marcador do site');
  assert.ok(c.length < 90000);
});
