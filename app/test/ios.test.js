// public/ios.js: a escala que o app do iPhone guarda para abrir sem internet sai no formato que o Swift lê (EscalaGuardada.swift).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const codigo = fs.readFileSync(path.join(__dirname, '..', 'public', 'ios.js'), 'utf8');

function abre(extra = {}) {
  const pedidos = [], w = { addEventListener() {}, APP_IOS: true, webkit: { messageHandlers: { suaEscala: { postMessage: async m => { pedidos.push(m); return m.acao === 'comprar' ? { id: m.id, transacao: '9', token: 'jws' } : m.acao === 'produtos' ? m.ids.map(id => ({ id, preco: 'R$ 97,90' })) : true; } } } }, ...extra };
  const ctx = vm.createContext({ window: w, document: { body: {}, head: {} }, MutationObserver: class { observe() {} }, setTimeout, localStorage: { getItem: () => null, setItem() {} },
    fetch: async () => ({ json: async () => ({ apple: { produtos: { mensal: 'p.m', anual: 'p.a' } } }) }), COD: { A: 'Atestado' }, nomeVisao: () => 'Loja Centro' });
  vm.runInContext(codigo, ctx); return { w, pedidos };
}

test('guarda a escala com semana, pessoa e dia, sem quem está oculto', async () => {
  const { w, pedidos } = abre();
  w.AppIOS.guardaSemana({ escala: { inicio: '2026-12-28', abertos: [1, 1, 1, 1, 1, 1, 0], funcionarios: [{ nome: 'Ana', horario: '08:00-16:48' }, { nome: 'Bia', oculto: true }, { nome: 'Caio' }],
    dados: [[['T', 'F', 'A', 'T', 'T', 'F', 'F'], [], ['F', 'T', 'T', 'T', 'T', 'T', 'F']], [['F', 'F', 'T', 'T', 'T', 'T', 'T'], [], ['T', 'T', 'T', 'T', 'F', 'F', 'T']]] } });
  await new Promise(r => setTimeout(r, 5));
  const s = JSON.parse(pedidos.find(p => p.acao === 'guardarEscala').json);
  assert.equal(s.unidade, 'Loja Centro'); assert.equal(typeof s.guardada_em, 'string');
  assert.deepEqual(s.semanas.map(x => x.inicio), ['2026-12-28', '2027-01-04']);
  assert.deepEqual(s.semanas[0].abertos, [true, true, true, true, true, true, false]);
  assert.deepEqual(s.semanas[0].pessoas, [{ nome: 'Ana', horario: '08:00-16:48', dias: ['Trabalha', 'Folga', 'Atestado', 'Trabalha', 'Trabalha', 'Folga', 'Fechado'] },
    { nome: 'Caio', horario: '', dias: ['Folga', 'Trabalha', 'Trabalha', 'Trabalha', 'Trabalha', 'Trabalha', 'Fechado'] }]);
});

test('a compra só é concluída na Apple depois que o servidor confirma', async () => {
  const a = abre(); assert.equal(await a.w.Play.preco('anual'), '');
  await a.w.Play.pronto(); assert.equal(await a.w.Play.preco('anual'), 'R$ 97,90');
  assert.deepEqual(await a.w.Play.comprar('anual', async t => ({ ok: true, t })), { ok: true, t: 'jws' });
  assert.ok(a.pedidos.some(p => p.acao === 'concluir' && p.transacao === '9'));
  const b = abre(); await assert.rejects(b.w.Play.comprar('anual', async () => { throw new Error('servidor fora'); }), /servidor fora/);
  assert.ok(!b.pedidos.some(p => p.acao === 'concluir'));
});

test('fora do iPhone, o arquivo não mexe em nada e a IA segue como está', async () => {
  const { w } = abre({ APP_IOS: false }); assert.equal(w.AppIOS, undefined); assert.equal(w.Play, undefined); assert.equal(await w.autorizaIA(), true);
});

test('no iPhone, o teste grátis mostra a escala sem pedir dado pessoal e a compra pela App Store não vai para a Meta', () => {
  const le = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  const teste = le('public/teste.js'), i = teste.indexOf('if (window.APP_IOS) return resultado(');
  assert.ok(i > 0 && i < teste.indexOf('      passo2(r);'), 'o desvio do iPhone vem antes do formulário');
  assert.match(le('server.js'), /if \(!\['manual', 'apple'\]\.includes\(origem\)\) site\.compraMeta\(/);
});
