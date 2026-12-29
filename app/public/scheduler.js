// Motor de escala 5x2 — roda no navegador e no servidor (Node).
// Regras: 5 dias trabalhados + 2 folgas por semana, cobertura mínima por dia,
// folgas preferencialmente consecutivas, rodízio de domingo (folga dominical
// pelo menos 1x a cada 3 semanas — regra do comércio).
(function (root) {
  const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

  // Segmentos: cada um já vem com dias, horário, mínimo por dia, funções, a função que não pode faltar
  // e a regra de domingo. comercio=true -> folga no domingo a cada 3 semanas (Lei 10.101/2000, art. 6º);
  // demais atividades -> a cada 4 semanas (Portaria MTE 2.041/2026).
  const SETORES = {
    mercado: { nome: 'Mercado / supermercado', local: 'mercado', comercio: true, abertos: [1,1,1,1,1,1,1], minimo: [4,4,4,4,5,6,4], abre: '07:00', fecha: '21:00',
      funcoes: ['Caixa', 'Repositor(a)', 'Açougue', 'Hortifrúti', 'Fiscal de caixa', 'Gerente'],
      criticas: [{ nome: 'Caixa', chave: 'caixa', minimo: [2,2,2,2,2,3,2], explica: 'Sem caixa não tem venda: a escala garante esse número de caixas todo dia aberto.' }],
      dicas: ['Sexta e sábado costumam pedir mais gente no caixa.', 'Açougue e padaria internos podem ser cadastrados como funções.'] },
    farmacia: { nome: 'Farmácia / drogaria', local: 'farmácia', comercio: true, abertos: [1,1,1,1,1,1,1], minimo: [3,3,3,3,3,3,2], abre: '07:00', fecha: '22:00',
      funcoes: ['Farmacêutico(a)', 'Balconista', 'Caixa', 'Gerente'],
      criticas: [{ nome: 'Farmacêutico(a)', chave: 'farmac', lei: true, minimo: [2,2,2,2,2,2,2], explica: 'A farmácia só pode funcionar com farmacêutico presente durante todo o horário (Lei 13.021/2014, art. 6º). Se abre mais de 9h por dia, são 2 farmacêuticos por dia, um em cada turno.' }],
      dicas: ['Marque quem é farmacêutico: a escala nunca deixa um dia sem.'] },
    varejo: { nome: 'Loja (roupas, calçados, shopping)', local: 'loja', comercio: true, abertos: [1,1,1,1,1,1,1], minimo: [2,2,2,2,3,4,3], abre: '10:00', fecha: '22:00',
      funcoes: ['Vendedor(a)', 'Caixa', 'Estoquista', 'Gerente'], criticas: [],
      dicas: ['Loja de shopping abre 12h: conte as pessoas dos dois turnos no mínimo de cada dia.'] },
    restaurante: { nome: 'Restaurante / lanchonete / bar', local: 'restaurante', comercio: true, abertos: [1,1,1,1,1,1,1], minimo: [3,3,3,4,5,5,5], abre: '11:00', fecha: '23:00',
      funcoes: ['Cozinha', 'Garçom/Garçonete', 'Caixa', 'Auxiliar de cozinha', 'Gerente'],
      criticas: [{ nome: 'Cozinha', chave: 'cozinh', minimo: [1,1,1,1,2,2,2], explica: 'Sem cozinheiro o restaurante não abre: a escala garante gente na cozinha todo dia.' }],
      dicas: ['Fim de semana é o pico: o mínimo já vem maior de sexta a domingo.'] },
    padaria: { nome: 'Padaria / confeitaria', local: 'padaria', comercio: true, abertos: [1,1,1,1,1,1,1], minimo: [3,3,3,3,3,4,4], abre: '06:00', fecha: '20:00',
      funcoes: ['Padeiro(a)', 'Confeiteiro(a)', 'Balconista', 'Caixa'],
      criticas: [{ nome: 'Padeiro(a)', chave: 'padeir', minimo: [1,1,1,1,1,1,1], explica: 'Sem padeiro não tem pão: a escala garante pelo menos um por dia.' }],
      dicas: ['Quem faz o pão de madrugada precisa de 11h de descanso até o próximo turno.'] },
    salao: { nome: 'Salão de beleza / barbearia / estética', local: 'salão', comercio: false, abertos: [1,1,1,1,1,1,0], minimo: [2,2,2,2,3,4,0], abre: '09:00', fecha: '19:00',
      funcoes: ['Cabeleireiro(a)', 'Manicure', 'Esteticista', 'Barbeiro', 'Recepção'], criticas: [],
      dicas: ['Sexta e sábado são os dias mais cheios.'] },
    clinica: { nome: 'Clínica / consultório / laboratório', local: 'clínica', comercio: false, abertos: [1,1,1,1,1,1,0], minimo: [2,2,2,2,2,1,0], abre: '07:00', fecha: '19:00',
      funcoes: ['Recepção', 'Técnico(a) de enfermagem', 'Auxiliar', 'Atendimento'],
      criticas: [{ nome: 'Recepção', chave: 'recep', minimo: [1,1,1,1,1,1,0], explica: 'Alguém precisa receber os pacientes todo dia que a clínica abre.' }],
      dicas: ['Quem faz 12x36: no cadastro da pessoa, escolha a jornada 12x36.'], aviso12x36: true },
    academia: { nome: 'Academia / estúdio', local: 'academia', comercio: false, abertos: [1,1,1,1,1,1,0], minimo: [3,3,3,3,3,2,0], abre: '06:00', fecha: '22:00',
      funcoes: ['Professor(a)/instrutor(a)', 'Recepção', 'Limpeza'],
      criticas: [{ nome: 'Professor(a)/instrutor(a)', chave: 'profess', minimo: [2,2,2,2,2,1,0], explica: 'Precisa de profissional de educação física acompanhando os alunos o dia todo.' }],
      dicas: ['Academia abre 16h por dia: conte os dois turnos no mínimo.'] },
    posto: { nome: 'Posto de combustível', local: 'posto', comercio: true, abertos: [1,1,1,1,1,1,1], minimo: [4,4,4,4,4,4,4], abre: '06:00', fecha: '22:00',
      funcoes: ['Frentista', 'Caixa', 'Loja de conveniência', 'Gerente'],
      criticas: [{ nome: 'Frentista', chave: 'frentist', minimo: [3,3,3,3,3,3,3], explica: 'A pista precisa de frentista o tempo todo que o posto está aberto.' }],
      dicas: ['Posto 24 horas precisa de 3 turnos de 8h, e quem trabalha de madrugada tem adicional noturno.'] },
    escritorio: { nome: 'Escritório / serviços', local: 'escritório', comercio: false, abertos: [1,1,1,1,1,0,0], minimo: [1,1,1,1,1,0,0], abre: '08:00', fecha: '18:00',
      funcoes: ['Administrativo', 'Atendimento', 'Financeiro', 'Gerente'], criticas: [],
      dicas: ['Escritório de segunda a sexta já folga sábado e domingo: a 5x2 vem pronta.'] },
    seguranca: { nome: 'Portaria / segurança / limpeza', local: 'posto de trabalho', comercio: false, abertos: [1,1,1,1,1,1,1], minimo: [2,2,2,2,2,2,2], abre: '07:00', fecha: '23:00',
      funcoes: ['Porteiro(a)', 'Vigilante', 'Auxiliar de limpeza', 'Supervisor(a)'], criticas: [],
      dicas: ['Quem faz 12x36: no cadastro da pessoa, escolha a jornada 12x36.'], aviso12x36: true },
    hospital: { nome: 'Hospital / UPA / clínica veterinária 24h', local: 'hospital', comercio: false, abertos: [1,1,1,1,1,1,1], minimo: [3,3,3,3,3,3,3], abre: '07:00', fecha: '19:00',
      funcoes: ['Enfermeiro(a)', 'Técnico(a) de enfermagem', 'Médico(a) / veterinário(a)', 'Recepção', 'Auxiliar', 'Limpeza'],
      criticas: [{ nome: 'Técnico(a) de enfermagem', chave: 'enferm', minimo: [1,1,1,1,1,1,1], explica: 'Paciente não fica sem cuidado: a escala garante gente da enfermagem todo dia.' }],
      regimes: { 'Enfermeiro(a)': '12x36', 'Técnico(a) de enfermagem': '12x36', 'Médico(a) / veterinário(a)': '12x36' },
      dicas: ['Enfermagem costuma fazer 12x36: o app já sugere e alterna os plantões para nenhum dia ficar descoberto.', 'Quem faz 5x2 e não deve trabalhar no feriado: desmarque "Trabalha nos feriados" no cadastro da pessoa.'], aviso12x36: true },
    hotel: { nome: 'Hotel / pousada / motel', local: 'hotel', comercio: false, abertos: [1,1,1,1,1,1,1], minimo: [3,3,3,3,4,4,3], abre: '07:00', fecha: '23:00',
      funcoes: ['Recepção', 'Camareiro(a)', 'Cozinha', 'Manutenção', 'Gerente'],
      criticas: [{ nome: 'Recepção', chave: 'recep', minimo: [1,1,1,1,1,1,1], explica: 'A recepção não pode ficar vazia: a escala garante alguém todo dia.' }],
      dicas: ['Recepção da noite costuma fazer 12x36: escolha a jornada no cadastro da pessoa.'], aviso12x36: true },
    industria: { nome: 'Indústria / fábrica', local: 'fábrica', comercio: false, abertos: [1,1,1,1,1,1,0], minimo: [4,4,4,4,4,2,0], abre: '06:00', fecha: '22:00',
      funcoes: ['Operador(a) de produção', 'Auxiliar de produção', 'Manutenção', 'Supervisor(a)'], criticas: [],
      dicas: ['Turno de revezamento: até 6h por dia, salvo acordo ou convenção coletiva (Constituição, art. 7º, XIV).', 'Quem faz 6x2, 4x2 ou 12x36: escolha a jornada no cadastro da pessoa.'] },
    escola: { nome: 'Escola / creche / curso', local: 'escola', comercio: false, abertos: [1,1,1,1,1,0,0], minimo: [3,3,3,3,3,0,0], abre: '07:00', fecha: '18:00',
      funcoes: ['Professor(a)', 'Auxiliar de sala', 'Secretaria', 'Limpeza', 'Cozinha'],
      criticas: [{ nome: 'Professor(a)', chave: 'profess', minimo: [1,1,1,1,1,0,0], explica: 'Turma não fica sem professor: a escala garante pelo menos um por dia.' }],
      dicas: ['Escola de segunda a sexta já folga sábado e domingo: a 5x2 vem pronta.'] },
    logistica: { nome: 'Transporte / logística / entregas', local: 'empresa', comercio: false, abertos: [1,1,1,1,1,1,0], minimo: [3,3,3,3,3,2,0], abre: '06:00', fecha: '20:00',
      funcoes: ['Motorista', 'Ajudante', 'Conferente', 'Entregador(a)', 'Supervisor(a)'], criticas: [],
      dicas: ['Motorista precisa de 11h de descanso entre um dia e outro (Lei 13.103/2015).'] },
    callcenter: { nome: 'Call center / telemarketing', local: 'central', comercio: false, abertos: [1,1,1,1,1,1,0], minimo: [4,4,4,4,4,2,0], abre: '08:00', fecha: '20:00',
      funcoes: ['Operador(a) de atendimento', 'Supervisor(a)', 'Monitor(a) de qualidade'], criticas: [],
      dicas: ['Teleatendimento: até 6h20 por dia e 36h por semana (NR-17, Anexo II).'] },
    outro: { nome: 'Outro tipo de negócio', local: 'local', comercio: true, abertos: [1,1,1,1,1,1,0], minimo: [2,2,2,2,2,2,0], abre: '08:00', fecha: '18:00',
      funcoes: [], criticas: [], dicas: [] },
  };
  const semAcento = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const casaFuncao = (cargo, chave) => !!chave && semAcento(cargo).includes(semAcento(chave));
  // quem conta para a função: com "cargo" (vem do primeiro acesso por função) o cargo tem que ser igual;
  // sem ele vale a chave (ex.: "farmac" casa com Farmacêutica)
  const daFuncao = (f, c) => c.turno ? !!f.turno && String(f.turno) === String(c.turno) : c.cargo ? semAcento(f.cargo).trim() === semAcento(c.cargo).trim() : casaFuncao(f.cargo, c.chave);
  // 8.4 -> "8h24", 42 -> "42h"
  const hm = h => { const m = Math.round((+h || 0) * 60); return `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`; };
  const domingoSemanasDe = setor => (SETORES[setor] || SETORES.outro).comercio ? 3 : 4;
  // mulher: folga no domingo pelo menos a cada 2 semanas, em qualquer atividade (CLT, art. 386)
  const domingoSemanasPessoa = (f, ds) => f?.sexo === 'F' ? Math.min(2, ds || 3) : (ds || 3);
  // horas que o local fica aberto por dia (ex.: '07:00' a '22:00' -> 15)
  function horasAberto(abre, fecha) {
    const m = t => { const [h, mi] = String(t || '').split(':').map(Number); return (h || 0) * 60 + (mi || 0); };
    if (!abre || !fecha) return null;
    let d = m(fecha) - m(abre); if (d <= 0) d += 24 * 60;
    return Math.round(d / 6) / 10;
  }

  // Ocorrências que tiram a pessoa do dia. Código de 1 letra guardado na célula da escala.
  const OCORRENCIAS = {
    ferias:      { cod: 'V', nome: 'Férias',      dia: true },
    atestado:    { cod: 'M', nome: 'Atestado',    dia: true },
    falta:       { cod: 'X', nome: 'Falta',       dia: true },
    afastamento: { cod: 'L', nome: 'Afastamento', dia: true },
    folga_extra: { cod: 'E', nome: 'Folga extra', dia: true },
    banco_horas: { cod: '',  nome: 'Banco de horas', dia: false },
  };
  // B = folga extra que desconta do banco de horas ("folga banco"): mesma ocorrência, sigla própria na escala
  const COD_NOME = { ...Object.fromEntries(Object.values(OCORRENCIAS).filter(o => o.cod).map(o => [o.cod, o.nome])), B: 'Folga banco' };

  // Feriados nacionais (lei 662/1949, 6.802/1980 e 14.759/2023) + Sexta-feira Santa
  function pascoa(ano) {
    const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(Date.UTC(ano, mes - 1, dia));
  }
  const iso = d => d.toISOString().slice(0, 10);
  function feriados(ano) {
    const sexta = pascoa(ano); sexta.setUTCDate(sexta.getUTCDate() - 2);
    return {
      [`${ano}-01-01`]: 'Confraternização Universal', [iso(sexta)]: 'Sexta-feira Santa', [`${ano}-04-21`]: 'Tiradentes',
      [`${ano}-05-01`]: 'Dia do Trabalho', [`${ano}-09-07`]: 'Independência', [`${ano}-10-12`]: 'Nossa Senhora Aparecida',
      [`${ano}-11-02`]: 'Finados', [`${ano}-11-15`]: 'Proclamação da República', [`${ano}-11-20`]: 'Consciência Negra',
      [`${ano}-12-25`]: 'Natal',
    };
  }
  // pontos facultativos nacionais (não são feriado por lei; muitas cidades e empresas fecham): a empresa pode virar feriado
  const facultCache = {};
  function facultativos(ano) {
    if (facultCache[ano]) return facultCache[ano];
    const p = pascoa(ano), d = n => { const x = new Date(p); x.setUTCDate(x.getUTCDate() + n); return iso(x); };
    return (facultCache[ano] = { [d(-48)]: 'Carnaval (segunda)', [d(-47)]: 'Carnaval (terça)', [d(60)]: 'Corpus Christi', [`${ano}-12-24`]: 'Véspera de Natal', [`${ano}-12-31`]: 'Véspera de Ano Novo' });
  }
  // outras datas do ano que não são feriado: pontos facultativos (Carnaval, Quarta de Cinzas até 14h, Corpus Christi)
  // e datas fortes do comércio (movimento maior: vale reforçar a escala). A loja abre normalmente.
  function outrasDatas(ano) {
    const p = pascoa(ano), d = n => { const x = new Date(p); x.setUTCDate(x.getUTCDate() + n); return iso(x); };
    const nDom = (mes, n) => { const x = new Date(Date.UTC(ano, mes - 1, 1)); x.setUTCDate(1 + (7 - x.getUTCDay()) % 7 + 7 * (n - 1)); return iso(x); };
    const bf = (() => { const x = new Date(Date.UTC(ano, 10, 1)); x.setUTCDate(1 + (4 - x.getUTCDay() + 7) % 7 + 21 + 1); return iso(x); })(); // dia seguinte à 4ª quinta de novembro
    return [
      { data: d(-48), nome: 'Carnaval (segunda)', tipo: 'facultativo' }, { data: d(-47), nome: 'Carnaval (terça)', tipo: 'facultativo' },
      { data: d(-46), nome: 'Quarta-feira de Cinzas', tipo: 'facultativo', obs: 'ponto facultativo até 14h' },
      { data: `${ano}-03-15`, nome: 'Dia do Consumidor', tipo: 'comercio' },
      { data: nDom(5, 2), nome: 'Dia das Mães', tipo: 'comercio' }, { data: d(60), nome: 'Corpus Christi', tipo: 'facultativo' },
      { data: `${ano}-06-12`, nome: 'Dia dos Namorados', tipo: 'comercio' }, { data: nDom(8, 2), nome: 'Dia dos Pais', tipo: 'comercio' },
      { data: bf, nome: 'Black Friday', tipo: 'comercio' },
      { data: `${ano}-12-24`, nome: 'Véspera de Natal', tipo: 'comercio' }, { data: `${ano}-12-31`, nome: 'Véspera de Ano Novo', tipo: 'comercio' },
    ].sort((a, b) => a.data < b.data ? -1 : 1);
  }
  // Feriados estaduais (data magna / leis estaduais). Feriados municipais a empresa informa.
  const ESTADUAIS = {
    AC: { '06-15': 'Aniversário do Acre' }, AL: { '09-16': 'Emancipação de Alagoas' }, AP: { '09-13': 'Criação do Amapá' },
    AM: { '09-05': 'Elevação do Amazonas' }, BA: { '07-02': 'Independência da Bahia' }, CE: { '03-25': 'Data Magna do Ceará' },
    MA: { '07-28': 'Adesão do Maranhão' }, MS: { '10-11': 'Criação do Mato Grosso do Sul' }, PA: { '08-15': 'Adesão do Pará' },
    PB: { '08-05': 'Fundação da Paraíba' }, PE: { '03-06': 'Data Magna de Pernambuco' }, PI: { '10-19': 'Dia do Piauí' },
    PR: { '12-19': 'Emancipação do Paraná' }, RJ: { '04-23': 'São Jorge' }, RN: { '10-03': 'Mártires de Cunhaú e Uruaçu' },
    RO: { '01-04': 'Criação de Rondônia' }, RR: { '10-05': 'Criação de Roraima' }, RS: { '09-20': 'Revolução Farroupilha' },
    SE: { '07-08': 'Emancipação de Sergipe' }, SP: { '07-09': 'Revolução Constitucionalista' }, TO: { '10-05': 'Criação do Tocantins' },
  };
  const UFS = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];
  const cacheFer = {};
  // ctx (opcional): { uf: 'BA', locais: ['06-24', '12-08'], config } -> soma feriados do estado e da cidade.
  // config = feriados da unidade: { abre: [datas em que a unidade abre], removidos: [datas tratadas como dia normal], extras: [{ data, nome }] }
  function feriado(dataIso, ctx) {
    const cfg = ctx?.config;
    if (cfg) {
      if ((cfg.removidos || []).includes(dataIso)) return null;
      const ex = (cfg.extras || []).find(x => x?.data === dataIso);
      if (ex) return ex.nome || 'Feriado';
    }
    const nac = (cacheFer[dataIso.slice(0, 4)] ||= feriados(+dataIso.slice(0, 4)))[dataIso];
    if (nac) return nac;
    const md = dataIso.slice(5);
    if (ctx?.uf && ESTADUAIS[ctx.uf]?.[md]) return ESTADUAIS[ctx.uf][md];
    if (ctx?.locais?.includes(md)) return 'Feriado municipal';
    return null;
  }
  // ícone de cada feriado (aparece no Início, na agenda, no calendário de feriados e no aviso)
  const ICONE_FER = [[/natal/i, '🎅'], [/confraterniza|ano novo/i, '🎆'], [/carnaval/i, '🎭'], [/sexta-feira santa|paix/i, '✝️'], [/tiradentes/i, '📜'],
    [/trabalho/i, '🛠️'], [/aparecida/i, '🙏'], [/finados/i, '🕯️'], [/proclama/i, '🏛️'], [/consci/i, '✊🏾'], [/corpus/i, '⛪'], [/s[ãa]o jo[ãa]o/i, '🌽'],
    [/s[ãa]o jorge/i, '🐉'], [/independ/i, '🇧🇷'], [/municipal|cidade|padroeir/i, '📍']];
  const iconeFeriado = nome => (ICONE_FER.find(([r]) => r.test(nome || '')) || [0, '🚩'])[1];
  // a unidade abre neste feriado? Padrão: abre se a unidade abre no domingo (config.padraoAbre); abre/fecha guardam a escolha de cada data
  const feriadoAberto = (dataIso, ctx) => { const c = ctx?.config || {};
    if ((c.fecha || []).includes(dataIso)) return false;
    if ((c.abre || []).includes(dataIso)) return true;
    return !!c.padraoAbre; };
  // config da unidade com o padrão do feriado: o que a unidade escolheu (padrao 'abre' | 'fecha'), senão abre no domingo = abre no feriado
  const configFeriados = (fc, abertos) => ({ ...(fc || {}), padraoAbre: fc?.padrao === 'abre' ? true : fc?.padrao === 'fecha' ? false : !!(abertos && abertos[6]) });
  const feriadoFechado = (dataIso, ctx) => !!feriado(dataIso, ctx) && !feriadoAberto(dataIso, ctx);
  // feriados entre duas datas, com o tipo e a escolha da unidade (inclui os removidos, para poder voltar atrás)
  function feriadosEntre(de, ate, ctx) {
    const cfg = ctx?.config || {}, base = ctx ? { uf: ctx.uf, locais: ctx.locais } : null, out = [];
    for (let d = de; d <= ate; d = somaDias(d, 1)) {
      const ex = (cfg.extras || []).find(x => x?.data === d);
      const nome = ex ? (ex.nome || 'Feriado') : feriado(d, base);
      if (!nome) { const fa = facultativos(+d.slice(0, 4))[d]; if (fa) out.push({ data: d, nome: fa, tipo: 'facultativo', abre: true, removido: false }); continue; }
      const md = d.slice(5), nac = (cacheFer[d.slice(0, 4)] ||= feriados(+d.slice(0, 4)))[d];
      const tipo = ex ? 'extra' : nac ? 'nacional' : base?.uf && ESTADUAIS[base.uf]?.[md] ? 'estadual' : 'municipal';
      out.push({ data: d, nome, tipo, abre: feriadoAberto(d, { config: cfg }), removido: !ex && (cfg.removidos || []).includes(d) });
    }
    return out;
  }
  // dias (contados de 0 a partir do início) em que é feriado e a unidade abre
  function diasFeriadoAberto(inicio, semanas, ctx, abertos) {
    const out = [];
    for (let i = 0; i < semanas * 7; i++) { const d = somaDias(inicio, i); if ((!abertos || abertos[i % 7]) && feriado(d, ctx) && feriadoAberto(d, ctx)) out.push(i); }
    return out;
  }
  // dias (contados de 0 a partir do início) em que a unidade fecha por feriado
  function diasFeriadoFechado(inicio, semanas, ctx, abertos) {
    const out = [];
    for (let i = 0; i < semanas * 7; i++) if ((!abertos || abertos[i % 7]) && feriadoFechado(somaDias(inicio, i), ctx)) out.push(i);
    return out;
  }
  // Limite de horas por semana (EC 141/2026): 44h até 15/12/2026, 42h de 16/12/2026 a 15/12/2027, 40h a partir de 16/12/2027.
  // a escala 5x2 começa com a nova lei (EC 141/2026): antes disso, 6x1 (1 folga por semana)
  const INICIO_5X2 = '2026-12-16';
  function limiteSemanal(dataIso) { return dataIso < '2026-12-16' ? 44 : dataIso < '2027-12-16' ? 42 : 40; }
  // data (AAAA-MM-DD) + n dias
  const diasEntreIso = (de, ate) => Math.round((Date.parse(ate + 'T12:00:00Z') - Date.parse(de + 'T12:00:00Z')) / 864e5);
  function somaDias(dataIso, n) { const d = new Date(dataIso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return iso(d); }

  // funcionarios: [{nome, fixo?: [idxDia,...] folga fixa (o dono decidiu), pref?: [idxDia,...] dias de folga preferidos,
  //   dias?: dias de trabalho por semana (até 5: a nova lei garante 2 folgas)}]
  // A regra do domingo vem antes de tudo: se a folga fixa ou a preferida impediria a folga no domingo, o domingo entra
  // no lugar de um desses dias naquela semana (fica registrado em "ajustes").
  // abertos: [7] 1/0 ; minimo: [7] pessoas por dia ; semanas: n
  // ausencias (opcional): ausencias[s][f][d] = código da ocorrência (férias, atestado...) ou null
  // grupos (opcional): [{ nome, membros: [índices], minimo: [7] }] -> função que não pode faltar no dia
  // domingoSemanas: folga no domingo pelo menos 1 vez a cada N semanas (3 comércio, 4 demais).
  //   Mulheres (sexo 'F'): a cada 2 semanas, qualquer que seja a atividade (CLT, art. 386).
  // feriadosFechados (opcional): dias (0 = segunda da 1ª semana) em que a unidade fecha por feriado. Todos folgam,
  //   e o feriado não conta como uma das 2 folgas da semana.
  // anteriores (opcional): [{ domingos, seguidos }] por funcionário, vindos da escala de antes: domingos seguidos trabalhados e
  //   dias seguidos de trabalho até o domingo anterior. Sem isso, cada bloco de semanas recomeça o rodízio do zero.
  // 12x36 (CLT, art. 59-A): quem tem regime '12x36' trabalha um dia sim, um dia não, contado do primeiro plantão
  //   (plantao, data ISO; precisa de `inicio`, a segunda da 1ª semana). Não entra no rodízio de folgas nem no do domingo
  //   (o art. 59-A já compensa repouso e feriado), mas conta na cobertura do dia.
  // Fim de semana revezado (fds 0|1): toda semana a pessoa folga em um dia do fim de semana e trabalha no outro,
  //   alternando sábado e domingo. fds 0 = folga no sábado nas semanas pares (contadas de 01/01/2024), 1 = no domingo.
  //   Domingo de folga a cada 2 semanas já cumpre a lei (inclusive o art. 386 da CLT). Precisa de `inicio`.
  // Jornadas em ciclo (contadas do dia de um plantão/primeiro dia de trabalho): trabalha `trab` dias a cada `ciclo`.
  // Ficam fora do rodízio de folgas e do domingo e contam na cobertura do dia.
  const CICLOS = {
    '12x36': { ciclo: 2, trab: 1, nome: '12x36 (plantão: um dia sim, um dia não)', curto: '12x36', horasDia: 12 },
    '12x60': { ciclo: 3, trab: 1, nome: '12x60 (plantão de 12h, 2 dias e meio de descanso)', curto: '12x60', horasDia: 12 },
    '24x48': { ciclo: 3, trab: 1, nome: '24x48 (24h de plantão, 2 dias de folga)', curto: '24x48', horasDia: 24 },
    '24x72': { ciclo: 4, trab: 1, nome: '24x72 (24h de plantão, 3 dias de folga)', curto: '24x72', horasDia: 24 },
    '24x96': { ciclo: 5, trab: 1, nome: '24x96 (24h de plantão, 4 dias de folga)', curto: '24x96', horasDia: 24 },
    '2x2': { ciclo: 4, trab: 2, nome: '2x2 (2 dias de 12h, 2 de folga)', curto: '2x2', horasDia: 12 },
    '3x3': { ciclo: 6, trab: 3, nome: '3x3 (3 dias de 12h, 3 de folga)', curto: '3x3', horasDia: 12 },
    '4x2': { ciclo: 6, trab: 4, nome: '4x2 (4 dias de trabalho, 2 de folga)', curto: '4x2' },
    '6x2': { ciclo: 8, trab: 6, nome: '6x2 (6 dias de trabalho, 2 de folga)', curto: '6x2' },
    '5x1': { ciclo: 6, trab: 5, nome: '5x1 (5 dias de trabalho, 1 de folga)', curto: '5x1' },
  };
  // plantão: um dia de serviço por ciclo (12x36, 24x48...); os outros são dias corridos de trabalho (4x2, 6x2, 2x2...)
  const ehPlantao = r => CICLOS[r]?.trab === 1;
  // horas por semana, na média do ciclo (h = horas por dia de trabalho)
  const mediaSemanal = (r, h) => { const c = CICLOS[r]; return c ? Math.round(c.trab / c.ciclo * 7 * (c.horasDia || h) * 10) / 10 : null; };
  const ehCiclo = r => !!CICLOS[r];
  function gerarEscala({ funcionarios, abertos, minimo, semanas = 4, ausencias, grupos = [], domingoSemanas = 3, feriadosFechados = [], feriadosAbertos = [], anteriores, inicio, aPartirDe, semRodizio, folgasSeparadas }) {
    const n = funcionarios.length;
    // só fim de semana e feriado (soFds): trabalha sábado, domingo e feriado em que a unidade abre; como o plantão, fica fora do rodízio
    const sf = funcionarios.map(f => !ehCiclo(f.regime) && !!f.soFds);
    const plantao = funcionarios.map((f, i) => ehCiclo(f.regime) ? (/^\d{4}-\d{2}-\d{2}$/.test(f.plantao || '') && inicio ? diasEntreIso(f.plantao, inicio) : 0) : sf[i] ? 0 : null);
    const e12 = f => plantao[f] !== null;
    const cic = funcionarios.map(f => CICLOS[f.regime] || null);
    const deServico = (f, s, d) => sf[f] ? (d >= 5 || abertoFer.has(s * 7 + d)) : (((plantao[f] + s * 7 + d) % cic[f].ciclo) + cic[f].ciclo) % cic[f].ciclo < cic[f].trab;
    const semAbs = inicio ? Math.floor(diasEntreIso('2024-01-01', inicio) / 7) : 0;
    // fora: dias em que o setor da pessoa não abre (ex.: laboratório de segunda a sábado). Ela folga ali, e isso conta como folga.
    const foraDe = f => (funcionarios[f].fora || []).filter(d => d >= 0 && d < 7 && abertos[d]);
    const fdsDe = f => (inicio && abertos[5] && abertos[6] && !e12(f) && !foraDe(f).some(d => d >= 5) && (funcionarios[f].fds === 0 || funcionarios[f].fds === 1)) ? funcionarios[f].fds : null;
    // dia do fim de semana em que f folga na semana s (5 sábado, 6 domingo), ou null
    // folga que reveza com a fixa: semana sim, semana não a pessoa folga nos outros dias (ex.: Qui+Sex / Sáb+Dom)
    const fixoDe = (f, s) => { const a = funcionarios[f].fixoAlt; return a && Array.isArray(a.dias) && a.dias.length && (((semAbs + s + (+a.par || 0)) % 2) + 2) % 2 === 1 ? a.dias : (funcionarios[f].fixo || []); };
    const folgaFds = (f, s) => fdsDe(f) === null ? null : (((semAbs + s + fdsDe(f)) % 2) + 2) % 2 === 0 ? 5 : 6;
    const alertas = [], ajustes = [];
    const escala = [];
    // aPartirDe: dia em que a 5x2 passa a valer (a nova lei, 16/12/2026). Semana inteira antes disso é 6x1 (1 folga);
    // a semana em que a lei começa já é 5x2.
    const pre = aPartirDe && inicio ? Math.max(0, diasEntreIso(inicio, aPartirDe)) : 0;
    const seisPorUm = s => (s + 1) * 7 <= pre;
    const fechadoFer = new Set(feriadosFechados), abertoFer = new Set(feriadosAbertos);
    const folgasDe = f => e12(f) ? 0 : Math.max(funcionarios[f].confianca || funcionarios[f].prestador ? 1 : 2, Math.min(7, 7 - (Math.round(+funcionarios[f].dias) || 5))); // escala[s][f] = array 7 de 'T' | 'F'
    const dsDe = f => domingoSemanasPessoa(funcionarios[f], domingoSemanas);
    // rodízio do domingo: continua de onde a escala anterior parou; sem histórico (ou com todos iguais), escalona
    const hist = funcionarios.map((_, i) => Number.isInteger(anteriores?.[i]?.domingos) ? Math.max(0, anteriores[i].domingos) : null);
    const comHist = hist.filter(x => x !== null), usaHist = comHist.length > 0 && (n === 1 || new Set(comHist).size > 1);
    // semRodizio: o histórico vale como veio, mesmo todo igual (semanas montadas para trás, antes da nova lei)
    const domingosTrabalhados = funcionarios.map((_, i) => semRodizio ? hist[i] || 0 : usaHist && hist[i] !== null ? hist[i] : i % dsDe(i));
    // dias seguidos de trabalho no fim da semana anterior: ninguém passa de 6 dias sem descanso (Portaria MTE 2.041/2026; TST, OJ 410 da SDI-1)
    const seguidos = funcionarios.map((_, i) => Math.max(0, Math.min(6, Math.round(+anteriores?.[i]?.seguidos) || 0)));
    const gruposDe = funcionarios.map((_, f) => grupos.map((g, gi) => g.membros.includes(f) ? gi : -1).filter(gi => gi >= 0));

    for (let s = 0; s < semanas; s++) {
      const semana = funcionarios.map((_, f) => Array.from({ length: 7 }, (_, d) => ausencias?.[s]?.[f]?.[d] || (e12(f) && !deServico(f, s, d) ? 'F' : 'T')));
      const presentes = Array.from({ length: 7 }, (_, d) => semana.filter(x => x[d] === 'T').length);
      const presG = grupos.map(g => Array.from({ length: 7 }, (_, d) => g.membros.filter(f => semana[f][d] === 'T').length));
      const folgaEm = (f, d) => { semana[f][d] = 'F'; presentes[d]--; gruposDe[f].forEach(gi => presG[gi][d]--); };
      // sobra no dia d se f folgar: o menor entre a sobra do dia e a sobra de cada função de f
      const sobra = (f, d) => Math.min(presentes[d] - 1 - minimo[d], ...gruposDe[f].map(gi => presG[gi][d] - 1 - (grupos[gi].minimo[d] || 0)));
      // feriado com a unidade fechada: todo mundo folga (fora a folga da semana)
      const fer = [];
      for (let d = 0; d < 7; d++) if (abertos[d] && fechadoFer.has(s * 7 + d)) {
        fer.push(d);
        for (let f = 0; f < n; f++) if (semana[f][d] === 'T') folgaEm(f, d);
      }
      // feriado com a unidade aberta: quem está marcado "não trabalha nos feriados" folga nele (fora as folgas da semana)
      for (let d = 0; d < 7; d++) if (abertos[d] && abertoFer.has(s * 7 + d))
        for (let f = 0; f < n; f++) if (funcionarios[f].semFeriado && !sf[f] && semana[f][d] === 'T') folgaEm(f, d);

      // dias fechados: todos folgam (conta como folga)
      const fechados = [];
      for (let d = 0; d < 7; d++) if (!abertos[d]) fechados.push(d);
      // quem está ausente parte da semana tem menos dias para folgar (férias na semana toda = sem folga)
      const folgasRestantes = semana.map((x, f) => Math.min(seisPorUm(s) && !e12(f) ? 1 : folgasDe(f), x.filter(c => c === 'T').length));
      fechados.forEach(d => {
        for (let f = 0; f < n; f++) if (folgasRestantes[f] > 0 && semana[f][d] === 'T') { folgaEm(f, d); folgasRestantes[f]--; }
        for (let f = 0; f < n; f++) if (e12(f) && semana[f][d] === 'T') semana[f][d] = 'F'; // unidade fechada: não tem plantão
        presentes[d] = 0;
      });
      // setor fechado no dia: a pessoa folga (conta como folga; passou de 2, é folga extra)
      for (let f = 0; f < n; f++) foraDe(f).forEach(d => {
        if (semana[f][d] !== 'T') return;
        if (e12(f)) { semana[f][d] = 'F'; presentes[d]--; gruposDe[f].forEach(gi => presG[gi][d]--); return; }
        folgaEm(f, d); if (folgasRestantes[f] > 0) folgasRestantes[f]--;
      });
      // se fecha mais de 2 dias, o resto já é folga extra
      if (fechados.length > 2) for (let f = 0; f < n; f++) fechados.forEach(d => { if (semana[f][d] === 'T') semana[f][d] = 'F'; });

      // ordem: quem trabalhou mais domingos escolhe primeiro (rodízio)
      const ordem = [...Array(n).keys()].sort((a, b) =>
        domingosTrabalhados[b] - domingosTrabalhados[a] || ((a + s) % n) - ((b + s) % n));

      for (const f of ordem) {
        let falta = folgasRestantes[f];
        if (falta <= 0) continue;
        // fim de semana revezado: a folga do sábado ou do domingo já está decidida; o outro dia é de trabalho
        const fds = folgaFds(f, s), trava = fds === null ? null : 11 - fds;
        if (fds !== null && semana[f][fds] === 'T') { folgaEm(f, fds); falta--; }
        if (falta <= 0) continue;
        const precisaDomingo = fds === null && abertos[6] && domingosTrabalhados[f] >= dsDe(f) - 1 && semana[f][6] === 'T';
        let fixos = fixoDe(f, s).filter(d => abertos[d] && semana[f][d] === 'T' && (fds === null || d < 5));
        // a lei do domingo passa na frente da folga fixa
        if (precisaDomingo && !fixos.includes(6) && fixos.length >= falta) {
          folgaEm(f, 6); falta--;
          const sai = fixos.slice(falta);
          fixos = fixos.slice(0, falta);
          ajustes.push({ semana: s, funcionario: f, nome: funcionarios[f].nome, dia: 6, no_lugar_de: sai,
            texto: `Semana ${s + 1}: ${funcionarios[f].nome} folga no domingo (lei) no lugar de ${sai.map(d => DIAS[d]).join(' e ')}.` });
        }
        // cabe menos folga que dias fixos (semana 6x1, ausência): o domingo fixo vem primeiro (repouso preferencialmente no domingo)
        if (fixos.length > falta && fixos.includes(6)) fixos = [6, ...fixos.filter(d => d !== 6)];
        fixos.slice(0, falta).forEach(d => { folgaEm(f, d); falta--; });
        if (falta <= 0) continue;
        const pref = (funcionarios[f].pref || []).filter(d => abertos[d]);
        // avalia pares consecutivos primeiro, depois dias soltos
        const candidatos = [];
        for (let d = 0; d < 7; d++) {
          if (!abertos[d] || semana[f][d] !== 'T' || d === trava) continue;
          const folga = sobra(f, d);
          candidatos.push({ dias: [d], folga });
          const d2 = (d + 1) % 7;
          // folgas separadas (escolha da empresa): não oferece o par de dias seguidos
          if (!folgasSeparadas && falta >= 2 && d2 !== 0 && d2 !== trava && abertos[d2] && semana[f][d2] === 'T') {
            candidatos.push({ dias: [d, d2], folga: Math.min(folga, sobra(f, d2)) + 0.5 });
          }
        }
        const pontua = c => c.folga + (precisaDomingo && c.dias.includes(6) && c.folga >= 0 ? 100 : 0) + (c.dias.length === falta ? 0.3 : 0)
          + (c.folga >= 0 ? c.dias.filter(d => pref.includes(d)).length * 5 : 0) - (pref.length && c.dias.some(d => d !== 6 && !pref.includes(d)) ? 1 : 0);
        const antes = semana[f].slice();
        candidatos.sort((a, b) => pontua(b) - pontua(a));
        // vem de vários dias seguidos: a primeira folga cai cedo o bastante para a sequência não passar de 6 dias
        const ate = 6 - seguidos[f];
        if (seguidos[f] > 0 && ate < 6 && !semana[f].slice(0, ate + 1).some(c => c !== 'T')) {
          const guardaDomingo = precisaDomingo && semana[f][6] === 'T';
          const cedo = candidatos.find(c => c.dias.some(d => d <= ate) && c.dias.length <= falta && c.folga >= 0
            && !(guardaDomingo && !c.dias.includes(6) && falta - c.dias.length < 1));
          if (cedo) cedo.dias.forEach(d => { folgaEm(f, d); falta--; });
        }
        // folgas separadas: primeiro tenta dias que não encostam em outra folga da pessoa; se não der, aceita encostado
        const encosta = d => (d > 0 && semana[f][d - 1] === 'F') || (d < 6 && semana[f][d + 1] === 'F');
        for (const passo of folgasSeparadas ? [0, 1] : [1]) for (const c of candidatos) {
          if (falta <= 0) break;
          if (c.dias.length > falta) continue;
          if (c.dias.some(d => semana[f][d] !== 'T')) continue;
          if (!passo && c.dias.some(encosta)) continue;
          c.dias.forEach(d => { folgaEm(f, d); falta--; });
        }
        if (precisaDomingo && pref.length && !pref.includes(6) && semana[f][6] === 'F') {
          const sai = pref.filter(d => antes[d] === 'T' && semana[f][d] === 'T');
          if (sai.length) ajustes.push({ semana: s, funcionario: f, nome: funcionarios[f].nome, dia: 6, no_lugar_de: sai,
            texto: `Semana ${s + 1}: ${funcionarios[f].nome} folga no domingo (lei) no lugar de ${sai.map(d => DIAS[d]).join(' e ')}.` });
        }
      }

      // folga fixa não atendida: registra em ajustes, sem mudar a grade.
      // Um dia fixo só chega aqui como 'T' se foi filtrado (dia fechado/ausência)
      // ou cortado pela cota de folgas — nos dois casos a pessoa trabalha no dia
      // da folga fixa e isso não pode sumir em silêncio.
      for (let f = 0; f < n; f++) {
        if (e12(f)) continue;
        for (const d of [...new Set(fixoDe(f, s))]) {
          if (!abertos[d] || semana[f][d] !== 'T' || (fdsDe(f) !== null && d >= 5)) continue;
          if (ajustes.some(a => a.semana === s && a.funcionario === f && (a.no_lugar_de || []).includes(d))) continue;
          ajustes.push({ semana: s, funcionario: f, nome: funcionarios[f].nome, dia: d,
            texto: `Semana ${s + 1}: ${funcionarios[f].nome} trabalha em ${DIAS[d]}, dia da folga fixa, porque não coube outra folga nesta semana.` });
        }
      }

      for (let f = 0; f < n; f++) {
        if (e12(f)) { seguidos[f] = 0; domingosTrabalhados[f] = 0; continue; }
        let c = seguidos[f], pior = c;
        for (let d = 0; d < 7; d++) { if (semana[f][d] === 'T') { c++; pior = Math.max(pior, c); } else c = 0; }
        seguidos[f] = c;
        if (pior > 6) alertas.push(`Semana ${s + 1}: ${funcionarios[f].nome} trabalha ${pior} dias seguidos sem folga.`);
        if (abertos[6] && semana[f][6] === 'T') domingosTrabalhados[f]++; else domingosTrabalhados[f] = 0;
        if (domingosTrabalhados[f] >= dsDe(f)) alertas.push(`Semana ${s + 1}: ${funcionarios[f].nome} chega a ${dsDe(f)} domingos seguidos sem folga.`);
      }
      for (let d = 0; d < 7; d++) if (abertos[d] && !fer.includes(d) && presentes[d] < minimo[d])
        alertas.push(`Semana ${s + 1}, ${DIAS[d]}: ${presentes[d]} pessoa(s) para mínimo de ${minimo[d]}.`);
      grupos.forEach((g, gi) => { for (let d = 0; d < 7; d++) if (abertos[d] && !fer.includes(d) && presG[gi][d] < (g.minimo[d] || 0))
        alertas.push(`Semana ${s + 1}, ${DIAS[d]}: ${presG[gi][d]} de ${g.minimo[d]} em ${g.nome}.`); });
      escala.push(semana);
    }

    const total = minimo.reduce((a, m, d) => a + (abertos[d] ? m : 0), 0);
    const necessarios = Math.ceil(total / 5);
    const capacidade = funcionarios.reduce((a, _, f) => a + (sf[f] ? 2 : e12(f) ? 7 * cic[f].trab / cic[f].ciclo : 7 - folgasDe(f)), 0);
    if (n < necessarios || capacidade < total) alertas.unshift(`Equipe pequena: para essa cobertura você precisa de pelo menos ${necessarios} pessoas trabalhando 5x2.`);
    return { escala, alertas, necessarios, ajustes };
  }


  // Turnos da unidade (Manhã, Tarde, Noite, plantão dia/noite): cada turno é uma "função que não pode faltar" cujos membros são
  // as pessoas daquele turno. Assim o motor, a análise e o aviso de cobertura tratam turno do mesmo jeito que o caixa ou o farmacêutico.
  // turno: { id, nome, inicio 'HH:MM', fim 'HH:MM', minimo: [7] }
  const minutosDe = h => { const m = /^(\d{2}):(\d{2})$/.exec(h || ''); return m ? +m[1] * 60 + +m[2] : null; };
  // horas do turno, virando a noite (22:00–06:00 = 8h)
  const horasTurno = t => { const a = minutosDe(t?.inicio), b = minutosDe(t?.fim); if (a === null || b === null) return null; return ((b - a + 1440) % 1440 || 1440) / 60; };
  const turnosComoCriticas = (turnos, abertos) => (Array.isArray(turnos) ? turnos : []).filter(t => t && t.id && t.nome).map(t => ({
    nome: t.nome, chave: 'turno', turno: String(t.id),
    minimo: Array.from({ length: 7 }, (_, d) => (abertos && !abertos[d]) ? 0 : Math.max(0, Math.round(+(t.minimo || [])[d] || 0))),
    explica: `O turno ${t.nome} (${t.inicio} às ${t.fim}) precisa de gente em todo dia aberto: a escala garante o mínimo de cada turno.` }));

  // funções obrigatórias da unidade -> grupos para o motor (quem tem o cargo que casa com a chave)
  // "Funcionário(a)" é o nome de quando a empresa não diz a função: vale para todo mundo, nunca é função obrigatória
  const ehFuncaoGenerica = c => /^funcionari[oa]s?(\s*\(a\))?$/.test(semAcento(c?.cargo || c?.nome).trim());
  function gruposDaUnidade(funcionarios, criticas) {
    return (criticas || []).filter(c => c.turno || !ehFuncaoGenerica(c)).map(c => ({ nome: c.nome, chave: c.chave, cargo: c.cargo, turno: c.turno, minimo: c.minimo || [0, 0, 0, 0, 0, 0, 0],
      membros: funcionarios.map((f, i) => daFuncao(f, c) ? i : -1).filter(i => i >= 0) }));
  }

  // Diagnóstico da escala em linguagem simples: o que está certo e o que precisa de atenção.
  // e: { inicio, semanas, funcionarios:[{nome}], abertos, minimo, dados }, opts: { horasDia, ctx (feriados), comercio }
  function analisar(e, opts = {}) {
    const horasDia = +opts.horasDia || 8, n = e.funcionarios.length, itens = [];
    const totalMin = e.minimo.reduce((a, m, d) => a + (e.abertos[d] ? m : 0), 0);
    const diasTrab = opts.modelo === '6x1' ? 6 : 5, necessarios = Math.ceil(totalMin / diasTrab);
    const diasAbertos = e.abertos.filter(Boolean).length;
    // 1. gente suficiente
    const pess = k => `${k} ${k === 1 ? 'pessoa' : 'pessoas'}`, pl = (k, um, varios) => `${k} ${k === 1 ? um : varios}`;
    // com plantão (12x36, 24x48...) ou ciclo, a conta é em dias de trabalho por semana, não em pessoas de 5 dias
    const comCiclo = e.funcionarios.some(f => ehCiclo(f.regime));
    const diasEquipe = e.funcionarios.reduce((a, f) => a + (CICLOS[f.regime] ? CICLOS[f.regime].trab / CICLOS[f.regime].ciclo * 7 : Math.min(5, diasAbertos)), 0);
    if (comCiclo) itens.push(diasEquipe + 1e-9 >= totalMin
      ? { ok: true, titulo: 'Gente suficiente', texto: `Somando os plantões e os dias de cada um, a equipe tem ${Math.round(diasEquipe)} dias de trabalho por semana para os ${totalMin} que o mínimo pede.` }
      : { ok: false, titulo: 'Gente de menos para o mínimo', texto: `Somando os plantões e os dias de cada um, a equipe tem ${Math.round(diasEquipe)} dias de trabalho por semana, mas o mínimo pede ${totalMin}. Reduza o mínimo de algum dia ou contrate.` });
    else if (n >= necessarios) itens.push({ ok: true, titulo: 'Gente suficiente', texto: `Com ${pess(n)} trabalhando ${diasTrab} dias, dá para cobrir o mínimo que você definiu (precisa de ${necessarios}).` });
    else itens.push({ ok: false, titulo: `Falta${necessarios - n > 1 ? 'm' : ''} ${necessarios - n} pessoa${necessarios - n > 1 ? 's' : ''}`, texto: `Para cobrir o mínimo de todos os dias com folgas de 2 dias, são precisas ${necessarios} pessoas. Você tem ${n}. Reduza o mínimo de algum dia ou contrate.` });
    // 2. cobertura dia a dia
    const furos = [];
    const ferF = i => feriadoFechado(somaDias(e.inicio, i), opts.ctx); // unidade fechada no feriado: não conta
    e.dados.forEach((sem, s) => { for (let d = 0; d < 7; d++) if (e.abertos[d] && !ferF(s * 7 + d) && !sem.every(x => x[d] === 'P')) { const p = sem.filter(x => x[d] === 'T').length; if (p < e.minimo[d]) furos.push({ data: somaDias(e.inicio, s * 7 + d), presentes: p, minimo: e.minimo[d] }); } });
    itens.push(furos.length
      ? { ok: false, titulo: `${pl(furos.length, 'dia', 'dias')} abaixo do mínimo`, texto: furos.slice(0, 4).map(f => `${f.data.slice(8)}/${f.data.slice(5, 7)}: ${f.presentes} de ${f.minimo}`).join(' · ') + (furos.length > 4 ? ' · …' : ''), dias: furos }
      : { ok: true, titulo: 'Todos os dias cobertos', texto: 'Nenhum dia fica com menos gente que o mínimo.' });
    // 3. duas folgas por semana
    const semDuas = [];
    e.dados.forEach((sem, s) => sem.forEach((f, i) => { const livres = f.filter((c, d) => c === 'F' && !(e.abertos[d] && ferF(s * 7 + d))).length, fora = f.filter(c => COD_NOME[c]).length, seis = somaDias(e.inicio, s * 7 + 6) < INICIO_5X2 || opts.modelo === '6x1' || !!e.funcionarios[i]?.confianca || !!e.funcionarios[i]?.prestador; if (livres < (seis ? 1 : 2) && fora < 5) semDuas.push(`${e.funcionarios[i]?.nome} (semana ${s + 1})`); }));
    // unidade em 6x1 por escolha do cliente: 1 folga por semana, mas a partir de 16/12/2026 a lei pede 2
    if (opts.modelo === '6x1' && somaDias(e.inicio, (e.dados.length || 1) * 7 - 1) >= INICIO_5X2)
      itens.push({ ok: false, lei: true, titulo: 'Escala 6x1', texto: 'Esta unidade está em 6x1 (1 folga por semana). Desde 16/12/2026 a lei pede 2 folgas por semana (EC 141/2026). Para mudar: Menu → Configurações → Funcionamento.' });
    itens.push(semDuas.length ? { ok: false, lei: true, titulo: 'Folga faltando', texto: `Sem as 2 folgas da semana: ${semDuas.slice(0, 3).join(', ')}${semDuas.length > 3 ? '…' : ''}. Ajuste clicando no dia.` }
      : { ok: true, titulo: opts.modelo === '6x1' ? '1 folga por semana para todos' : '2 folgas por semana para todos', texto: opts.modelo === '6x1' ? 'Ninguém fica sem a folga da semana.' : 'Ninguém trabalha mais de 5 dias na semana.' });
    // 4. domingo (comércio: 1 a cada 3 semanas; demais: 1 a cada 4; mulheres: 1 a cada 2, CLT art. 386)
    // opts.domingosAntes[i]: domingos seguidos que a pessoa já trabalhou antes do período analisado
    const ds = +opts.domingoSemanas || 3;
    if (e.abertos[6]) {
      const seguidos = e.funcionarios.map((f, i) => { let c = +opts.domingosAntes?.[i] || 0, max = c; e.dados.forEach(sem => { if (sem[i]?.[6] === 'T') { c++; max = Math.max(max, c); } else c = 0; });
        return { nome: f.nome, max, ds: domingoSemanasPessoa(f, ds), mulher: f.sexo === 'F' }; });
      // jornada em ciclo (12x36, 6x2, 4x2...) fica fora do rodízio do domingo: o ciclo e a convenção cuidam do descanso
      const ciclo = seguidos.filter((x, i) => ehCiclo(e.funcionarios[i].regime) && x.max >= x.ds);
      // prestador de serviço (não é CLT) e quem trabalha só fim de semana e feriado também ficam fora
      seguidos.splice(0, seguidos.length, ...seguidos.filter((x, i) => !ehCiclo(e.funcionarios[i].regime) && !e.funcionarios[i].prestador && !e.funcionarios[i].soFds));
      if (ciclo.length && e.funcionarios.some(f => ehCiclo(f.regime) && !ehPlantao(f.regime))) itens.push({ ok: null, titulo: 'Domingo de quem faz ciclo', texto: `${ciclo.map(x => x.nome).join(', ')} ${ciclo.length === 1 ? 'pega' : 'pegam'} ${ds} ou mais domingos seguidos pelo ciclo. Confira na convenção coletiva como fica o domingo de folga dessa jornada.` });
      const ruimM = seguidos.filter(x => x.mulher && x.ds < ds && x.max >= x.ds), ruim = seguidos.filter(x => !ruimM.includes(x) && x.max >= x.ds);
      const regra = ds === 3 ? 'No comércio, a folga no domingo deve cair pelo menos 1 vez a cada 3 semanas (Lei 10.101).' : `Nesta atividade, a folga deve cair no domingo pelo menos 1 vez a cada ${ds} semanas (Portaria MTE 2.041/2026).`;
      const regraM = seguidos.some(x => x.mulher && x.ds < ds) ? ' Mulheres: folga no domingo a cada 15 dias (CLT, art. 386).' : '';
      if (ruimM.length) itens.push({ ok: false, lei: true, titulo: 'Domingo de folga das mulheres', texto: ruimM.map(x => `${x.nome}: domingo de folga a cada 15 dias (CLT, art. 386)`).join('. ') + '.' });
      if (ruim.length) itens.push({ ok: false, lei: true, titulo: 'Domingo seguido demais', texto: `${ruim.map(x => x.nome).join(', ')} ${ruim.length === 1 ? 'trabalha' : 'trabalham'} ${ds} domingos seguidos. ${regra}` });
      if (!ruim.length && !ruimM.length) itens.push({ ok: true, titulo: 'Rodízio de domingo em dia', texto: regra.replace('deve cair', 'cai') + regraM });
    }
    // 4b. função que não pode faltar (farmacêutico, caixa, cozinha...)
    for (const c of (opts.criticas || []).filter(c => c.turno || !ehFuncaoGenerica(c))) {
      const membros = e.funcionarios.map((f, i) => daFuncao(f, c) ? i : -1).filter(i => i >= 0);
      if (!(c.minimo || []).some(m => m > 0)) continue;
      if (!membros.length) { itens.push({ ok: false, titulo: `Ninguém com a função ${c.nome}`, texto: `${c.explica || ''} Em Colaboradores, toque na pessoa e escolha a função ${c.nome}. Se ninguém faz mais esse trabalho, remova a função em Colaboradores → Funções.`.trim() }); continue; }
      const faltas = [];
      e.dados.forEach((sem, s) => { for (let d = 0; d < 7; d++) if (e.abertos[d] && (c.minimo?.[d] || 0) > 0 && !feriadoFechado(somaDias(e.inicio, s * 7 + d), opts.ctx)) { const p = membros.filter(i => sem[i]?.[d] === 'T').length; if (p < c.minimo[d]) faltas.push(`${somaDias(e.inicio, s * 7 + d).slice(8)}/${somaDias(e.inicio, s * 7 + d).slice(5, 7)}: ${p} de ${c.minimo[d]}`); } });
      itens.push(faltas.length
        ? { ok: false, lei: !!c.lei, titulo: `${c.nome}: falta em ${pl(faltas.length, 'dia', 'dias')}`, texto: `${faltas.slice(0, 4).join(' · ')}${faltas.length > 4 ? ' · …' : ''}. ${pess(membros.length)} com essa função. ${c.explica || ''}` }
        : { ok: true, titulo: `${c.nome} em todos os dias`, texto: `${pess(membros.length)} com essa função, cobrindo o mínimo de cada dia. ${c.explica || ''}` });
    }
    // 5. horas por semana (EC 141/2026). Cada setor pode ter as próprias horas (opts.horasPessoa); vale a maior jornada de quem é 5x2
    const horasDe = i => +opts.horasPessoa?.[i] || horasDia;
    // cargo de confiança (CLT, art. 62, II) fica fora da conta de horas
    const idx5 = e.funcionarios.map((_, i) => i).filter(i => !ehCiclo(e.funcionarios[i].regime) && !e.funcionarios[i].confianca && !e.funcionarios[i].prestador && !e.funcionarios[i].soFds);
    const hDia = idx5.length ? Math.max(...idx5.map(horasDe)) : horasDia;
    const ondeH = idx5.length && new Set(idx5.map(horasDe)).size > 1 ? opts.setorPessoa?.[idx5.find(i => horasDe(i) === hDia)] : null;
    const emH = ondeH ? ` (${ondeH})` : '';
    // identificar de quem é a jornada: nome de quem está nela e onde ela está configurada
    const quemH = idx5.filter(i => horasDe(i) === hDia).map(i => e.funcionarios[i].nome);
    const identificaH = quemH.length ? ` Quem está com essa jornada: ${quemH.join(', ')}. ${ondeH ? `Ela está configurada no setor ${ondeH}: Menu → Configurações → Setores → ${ondeH}, em "Horas de cada um por dia".` : 'Ela é a jornada configurada da unidade: Menu → Configurações → Funcionamento, em "Horas por dia".'}` : '';
    const lim = limiteSemanal(e.inicio), semanais = Math.round(hDia * (opts.modelo === '6x1' ? 6 : 5) * 10) / 10;
    const limFim = limiteSemanal(somaDias(e.inicio, e.semanas * 7 - 1));
    const limMin = Math.min(lim, limFim);
    // transição (42h): até 8h24 por dia em 5 dias, sem hora extra (liminar do STF de 12/11/2026, ADIs 8.041 e 8.042)
    // 12x36 (CLT, art. 59-A): 12h por plantão é a regra dessa jornada; a conta de horas por dia vale só para quem é 5x2
    const plantonistas = e.funcionarios.filter(f => ehCiclo(f.regime)).length, todosPlantao = n > 0 && plantonistas === n;
    // jornadas em ciclo: a média de horas por semana de cada uma
    [...new Set(e.funcionarios.map(f => f.regime).filter(ehCiclo))].forEach(r => {
      const c = CICLOS[r], med = mediaSemanal(r, horasDia), quem = e.funcionarios.filter(f => f.regime === r).length;
      const base = r === '12x36' ? '12h de trabalho e 36h de descanso (CLT, art. 59-A, com acordo escrito ou convenção coletiva).'
        : `${c.nome}. Precisa estar no acordo ou na convenção coletiva da categoria.`;
      itens.push(med > limMin + 1e-9
        ? { ok: null, titulo: `${c.curto}: ${hm(med)} por semana na média`, texto: `${pess(quem)} em ${c.curto}. Passa do limite de ${limMin}h por semana: só vale se a convenção coletiva da categoria autorizar. ${base}` }
        : { ok: true, titulo: `Jornada ${c.curto}`, texto: `${pess(quem)} em ${c.curto}, ${hm(med)} por semana na média. ${base}` });
    });
    if (todosPlantao) {}
    else if (hDia > 8 && limMin === 42 && hDia <= 8.4 + 1e-9) itens.push({ ok: null, titulo: `${hm(hDia)} por dia${emH}: só na transição`, texto: `Até 15/12/2027, as 42h podem ser divididas em 5 dias de até 8h24, sem hora extra (decisão provisória do STF). Depois o limite é 40h por semana: o jeito simples é 8h por dia.${identificaH}` });
    else if (hDia > 8) itens.push({ ok: false, lei: true, titulo: `${hm(hDia)} por dia${emH} passa de 8h`, texto: `Com 5 dias, são ${hm(semanais)} na semana. Acima de 8h por dia só com acordo ou convenção coletiva. O jeito simples é 8h por dia = 40h.${hDia >= 11 ? ' Se essas pessoas fazem plantão, marque a jornada 12x36 no cadastro de cada uma (Colaboradores).' : ''}${plantonistas ? ` Vale para quem é 5x2 nesta unidade; ${pl(plantonistas, 'pessoa é', 'pessoas são')} 12x36.` : ''}${identificaH}` });
    else if (semanais > limMin) itens.push({ ok: false, lei: true, titulo: `${hm(semanais)} por semana passa do limite`, texto: `O limite no período é ${limMin}h por semana.` });
    else itens.push({ ok: true, titulo: `${hm(semanais)} por semana`, texto: semanais <= 40
      ? 'Já dentro do limite final de 40h da nova lei. Não vai precisar mudar em 2027.'
      : `Dentro do limite de ${limMin}h deste período. A partir de 16/12/2027 o limite cai para 40h.` });
    // 5b. horário de funcionamento x jornada
    const ha = horasAberto(opts.abre, opts.fecha);
    if (ha && ha > horasDia + 1) {
      const turnos = Math.ceil(ha / (horasDia + 1));
      itens.push({ ok: null, titulo: `Aberto ${hm(ha)} por dia: ${turnos} turnos`, texto: `Cada pessoa trabalha ${hm(horasDia)} mais o almoço, então ninguém cobre o dia todo. O mínimo de cada dia precisa somar as pessoas de todos os turnos, e entre um dia e outro cada um precisa de 11h de descanso (CLT, art. 66). É só um lembrete, não precisa ajustar nada. Se o horário estiver errado, mude em Menu → Configurações → Funcionamento.` });
    }
    // 6. feriados: fechado (todos folgam) ou aberto (quem trabalha recebe em dobro ou ganha outra folga)
    const fer = [];
    for (let i = 0; i < e.semanas * 7; i++) { const data = somaDias(e.inicio, i), nome = feriado(data, opts.ctx); if (nome && e.abertos[i % 7]) fer.push({ data, nome, abre: feriadoAberto(data, opts.ctx), trabalham: e.dados[Math.floor(i / 7)].filter(x => x[i % 7] === 'T').length }); }
    const abertosFer = fer.filter(f => f.abre && f.trabalham);
    if (fer.length) itens.push({ ok: null, titulo: `${pl(fer.length, 'feriado', 'feriados')} no período`, texto: fer.map(f => `${f.data.slice(8)}/${f.data.slice(5, 7)} ${f.nome}: ${f.abre ? `abre, ${f.trabalham} trabalhando` : 'fechado, todos folgam'}`).join(' · ') + '.'
      + (abertosFer.length ? ' Quem trabalha no feriado recebe em dobro ou ganha outra folga na semana (Lei 605/49). No comércio, abrir em feriado depende da convenção coletiva.' : '') });
    const problemas = itens.filter(x => x.ok === false).length, foraDaLei = itens.filter(x => x.ok === false && x.lei).map(x => x.titulo);
    return { itens, problemas, foraDaLei, necessarios, n, diasAbertos, horasSemana: semanais, limite: limMin,
      resumo: problemas ? `${pl(problemas, 'ponto', 'pontos')} para ajustar antes de publicar a escala.` : 'Escala dentro da regra: pode publicar para a equipe.' };
  }

  // Avaliador: quando a escala não fecha (mínimo, função que não pode faltar ou domingo da lei), explica a conta
  // em palavras simples e diz onde corrigir. acoes: 'minimo' (ajustar o mínimo por dia), 'colaborador' (adicionar gente).
  // e: { inicio, funcionarios:[{nome, dias?, sexo?, cargo?}], abertos, minimo, dados }, opts: { ctx, criticas, domingoSemanas }
  function avaliar(e, opts = {}) {
    const out = [], visto = new Set(), n = e.funcionarios.length;
    const LONGO = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
    const dm = d => `${d.slice(8)}/${d.slice(5, 7)}`, pl = (k, um, varios) => `${k} ${k === 1 ? um : varios}`;
    const diasDe = i => e.funcionarios[i]?.soFds ? 2 : Math.max(1, Math.min(e.funcionarios[i]?.confianca || e.funcionarios[i]?.prestador ? 6 : 5, Math.round(+e.funcionarios[i]?.dias) || 5));
    const add = (chave, item) => { if (!visto.has(chave)) { visto.add(chave); out.push(item); } };
    const comFolgas = ids => ids.every(i => diasDe(i) === 5) ? '2 folgas cada' : 'as folgas de cada um';
    // a conta da semana: dias de trabalho que a equipe tem x dias de trabalho que o mínimo pede
    const conta = (sem, s, ids, minimo, quem) => {
      const ini = somaDias(e.inicio, s * 7), util = [0, 1, 2, 3, 4, 5, 6].filter(d => e.abertos[d] && !feriadoFechado(somaDias(ini, d), opts.ctx));
      const pode = (i, d) => !COD_NOME[sem[i]?.[d]];
      const tem = ids.reduce((a, i) => a + Math.min(diasDe(i), util.filter(d => pode(i, d)).length), 0);
      const pede = util.reduce((a, d) => a + (+minimo[d] || 0), 0);
      const descontos = ids.some(i => util.some(d => !pode(i, d))) || util.length < e.abertos.filter(Boolean).length;
      return { ini, util, pode, tem, pede, descontos };
    };
    e.dados.forEach((sem, s) => {
      const todos = sem.map((_, i) => i), c = conta(sem, s, todos, e.minimo);
      if (c.tem < c.pede) {
        add('conta', { tipo: 'conta', titulo: `Faltam ${pl(c.pede - c.tem, 'dia', 'dias')} de trabalho`, acoes: ['minimo', 'colaborador'],
          texto: `Faltam ${pl(c.pede - c.tem, 'dia', 'dias')} de trabalho para cobrir a semana de ${dm(c.ini)} a ${dm(somaDias(c.ini, 6))}: com ${pl(n, 'colaborador', 'colaboradores')} e ${comFolgas(todos)}, sobram ${pl(c.tem, 'dia', 'dias')} de trabalho, mas o mínimo pede ${c.pede}.${c.descontos ? ' Já contando férias, ausências e feriados.' : ''}` });
      } else for (const d of c.util) {
        const k = todos.filter(i => c.pode(i, d)).length;
        if (k < e.minimo[d]) add('dia' + d, { tipo: 'dia', titulo: `${LONGO[d]}: mínimo maior que a equipe`, acoes: ['minimo', 'colaborador'],
          texto: `${LONGO[d]} (${dm(somaDias(c.ini, d))}): o mínimo pede ${e.minimo[d]}, mas só ${pl(k, 'colaborador pode', 'colaboradores podem')} trabalhar nesse dia.` });
      }
      for (const g of opts.criticas || []) {
        const ids = e.funcionarios.map((f, i) => daFuncao(f, g) ? i : -1).filter(i => i >= 0);
        if (!ids.length) continue;
        const cg = conta(sem, s, ids, g.minimo || []);
        if (cg.tem < cg.pede) add('g' + g.nome, { tipo: 'funcao', titulo: `${g.nome}: faltam ${pl(cg.pede - cg.tem, 'dia', 'dias')} de trabalho`, acoes: ['minimo', 'colaborador'],
          texto: `${g.nome}: com ${pl(ids.length, 'pessoa', 'pessoas')} e ${comFolgas(ids)}, sobram ${pl(cg.tem, 'dia', 'dias')} de trabalho na semana de ${dm(cg.ini)} a ${dm(somaDias(cg.ini, 6))}, mas o mínimo pede ${cg.pede}.` });
      }
    });
    // domingo: quantos precisam folgar por domingo para todos cumprirem o rodízio da lei
    const ds = +opts.domingoSemanas || 3;
    if (e.abertos[6] && n) {
      const precisa = Math.ceil(e.funcionarios.reduce((a, f) => a + 1 / domingoSemanasPessoa(f, ds), 0) - 1e-9), livres = n - (+e.minimo[6] || 0);
      const mulheres = e.funcionarios.some(f => f.sexo === 'F') && ds > 2;
      if (precisa > livres) add('dom', { tipo: 'domingo', titulo: 'O domingo não fecha', acoes: ['minimo', 'colaborador'],
        texto: `Domingo: com ${pl(n, 'colaborador', 'colaboradores')} e mínimo de ${e.minimo[6]} no domingo, só ${pl(Math.max(0, livres), 'pode', 'podem')} folgar em cada domingo. Para todos folgarem um domingo a cada ${ds} semanas${mulheres ? ' (mulheres, a cada 15 dias)' : ''}, ${pl(precisa, 'precisa', 'precisam')} folgar por domingo.` });
    }
    // a conta fecha, mas sobrou dia abaixo do mínimo: as folgas fixas caíram juntas
    if (!out.length) e.dados.forEach((sem, s) => { for (let d = 0; d < 7; d++) {
      const data = somaDias(e.inicio, s * 7 + d);
      if (!e.abertos[d] || feriadoFechado(data, opts.ctx)) continue;
      const p = sem.filter(x => x[d] === 'T').length;
      // todo mundo de folga num dia em que a unidade abre: quase sempre é feriado ou dia em que a loja fecha
      if (p === 0) { const fer = feriado(data, opts.ctx); add('ninguem' + data, { tipo: 'ninguem', data, titulo: `Ninguém trabalha em ${dm(data)}${fer ? ' (' + fer + ')' : ''}`, acoes: ['fechar'],
        texto: `Todos estão de folga, mas a unidade está marcada como aberta nesse dia. Se a loja fecha${fer ? ' no feriado' : ''}, toque em "Fechar a unidade em ${dm(data)}": o dia conta como descanso de todos, sem gastar folga. Se abre, toque no nome de alguém para trabalhar.` }); continue; }
      if (p < e.minimo[d]) add('encaixe', { tipo: 'encaixe', titulo: 'Folgas no mesmo dia', acoes: ['minimo'],
        texto: `${LONGO[d]} (${dm(data)}): ${p} de ${e.minimo[d]} trabalhando. A equipe dá conta da semana, mas as folgas fixas ou combinadas caem nesse dia. Toque no nome para trocar a folga ou ajuste o mínimo.` });
    } });
    return out.slice(0, 4);
  }

  // planilhas (CSV): texto que começa com = + - @ (ou tab/enter) viraria fórmula no Excel/Google Planilhas.
  // Um apóstrofo na frente faz a planilha tratar como texto. Número puro (ex.: -2,5 do banco de horas) fica como está.
  const textoPlanilha = v => { const s = String(v ?? ''); return /^[=+\-@\t\r]/.test(s) && !/^[+-]?\d+([.,]\d+)?$/.test(s) ? "'" + s : s; };
  // o que a escala anterior deixou para cada pessoa (por id): domingos seguidos trabalhados e dias seguidos de trabalho
  // até o domingo da semana `ate` (índice). ant: { funcionarios:[{id}], abertos, dados }
  function estadoAnterior(ant, ate, ids) {
    return ids.map(id => {
      const i = (ant?.funcionarios || []).findIndex(f => f.id === id);
      if (i < 0 || ate < 0) return null;
      let domingos = 0, seguidos = 0;
      for (let k = ate; k >= 0 && ant.abertos?.[6] && ant.dados[k]?.[i]?.[6] === 'T'; k--) domingos++;
      fora: for (let k = ate; k >= 0; k--) for (let d = 6; d >= 0; d--) { if (ant.dados[k]?.[i]?.[d] === 'T') seguidos++; else break fora; }
      return { domingos, seguidos };
    });
  }

  // fim de semana revezado: valor de fds para a pessoa folgar em `dia` (5 sábado, 6 domingo) na semana que começa em `segunda`,
  // e o dia de folga de fds numa semana qualquer
  const semanaAbs = segunda => Math.floor(diasEntreIso('2024-01-01', segunda) / 7);
  const fdsPara = (segunda, dia) => (((semanaAbs(segunda) + (dia === 6 ? 1 : 0)) % 2) + 2) % 2;
  const folgaFdsNa = (fds, segunda) => (((semanaAbs(segunda) + fds) % 2) + 2) % 2 === 0 ? 5 : 6;
  // horas por dia como no relógio: número fica como está; texto "08:24", "8h24", "8,24" (= 8h24) ou "8,4" (= 8,4 h)
  function horasRelogio(v) {
    if (typeof v === 'number') return v;
    const t = String(v ?? '').trim().toLowerCase().replace(/\s/g, '');
    let m = /^(\d{1,2})(?:[:h](\d{1,2})?)?$/.exec(t);
    if (m && (t.includes(':') || t.includes('h') || !m[2])) return m[2] && +m[2] >= 60 ? NaN : +m[1] + (+m[2] || 0) / 60;
    m = /^(\d{1,2})[.,](\d+)$/.exec(t);
    if (!m) return NaN;
    return m[2].length === 2 && +m[2] < 60 ? +m[1] + +m[2] / 60 : +(m[1] + '.' + m[2]);
  }
  const api = { semanaAbs, turnosComoCriticas, horasTurno, minutosDe, ehFuncaoGenerica, horasRelogio, iconeFeriado, INICIO_5X2, CICLOS, ehCiclo, ehPlantao, mediaSemanal, fdsPara, folgaFdsNa, textoPlanilha, estadoAnterior, DIAS, SETORES, OCORRENCIAS, COD_NOME, UFS, ESTADUAIS, gerarEscala, feriado, feriados, somaDias, limiteSemanal, analisar, casaFuncao, daFuncao, hm, domingoSemanasDe, domingoSemanasPessoa, horasAberto, gruposDaUnidade,
    feriadoAberto, feriadoFechado, feriadosEntre, outrasDatas, diasFeriadoFechado, diasFeriadoAberto, configFeriados, avaliar };
  if (typeof module !== 'undefined') module.exports = api; else root.Escala = api;
})(this);
