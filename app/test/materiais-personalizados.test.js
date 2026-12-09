// Plaquinhas e Kit RH personalizados: os documentos saem com os dados da CONTA LOGADA.
// A empresa de teste é fictícia (Cafeteria Aroma, Salvador) — nada aqui é da Soraya nem de
// nenhum cliente real: se trocar os dados da conta, os documentos trocam junto.
// canvas (plaquinhas) não rodam no Node; são testados no navegador depois do deploy.
const test = require('node:test');
const assert = require('node:assert');
const Ooxml = require('../public/ooxml.js');
const MP = require('../public/materiais-personalizados.js');

// lê um zip sem compressão (o que o app gera): devolve { nome: texto }
function unzip(bytes) {
  const b = Buffer.from(bytes), saida = {};
  let p = 0;
  while (b.readUInt32LE(p) === 0x04034b50) {
    const metodo = b.readUInt16LE(p + 8), crc = b.readUInt32LE(p + 14), tam = b.readUInt32LE(p + 18), ln = b.readUInt16LE(p + 26), le = b.readUInt16LE(p + 28);
    assert.equal(metodo, 0);
    const nome = b.toString('utf8', p + 30, p + 30 + ln), dados = b.subarray(p + 30 + ln + le, p + 30 + ln + le + tam);
    assert.equal(Ooxml.crc32(dados), crc, `crc de ${nome}`);
    saida[nome] = dados.toString('utf8');
    p += 30 + ln + le + tam;
  }
  assert.equal(b.readUInt32LE(b.length - 22), 0x06054b50, 'fim do zip');
  return saida;
}

// ---------- conta fictícia (não é a Soraya) ----------
const hoje = new Date(); hoje.setHours(12, 0, 0, 0);
const segunda = new Date(hoje); segunda.setDate(hoje.getDate() - ((hoje.getDay() + 6) % 7));
const inicioSemana = segunda.toISOString().slice(0, 10);
const empresaCfg = { nome: 'Cafeteria Aroma', razao_social: 'Café Aroma LTDA', cnpj: '12345678000190', endereco: 'Rua das Flores, 100 - Centro', cidade: 'Salvador', uf: 'BA', cep: '40000-000', telefone: '(71) 98888-1111', responsavel: 'Ana Paula Souza', responsavel_cargo: 'Sócia-gerente', segmento: 'café' };
const unidade = { id: 1, nome: 'Cafeteria Aroma - Centro', setor: 'alimentacao', abertos: [1, 1, 1, 1, 1, 1, 0], abre: '07:00', fecha: '18:00', horas_dia: 8 };
const funcs = [
  { id: 10, nome: 'Maria Silva', cargo: 'Barista', matricula: '001', admissao: '2025-03-10', entrada: '07:00', saida: '16:00', intervalo_min: 60, folga_fixa: [1, 3], folga_pref: [], dias_semana: 5, sexo: 'F' },
  { id: 11, nome: 'João Pereira', cargo: 'Atendente', matricula: '002', admissao: '2025-06-01', entrada: '08:00', saida: '17:00', intervalo_min: 60, folga_fixa: [], folga_pref: [0], dias_semana: 5, sexo: 'M' },
];
const linhas = [['T', 'F', 'T', 'F', 'T', 'T', 'X'], ['T', 'T', 'T', 'T', 'T', 'F', 'X']];
const semFuncs = funcs.map(f => ({ id: f.id, nome: f.nome, cargo: f.cargo, horario: `${f.entrada.slice(0, 5)}-${f.saida.slice(0, 5)}` }));

global.api = async url => {
  if (url === '/api/empresa') return empresaCfg;
  if (url === '/api/equipes') return [unidade];
  if (url === '/api/equipes/1/funcionarios') return funcs;
  if (url.startsWith('/api/equipes/1/semana')) return { escala: { funcionarios: semFuncs, abertos: unidade.abertos, minimo: [1], dados: { 0: linhas }, ajustes: [] }, semana: 0 };
  throw new Error('rota inesperada: ' + url);
};
global.conta = { empresa: 'Cafeteria Aroma' };
global.atual = unidade;

test('carregaDados: pega tudo da conta logada e junta o cadastro com a escala', async () => {
  const d = await MP.carregaDados();
  assert.equal(d.empresa.razao, 'Café Aroma LTDA');
  assert.equal(d.empresa.cnpj, '12345678000190');
  assert.equal(d.unidade.nome, 'Cafeteria Aroma - Centro');
  assert.equal(d.funcionarios.length, 2);
  assert.equal(d.funcionarios[0].matricula, '001');
  assert.equal(d.funcionarios[0].admissao, '2025-03-10');
  assert.deepEqual(d.funcionarios[0].folga_fixa, [1, 3]);
  assert.ok(d.semana && d.semana.linhas[0][1] === 'F', 'a folga de terça da Maria está na semana');
  // com cadastro completo, só sobram os itens que o app não guarda
  assert.deepEqual(d.faltando, [
    'CPF de cada funcionário — não há campo no app; complete no documento',
    'Salário mensal — não há campo no app; complete no documento',
    'Testemunhas (nome e CPF) — complete no documento',
  ]);
});

