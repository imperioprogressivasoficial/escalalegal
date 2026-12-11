const test = require('node:test');
const assert = require('node:assert');
const { limpaHtml, validar } = require('../blog/posts.js');

test('artigo automático: HTML limpo (sem script, atributos nem links perigosos)', () => {
  const h = limpaHtml('<p onclick="x()">oi</p><script>alert(1)</script><a href="javascript:alert(1)">a</a><a href="https://fora.com">b</a><img src="https://fora.com/x.png"><img src="/blog/foto/abc.webp" alt="ok"><iframe src="x"></iframe>');
  assert.ok(!/script|onclick|javascript|iframe|fora\.com\/x/.test(h), h);
  assert.match(h, /<p>oi<\/p>/);
  assert.match(h, /rel="noopener nofollow"/);
  assert.match(h, /<img src="\/blog\/foto\/abc\.webp" alt="ok"/);
});

test('artigo automático: validação de tamanho, slug e termos proibidos', () => {
  const corpo = '<h2>a</h2><h2>b</h2><h2>c</h2><p>' + 'palavra '.repeat(420) + '</p>';
  const base = { slug: 'artigo-de-teste', titulo: 'Um título com tamanho bom', resumo: 'r'.repeat(50), descricao: 'd'.repeat(60), corpo };
  assert.ok(validar(base).p);
  assert.ok(validar({ ...base, slug: 'Slug Ruim' }).erro);
  assert.ok(validar({ ...base, corpo: '<h2>a</h2><p>curto</p>' }).erro);
  assert.ok(validar({ ...base, corpo: corpo + '<p>acesso vital' + 'ício</p>' }).erro);
});