test('listaFaltando: aponta o que falta cadastrar (CNPJ ausente, por exemplo)', () => {
  const d = { empresa: { razao: 'Café Aroma LTDA', cnpj: '', semCnpj: false, endereco: '', cidade: '', responsavel: '', responsavelCargo: '' }, unidade: { abre: '', fecha: '' }, funcionarios: [{ matricula: '', admissao: '' }] };
  const f = MP.listaFaltando(d);
  assert.ok(f.some(x => x.startsWith('CNPJ')), 'falta o CNPJ');
  assert.ok(f.some(x => x.startsWith('Razão social')) === false, 'razão social presente não é listada');
  assert.ok(f.some(x => x.includes('sem matrícula')), 'funcionário sem matrícula');
  assert.ok(f.some(x => x.includes('sem data de admissão')), 'funcionário sem admissão');
});

test('termo aditivo: dados da conta dentro, CPF e salário marcados para preencher, nada da Soraya', async () => {
  const d = await MP.carregaDados();
  const doc = MP.docTermoAditivo(d, d.funcionarios[0]);
  const txt = JSON.stringify(doc);
  assert.match(txt, /Café Aroma LTDA/);
  assert.match(txt, /12\.345\.678\/0001-90/);
  assert.match(txt, /Maria Silva/);
  assert.match(txt, /Terça e Quinta/, 'folgas fixas da Maria');
  assert.match(txt, /\[PREENCHER: CPF\]/);
  assert.match(txt, /\[PREENCHER: salário mensal\]/);
  assert.match(txt, /42 horas/);
  assert.doesNotMatch(txt, /Soraya/);
  const docJoao = MP.docTermoAditivo(d, d.funcionarios[1]);
  assert.match(JSON.stringify(docJoao), /escala de revezamento/, 'João não tem folga fixa');
});

test('comunicado: fantasia da empresa e lista de ciência com os funcionários', async () => {
  const d = await MP.carregaDados();
  const txt = JSON.stringify(MP.docComunicado(d));
  assert.match(txt, /Cafeteria Aroma/);
  assert.match(txt, /2 folgas por semana/);
  assert.match(txt, /Maria Silva/);
  assert.match(txt, /João Pereira/);
  assert.match(txt, /LISTA DE CIÊNCIA/);
  assert.doesNotMatch(txt, /Soraya/);
});

test('banco de horas e aviso aos empregados: dados da conta e tabelas com todos', async () => {
  const d = await MP.carregaDados();
  const banco = JSON.stringify(MP.docBancoHoras(d, d.funcionarios[0]));
  assert.match(banco, /6 meses/);
  assert.match(banco, /EXTRATO MENSAL DO BANCO DE HORAS/);
  assert.match(banco, /Café Aroma LTDA/);
  const aviso = JSON.stringify(MP.docAvisoEmpregados(d));
  assert.match(aviso, /Maria Silva/);
  assert.match(aviso, /Barista/);
  assert.match(aviso, /João Pereira/);
  assert.match(aviso, /Atendente/);
  assert.doesNotMatch(aviso, /Soraya/);
});

test('docx do termo aditivo: zip válido, retrato, partes obrigatórias, texto da conta', async () => {
  const d = await MP.carregaDados();
  const z = unzip(Ooxml.zipBytes(Ooxml.arquivosDocxTexto(MP.docTermoAditivo(d, d.funcionarios[0]))));
  for (const p of ['[Content_Types].xml', '_rels/.rels', 'word/document.xml', 'word/_rels/document.xml.rels', 'word/footer1.xml']) assert.ok(z[p], p);
  const doc = z['word/document.xml'];
  assert.match(z['[Content_Types].xml'], /wordprocessingml\.document\.main\+xml/);
  assert.doesNotMatch(doc, /w:orient="landscape"/, 'o Kit RH é retrato A4, não paisagem');
  assert.match(doc, /Café Aroma LTDA/);
  assert.match(doc, /Maria Silva/);
  assert.match(doc, /\[PREENCHER: CPF\]/);
  assert.doesNotMatch(doc, /Soraya/);
});

test('folguistasDeHoje: quem folga hoje, dia de volta e quem cobre', () => {
  const dados = {
    empresa: { fantasia: 'Cafeteria Aroma', razao: 'Café Aroma LTDA' },
    unidade,
    semana: { inicio: '2026-12-14', funcionarios: semFuncs, abertos: unidade.abertos, linhas },
    hoje: '2026-12-15', // terça
  };
  const ps = MP.folguistasDeHoje(dados);
  assert.equal(ps.length, 1);
  assert.equal(ps[0].nome, 'Maria Silva');
  assert.equal(ps[0].volta, 'qua 16/12');
  assert.equal(ps[0].substituto, 'João Pereira');
  // segunda ninguém folga
  assert.deepEqual(MP.folguistasDeHoje({ ...dados, hoje: '2026-12-14' }), []);
});
