// Sua Escala 5x2 — área do cliente: cadastro completo da empresa (logo depois da compra), tela inicial
// (boas-vindas, "Comece por aqui", progresso e atalhos), menu lateral no computador e a moldura do quiz.
// Usa as variáveis e funções do app.js ($, api, conta, eu, equipes, atual, funcs, ir...). Só define funções aqui.

// ---------- moldura do quiz: cartão, barra de progresso, contador de passos e painel com as respostas ----------
let quizDir = 1; // 1 = avançou, -1 = voltou (a animação entra do lado certo)
// fase: 1 = Empresa, 2 = Equipe (primeiro acesso: uma barra só, em 3 etapas, em vez de "Passo 1 de 8" e depois "Passo 1 de 5")
const FASES = ['Empresa', 'Equipe', 'Escala'];
function quizMoldura({ etapa, num, total, minutos, corpo, botao, botaoDesligado, resumo, voltar = true, rodapeExtra = '', fase = 0 }) {
  const pct = Math.round(num / total * 100);
  const barra = fase
    ? `<div class="q-fases" role="progressbar" aria-label="Etapa ${fase} de 3: ${FASES[fase - 1]}" aria-valuenow="${Math.round(((fase - 1) + num / total) / 3 * 100)}" aria-valuemin="0" aria-valuemax="100">${FASES.map((n, i) =>
        `<div class="q-fase ${i + 1 < fase ? 'feita' : i + 1 === fase ? 'on' : ''}"><i><b style="width:${i + 1 < fase ? 100 : i + 1 === fase ? Math.max(6, pct) : 0}%"></b></i><span>${n}</span></div>`).join('')}</div>`
    : `<div class="q-barra" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>`;
  return `<div class="quiz-wrap ${resumo ? 'com-resumo' : ''} ${fase ? 'com-fases' : ''}">
    <div class="quiz-card">
      <div class="quiz-topo">${voltar ? '<button class="q-volta" id="qVolta" type="button" aria-label="Voltar"><span aria-hidden="true">‹</span> Voltar</button>' : '<span></span>'}
        <span class="q-passo">${fase ? `${FASES[fase - 1]} · <b>${num}</b> de ${total}` : `Passo <b>${num}</b> de ${total}`}</span>${minutos ? `<span class="q-tempo">${minutos}</span>` : '<span></span>'}</div>
      ${barra}
      <div class="quiz-q ${quizDir < 0 ? 'volta' : ''}">${etapa ? `<span class="q-etapa">${etapa}</span>` : ''}${corpo}</div>
      <p class="erro" id="wzErro" role="alert"></p>
      ${botao ? `<div class="q-rodape"><button class="btn q-continuar" id="qOk" type="button" ${botaoDesligado ? 'disabled' : ''}>${botao}<span aria-hidden="true" class="q-seta">→</span></button>${rodapeExtra}</div>` : rodapeExtra}
    </div>
    ${resumo ? `<aside class="quiz-resumo">${resumo}</aside>` : ''}
  </div>`;
}
const resumoLinhas = (tit, linhas, extra = '') => `<p class="qr-tit">${tit}</p><dl class="qr-lista">${linhas.map(([k, v]) =>
  `<div class="${v ? 'ok' : ''}"><dt>${k}</dt><dd>${v ? esc(v) : '<span>a preencher</span>'}</dd></div>`).join('')}</dl>${extra}`;
// opção grande: título + descrição curta + marcador
const opcao = (attr, val, tit, desc, on) => `<button type="button" class="q-op ${on ? 'on' : ''}" ${attr}="${esc(val)}" aria-pressed="${on ? 'true' : 'false'}"><span><b>${tit}</b>${desc ? `<small>${desc}</small>` : ''}</span><i class="q-marca" aria-hidden="true"></i></button>`;
// escolheu: marca, espera um instante (a pessoa vê a escolha) e segue
function escolheESegue(botoes, aoEscolher, seguir) {
  botoes.forEach(b => b.onclick = () => {
    botoes.forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    aoEscolher(b);
    const ok = $('#qOk'); if (ok) ok.disabled = false;
    clearTimeout(escolheESegue.t); escolheESegue.t = setTimeout(seguir, 280);
  });
}

// ---------- cartões dos segmentos (foto real só se existir em /img/segmentos, com crédito) ----------
const SEG_CURTO = { mercado: 'Mercado', farmacia: 'Farmácia', varejo: 'Loja', restaurante: 'Restaurante e bar', padaria: 'Padaria e confeitaria',
  salao: 'Salão e barbearia', clinica: 'Clínica e consultório', academia: 'Academia e estúdio', posto: 'Posto de combustível',
  escritorio: 'Escritório e serviços', seguranca: 'Portaria e limpeza', hospital: 'Hospital e veterinária', hotel: 'Hotel e pousada',
  industria: 'Indústria e fábrica', escola: 'Escola e creche', logistica: 'Transporte e entregas', callcenter: 'Call center', outro: 'Outro negócio' };
const SEG_DESC = { mercado: 'Caixa e reposição todo dia', farmacia: 'Farmacêutico garantido, por lei', varejo: 'Roupas, calçados, shopping',
  restaurante: 'Cozinha garantida no pico', padaria: 'Padeiro todo dia, abre cedo', salao: 'Sexta e sábado mais cheios',
  clinica: 'Recepção garantida', academia: 'Instrutor o dia todo', posto: 'Frentista na pista o tempo todo',
  escritorio: 'Segunda a sexta, 5x2 pronta', seguranca: 'Posto coberto todo dia', hospital: 'Plantão 12x36 e enfermagem garantida',
  hotel: 'Recepção garantida todo dia', industria: 'Turnos, 6x2 e 4x2', escola: 'Professor em todas as turmas', logistica: 'Motoristas e entregas',
  callcenter: 'Jornada de 6h20 do teleatendimento', outro: 'Você ajusta dias e horários' };
const SEG_COR = { mercado: 'azul', farmacia: 'verde', varejo: 'noite', restaurante: 'sol', padaria: 'sol', salao: 'azul', clinica: 'verde',
  academia: 'noite', posto: 'sol', escritorio: 'azul', seguranca: 'noite', hospital: 'verde', hotel: 'azul', industria: 'noite', escola: 'sol',
  logistica: 'azul', callcenter: 'verde', outro: 'cinza' };
const SEG_FOTO = { varejo: 'loja', seguranca: 'portaria' }; // nome do arquivo da foto quando difere da chave
let creditosFotos = null; // só carrega fotos se /img/segmentos/creditos.json existir
function carregaCreditos() {
  if (creditosFotos) return creditosFotos;
  creditosFotos = fetch('/img/segmentos/creditos.json?v=1').then(r => r.ok ? r.json() : {}).catch(() => ({}));
  return creditosFotos;
}
function cartoesSegmento(sel, fotos = {}) {
  return `<div class="q-segs">${SEG_ORDEM.map(k => {
    const s = seg(k), f = SEG_FOTO[k] || k, cr = fotos[f];
    const semana = s.abertos.map((a, i) => `<i class="${a ? 'a' : ''}">${'STQQSSD'[i]}</i>`).join('');
    const dias = s.abertos.filter(Boolean).length;
    return `<button type="button" class="q-seg cor-${SEG_COR[k]} ${sel === k ? 'on' : ''} ${cr ? 'com-foto' : ''}" data-seg="${k}" aria-pressed="${sel === k}">
      <span class="q-seg-faixa">${cr ? `<img src="/img/segmentos/${f}.webp?v=1" alt="" loading="lazy" onerror="this.closest('.q-seg').classList.remove('com-foto');this.nextElementSibling?.remove();this.remove()"><small class="q-credito">Foto: ${esc(cr.credito || '')}</small>` : ''}
        <span class="q-seg-sem">${semana}</span><span class="q-seg-tag">${dias === 7 ? 'Todo dia' : dias + ' dias'} · ${hora(s.abre)}–${hora(s.fecha)}</span></span>
      <span class="q-seg-corpo"><b>${esc(SEG_CURTO[k])}</b><small>${esc(SEG_DESC[k])}</small></span><i class="q-marca" aria-hidden="true"></i></button>`;
  }).join('')}</div>`;
}
// liga os cartões e, se houver fotos com crédito, redesenha com elas
function ligaSegmentos(sel, escolher) {
  const liga = () => escolheESegue($$('[data-seg]'), b => escolher(b.dataset.seg, false), () => escolher(null, true));
  liga();
  carregaCreditos().then(fotos => {
    if (!Object.keys(fotos || {}).length || !$('.q-segs')) return;
    $('.q-segs').outerHTML = cartoesSegmento(sel(), fotos); liga();
  });
}

// ================= cadastro completo da empresa =================
let cd = null, cdI = 0;
// quantas unidades vem logo no começo: com 2 ou mais, já pergunta o nome de cada uma (o quiz da escala monta uma por uma)
const CD_PASSOS = ['oi', 'tamanho', 'unidades', 'cnpj', 'empresa', 'porte', 'responsavel', 'endereco', 'negocio', 'origem'];
const cdChave = () => 'cadastro:' + conta.id;
// passos que já vieram respondidos não aparecem: o CNPJ traz da Receita o nome, a razão social, o porte e o endereço; sem CNPJ é MEI
function cdPula(id) {
  if (id === 'unidades') return !(+cd.unidades_qtd >= 2);
  if (id === 'cnpj') return +cd.unidades_qtd >= 2 && !cd.sem_cnpj && Cadastro.cnpjValido(Cadastro.soCnpj(cd.cnpj || '')) && cnpjDasUnidades() === Cadastro.soCnpj(cd.cnpj);
  if (id === 'empresa') return !!(cd.rf && cd.nome && cd.razao_social);
  if (id === 'porte') return !!(cd.sem_cnpj || (cd.rf && cd.porte));
  if (id === 'endereco') return varias() ? endsCompletos() : !!(cd.rf && Cadastro.soNum(cd.cep).length === 8 && cd.uf && cd.cidade);
  return false;
}
// com 2+ lojas, o endereço é de cada loja (cada uma pode estar numa cidade, com feriados diferentes)
const varias = () => +cd.unidades_qtd >= 2;
const qtdNomes = () => Math.min(+cd.unidades_qtd || 2, Cadastro.MAX_NOMES);
const endsCompletos = () => Array.from({length: qtdNomes()}, (_, k) => (cd.unidades_end || [])[k]).every(e => e && Cadastro.soNum(e.cep).length === 8 && e.uf && e.cidade);
// o primeiro CNPJ válido digitado nas unidades vale como o CNPJ da empresa (não pergunta de novo)
const cnpjDasUnidades = () => (cd.unidades_cnpj || []).find(v => v && v.length === 14 && Cadastro.cnpjValido(v)) || '';
// busca o CNPJ na Receita e preenche o que ainda estiver em branco (tudo continua editável nos próximos passos)
async function cdReceita(v) {
  const d = await api('/api/cnpj/' + v);
  const poe = (k, val) => { if (val && !cd[k]) cd[k] = val; };
  cd.rf = true; poe('razao_social', d.razao_social); poe('nome', d.nome_fantasia || d.razao_social); poe('porte', d.porte);
  poe('cep', d.cep ? Cadastro.mascaraCep(d.cep) : ''); poe('uf', d.uf); poe('cidade', d.cidade); poe('endereco', d.endereco);
  if (d.segmento && d.segmento !== 'outro') poe('segmento', d.segmento);
  poe('telefone', d.telefone ? Cadastro.mascaraTel(d.telefone) : '');
  gravar(cdChave(), JSON.stringify(cd));
  return d;
}
const cdVisiveis = () => CD_PASSOS.slice(1).filter(x => !cdPula(x));
async function telaCadastro() {
  $('#v-cadastro').innerHTML = '<p class="dica" style="text-align:center;padding:40px">Carregando…</p>';
  const c = await api('/api/empresa');
  let rascunho = {}; try { rascunho = JSON.parse(ler(cdChave()) || '{}'); } catch {}
  // rascunho com campo em branco não apaga o que a conta já tem (ex.: o nome da empresa informado na compra)
  rascunho = Object.fromEntries(Object.entries(rascunho || {}).filter(([, v]) => v !== '' && v != null));
  cd = {
    nome: c.nome || conta.empresa || '', razao_social: c.razao_social || '', porte: c.porte || '', cnpj: c.cnpj ? Cadastro.mascaraCnpj(c.cnpj) : '', sem_cnpj: !!c.sem_cnpj,
    responsavel: c.responsavel || eu.nome || '', responsavel_cargo: c.responsavel_cargo || '', telefone: Cadastro.mascaraTel(c.telefone || eu.whatsapp || ''),
    cep: c.cep ? Cadastro.mascaraCep(c.cep) : '', endereco: c.endereco || '', uf: c.uf || '', cidade: c.cidade || '',
    segmento: c.segmento || '', funcionarios_qtd: c.funcionarios_qtd || '', unidades_qtd: c.unidades_qtd || 1, unidades_nomes: c.unidades_nomes || [], unidades_end: c.unidades_end || [],
    como_conheceu: c.como_conheceu || '', como_conheceu_outro: c.como_conheceu_outro || '', ...rascunho,
  };
  cdI = c.cadastro_em ? 1 : 0; quizDir = 1;
  cdDesenha();
}
function cdResumo() {
  const P = Cadastro.PORTES, O = Cadastro.ORIGENS;
  return resumoLinhas('Ficha da empresa', [
    ['Nome fantasia', cd.nome], ['Razão social', cd.razao_social], ['Porte', P[cd.porte]?.[0]],
    ['CNPJ', cd.sem_cnpj ? 'Ainda não tem' : cd.cnpj], ['Responsável', cd.responsavel && cd.responsavel_cargo ? `${cd.responsavel} · ${cd.responsavel_cargo}` : cd.responsavel],
    ['Telefone', cd.telefone], ['Cidade', cd.cidade && cd.uf ? `${cd.cidade}/${cd.uf}` : ''], ['Negócio', cd.segmento && SEG_CURTO[cd.segmento]],
    ['Lojas ou unidades', +cd.unidades_qtd >= 2 && cd.unidades_nomes?.filter(Boolean).length ? `${cd.unidades_qtd}: ${cd.unidades_nomes.filter(Boolean).join(', ')}` : cd.unidades_qtd ? String(cd.unidades_qtd) : ''],
    ['Conheceu por', O[cd.como_conheceu]?.[0]],
  ], '<p class="qr-nota">Esses dados aparecem no fechamento que vai para o contador. Você muda depois em Dados da empresa.</p>');
}
function cdDesenha() {
  const id = CD_PASSOS[cdI], vis = cdVisiveis(), total = vis.length, num = Math.max(1, vis.indexOf(id) + 1);
  gravar(cdChave(), JSON.stringify(cd));
  const campo = (idc, rot, val, extra = '') => `<label for="${idc}">${rot}</label><input id="${idc}" value="${esc(val)}" ${extra}>`;
  let corpo = '', botao = 'Continuar', etapa = '', desl = false;
  if (id === 'oi') {
    $('#v-cadastro').innerHTML = `<div class="quiz-wrap"><div class="quiz-card quiz-oi">
      <div class="oi-txt"><span class="q-selo">Pagamento confirmado</span>
      <img src="/img/mascote.svg?v=20261115b" alt="" class="oi-masc" width="96" height="96">
      <h1>Boas-vindas, ${esc(nomeCurto(eu.nome))}! Em <mark>3 minutos</mark> sua escala sai pronta.</h1>
      <p>Conte como a sua equipe trabalha <b>hoje</b>, do jeito que é agora (6x1, folga fixa, quem trabalha no domingo). A gente transforma na escala 5x2 da nova lei.</p></div>
      <div class="oi-lado"><ol class="oi-passos"><li><b>1</b>Empresa<small>com o CNPJ a gente preenche quase tudo</small></li><li><b>2</b>Como é hoje<small>dias que abre, quem trabalha e as folgas de agora</small></li><li><b>3</b>Escala nova pronta<small>5x2, folgas e domingos dentro da lei</small></li></ol>
      <div class="q-rodape"><button class="btn q-continuar" id="qOk" type="button">Começar<span aria-hidden="true" class="q-seta">→</span></button></div></div>
    </div></div>`;
    $('#qOk').onclick = () => { quizDir = 1; cdI = 1; cdDesenha(); };
    return;
  }
  if (id === 'empresa') {
    etapa = 'Empresa';
    corpo = `<h1>Como se chama a sua <mark>empresa</mark>?</h1><p class="sub">O nome fantasia é o que aparece para a equipe. A razão social é a do CNPJ.</p>
      ${campo('cdNome', 'Nome fantasia', cd.nome, 'placeholder="Ex.: Mercadinho Bom Preço" autocomplete="organization"')}
      ${campo('cdRazao', 'Razão social', cd.razao_social, 'placeholder="Ex.: Bom Preço Comércio de Alimentos LTDA"')}`;
  } else if (id === 'porte') {
    etapa = 'Empresa';
    corpo = `<h1>Qual o <mark>porte</mark> da empresa?</h1><p class="sub">Está no cartão do CNPJ. Se não souber, escolha "Não sei".</p>
      <div class="q-ops">${Object.entries(Cadastro.PORTES).map(([k, [n, d]]) => opcao('data-porte', k, n, d, cd.porte === k)).join('')}</div>`;
    desl = !cd.porte;
  } else if (id === 'cnpj') {
    etapa = 'Empresa';
    corpo = `<h1>Qual o <mark>CNPJ</mark>?</h1><p class="sub">${+cd.unidades_qtd >= 2 ? 'Coloque o CNPJ da empresa principal (a matriz). Se outra unidade tiver CNPJ próprio, você ajusta depois em Configurações → Unidades e empresas.' : 'Com o CNPJ, os dados da empresa são preenchidos pela Receita Federal. Vale o CNPJ novo, com letras.'}</p>
      <label for="cdCnpj">CNPJ</label><input id="cdCnpj" class="q-grande" value="${esc(cd.cnpj)}" placeholder="00.000.000/0000-00" inputmode="text" autocapitalize="characters" autocomplete="off" ${cd.sem_cnpj ? 'disabled' : ''}>
      <p class="q-valida" id="cdCnpjOk"></p><div id="cdCnpjDados" aria-live="polite"></div>
      <label class="q-check"><input type="checkbox" id="cdSemCnpj" ${cd.sem_cnpj ? 'checked' : ''}><span>Ainda não tenho CNPJ<small>Só para MEI que está abrindo agora</small></span></label>`;
  } else if (id === 'responsavel') {
    etapa = 'Contato';
    corpo = `<h1>Quem é o <mark>responsável</mark>?</h1><p class="sub">A pessoa que a gente procura se precisar falar da conta.</p>
      ${campo('cdResp', 'Nome do responsável', cd.responsavel, 'autocomplete="name"')}
      <label>Cargo</label><div class="q-chips-op">${Cadastro.CARGOS.map(x => `<button type="button" data-cargo="${esc(x)}" class="${cd.responsavel_cargo === x ? 'on' : ''}">${esc(x)}</button>`).join('')}</div>
      ${campo('cdTel', 'Telefone ou WhatsApp', cd.telefone, 'inputmode="tel" autocomplete="tel" placeholder="(71) 99999-9999"')}`;
  } else if (id === 'endereco' && varias()) {
    etapa = 'Endereço';
    const ends = cd.unidades_end || [];
    corpo = `<h1>Onde fica <mark>cada loja</mark>?</h1><p class="sub">Pelo CEP de cada uma a gente coloca os feriados do estado e da cidade certos para cada loja.</p>
      <div class="q-unids">${Array.from({length: qtdNomes()}, (_, k) => { const e = ends[k] || (k === 0 && cd.cep ? {cep: cd.cep, uf: cd.uf, cidade: cd.cidade, endereco: cd.endereco} : {}); return `<div class="q-unid" data-ue="${k}"><b>${esc(cd.unidades_nomes?.[k] || 'Unidade ' + (k + 1))}</b>
        <label for="cdUeCep${k}">CEP</label><input id="cdUeCep${k}" class="ue-cep" data-k="${k}" value="${esc(e.cep ? Cadastro.mascaraCep(e.cep) : '')}" inputmode="numeric" autocomplete="off" placeholder="00000-000"><p class="q-valida ok" data-uest="${k}">${e.cidade && e.uf ? esc(e.cidade + '/' + e.uf) : ''}</p>
        <div class="ue-mais ${e.uf ? '' : 'hide'}" data-uem="${k}"><div class="lado-uf"><div><label for="cdUeUf${k}">Estado</label><select id="cdUeUf${k}"><option value="">—</option>${Escala.UFS.map(u => `<option ${e.uf === u ? 'selected' : ''}>${u}</option>`).join('')}</select></div>
        <div><label for="cdUeCid${k}">Cidade</label><input id="cdUeCid${k}" value="${esc(e.cidade || '')}"></div></div>
        <label for="cdUeEnd${k}">Endereço <small>(se quiser)</small></label><input id="cdUeEnd${k}" value="${esc(e.endereco || '')}" placeholder="Rua, número, shopping"></div></div>`; }).join('')}</div>
      <p class="dica" style="margin-top:10px"><button type="button" class="link" id="cdSemCep">Não sei o CEP</button></p>`;
  } else if (id === 'endereco') {
    etapa = 'Endereço';
    corpo = `<h1>Onde fica a <mark>empresa</mark>?</h1><p class="sub">Pelo CEP a gente já coloca os feriados do seu estado e da sua cidade.</p>
      <label for="cdCep">CEP</label><div class="q-cep"><input id="cdCep" class="q-grande" value="${esc(cd.cep)}" inputmode="numeric" autocomplete="postal-code" placeholder="00000-000"><span id="cdCepSt" class="dica"></span></div>
      <div id="cdEndBox" class="${cd.uf ? '' : 'hide'}">
        <div class="lado-uf"><div><label for="cdUf">Estado</label><select id="cdUf"><option value="">—</option>${Escala.UFS.map(u => `<option ${cd.uf === u ? 'selected' : ''}>${u}</option>`).join('')}</select></div>
        <div>${campo('cdCidade', 'Cidade', cd.cidade, 'autocomplete="address-level2"')}</div></div>
        ${campo('cdEnd', 'Endereço (rua, número, bairro) — se quiser', cd.endereco, 'autocomplete="street-address"')}
      </div>
      <p class="dica" style="margin-top:10px"><button type="button" class="link" id="cdSemCep">Não sei o CEP</button></p>`;
  } else if (id === 'negocio') {
    etapa = 'Seu negócio';
    corpo = `<h1>Qual é o seu <mark>negócio</mark>?</h1><p class="sub">Cada negócio tem suas regras de escala. A gente já traz os dias, o horário e as funções certas.</p>
      ${cartoesSegmento(cd.segmento)}`;
    desl = !cd.segmento;
  } else if (id === 'tamanho') {
    etapa = 'Unidades';
    const n = +cd.unidades_qtd || 0, muitas = n >= 4;
    corpo = `<h1>Quantas <mark>lojas ou unidades</mark> você tem?</h1><p class="sub">Cada uma ganha a própria escala: filial, loja de shopping, setor ou outra empresa.</p>
      <div class="q-ops q-lojas">${[[1, 'Uma só'], [2, 'Duas'], [3, 'Três'], [4, 'Quatro ou mais']].map(([v, t]) => opcao('data-lojas', v, t, v === 1 ? 'A escala de uma equipe' : v === 4 ? 'Você diz quantas' : '', v === 4 ? muitas : n === v)).join('')}</div>
      <div id="cdLojasBox" class="${muitas ? '' : 'hide'}"><label for="cdUnid">Quantas?</label><input id="cdUnid" class="q-grande" inputmode="numeric" value="${muitas ? n : ''}" placeholder="Ex.: 6"></div>`;
    desl = !n;
  } else if (id === 'unidades') {
    etapa = 'Unidades';
    const qtd = Math.min(+cd.unidades_qtd || 2, Cadastro.MAX_NOMES), ex = ['Loja Centro', 'Loja Shopping', 'Filial Feira', 'Loja Bairro'];
    corpo = `<h1>Qual o <mark>nome</mark> de cada uma?</h1><p class="sub">Do jeito que a equipe chama. Depois a gente monta a escala de cada uma, uma por vez.</p>
      <div class="q-unids">${Array.from({length: qtd}, (_, k) => `<div class="q-unid"><b>Unidade ${k + 1}</b>
        <label for="cdUn${k}">Nome</label><input id="cdUn${k}" class="cd-un" data-k="${k}" maxlength="80" autocomplete="off" autocapitalize="words" value="${esc(cd.unidades_nomes?.[k] || '')}" placeholder="Ex.: ${ex[k % ex.length]}">
        <label for="cdUc${k}">CNPJ desta unidade <small>(se tiver um próprio)</small></label><input id="cdUc${k}" class="cd-uc" data-k="${k}" inputmode="text" autocapitalize="characters" autocomplete="off" value="${esc(cd.unidades_cnpj?.[k] ? Cadastro.mascaraCnpj(cd.unidades_cnpj[k]) : '')}" placeholder="Em branco = o mesmo da empresa"><p class="q-valida" data-ucok="${k}"></p></div>`).join('')}</div>
      ${+cd.unidades_qtd > qtd ? `<p class="dica">As outras ${+cd.unidades_qtd - qtd} você cria depois em Configurações → Unidades e empresas.</p>` : ''}`;
  } else if (id === 'origem') {
    etapa = 'Último passo';
    corpo = `<h1>Como você conheceu a <mark>Sua Escala 5x2</mark>?</h1><p class="sub">Última pergunta da empresa. Depois vem a equipe.</p>
      <div class="q-ops duas">${Object.entries(Cadastro.ORIGENS).map(([k, [n, d]]) => opcao('data-origem', k, n, d, cd.como_conheceu === k)).join('')}</div>
      <div id="cdOutroBox" class="${cd.como_conheceu === 'outro' ? '' : 'hide'}">${campo('cdOutro', 'Onde?', cd.como_conheceu_outro, 'placeholder="Ex.: grupo de WhatsApp da associação"')}</div>`;
    botao = 'Agora a equipe';
  }
  const restam = total - num + 1, min = Math.max(1, Math.round(restam * 15 / 60));
  $('#v-cadastro').innerHTML = quizMoldura({ etapa, num, total, minutos: `~${min} min`, corpo, botao, botaoDesligado: desl, resumo: cdResumo(), fase: equipes.length ? 0 : 1 });
  window.scrollTo(0, 0);
  const erro = m => { $('#wzErro').textContent = m; };
  const prox = () => { quizDir = 1; do cdI = Math.min(cdI + 1, CD_PASSOS.length - 1); while (cdI < CD_PASSOS.length - 1 && cdPula(CD_PASSOS[cdI])); cdDesenha(); };
  $('#qVolta').onclick = () => {
    quizDir = -1; if (cdI <= 1) return conta.cadastro_ok ? ir(equipes.length ? 'inicio' : 'comecar') : (cdI = 0, cdDesenha());
    do cdI--; while (cdI > 1 && cdPula(CD_PASSOS[cdI])); cdDesenha();
  };
  const ok = fn => { if ($('#qOk')) $('#qOk').onclick = fn; $$('#v-cadastro input:not([type=checkbox])').forEach(i => i.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); fn(); } })); };
  const foco = s => { const x = $(s); if (x && matchMedia('(min-width: 700px)').matches) x.focus(); };
  if (id === 'empresa') {
    foco('#cdNome');
    ok(() => {
      cd.nome = $('#cdNome').value.trim(); cd.razao_social = $('#cdRazao').value.trim();
      if (!cd.nome) return erro('Escreva o nome fantasia.'), $('#cdNome').focus();
      if (!cd.razao_social) return erro('Escreva a razão social, como está no CNPJ. No MEI, costuma ser o seu nome.'), $('#cdRazao').focus();
      prox();
    });
  }
  if (id === 'porte') { escolheESegue($$('[data-porte]'), b => { cd.porte = b.dataset.porte; if (cd.porte !== 'mei') cd.sem_cnpj = false; }, prox); ok(prox); }
  if (id === 'cnpj') {
    const inp = $('#cdCnpj'), st = $('#cdCnpjOk');
    const confere = () => {
      const v = Cadastro.soCnpj(inp.value);
      st.className = 'q-valida';
      if (cd.sem_cnpj) st.textContent = '';
      else if (v.length < 14) st.textContent = v.length ? `${14 - v.length} caracteres faltando` : '';
      else if (Cadastro.cnpjValido(v)) { st.textContent = 'CNPJ confere'; st.classList.add('ok'); }
      else { st.textContent = 'Esse CNPJ não confere. Veja se algum número ficou trocado.'; st.classList.add('ruim'); }
    };
    // CNPJ válido: busca os dados na Receita e preenche o que ainda estiver em branco (tudo continua editável nos próximos passos)
    const busca = async () => {
      const v = Cadastro.soCnpj(inp.value), box = $('#cdCnpjDados');
      if (cd.sem_cnpj || v.length < 14 || !Cadastro.cnpjValido(v) || busca.ultimo === v) return;
      busca.ultimo = v; box.innerHTML = '<p class="dica">Buscando dados do CNPJ…</p>';
      try {
        if (Cadastro.soCnpj(inp.value) !== v) return;
        const d = await cdReceita(v);
        box.innerHTML = `<div class="nota ok"><b>${esc(d.nome_fantasia || d.razao_social)}</b><br>Dados preenchidos pela Receita Federal. Confira e altere se precisar.</div>`
          + (d.situacao && d.situacao !== 'ATIVA' ? `<div class="nota">Situação cadastral na Receita: <b>${esc(d.situacao)}</b>. Confira se é o CNPJ certo.</div>` : '');
        const r = $('.quiz-resumo'); if (r) r.innerHTML = cdResumo();
      } catch { box.innerHTML = '<p class="dica">Não encontramos os dados deste CNPJ agora. Preencha nos próximos passos.</p>'; }
    };
    inp.oninput = () => { const p = inp.selectionStart === inp.value.length; inp.value = Cadastro.mascaraCnpj(inp.value); if (p) inp.selectionStart = inp.selectionEnd = inp.value.length; cd.cnpj = inp.value; confere(); busca(); };
    confere(); busca(); if (!cd.sem_cnpj) foco('#cdCnpj');
    $('#cdSemCnpj').onchange = e => { cd.sem_cnpj = e.target.checked; inp.disabled = cd.sem_cnpj; if (cd.sem_cnpj) { inp.value = ''; cd.cnpj = ''; cd.porte = 'mei'; $('#cdCnpjDados').innerHTML = ''; } confere(); };
    ok(() => {
      if (cd.sem_cnpj) return prox();
      if (!Cadastro.cnpjValido(inp.value)) return erro(Cadastro.soCnpj(inp.value).length < 14 ? 'Complete o CNPJ.' : 'Esse CNPJ não confere. Veja se algum número ficou trocado.'), inp.focus();
      prox();
    });
  }
  if (id === 'responsavel') {
    $$('[data-cargo]').forEach(b => b.onclick = () => { cd.responsavel_cargo = b.dataset.cargo; $$('[data-cargo]').forEach(x => x.classList.toggle('on', x === b)); const r = $('.quiz-resumo'); if (r) r.innerHTML = cdResumo(); });
    $('#cdTel').oninput = e => { e.target.value = Cadastro.mascaraTel(e.target.value); };
    ok(() => {
      cd.responsavel = $('#cdResp').value.trim(); cd.telefone = $('#cdTel').value;
      if (!cd.responsavel) return erro('Escreva o nome do responsável.');
      if (!cd.responsavel_cargo) return erro('Escolha o cargo.');
      if (Cadastro.soNum(cd.telefone).length < 10) return erro('Coloque o telefone com DDD.'), $('#cdTel').focus();
      prox();
    });
  }
  if (id === 'endereco' && varias()) {
    const n = qtdNomes();
    const le = k => ({ cep: $('#cdUeCep' + k).value, uf: $('#cdUeUf' + k).value, cidade: $('#cdUeCid' + k).value.trim(), endereco: $('#cdUeEnd' + k).value.trim().replace(/,\s*$/, '') });
    const guarda = () => { cd.unidades_end = Array.from({length: n}, (_, k) => le(k)); gravar(cdChave(), JSON.stringify(cd)); };
    const ultimo = {};
    for (let k = 0; k < n; k++) {
      const inp = $('#cdUeCep' + k), st = $(`[data-uest="${k}"]`), mais = $(`[data-uem="${k}"]`);
      inp.oninput = async () => {
        inp.value = Cadastro.mascaraCep(inp.value); guarda();
        const d = Cadastro.soNum(inp.value); if (d.length !== 8 || ultimo[k] === d) return; ultimo[k] = d;
        const uf = Cadastro.ufDoCep(d); if (!uf) { st.className = 'q-valida ruim'; st.textContent = 'CEP não encontrado'; return; }
        st.className = 'q-valida'; st.textContent = 'Procurando…'; mais.classList.remove('hide'); $('#cdUeUf' + k).value = uf;
        try {
          const r = await api('/api/cep/' + d);
          $('#cdUeUf' + k).value = r.uf; if (r.cidade) $('#cdUeCid' + k).value = r.cidade;
          if (r.endereco && !$('#cdUeEnd' + k).value) $('#cdUeEnd' + k).value = r.endereco + ', ';
          st.className = 'q-valida ok'; st.textContent = r.cidade ? `${r.cidade}/${r.uf}` : r.uf;
        } catch { st.textContent = uf; }
        guarda(); const px = $('#cdUeCep' + (k + 1)); if (px && !px.value && matchMedia('(min-width: 700px)').matches) px.focus();
      };
      ['#cdUeUf', '#cdUeCid', '#cdUeEnd'].forEach(x => $(x + k).addEventListener('input', guarda));
    }
    $('#cdSemCep').onclick = () => { window.open('https://buscacepinter.correios.com.br/', '_blank', 'noopener'); $$('.ue-mais').forEach(x => x.classList.remove('hide')); };
    foco('#cdUeCep0');
    ok(() => {
      guarda();
      for (let k = 0; k < n; k++) {
        const e = cd.unidades_end[k], nome = cd.unidades_nomes?.[k] || 'unidade ' + (k + 1);
        if (Cadastro.soNum(e.cep).length !== 8) return erro(`Coloque o CEP da ${nome} com 8 números.`), $('#cdUeCep' + k).focus();
        $(`[data-uem="${k}"]`).classList.remove('hide');
        if (!e.uf) return erro(`Escolha o estado da ${nome}.`);
        if (!e.cidade) return erro(`Escreva a cidade da ${nome}.`), $('#cdUeCid' + k).focus();
      }
      // a empresa fica com o endereço da primeira loja quando ainda não tem um completo
      const e0 = cd.unidades_end[0];
      if (!(Cadastro.soNum(cd.cep).length === 8 && cd.uf && cd.cidade)) Object.assign(cd, { cep: e0.cep, uf: e0.uf, cidade: e0.cidade, endereco: e0.endereco || cd.endereco });
      prox();
    });
  }
  if (id === 'endereco' && !varias()) {
    const inp = $('#cdCep'), st = $('#cdCepSt');
    const abre = () => $('#cdEndBox').classList.remove('hide');
    let ultimo = '';
    const busca = async () => {
      const d = Cadastro.soNum(inp.value); if (d.length !== 8 || d === ultimo) return; ultimo = d;
      const uf = Cadastro.ufDoCep(d);
      if (!uf) { st.textContent = 'CEP não encontrado'; return; }
      st.textContent = 'Procurando…'; abre(); $('#cdUf').value = uf; cd.uf = uf;
      try {
        const r = await api('/api/cep/' + d);
        $('#cdUf').value = cd.uf = r.uf;
        if (r.cidade) { $('#cdCidade').value = cd.cidade = r.cidade; st.textContent = `${r.cidade}/${r.uf}`; } else { st.textContent = r.uf; $('#cdCidade').focus(); }
        if (r.endereco && !$('#cdEnd').value) $('#cdEnd').value = r.endereco + ', ';
      } catch { st.textContent = uf; }
    };
    inp.oninput = () => { inp.value = Cadastro.mascaraCep(inp.value); cd.cep = inp.value; busca(); };
    $('#cdSemCep').onclick = () => { window.open('https://buscacepinter.correios.com.br/', '_blank', 'noopener'); abre(); };
    foco('#cdCep');
    ok(() => {
      cd.cep = inp.value; cd.uf = $('#cdUf').value; cd.cidade = $('#cdCidade').value.trim(); cd.endereco = $('#cdEnd').value.trim().replace(/,\s*$/, '');
      if (Cadastro.soNum(cd.cep).length !== 8) return erro('Coloque o CEP com 8 números.'), inp.focus();
      abre();
      if (!cd.uf) return erro('Escolha o estado.');
      if (!cd.cidade) return erro('Escreva a cidade.'), $('#cdCidade').focus();
      prox();
    });
  }
  if (id === 'negocio') { ligaSegmentos(() => cd.segmento, (k, seguir) => { if (k) cd.segmento = k; if (seguir) prox(); }); ok(prox); }
  if (id === 'tamanho') {
    const box = $('#cdLojasBox'), inp = $('#cdUnid');
    inp.oninput = () => { inp.value = inp.value.replace(/\D/g, '').slice(0, 4); };
    $$('[data-lojas]').forEach(b => b.onclick = () => {
      $$('[data-lojas]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
      $('#qOk').disabled = false;
      const v = +b.dataset.lojas;
      if (v === 4) { box.classList.remove('hide'); if (+inp.value < 4) inp.value = ''; inp.focus(); cd.unidades_qtd = 4; return; }
      box.classList.add('hide'); cd.unidades_qtd = v;
      clearTimeout(escolheESegue.t); escolheESegue.t = setTimeout(prox, 280);
    });
    ok(() => {
      if (!box.classList.contains('hide')) cd.unidades_qtd = Math.max(4, +inp.value || 0);
      if (!(+cd.unidades_qtd >= 1)) return erro('Escolha quantas lojas ou unidades.');
      if (!box.classList.contains('hide') && !(+inp.value >= 4)) return erro('Escreva quantas lojas ou unidades (4 ou mais).'), inp.focus();
      prox();
    });
  }
  if (id === 'unidades') {
    const campos = $$('.cd-un'), cnpjs = $$('.cd-uc');
    const guarda = () => { cd.unidades_nomes = campos.map(c => c.value.replace(/\s+/g, ' ').trim()); cd.unidades_cnpj = cnpjs.map(c => Cadastro.soCnpj(c.value)); const r = $('.quiz-resumo'); if (r) r.innerHTML = cdResumo(); };
    const confUc = c => { const v = Cadastro.soCnpj(c.value), st = $(`[data-ucok="${c.dataset.k}"]`); st.className = 'q-valida';
      st.textContent = !v ? '' : v.length < 14 ? `${14 - v.length} caracteres faltando` : Cadastro.cnpjValido(v) ? 'CNPJ confere' : 'Esse CNPJ não confere';
      if (v.length === 14) st.classList.add(Cadastro.cnpjValido(v) ? 'ok' : 'ruim'); };
    cnpjs.forEach(c => { c.oninput = () => { c.value = Cadastro.mascaraCnpj(c.value); confUc(c); guarda(); }; confUc(c); });
    campos.forEach((c, k) => { c.oninput = guarda; c.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); if (campos[k + 1]) campos[k + 1].focus(); else $('#qOk').click(); } }; });
    foco('#cdUn0');
    if ($('#qOk')) $('#qOk').onclick = async () => {
      guarda();
      const vazio = campos.find(c => !c.value.trim());
      if (vazio) return erro(`Escreva o nome da unidade ${+vazio.dataset.k + 1}.`), vazio.focus();
      const vistos = new Set(), rep = campos.find(c => { const k = c.value.trim().toLowerCase(); if (vistos.has(k)) return true; vistos.add(k); return false; });
      if (rep) return erro('Duas unidades com o mesmo nome. Diferencie, ex.: Loja Centro e Loja Shopping.'), rep.focus();
      const ruim = cnpjs.find(c => { const v = Cadastro.soCnpj(c.value); return v && !(v.length === 14 && Cadastro.cnpjValido(v)); });
      if (ruim) return erro(`O CNPJ da unidade ${+ruim.dataset.k + 1} não confere. Corrija ou deixe em branco.`), ruim.focus();
      const v = cnpjDasUnidades();
      if (v && !cd.sem_cnpj && Cadastro.soCnpj(cd.cnpj || '') !== v) {
        cd.cnpj = Cadastro.mascaraCnpj(v); $('#qOk').disabled = true; erro('Buscando os dados do CNPJ…');
        try { await cdReceita(v); } catch {}
      }
      prox();
    };
  }
  if (id === 'origem') {
    $$('[data-origem]').forEach(b => b.onclick = () => {
      cd.como_conheceu = b.dataset.origem; $$('[data-origem]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
      $('#cdOutroBox').classList.toggle('hide', cd.como_conheceu !== 'outro'); if (cd.como_conheceu === 'outro') return $('#cdOutro').focus();
      clearTimeout(escolheESegue.t); escolheESegue.t = setTimeout(() => $('#qOk')?.click(), 280);
    });
    ok(async () => {
      if (!cd.como_conheceu) return erro('Escolha uma opção.');
      cd.como_conheceu_outro = $('#cdOutro').value.trim();
      cd.unidades_nomes = +cd.unidades_qtd >= 2 ? (cd.unidades_nomes || []).slice(0, Math.min(+cd.unidades_qtd, Cadastro.MAX_NOMES)) : [];
      cd.unidades_cnpj = +cd.unidades_qtd >= 2 ? (cd.unidades_cnpj || []).slice(0, cd.unidades_nomes.length) : [];
      cd.unidades_end = +cd.unidades_qtd >= 2 ? (cd.unidades_end || []).slice(0, cd.unidades_nomes.length) : [];
      const b = $('#qOk'); b.disabled = true;
      try {
        await api('/api/empresa/cadastro', { method: 'POST', body: cd });
        gravar(cdChave(), '');
        conta = await api('/api/conta'); eu = await api('/api/eu'); pintaTopo();
        window.rastrear?.('CompleteRegistration');
        ir(equipes.length ? 'inicio' : 'comecar');
      } catch (err) {
        b.disabled = false;
        // volta para o passo do campo com problema
        const passo = { nome: 'empresa', razao_social: 'empresa', porte: 'porte', cnpj: 'cnpj', responsavel: 'responsavel', responsavel_cargo: 'responsavel', telefone: 'responsavel',
          cep: 'endereco', uf: 'endereco', cidade: 'endereco', segmento: 'negocio', funcionarios_qtd: 'tamanho', unidades_qtd: 'tamanho', unidades_nomes: 'unidades', unidades_cnpj: 'unidades', unidades_end: 'endereco' }[err.campo];
        if (passo) { quizDir = -1; cdI = CD_PASSOS.indexOf(passo); cdDesenha(); }
        $('#wzErro').textContent = err.message;
      }
    });
  }
}

// ================= tela inicial (área do cliente) =================
let progresso = null;
const MOCK_NOMES = () => { const n = (funcs || []).map(f => nomeCurto(f.nome)).filter(Boolean); return n.length >= 4 ? n : ['Ana', 'Bruno', 'Carla', 'Diego', 'Eva']; };
function slidesApp() {
  const n = MOCK_NOMES(), un = atual?.nome || conta.empresa || 'Sua loja';
  const chip = (t, c) => `<span class="mk-nome ${c}">${esc(t)}</span>`;
  return [
    { tit: 'Veja a semana', txt: 'Abriu o app, está lá: quem trabalha e quem folga em cada dia. A escala se monta sozinha.', ir: 'escala', btn: 'Abrir a semana',
      mock: `<div class="mk-dias">${['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((d, i) => { const dt = soma(segundaDe(hojeIso()), i); return `<span class="${dt === hojeIso() ? 'on' : ''}">${d}<b>${+dt.slice(8)}</b></span>`; }).join('')}</div>
        <div class="mk-grupo"><small>Trabalham</small>${chip(n[0], 'T')}${chip(n[1], 'T')}${chip(n[2], 'T')}</div><div class="mk-grupo"><small>Folgam</small>${chip(n[3], 'F')}</div>` },
    { tit: 'Toque no nome', txt: 'Para trocar a folga de dia ou lançar falta, atestado e férias. A escala se ajusta.', ir: 'escala', btn: 'Experimentar',
      mock: `<div class="mk-folha"><b>${esc(n[0])} trabalha na terça</b><span>Dar folga neste dia</span><span>${esc(n[0])} faltou</span><span>${esc(n[0])} trouxe atestado</span></div>` },
    { tit: 'Baixe ou envie', txt: 'PDF, Excel, imagem para o WhatsApp ou impressão para o mural. Tudo pronto, com a parte da lei.', ir: 'tabela', btn: 'Ver as opções',
      mock: `<div class="mk-saidas">${['whatsapp', 'pdf', 'excel', 'sheets', 'jpg', 'imprimir'].map(f => `<span><img src="/img/formatos/${f}.svg?v=20261115b" alt="" width="34" height="34"></span>`).join('')}</div>` },
    { tit: 'Link da equipe', txt: 'Mande um link no grupo. Cada funcionário toca no próprio nome e vê as folgas, sem instalar nada.', ir: 'tabela', btn: 'Mandar o link',
      mock: `<div class="mk-link"><small>${esc(un)} · escala</small>${n.slice(0, 3).map((x, i) => `<div><b>${esc(x)}</b><span>Folga ${['sáb e dom', 'seg e ter', 'qua e qui'][i]}</span></div>`).join('')}</div>` },
    { tit: 'Seu contador', txt: 'Dê acesso ao contador. Ele vê faltas, atestados e baixa o fechamento do mês sem você mandar planilha.', ir: conta.papel === 'dono' ? 'acessos' : 'fechamento', btn: conta.papel === 'dono' ? 'Dar acesso' : 'Ver o fechamento',
      mock: `<div class="mk-tab"><div class="h"><span>Pessoa</span><span>Dias</span><span>Faltas</span></div>${n.slice(0, 3).map((x, i) => `<div><span>${esc(x)}</span><span>${[22, 21, 22][i]}</span><span>${[0, 1, 0][i]}</span></div>`).join('')}</div>` },
  ];
}
// Área de membros no estilo "streaming": topo escuro com os banners, e no máximo 4 fileiras de cartões que arrastam.
// Área de membros no estilo streaming, enxuta: faixa de banners, UM cartão de próximo passo e duas fileiras (Aulas, Seus materiais).
function fileira(id, titulo, cartoes, extra = '') {
  if (!cartoes.length) return '';
  return `<section class="nf-fila" aria-labelledby="${id}"><div class="nf-fila-topo"><h2 id="${id}">${titulo}</h2>${extra}</div>
    <div class="nf-trilho" role="list">${cartoes.join('')}</div></section>`;
}
// capa 16:9 (o título já está na imagem); embaixo, só um subtítulo curto
const capa = (arq, eager = false) => `<img src="/img/capas/${arq}.webp?v=1" alt="" width="960" height="540" ${eager ? '' : 'loading="lazy"'} decoding="async">`;
const cartaoImg = ({ ir, href, img, tit, sub, cls = '', alvo }) => {
  const tag = href ? `a href="${esc(href)}"${alvo ? ' target="_blank" rel="noopener"' : ''}` : `button type="button" data-ir="${ir}"`;
  return `<${tag} class="nf-card ${cls}" role="listitem" aria-label="${esc(tit)}${sub ? ' · ' + esc(sub) : ''}">
    <span class="nf-arte capa">${img}</span>${sub ? `<span class="nf-txt"><small>${esc(sub)}</small></span>` : ''}</${href ? 'a' : 'button'}>`;
};
const CAPA_MAT = { kit_rh: 'mat-kit', calculadora: 'mat-calc', plaquinhas: 'mat-placas' };
const reais = v => 'R$ ' + Number(v).toFixed(2).replace('.', ',');
// o próximo passo vem da jornada (GET /api/jornada, app/jornada.js): o mesmo em todas as telas e no assistente
const CAPA_PASSO = { cadastro: 'gerar', gerar: 'gerar', aguardando: 'gerar', colaboradores: 'identificar', identificar: 'identificar', sexo: 'identificar',
  publicar: 'publicar', contabilidade: 'contabilidade', fechar: 'fechar', consultar: 'fechar', baixar: 'fechar' };
function proximoPasso() {
  const p = typeof jor !== 'undefined' && jor?.proximo;
  return p ? { ...p, capa: CAPA_PASSO[p.k] || 'gerar' } : null;
}
// banners de dica (20, arte em marketing/banners-dicas, `node gerar.js`): filtrados por papel, a ordem gira a cada dia
function dicasBanner(p, dono, cont) {
  const ed = !cont, and = !!window.APP_LOJA;
  const l = [
    { k: 'dica-feriados', ir: 'feriados', alt: 'Feriado da sua cidade já entra na escala: nacionais, do estado e da cidade.' },
    ed && { k: 'dica-ausencias', ir: 'colaboradores/ausencias', alt: 'Férias e atestado num toque. A escala se ajusta sozinha.' },
    ed && { k: 'dica-trocar', ir: 'escala', alt: 'Trocou a folga? Na Escala, toque no nome da pessoa.' },
    { k: 'dica-domingo', ir: 'escala/mes', alt: 'Rodízio de domingo no automático: comércio 1 a cada 3 semanas, mulheres a cada 15 dias.' },
    ed && { k: 'dica-funcoes', ir: 'colaboradores/funcoes', alt: 'Função que não pode faltar: o app garante alguém dela todo dia.' },
    ed && { k: 'dica-plantao', ir: 'colaboradores', alt: 'Plantão 12x36 também entra na escala.' },
    p.unidades > 1 && { k: 'dica-todas', ir: 'escala/mes', alt: 'Todas as unidades num quadro só: escolha "Todas as unidades" no seletor do topo.' },
    dono && { k: 'dica-cores', ir: 'empresa', alt: 'A escala com as cores da sua marca, no PDF, na imagem e na impressão.' },
    ed && { k: 'dica-agenda', ir: 'escala/publicar', alt: 'Cada colaborador recebe a própria escala do mês no WhatsApp.' },
    ed && { k: 'dica-planilha', ir: 'colaboradores/banco', alt: 'Banco de horas: cole a planilha do ponto e o app salva sozinho.' },
    dono && { k: 'dica-sheets', ir: 'colaboradores/banco', alt: 'Banco de horas no Google Planilhas, atualizado sozinho.' },
    ed && { k: 'dica-fechar', ir: 'fechamento', alt: 'Feche o mês: os números ficam guardados e a contabilidade é avisada.' },
    ed && !and && { k: 'dica-calc', ir: 'materiais', alt: 'Calculadora: quanto custa a hora do colaborador e a hora extra.' },
    ed && !and && { k: 'dica-placas', ir: 'materiais', alt: 'Plaquinhas de aviso prontas para imprimir.' },
    { k: 'dica-noticias', ir: 'noticias', alt: 'Notícias da nova lei com resumo e link da fonte.' },
    { k: 'dica-virada', ir: 'aula/virada', alt: 'Da 6x1 para a 5x2: até 15/12 é 6x1, de 16/12 em diante, 5x2.' },
    { k: 'dica-ajuda', ir: 'escalinha', alt: 'Ficou com dúvida? Toque na Escalinha no canto da tela.' },
    { k: 'dica-horas40', ir: 'aula', alt: 'A jornada desce para 40h a partir de 16/12/2027.' },
    !and && { k: 'dica-celular', ir: 'instalar', alt: 'Sua escala no celular: baixe o app na Google Play.' },
    { k: 'dica-domrel', ir: 'relatorios/domingos', alt: 'Relatório de quem trabalhou em cada domingo e feriado do mês.' },
  ].filter(Boolean);
  const g = l.length ? Math.floor(Date.now() / 864e5) % l.length : 0;
  return [...l.slice(g), ...l.slice(0, g)];
}
async function telaInicio() {
  const v = $('#v-inicio'), dono = conta.papel === 'dono', cont = conta.papel === 'contador';
  const [p, extras] = await Promise.all([api('/api/inicio'), api('/api/extras').catch(() => []), carregaJornada()]);
  progresso = p;
  let ps = proximoPasso();
  // faixa de banners em imagem
  // novidades do app (aparecem primeiro, até a data em NOVO_ATE); arte em marketing/banners-novidades
  const NOVO_ATE = '2027-01-15', novo = hojeIso() <= NOVO_ATE;
  const bannersImg = [
    novo && { k: 'novo-mes', ir: 'escala/mes', alt: 'Novidade: veja o mês com a palavra inteira ou só T e F, e o feriado destacado em cinza.' },
    novo && !cont && { k: 'novo-ciencia', ir: 'escala/pedidos', alt: 'Novidade: cada colaborador confirma que leu a escala e pode pedir troca de folga pelo link.' },
    novo && { k: 'novo-relatorios', ir: 'relatorios', alt: 'Novidade: relatórios do mês prontos, em planilha ou impressão.' },
    novo && !cont && { k: 'novo-banco', ir: 'colaboradores/banco', alt: 'Novidade: banco de horas com saldo de cada colaborador e prazo de compensação.' },
    novo && cont && { k: 'novo-painel', ir: 'contador', alt: 'Para a contabilidade: suas empresas num painel só, com quem fechou e quem tem pendência.' },
    { k: 'escala', ir: p.unidades ? 'escala' : 'comecar', alt: 'Sua escala 5x2 pronta em 2 minutos. Responda umas perguntas e a semana sai dentro da nova lei.' },
    { k: 'lei', ir: 'aula', alt: 'Aulas: a nova lei em poucos minutos.' },
    !cont && { k: 'enviar', ir: 'escala/publicar', alt: 'Publique a escala por WhatsApp, PDF, Excel ou link. Cada colaborador vê as próprias folgas no celular.' },
    { k: 'kit', ir: 'materiais', alt: 'Kit RH, calculadora e plaquinhas: termo aditivo, folha de ponto e avisos prontos para imprimir.' },
    dono && { k: 'contador', ir: 'fechamento/contabilidade', alt: 'Acesso da contabilidade, sem custo: acompanha a escala e recebe o fechamento.' },
    ganhaIndicando() && { k: 'indique', ir: 'indique', alt: 'Indique e ganhe 10% de desconto no seu plano. Empreendedor ajuda empreendedor.' },
    ...dicasBanner(p, dono, cont),
  ].filter(b => b && !(ps && b.ir === ps.ir) && !(b.k === 'contador' && (!p.escala_enviada || p.contador))
    // banner de passo já feito não aparece: quem já gerou não vê "Gerar escala", quem já publicou não vê "Publique"
    && !(b.k === 'escala' && p.unidades) && !(b.k === 'enviar' && p.escala_enviada));
  const carrosselImg = !bannersImg.length ? '' : `<section class="bn-car" aria-roledescription="carrossel" aria-label="Destaques">
      <div class="bn-trilho" id="bnTrilho">${bannersImg.map((b, i) => `<a class="bn-item" href="#${b.ir}" data-ir="${b.ir}" aria-roledescription="slide" aria-label="${i + 1} de ${bannersImg.length}">
        <picture><source media="(max-width:760px)" srcset="/img/banners/${b.k}-cel.webp?v=5" width="1200" height="400">
        <img src="/img/banners/${b.k}-pc.webp?v=5" alt="${esc(b.alt)}" width="2400" height="300" ${i ? 'loading="lazy"' : 'loading="eager" fetchpriority="high"'} decoding="async"></picture></a>`).join('')}</div>
      <div class="bn-ctl"><span id="bnN" aria-live="polite">1/${bannersImg.length}</span><button type="button" id="bnAnt" aria-label="Destaque anterior">‹</button><button type="button" id="bnProx" aria-label="Próximo destaque">›</button></div>
    </section>`;
  // um cartão de próximo passo, com a capa do passo
  // várias unidades no cadastro e alguma ainda sem escala: o passo é montar a próxima
  const faltam = dono && typeof unidadesFaltando === 'function' ? unidadesFaltando() : [];
  if (faltam.length) ps = { tit: `Falta a escala da ${esc(faltam[0])}`, txt: `Você cadastrou ${(conta.unidades_nomes || []).length} unidades. ${faltam.length === 1 ? 'Só falta esta.' : `Faltam ${faltam.length}: ${esc(faltam.join(', '))}.`} São as mesmas perguntas, uma unidade por vez.`,
    btn: 'Montar agora', ir: 'comecar', capa: 'gerar' };
  const passo = ps ? `<section class="prox" aria-labelledby="tProx"><span class="prox-capa">${capa('passo-' + ps.capa, true)}</span>
      <div class="prox-txt"><em class="nf-etq">Próximo passo</em><h2 id="tProx">${ps.tit}</h2><p>${ps.txt}</p><button class="btn" data-ir="${ps.ir}">${ps.btn} <span aria-hidden="true">→</span></button></div></section>` : '';
  // Aulas: o vídeo do app e as 8 da nova lei
  const lic = typeof licoes === 'function' ? licoes() : [];
  const vistas = typeof aulasVistas === 'function' ? aulasVistas() : new Set(), sub = n => vistas.has(n) ? 'Assistida' : 'Vídeo · 1 min';
  const aulas = [cartaoImg({ ir: 'aula/app', img: capa('aula-01'), tit: 'Aula 1: Como usar o app', sub: sub(1) }),
    ...lic.map((l, i) => cartaoImg({ ir: `aula/${i}`, img: capa('aula-' + String(i + 2).padStart(2, '0')), tit: `Aula ${i + 2}: ${l.tit.replace(/<[^>]+>/g, '')}`, sub: sub(i + 2) })),
    // aulas do app (banco de horas, folgas, virada): capa em HTML (capaAulaApp em aula.js)
    ...(typeof licoesApp === 'function' ? licoesApp() : []).map((l, i, _, n = lic.length + i + 2) => cartaoImg({ ir: `aula/${l.k}`, img: capaAulaApp(l, n), tit: `Aula ${n}: ${l.tit}`, sub: vistas.has(n) ? 'Assistida' : l.video ? 'Novo · Vídeo' : 'Novo · Leitura de 1 min' }))];
  // Seus materiais (liberado: baixar; não liberado: preço)
  const mats = (Array.isArray(extras) ? extras : []).filter(x => x.comprado || !window.APP_LOJA).map(x => cartaoImg({
    ...(x.comprado ? { ir: 'materiais' } : { href: typeof comEmail === 'function' ? comEmail(x.checkout) : x.checkout, alvo: true }),
    img: capa(CAPA_MAT[x.extra] || 'mat-kit'), tit: x.nome, sub: x.comprado ? 'Liberado' : reais(x.preco) }));
  v.innerHTML = `<div class="nf">
    ${carrosselImg}
    <header class="nf-oi"><p>Olá, <b>${esc(nomeCurto(eu.nome))}</b></p><h1>${esc(conta.empresa || 'Sua empresa')}</h1>
      <p class="nf-data">${dataLonga(hojeIso())}</p></header>
    ${p.contador_indicou && !jaViu('cont_ind') ? `<section class="cont-ind" id="contInd" aria-labelledby="tContInd"><img src="/img/mascote.svg" alt="">
      <div><h2 id="tContInd" >Seu contador indicou a Sua Escala 5x2</h2>
        <p>Libere o acesso de <b>${esc(p.contador_indicou.nome || p.contador_indicou.email)}</b> (${esc(p.contador_indicou.email)}). Ele vê a escala, as faltas e os atestados e recebe o fechamento do mês sem você mandar planilha. Ele não muda nada.</p>
        <div class="acoes"><button class="btn pq" id="contIndSim">Liberar acesso</button><button class="btn pq sec" id="contIndNao">Agora não</button></div></div></section>` : ''}
    ${passo}
    ${atual && p.unidades && !ehModoContador() ? `<div class="ini-baixo"><section class="ih2" id="iniHoje" aria-labelledby="tHoje"><h2 id="tHoje">Hoje</h2><p class="dica">Carregando…</p></section>${htmlProxFeriados()}</div>` : ''}
    ${fileira('fAula', 'Aprenda mais', aulas, '<button class="nf-ver" data-ir="aula">Ver todas</button>')}
    ${fileira('fMat', 'Ferramentas', mats, '<button class="nf-ver" data-ir="materiais">Ver todas</button>')}
  </div>`;
  ligaCarrosselImg(); animaContadores(v);
  if ($('#contIndSim')) {
    $('#contIndSim').onclick = async () => {
      try { const r = await api('/api/contabilidade/indicacao', {method: 'POST'}); marcaVisto('cont_ind'); $('#contInd')?.remove(); toast(`Pronto. ${r.nome || 'A contabilidade'} já tem acesso.`); carregaJornada(); }
      catch (e) { toast(e.message); }
    };
    $('#contIndNao').onclick = () => { marcaVisto('cont_ind'); $('#contInd')?.remove(); toast('Você libera depois em Menu → Fechamento → Acesso da contabilidade.'); };
  }
  pintaHoje(); ligaEscalinha(v); setTimeout(() => { if (!novaInterface() && !popIndicacao() && !popPush()) avisoFeriado(); }, 900);
}
// Início: quem trabalha e quem folga hoje em cada unidade (um resumo, não o quadro inteiro)
async function pintaHoje() {
  const el = $('#iniHoje'); if (!el || !atual) return;
  const hoje = hojeIso(), ano = +hoje.slice(0, 4), mes = +hoje.slice(5, 7);
  const lista = [atual, ...equipes.filter(x => x.id !== atual.id)];
  const linhas = await Promise.all(lista.map(async u => {
    try {
      const ss = await carregaMes(ano, mes, u.id); if (!ss.length) return { u };
      const q = quadroMes(ss, ano, mes, ctxU(u)), k = q.dias.findIndex(d => d.data === hoje);
      if (k < 0) return { u };
      const fer = q.dias[k].feriado, fechado = !q.dias[k].aberto || q.dias[k].ferFechado;
      const t = [], f = [], a = [];
      q.funcs.forEach((p, fi) => { const c = q.linhas[fi][k]; if (c === 'T') t.push(p.nome); else if (c === 'F') f.push(p.nome); else if (COD[c]) a.push(p.nome); });
      return { u, t, f, a, fer, fechado };
    } catch { return { u }; }
  }));
  if (!$('#iniHoje')) return;
  const fotos = l => `<span class="ih2-av">${l.slice(0, 5).map(n => avc(n, 'pq')).join('')}${l.length > 5 ? `<i class="ih2-mais">+${l.length - 5}</i>` : ''}</span>`;
  el.innerHTML = `<h2 id="tHoje">Hoje</h2>
    ${linhas.map(({ u, t, f, a, fer, fechado }) => `<button type="button" class="ih2-uni" data-im-un="${u.id}" title="${t && !fechado ? esc('Trabalham: ' + t.join(', ')) : ''}">
      <span class="ih2-nome"><b>${esc(u.nome)}</b><small>${!t ? 'sem escala neste mês' : fechado ? `${fer ? esc(fer) + ' · ' : ''}fechada hoje` : `${t.length} ${t.length === 1 ? 'trabalha' : 'trabalham'} · ${f.length} de folga${a.length ? ` · ${a.length} ${a.length === 1 ? 'ausente' : 'ausentes'}` : ''}`}</small></span>
      ${t && !fechado ? fotos(t) : fer ? `<span class="ih2-fer">${icoFer(fer)}</span>` : ''}<i class="ih2-seta" aria-hidden="true">›</i></button>`).join('')}`;
  $$('#iniHoje [data-im-un]').forEach(b => b.onclick = async () => { const id = +b.dataset.imUn; if (id !== atual.id) await trocaUnidade(id); ir('escala'); });
}
// próximos feriados da unidade (com o ícone); o aviso aparece quando falta uma semana
function proximosFeriados(dias = 400, u = atual) {
  if (!u) return [];
  const ctx = ctxU(u);
  return Escala.feriadosEntre(hojeIso(), soma(hojeIso(), dias), ctx).filter(f => f.tipo !== 'facultativo' && !f.removido)
    .map(f => ({ ...f, abre: Escala.feriadoAberto(f.data, ctx), ico: icoFer(f.nome) }));
}
const diasAte = d => Math.round((Date.parse(d + 'T12:00:00') - Date.parse(hojeIso() + 'T12:00:00')) / 864e5);
const quandoFer = d => { const n = diasAte(d); return n === 0 ? 'hoje' : n === 1 ? 'amanhã' : `em ${n} dias`; };
const diaSemFer = d => DIA_LONGO[(new Date(d + 'T12:00:00').getDay() + 6) % 7];
// Início: os próximos 3 feriados, com a ilustração de cada um
function htmlProxFeriados() {
  const l = proximosFeriados().slice(0, 3); if (!l.length) return '';
  return `<section class="pf" aria-labelledby="tPf"><div class="pf-topo"><h2 id="tPf">Próximos feriados</h2><button type="button" class="nf-ver" data-ir="feriados">Ver todos</button></div>
    <ul>${l.map(f => `<li><span class="pf-ico">${f.ico}</span><span class="pf-tx"><b>${esc(f.nome)}</b><small>${diaSemFer(f.data)}, ${dm(f.data)} · ${f.abre ? 'abre' : 'fecha'}</small></span><em>${quandoFer(f.data)}</em></li>`).join('')}</ul></section>`;
}
// Escalinha: a IA da escala, ainda bloqueada (prévia do que vai fazer)
function htmlEscalinha(folhaInteira = false) {
  const u = atual?.nome || 'sua unidade';
  return `<section class="esh ${folhaInteira ? 'esh-folha' : ''}" aria-labelledby="tEsh${folhaInteira ? 'F' : ''}">
    <div class="esh-tx"><span class="esh-selo"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>Em breve</span>
      <h2 id="tEsh${folhaInteira ? 'F' : ''}">Escalinha, o sócio da sua escala</h2>
      <p>Converse com a IA para montar a agenda. A Escalinha lê a escala e traz o resumo: dias com furo, banco de horas, férias, ausências e quem está perto do limite de domingos.</p>
      ${folhaInteira ? '<p class="dica">Estamos terminando a Escalinha. Quando ela chegar, aparece aqui no seu menu, sem custo a mais no seu plano.</p>' : '<button type="button" class="btn sec esh-bt" data-escalinha>Ver o que ela vai fazer</button>'}</div>
    <div class="esh-chat" aria-hidden="true"><img class="esh-masc" src="/img/mascote.svg" alt="" width="64" height="64">
      <p class="esh-b eu">Como está a escala desta semana?</p>
      <p class="esh-b ela"><b>Resumo de ${esc(u)}</b>Quinta tem um furo: 1 pessoa abaixo do mínimo. O Junior tem 6h no banco de horas. A Maria sai de férias dia 20.</p>
      <p class="esh-b ela curta">Quer que eu troque a folga da Ana para cobrir a quinta?</p>
      <div class="esh-campo"><span>Converse com a IA para montar a agenda</span><svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg></div></div>
  </section>`;
}
function abreEscalinha() { if (typeof ehModoContador === 'function' && ehModoContador()) return window.abrirSuporte ? window.abrirSuporte({ conversa: true }) : ir('central'); if (window.ir) return ir('escalinha'); folha(htmlEscalinha(true) + '<button class="btn cheio" data-fecha-folha style="margin-top:14px">Entendi</button>'); $$('#folha [data-fecha-folha]').forEach(b => b.onclick = fechaFolha); }
window.abreEscalinha = abreEscalinha;
function ligaEscalinha(raiz) { raiz.querySelectorAll('[data-escalinha]').forEach(b => b.onclick = abreEscalinha); }
function avisoFeriado() {
  if (!atual || ehModoContador() || $('#folha')?.open) return;
  const f = proximosFeriados(7)[0]; if (!f) return;
  const k = 'ferAvisado:' + atual.id + ':' + f.data; if (ler(k)) return; gravar(k, '1');
  folha(`<div class="fer-aviso"><span class="fer-aviso-ico" aria-hidden="true">${f.ico}</span><h2>${esc(f.nome)} ${quandoFer(f.data)}</h2>
    <p>${diaSemFer(f.data)}, ${dm(f.data)}. ${f.abre ? `${esc(atual.nome)} abre neste feriado: quem trabalhar recebe em dobro ou ganha outra folga (Lei 605/49).` : `${esc(atual.nome)} fecha: todos folgam, e as 2 folgas da semana continuam.`}</p>
    <button class="btn cheio" id="ferVer">Ver a semana</button><button class="btn sec" id="ferTodos" style="margin-top:8px">Todos os feriados</button></div>`);
  $('#ferVer').onclick = () => { fechaFolha(); semData = segundaDe(f.data); semana = null; ir('escala/semana'); };
  $('#ferTodos').onclick = () => { fechaFolha(); ir('feriados'); };
}
// Escala › Feriados: o calendário de feriados da unidade, com o ícone, quanto falta e se abre ou fecha
function telaFeriados() {
  const el = $('#ferCorpo'); if (!el) return;
  if (!atual) return ir('comecar');
  const lista = proximosFeriados(400);
  // agrupa por ano: os feriados se repetem todo ano, então cada ano vira um bloco com o título
  const anos = [...new Set(lista.map(f => f.data.slice(0, 4)))];
  const itemFer = f => `<li class="${f.abre ? 'abre' : 'fecha'}"><span class="fer-cal-ico" aria-hidden="true">${f.ico}</span>
      <div class="fer-cal-tx"><b>${esc(f.nome)}</b><small>${diaSemFer(f.data)}, ${br(f.data)} · ${TIPO_FER[f.tipo] || ''}</small></div>
      <span class="fer-cal-q">${quandoFer(f.data)}</span><span class="fer-cal-st">${f.abre ? 'Abre' : 'Fecha'}</span>
      <button type="button" class="btn-mini" data-fer-sem="${f.data}">Ver a semana</button></li>`;
  // outras datas (não são feriado): pontos facultativos e datas fortes do comércio, sem as que a unidade já marcou como feriado
  const ctx = ctxU(), hoje = hojeIso(), fim = soma(hoje, 400);
  const outras = Array.from({ length: +fim.slice(0, 4) - +hoje.slice(0, 4) + 1 }, (_, i) => +hoje.slice(0, 4) + i).flatMap(a => Escala.outrasDatas(a))
    .filter(o => o.data >= hoje && o.data <= fim && !Escala.feriado(o.data, ctx));
  const itemOutra = o => `<li class="outra ${o.tipo}"><span class="fer-cal-ico" aria-hidden="true">${icoFer(o.nome)}</span>
      <div class="fer-cal-tx"><b>${esc(o.nome)}</b><small>${diaSemFer(o.data)}, ${br(o.data)} · ${o.tipo === 'comercio' ? 'Data do comércio: movimento maior' : 'Ponto facultativo' + (o.obs ? ` (${o.obs.replace('ponto facultativo ', '')})` : '')}</small></div>
      <span class="fer-cal-q">${quandoFer(o.data)}</span><span class="fer-cal-st">Abre</span>
      <button type="button" class="btn-mini" data-fer-sem="${o.data}">Ver a semana</button></li>`;
  el.innerHTML = `${anos.map(a => { const fs = lista.filter(f => f.data.startsWith(a)), os = outras.filter(o => o.data.startsWith(a)); return `<h2 class="fer-ano">${a}<small>${plural(fs.length, 'feriado', 'feriados')}${a === hoje.slice(0, 4) ? ' até o fim do ano' : ''}</small></h2><ul class="fer-cal">${fs.map(itemFer).join('')}</ul>
      ${os.length ? `<h3 class="fer-outras">Outras datas de ${a}<small>Não são feriado: a unidade abre normalmente. Nas datas do comércio o movimento costuma ser maior, vale reforçar a escala.</small></h3><ul class="fer-cal">${os.map(itemOutra).join('')}</ul>` : ''}`; }).join('') || '<p class="dica">Nenhum feriado nos próximos meses.</p>'}
    <div class="nota" style="margin-top:14px"><b>Semana com feriado:</b> se a unidade fecha, todos folgam no feriado e as 2 folgas da semana continuam (o feriado é um descanso pago à parte, Lei 605/49). Por isso a semana do Natal e a do Ano Novo têm 3 dias sem trabalho. Se precisar de gente, marque que a unidade abre no feriado: quem trabalhar recebe em dobro ou ganha outra folga. No comércio, abrir em feriado depende da convenção coletiva.</div>
    ${podeEditar() ? '<p style="margin-top:12px"><button type="button" class="btn sec" data-ir="funcionamento">Escolher em quais feriados a unidade abre</button></p>' : ''}`;
  $$('[data-fer-sem]').forEach(b => b.onclick = () => { semData = segundaDe(b.dataset.ferSem); semana = null; ir('escala/semana'); });
}
// escala mandada para a equipe (qualquer saída: WhatsApp, PDF, Excel, link...) marca o passo do progresso
let enviadaMarcada = false;
window.marcaEnviada = () => {
  if (enviadaMarcada || !podeEditar() || progresso?.escala_enviada) return;
  enviadaMarcada = true; api('/api/inicio/enviada', { method: 'POST' }).then(async () => { if (progresso) progresso.escala_enviada = true; await carregaJornada(); if (ultGuia) pintaGuia(...ultGuia); }).catch(() => { enviadaMarcada = false; });
};

// ================= menu lateral (computador) e gaveta (celular) =================
// O mesmo #lateral é a barra fixa no computador e, abaixo de 1024px, a gaveta que desliza da esquerda.
// Cinco itens, iguais nos dois: Início · Escala · Colaboradores · Fechamento · Mais.
function itensMenu() {
  const mc = ehModoContador(), cont = conta.papel === 'contador', dono = conta.papel === 'dono', ed = podeEditar();
  // grupo: [rota principal, título, subitens [[rota, título]]]. Os subitens abrem embaixo do item (sanfona), no computador e no celular.
  const escala = ['escala', 'Escala', [['escala', 'Dia'], ['escala/semana', 'Semana'], ['escala/mes', 'Mês'], ['feriados', 'Feriados'],
    ...(ed ? [['escala/publicar', 'Enviar escala']] : [])]];
  const colab = ['colaboradores', 'Colaboradores', [['colaboradores', 'Colaboradores'], ['colaboradores/ausencias', 'Ausências'], ['colaboradores/ferias', 'Férias'], ['colaboradores/funcoes', 'Funções'], ...(!mc ? [['colaboradores/setores', 'Setores']] : []), ['colaboradores/banco', 'Banco de horas']]];
  const fech = ['fechamento', 'Fechamento', [['fechamento', 'Fechar competência'], ...(dono ? [['fechamento/contabilidade', 'Acesso da contabilidade']] : [])]];
  const rel = ['relatorios', 'Relatórios', REL_TIPOS.map(([t, n]) => [t ? 'relatorios/' + t : 'relatorios', n])];
  const config = ['configuracoes', 'Configurações', [...(!mc && ed ? [['funcionamento', 'Funcionamento']] : []), ['unidades', 'Unidades e empresas'], ...(dono ? [['empresa', 'Dados da empresa']] : []),
    ['configuracoes/aparencia', 'Aparência'], ['conta', 'Minha conta']]];
  // Ferramentas: os materiais vendidos à parte; o que a pessoa comprou ganha um brilho ao lado do nome
  const ex = (window.extrasMenu || []).filter(x => x.comprado || !window.APP_LOJA);
  const ferr = !mc && ex.length ? ['materiais', 'Ferramentas', ex.map(x => [`materiais/${x.extra}`, NOME_FERR[x.extra] || x.nome, x.comprado])] : null;
  const principal = mc ? [['contador', 'Suas empresas']] : cont ? [...(eu?.contador ? [['contador', 'Suas empresas']] : []), fech, rel, escala, colab] : [['inicio', 'Início'], escala, colab, fech, rel, ...(ferr ? [ferr] : [])];
  const recursos = [['aula', 'Aprenda mais'], ['noticias', 'Notícias']];
  // Meu Escala 5x2: o plano (pagamentos, extras, renovar) e indicar para outros empresários
  const meu = mc || cont ? null : ['plano', 'Minha Escala 5x2', [['plano', 'Meu plano'], ...(window.APP_IOS ? [] : [['indique', 'Indique e ganhe']])]];
  return { principal, recursos, config, meu };
}
// relatórios do menu e das abas de #relatorios (a tela fica em relatorios.js)
const REL_TIPOS = [['', 'Resumo do mês'], ['domingos', 'Domingos e feriados'], ['ausencias', 'Ausências'], ['banco', 'Banco de horas'], ['cobertura', 'Cobertura por dia']];
const NOME_FERR = { kit_rh: 'Kit RH', calculadora: 'Calculadora de custo', plaquinhas: 'Plaquinhas de aviso' };
// extras (comprados ou não) para o grupo Ferramentas do menu: carrega uma vez e repinta o menu
window.extrasMenu = null;
function carregaExtrasMenu() {
  if (window.extrasMenu || ehModoContador() || conta?.papel === 'contador') return;
  window.extrasMenu = [];
  api('/api/extras').then(l => { window.extrasMenu = Array.isArray(l) ? l : []; pintaLateral(); const [v, e] = (rotaAtual || '').split('/'); if (v) marcaLateral(v, e); }).catch(() => { window.extrasMenu = null; });
}
const gruposAbertos = () => { try { return new Set(JSON.parse(ler('menuAberto') || '[]')); } catch { return new Set(); } };
// ícones de linha do menu (desenho próprio, 24x24, traço)
const ICO_MENU = {
  inicio: '<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>',
  noticias: '<path d="M5 5.5h11.5v13a1.5 1.5 0 0 0 1.5 1.5H6.5A1.5 1.5 0 0 1 5 18.5z"/><path d="M16.5 9H19v9.5a1.5 1.5 0 0 1-3 0M8 9h5.5M8 12.5h5.5M8 16h3.5"/>',
  contador: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 12h18"/>',
  escala: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17.5h2"/>',
  colaboradores: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 20c.6-3.4 3-5.4 6-5.4s5.4 2 6 5.4"/><path d="M15.5 5.6a3 3 0 0 1 0 5.8M17.5 14.9c1.9.6 3.1 2.3 3.5 5.1"/>',
  fechamento: '<path d="M7 3.5h7l4.5 4.5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-15.5a1 1 0 0 1 1-1z"/><path d="M14 3.5V8h4.5M9 14.5l2 2 4-4.5"/>',
  relatorios: '<path d="M4 20.5h16"/><rect x="5.5" y="12" width="3" height="6" rx=".6"/><rect x="10.5" y="7" width="3" height="11" rx=".6"/><rect x="15.5" y="9.5" width="3" height="8.5" rx=".6"/>',
  aula: '<rect x="3" y="5" width="18" height="13" rx="2"/><path d="m10.5 9 4 2.5-4 2.5zM8 21h8"/>',
  feriados: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M12 12.5l1.1 2.2 2.4.3-1.7 1.7.4 2.4-2.2-1.2-2.2 1.2.4-2.4-1.7-1.7 2.4-.3z"/>',
  materiais: '<path d="M3.5 7a1.5 1.5 0 0 1 1.5-1.5h4.2l2 2.2H19a1.5 1.5 0 0 1 1.5 1.5v8.8A1.5 1.5 0 0 1 19 19.5H5A1.5 1.5 0 0 1 3.5 18z"/><path d="M12 10.5v5.5M9.6 13.8 12 16.2l2.4-2.4"/>',
  plano: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>',
  configuracoes: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>',
  ajuda: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.7M12 17h.01"/>',
  recolher: '<path d="M11 7l-5 5 5 5M18 7l-5 5 5 5"/>',
  sair: '<path d="M14 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l-4-4 4-4M6 12h10"/>'
};
const icoMenu = r => `<svg class="lat-ico" viewBox="0 0 24 24" aria-hidden="true">${ICO_MENU[r] || ICO_MENU.inicio}</svg>`;
// computador: o menu pode ficar recolhido (só os ícones); a escolha fica salva no aparelho
const menuRecolhido = () => !celular.matches && ler('menuRecolhido') === '1';
function aplicaRecolhido() {
  const r = menuRecolhido();
  document.body.classList.toggle('menu-recolhido', r);
  // o nome do item só aparece como dica quando o menu está recolhido (aberto, o texto já está ali)
  $$('#lateral [data-tip]').forEach(x => r ? x.title = x.dataset.tip : x.removeAttribute('title'));
  const b = $('#lateral [data-recolher]');
  if (b) { b.setAttribute('aria-expanded', String(!r)); b.title = r ? 'Abrir menu' : ''; const t = b.querySelector('.lat-txt'); if (t) t.textContent = r ? 'Abrir menu' : 'Recolher menu'; }
}
function pintaLateral() {
  const el = $('#lateral'); if (!el) return;
  const mc = ehModoContador(), { principal, recursos, config, meu } = itensMenu(), abertos = gruposAbertos();
  // subitem: só texto; item de topo: ícone + texto (o texto vira dica quando o menu está recolhido)
  const sub = ([r, t, brilho]) => `<button type="button" class="lat-item sub" data-ir="${r}" data-lat="${r}"><span>${t}${brilho ? '<svg class="lat-brilho" viewBox="0 0 24 24" role="img" aria-label="comprado"><title>Você tem acesso</title><path d="M12 2.5l2.8 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17.4l-6 3.5 1.5-6.8-5.2-4.6 6.9-.7z"/></svg>' : ''}</span></button>`;
  const item = x => {
    const [r, t, subs] = x;
    if (!Array.isArray(subs)) return `<button type="button" class="lat-item" data-ir="${r}" data-lat="${r}" data-tip="${t}">${icoMenu(r)}<span class="lat-txt">${t}</span></button>`;
    const aberto = abertos.has(r);
    return `<div class="lat-grupo ${aberto ? 'aberto' : ''}" data-grupo="${r}">
      <button type="button" class="lat-item lat-g" data-lat="${r}" aria-expanded="${aberto}" aria-controls="lg-${r}" data-tip="${t}">${icoMenu(r)}<span class="lat-txt">${t}</span><i class="lat-chev" aria-hidden="true"></i></button>
      <div class="lat-sub" id="lg-${r}" role="group" aria-label="${t}" ${aberto ? '' : 'inert'}><div class="lat-sub-in">${subs.map(sub).join('')}</div></div></div>`;
  };
  el.innerHTML = `<div class="lat-emp"><img class="lat-logo" src="/img/logo-escuro-completo.webp?v=1" alt="" width="814" height="148">${conta.logo_em && !mc ? `<img class="lat-emp-logo" src="/api/empresa/logo?v=${encodeURIComponent(conta.logo_em)}" alt="Logomarca de ${esc(conta.empresa || 'sua empresa')}">` : ''}<small>${mc ? 'Escritório' : conta.papel === 'dono' ? 'Empresa' : 'Você é ' + (PAPEL[conta.papel] || 'gestor').toLowerCase()}</small><b>${esc(mc ? eu.nome : conta.empresa || 'Sua empresa')}</b>
      <button type="button" class="gav-x so-gaveta" data-fecha-gaveta aria-label="Fechar o menu">×</button></div>
    <div class="lat-busca so-gaveta">${htmlBusca('gav')}</div>
    ${!mc ? `<button type="button" class="lat-item lat-esh${location.hash === '#escalinha' ? ' on' : ''}" data-escalinha-menu data-tip="Escalinha, a IA da escala"><img class="lat-ico" src="/img/mascote.svg" alt="" width="24" height="24"><span class="lat-txt">Escalinha <small>IA</small></span></button>` : ''}
    <nav aria-label="Seções">${principal.map(item).join('')}
      <p class="lat-sec">Recursos</p>${recursos.map(item).join('')}
      ${meu ? `<p class="lat-sec">Sua conta</p>${item(meu)}` : ''}</nav>
    <div class="lat-pe"><nav aria-label="Conta" class="lat-baixo">${item(config)}<button type="button" class="lat-item" data-ir="central" data-lat="central" data-tip="Central de ajuda">${icoMenu('ajuda')}<span class="lat-txt">Central de ajuda</span></button></nav>
      <button type="button" class="lat-item lat-recolher" data-recolher aria-controls="lateral">${icoMenu('recolher')}<span class="lat-txt">Recolher menu</span></button>
      <button type="button" class="lat-item lat-sair-btn" data-sair data-tip="Sair do app">${icoMenu('sair')}<span class="lat-txt">Sair do app</span></button></div>`;
  aplicaRecolhido();
}
function abreGrupo(g, abrir, salvar = true) {
  const el = $(`#lateral [data-grupo="${g}"]`); if (!el) return;
  el.classList.toggle('aberto', abrir);
  el.querySelector('.lat-g').setAttribute('aria-expanded', String(abrir));
  el.querySelector('.lat-sub').inert = !abrir;
  if (salvar) { const s = gruposAbertos(); abrir ? s.add(g) : s.delete(g); gravar('menuAberto', JSON.stringify([...s])); }
}
// destaca o item da tela atual (o subitem exato quando houver) e abre o grupo dela
function marcaLateral(v, extra) {
  const grupoDe = { indique: 'plano', feriados: 'escala', funcionamento: 'configuracoes', unidades: 'configuracoes', setores: 'colaboradores', empresa: 'configuracoes', conta: 'configuracoes', instalar: 'configuracoes', comecar: 'inicio', cadastro: 'inicio' };
  const exato = extra && extra !== 'dia' && !(v === 'configuracoes' && extra !== 'aparencia') ? `${v}/${extra}` : v;
  const grupo = grupoDe[v] || v;
  $$('#lateral .lat-item').forEach(b => { b.classList.remove('on'); b.removeAttribute('aria-current'); });
  const sub = $(`#lateral .lat-item.sub[data-lat="${exato}"]`) || (grupoDe[v] ? $(`#lateral .lat-item.sub[data-lat="${v}"]`) : null);
  const alvo = sub || $(`#lateral .lat-item:not(.sub)[data-lat="${grupo}"]`);
  if (alvo) { alvo.classList.add('on'); alvo.setAttribute('aria-current', 'page'); }
  const g = $(`#lateral [data-grupo="${grupo}"]`);
  $$('#lateral .lat-g').forEach(b => b.classList.remove('dentro'));
  if (g) { g.querySelector('.lat-g').classList.add('dentro'); if (!g.classList.contains('aberto')) abreGrupo(grupo, true, false); }
  ligaBusca();
}
// Mais › Unidades e empresas: trocar de unidade, criar unidade, trocar ou cadastrar empresa
function telaUnidades() {
  const v = $('#v-unidades'), ed = podeEditar(), mc = ehModoContador();
  const marca = (u) => u.logo_em ? `<span class="un-mini"><img src="/api/equipes/${u.id}/logo?v=${encodeURIComponent(u.logo_em)}" alt=""></span>` : `<span class="un-mini">${esc(iniciaisDe(u.nome))}</span>`;
  const item = (attr, t, d, ini = '') => `<li><button ${attr}>${ini}<span>${t}${d ? `<small>${d}</small>` : ''}</span><span class="seta">›</span></button></li>`;
  const outras = eu.contas.filter(c => c.id !== conta.id);
  // uma lista só: as unidades desta empresa, as outras empresas e os botões de criar
  v.innerHTML = `<button class="voltar" data-ir="configuracoes">‹ Configurações</button><h1>Unidades e empresas</h1>
    <p class="sub">Cada unidade tem os próprios colaboradores e a própria escala. Toque para abrir.</p>
    <ul class="menu un-lista">${mc ? '' : equipes.map(e => item(`data-un="${e.id}"`, esc(e.nome), `${esc(conta.empresa || 'Sua empresa')}${e.cnpj ? ' · CNPJ ' + Cadastro.mascaraCnpj(e.cnpj) : ''} · ${plural(+e.total || 0, 'colaborador', 'colaboradores')}${e.id === atual?.id ? ' · aberta agora' : ''}`, marca(e))).join('')}
      ${outras.map(c => item(`data-conta="${c.id}"`, esc(c.id === eu.id && eu.contador && !eu.empresa ? 'Meu escritório' : c.empresa || 'Minha empresa'), `Outra empresa · ${PAPEL[c.papel]}`, `<span class="un-mini emp">${esc(iniciaisDe(c.empresa || 'E'))}</span>`)).join('')}
      ${!mc && ed ? item('data-ir="comecar/unidade"', 'Nova unidade', 'Outra loja ou filial desta empresa', '<span class="un-mini mais">+</span>') : ''}
      ${item('id="unOutra"', 'Cadastrar outra empresa', 'Outro CNPJ ou a empresa de um cliente', '<span class="un-mini mais">+</span>')}</ul>`;
  $$('#v-unidades [data-un]').forEach(b => b.onclick = () => trocaUnidade(+b.dataset.un));
  $$('#v-unidades [data-conta]').forEach(b => b.onclick = () => { gravar('conta', b.dataset.conta); gravar('unidade', ''); location.hash = ''; location.reload(); });
  $('#unOutra').onclick = folhaOutraEmpresa;
}

const celular = matchMedia('(max-width: 1023.98px)');
let gavetaVolta = null;
const gavetaAberta = () => document.body.classList.contains('gaveta');
function gavetaEstado() {
  const g = $('#lateral'), aberta = gavetaAberta(), cel = celular.matches;
  g.inert = cel && !aberta;
  if (cel && aberta) { g.setAttribute('role', 'dialog'); g.setAttribute('aria-modal', 'true'); }
  else { g.removeAttribute('role'); g.removeAttribute('aria-modal'); }
  $('#btnMenu').setAttribute('aria-expanded', String(aberta));
  $('#btnMenu').setAttribute('aria-label', aberta ? 'Fechar o menu' : 'Abrir o menu');
  $('#principal').inert = cel && aberta;
}
function abreGaveta() {
  if (!celular.matches || document.body.classList.contains('modo-foco') || gavetaAberta()) return;
  gavetaVolta = document.activeElement;
  document.body.classList.add('gaveta'); gavetaEstado();
  const g = $('#lateral'); g.scrollTop = 0;
  (g.querySelector('nav [aria-current]') || g.querySelector('nav button'))?.focus({ preventScroll: true });
}
function fechaGaveta(devolveFoco = true) {
  if (!gavetaAberta()) return;
  document.body.classList.remove('gaveta');
  const g = $('#lateral'); g.style.transform = ''; g.classList.remove('arrastando'); $('#gavFundo').style.opacity = '';
  gavetaEstado();
  if (devolveFoco) {
    const volta = gavetaVolta && document.contains(gavetaVolta) && gavetaVolta.offsetParent && !g.contains(gavetaVolta) ? gavetaVolta : $('#btnMenu');
    volta.focus({ preventScroll: true });
  }
}
// liga a gaveta depois que app.js define $ e sair()
document.addEventListener('DOMContentLoaded', () => {
  $('#btnMenu').onclick = () => (gavetaAberta() ? fechaGaveta() : abreGaveta());
  $('#gavFundo').onclick = () => fechaGaveta();
  $('#lateral').addEventListener('click', e => {
    if (e.target.closest('[data-fecha-gaveta]')) fechaGaveta();
    else if (e.target.closest('[data-sair]')) sair();
    else if (e.target.closest('[data-escalinha-menu]')) { fechaGaveta(false); ir('escalinha'); }
    else if (e.target.closest('[data-recolher]')) { gravar('menuRecolhido', menuRecolhido() ? '' : '1'); aplicaRecolhido(); }
    else if (e.target.closest('.lat-g')) {
      const g = e.target.closest('.lat-grupo');
      // menu recolhido: o grupo leva direto para a primeira tela dele
      if (menuRecolhido()) ir(g.querySelector('.lat-item.sub')?.dataset.ir || g.dataset.grupo);
      else abreGrupo(g.dataset.grupo, !g.classList.contains('aberto'));
    }
  });
  // menu do usuário no topo (computador): Minha conta e Sair
  const bu = $('#btnUser'), mu = $('#menuUser');
  const fechaMu = () => { mu.hidden = true; bu.setAttribute('aria-expanded', 'false'); };
  bu.onclick = e => { e.stopPropagation(); const abre = mu.hidden; mu.hidden = !abre; bu.setAttribute('aria-expanded', String(abre)); if (abre) mu.querySelector('button')?.focus(); };
  document.addEventListener('click', e => { if (!mu.hidden && !mu.contains(e.target)) fechaMu(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !mu.hidden) { fechaMu(); bu.focus(); } });
  mu.addEventListener('click', e => { if (e.target.closest('[data-sair]')) sair(); fechaMu(); });
  celular.addEventListener('change', () => { if (!celular.matches) fechaGaveta(false); gavetaEstado(); });
  document.addEventListener('keydown', e => {
    if (!gavetaAberta()) return;
    if (e.key === 'Escape') { e.preventDefault(); fechaGaveta(); return; }
    if (e.key !== 'Tab') return;
    // foco preso dentro da gaveta
    const f = [...$('#lateral').querySelectorAll('button, a[href]')].filter(x => !x.disabled && x.offsetParent);
    if (!f.length) return;
    const i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && (i === -1 || i === f.length - 1)) { e.preventDefault(); f[0].focus(); }
  });
  // arrastar para a esquerda fecha (a gaveta acompanha o dedo)
  (() => {
    let x0 = 0, y0 = 0, dx = 0, t0 = 0, modo = null;
    const g = $('#lateral'), fundo = $('#gavFundo');
    const comeca = e => { if (!gavetaAberta()) return; const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; dx = 0; t0 = Date.now(); modo = null; };
    const move = e => {
      if (!gavetaAberta() || modo === 'v') return;
      const t = e.touches[0], ddx = t.clientX - x0, ddy = t.clientY - y0;
      if (!modo) {
        if (Math.abs(ddx) < 8 && Math.abs(ddy) < 8) return;
        modo = Math.abs(ddx) > Math.abs(ddy) && ddx < 0 ? 'h' : 'v';
        if (modo === 'v') return;
        g.classList.add('arrastando');
      }
      dx = Math.min(0, ddx);
      g.style.transform = `translateX(${dx}px)`;
      fundo.style.opacity = String(Math.max(0, 1 + dx / g.offsetWidth));
      e.preventDefault();
    };
    const fim = () => {
      if (modo !== 'h') { modo = null; return; }
      modo = null; g.classList.remove('arrastando');
      if (dx < -g.offsetWidth * 0.3 || (dx < -30 && Date.now() - t0 < 250)) fechaGaveta();
      else { g.style.transform = ''; fundo.style.opacity = ''; }
    };
    [g, fundo].forEach(el => {
      el.addEventListener('touchstart', comeca, { passive: true });
      el.addEventListener('touchmove', move, { passive: false });
      el.addEventListener('touchend', fim);
      el.addEventListener('touchcancel', fim);
    });
  })();
  gavetaEstado();
});

// ---------- animações pequenas ----------
const semMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// números que contam até o valor (só o texto muda; nada de layout)
function animaContadores(raiz) {
  if (!raiz || semMovimento()) return;
  raiz.querySelectorAll('[data-conta]').forEach(el => {
    const alvo = +el.dataset.conta; if (!(alvo > 0)) return;
    const t0 = performance.now(), dur = Math.min(900, 400 + alvo * 30);
    const passo = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(alvo * e); if (k < 1) requestAnimationFrame(passo); };
    el.textContent = '0'; requestAnimationFrame(passo);
  });
}
// esqueleto com brilho enquanto a semana carrega
const esqueletoSemana = () => `<div class="esq" aria-busy="true" aria-label="Carregando a escala"><i style="--h:56px"></i>
  <div class="esq-dias">${'<i style="--h:56px"></i>'.repeat(7)}</div><i style="--h:22px;width:60%"></i>
  <i style="--h:120px"></i><i style="--h:90px"></i></div>`;

// ================= "Como a escala foi montada" (fica no fim da Escala) =================
// O padrão por função em números, o rodízio do domingo e os ajustes que a lei obrigou. A liberação futura passa por podePersonalizar().
function podePersonalizar(c) { return !!c; } // hoje liberado para todos (preço do plano ainda não definido)
const ddmm = d => `${d.slice(8)}/${d.slice(5, 7)}`;
function htmlComoMontada(e, si) {
  const sem = e.dados[si] || e.dados[0], fs = e.funcionarios, ab = e.abertos;
  let funcoes = (atual.funcoes || []).filter(f => f.n > 0);
  if (!funcoes.length) { // unidade antiga, sem o quiz por função: agrupa pelo cargo
    const g = {}; fs.forEach(f => { const k = f.cargo || 'Equipe'; g[k] = (g[k] || 0) + 1; });
    funcoes = Object.entries(g).map(([nome, n]) => ({nome, n}));
  }
  const ds = Escala.domingoSemanasDe(atual.setor);
  const cards = funcoes.map(f => {
    const membros = fs.map((x, i) => (x.cargo || 'Equipe') === f.nome ? i : -1).filter(i => i >= 0);
    const porDia = DIAS.map((d, k) => ab[k] ? membros.filter(i => sem[i]?.[k] === 'T').length : null);
    const chips = [`<span>${plural(membros.length || f.n, 'colaborador', 'colaboradores')}</span>`];
    if (f.dias) chips.push(`<span>${f.dias} dias por semana</span>`);
    if (f.entrada && f.saida) {
      const j = jornadaDe({...f, intervalo: f.intervalo || 0});
      chips.push(`<span class="v">${Escala.hm(j.dia / 60)} por dia · ${Escala.hm(j.semana)} por semana</span>`, `<span>${hora(f.entrada)} às ${hora(f.saida)}${f.intervalo ? `, ${Escala.hm(f.intervalo / 60)} de intervalo` : ''}</span>`);
    }
    const fo = f.folga || {modo: 'rodizio'};
    chips.push(`<span>Folgas: ${fo.modo === 'fixa' ? 'fixas em ' + fo.dias.map(d => DIAS[d]).join(' e ') : fo.modo === 'preferidos' ? 'de preferência ' + fo.dias.map(d => DIAS[d]).join(', ') : 'em rodízio'}</span>`);
    if (f.minimo) chips.push(`<span>Mínimo de ${f.minimo} por dia</span>`);
    return `<article class="res-func"><h3>${esc(f.nome)}<small>${plural(membros.length || f.n, 'colaborador', 'colaboradores')}</small></h3>
      <div class="res-chips">${chips.join('')}</div>
      <p class="dica">Trabalhando em cada dia, nesta semana</p>
      <div class="res-dia">${DIAS.map((d, k) => porDia[k] == null ? `<span class="x">${d}<b>–</b></span>` : `<span>${d}<b>${porDia[k]}</b></span>`).join('')}</div></article>`;
  }).join('');
  const domingo = ab[6] ? `<div class="cartao" style="margin-top:12px"><b>Domingo em rodízio</b><p style="margin-top:4px">${ds === 3 ? 'No comércio, cada colaborador folga pelo menos 1 a cada 3 domingos (Lei 10.101).' : `Cada colaborador folga pelo menos 1 a cada ${ds} domingos (Portaria MTE 2.041/2026).`}
    Nas próximas ${e.dados.length} semanas: ${e.dados.map((w, s) => `${ddmm(Escala.somaDias(e.inicio, s * 7 + 6))}, ${plural(w.filter(x => x[6] === 'F').length, 'folga', 'folgas')}`).join(' · ')}.</p></div>` : '';
  const ajustes = (e.ajustes || []).length ? `<div class="cartao" style="margin-top:12px"><b>Ajustes da lei do domingo</b><p class="dica" style="margin:4px 0 6px">Nessas semanas a folga escolhida deu lugar ao domingo, como determina a lei.</p>
    <ul class="res-folgas">${e.ajustes.slice(0, 5).map(a => `<li>${esc(a.texto)}</li>`).join('')}</ul>${e.ajustes.length > 5 ? `<details><summary>e mais ${e.ajustes.length - 5} ${e.ajustes.length - 5 === 1 ? 'ajuste' : 'ajustes'}</summary><ul class="res-folgas">${e.ajustes.slice(5).map(a => `<li>${esc(a.texto)}</li>`).join('')}</ul></details>` : ''}</div>` : '';
  return `<details class="como"><summary>Como a escala foi montada</summary><div class="res-funcs">${cards}</div>${domingo}${ajustes}</details>`;
}

// ================= nova interface: aviso uma vez + tour pelo menu =================
const CHAVE_NOVA = 'novaInterface4';
// o que mudou: cada item com o ícone do menu onde ele mora (o tour mostra o caminho depois)
const NOVIDADES = [
  ['relatorios', 'Relatórios', 'Resumo do mês, domingos e feriados trabalhados, ausências, banco de horas e cobertura por dia. Com planilha e impressão.'],
  ['escala', 'Escala mais clara', 'Escolha como ver (quadro, por colaborador ou agenda), a semana em colunas e um aviso vermelho se algo sair da lei.'],
  ['feriados', 'Feriados e datas', 'Além dos feriados, as datas fortes do comércio: Dia das Mães, Black Friday, vésperas de Natal.'],
  ['fechamento', 'Fechamento', 'Uma lista do que conferir antes de fechar e o aviso de quando a contabilidade abriu ou baixou.'],
  ['materiais', 'Ferramentas no app', 'Calculadora e Plaquinhas abrem direto aqui. O que você tem fica com uma estrelinha.'],
  ['ajuda', 'A Escalinha te ajuda', 'Ela fica no canto da tela. Travou em algo? Toque nela e pergunte.'],
];
// visto = uma vez por conta (servidor, vale em qualquer aparelho) e também no aparelho (localStorage)
const jaViu = k => !!(eu?.vistos?.[k] || ler(k));
function marcaVisto(k) {
  gravar(k, '1');
  if (eu) eu.vistos = { ...(eu.vistos || {}), [k]: new Date().toISOString() };
  api('/api/eu/visto', { method: 'POST', body: { chave: k } }).catch(() => {});
}
function novaInterface() {
  if (ehModoContador() || conta?.papel === 'contador' || $('#folha')?.open) return false;
  if (jaViu(CHAVE_NOVA)) { if (!eu?.vistos?.[CHAVE_NOVA]) marcaVisto(CHAVE_NOVA); return false; }
  marcaVisto(CHAVE_NOVA);
  // conta nova (acabou de montar a escala): não tem "o que mudou", tem "conheça o app"
  const nova = (eu?.dias_uso || 0) <= 1;
  folha(`<div class="ni"><div class="ni-topo" aria-hidden="true"><img src="/img/mascote.svg" alt="" width="96" height="96"><span class="ni-conf"></span></div>
    <h2>${nova ? 'Conheça seu app em 1 minuto' : 'Chegou coisa nova na sua escala'}</h2>
    <p>${nova ? 'Sua escala já está pronta. Veja onde fica cada coisa no menu.' : 'Veja o que mudou e onde fica cada coisa no menu.'}</p>
    ${nova ? '' : `<ul class="ni-grade">${NOVIDADES.map(([ic, t, tx]) => `<li>${ic === 'ajuda' ? '<img class="ni-ico ni-ze" src="/img/mascote.svg" alt="" width="30" height="30">' : icoMenu(ic).replace('lat-ico', 'ni-ico')}<div><b>${t}</b><span>${tx}</span></div></li>`).join('')}</ul>`}
    <button class="btn cheio" id="niTour">${nova ? 'Me mostra (1 minuto)' : 'Me mostra onde fica (1 minuto)'}</button>
    <button class="btn sec cheio" id="niDepois" style="margin-top:8px">Agora não</button>
    <p class="dica" style="margin-top:10px;text-align:center">Para ver de novo, busque "tour" no topo.</p></div>`);
  $('#niTour').onclick = () => { fechaFolha(); setTimeout(tourInterface, 250); };
  $('#niDepois').onclick = fechaFolha;
  return true;
}

// Indique e ganhe só faz sentido para quem paga o mensal: o desconto é no próximo pagamento.
// Anual e sem vencimento não têm o que ganhar, então não veem banner, cartão nem pop-up.
function ganhaIndicando() {
  return conta?.papel === 'dono' && !ehModoContador() && !window.APP_LOJA && eu?.plano === 'mensal';
}
window.ganhaIndicando = ganhaIndicando;
const CHAVE_INDICA = 'indica_pop';
// pop-up de indicação: uma vez por conta, depois de 1 semana de conta e 3 dias usando o app
function popIndicacao() {
  if (!ganhaIndicando() || jaViu(CHAVE_INDICA) || $('#folha')?.open || $('#tour')) return false;
  const dias = eu?.criado_em ? (Date.now() - new Date(eu.criado_em)) / 864e5 : 0;
  if (dias < 7 || (eu?.dias_uso || 0) < 3) return false;
  marcaVisto(CHAVE_INDICA);
  folha(`<div class="ni pi"><div class="ni-topo" aria-hidden="true"><img src="/img/mascote.svg" alt="" width="96" height="96"></div>
    <h2>Conhece outro dono de loja que vai sair da 6x1?</h2>
    <p>Mande seu link. Cada empresa que comprar por ele dá <b>10% de desconto</b> no seu próximo mês.</p>
    <div class="pi-link" id="piLink">Carregando seu link…</div>
    <button class="btn cheio" id="piZap" disabled>Mandar no WhatsApp</button>
    <button class="btn sec cheio" id="piCopia" style="margin-top:8px" disabled>Copiar link</button>
    <button class="btn-link cheio" id="piDepois" style="margin-top:6px">Agora não</button>
    <p class="dica" style="margin-top:8px;text-align:center">Fica em Menu → Minha Escala 5x2 → Indique e ganhe.</p></div>`);
  $('#piDepois').onclick = fechaFolha;
  api('/api/indicacao').then(d => {
    if (!d?.link || !$('#piLink')) return;
    const msg = `A partir de 16 de dezembro toda empresa tem que sair da 6x1 e usar a escala 5x2. Achei um app que monta a escala dentro da nova lei em 2 minutos, respondendo umas perguntas. Vale a pena: ${d.link}`;
    $('#piLink').textContent = d.link.replace(/^https?:\/\//, '');
    $('#piZap').disabled = $('#piCopia').disabled = false;
    $('#piZap').onclick = () => { open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank', 'noopener'); fechaFolha(); };
    $('#piCopia').onclick = () => copiar(d.link, 'Link copiado.');
  }).catch(() => { const l = $('#piLink'); if (l) l.textContent = 'Seu link fica em Menu → Minha Escala 5x2 → Indique e ganhe.'; });
  return true;
}
function tourInterface() {
  // passo com "!" no começo procura na página inteira (fora do menu), ex.: a Escalinha da ajuda
  const passos = [
    ['[data-lat="inicio"]', 'Início', 'Seu painel: o próximo passo, quem trabalha hoje em cada unidade e os próximos feriados.'],
    ['[data-grupo="escala"]', 'Escala', 'Dia, Semana e Mês, com "Visualizar por" para escolher o jeito de ver. Aqui também ficam Feriados e o Enviar escala para a equipe.'],
    ['[data-grupo="colaboradores"]', 'Colaboradores', 'A equipe, Ausências, Férias, Funções, Setores e Banco de horas.'],
    ['[data-grupo="fechamento"]', 'Fechamento', 'Confira a lista, feche o mês e veja quando a contabilidade abriu ou baixou.'],
    ['[data-grupo="relatorios"]', 'Relatórios', 'Novo. Resumo do mês, domingos e feriados trabalhados, ausências, banco de horas e cobertura por dia. Baixe a planilha ou imprima.'],
    ['[data-grupo="materiais"]', 'Ferramentas', 'Kit RH, Calculadora de custo e Plaquinhas de aviso, direto no app. O que você tem fica com uma estrelinha.'],
    ['[data-escalinha-menu]', 'Escalinha', 'Converse com a IA da escala: ela lê a sua escala, explica a lei, mostra onde mudar cada coisa e já entrega o PDF ou a imagem. Pode falar por áudio.'],
    ['[data-lat="aula"]', 'Aprenda mais', 'As aulas do app e da nova lei, em vídeos curtos.'],
    ['[data-grupo="plano"]', 'Minha Escala 5x2', window.APP_IOS ? 'Seu plano, até quando ele vale e os pagamentos.' : 'Seu plano, os pagamentos e o Indique e ganhe: 10% de desconto a cada empresa indicada que comprar.'],
    ['[data-grupo="configuracoes"]', 'Configurações', 'Funcionamento de cada unidade, Unidades e empresas, Dados da empresa, Aparência e Minha conta.'],
    ['!#spFab', 'A Escalinha te ajuda', 'Ficou com dúvida em qualquer tela? Toque na Escalinha aqui no canto e pergunte. Se precisar, ela chama o suporte no WhatsApp.'],
  ].filter(([s]) => s[0] === '!' ? !celular.matches && document.querySelector(s.slice(1)) : $('#lateral ' + s));
  if (!passos.length) return;
  const cel = celular.matches;
  if (cel) abreGaveta();
  if (document.body.classList.contains('menu-recolhido')) { gravar('menuRecolhido', ''); aplicaRecolhido(); }
  $('#tour')?.remove();
  const t = document.createElement('div'); t.id = 'tour'; t.setAttribute('role', 'dialog'); t.setAttribute('aria-modal', 'true'); t.setAttribute('aria-labelledby', 'tourTit');
  t.innerHTML = `<div class="tour-luz"></div><div class="tour-card"><div class="tour-prog" aria-hidden="true">${passos.map(() => '<i></i>').join('')}</div><small id="tourN"></small><h3 id="tourTit"></h3><p id="tourTx"></p>
    <div class="tour-bts"><button type="button" class="btn-link" id="tourSai">Sair do tour</button><span><button type="button" class="btn sec" id="tourVolta">Voltar</button><button type="button" class="btn" id="tourVai">Próximo</button></span></div></div>`;
  document.body.appendChild(t);
  let i = 0;
  const fim = () => { t.remove(); document.removeEventListener('keydown', tecla, true); removeEventListener('resize', mostra); if (cel) fechaGaveta(false); };
  const mostra = () => {
    const [sel, tit, tx] = passos[i], alvo = sel[0] === '!' ? document.querySelector(sel.slice(1)) : $('#lateral ' + sel); if (!alvo) return fim();
    t.querySelectorAll('.tour-prog i').forEach((x, j) => x.classList.toggle('on', j <= i));
    alvo.scrollIntoView({ block: 'nearest' });
    const r = alvo.getBoundingClientRect(), luz = t.querySelector('.tour-luz'), card = t.querySelector('.tour-card');
    Object.assign(luz.style, { left: r.left - 4 + 'px', top: r.top - 4 + 'px', width: r.width + 8 + 'px', height: Math.min(r.height, 52) + 8 + 'px' });
    $('#tourN').textContent = `${i + 1} de ${passos.length}`; $('#tourTit').textContent = tit; $('#tourTx').textContent = tx;
    $('#tourVolta').hidden = i === 0; $('#tourVai').textContent = i === passos.length - 1 ? 'Terminar' : 'Próximo';
    if (!cel && sel[0] === '!') { card.style.left = Math.max(12, r.left - 360) + 'px'; card.style.top = Math.max(12, r.top - card.offsetHeight - 12) + 'px'; }
    else if (!cel) { card.style.left = Math.min(r.right + 18, innerWidth - 360) + 'px'; card.style.top = Math.max(12, Math.min(r.top - 10, innerHeight - card.offsetHeight - 12)) + 'px'; }
    card.classList.remove('entra'); void card.offsetWidth; card.classList.add('entra');
    $('#tourVai').focus({ preventScroll: true });
  };
  const tecla = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fim(); } else if (e.key === 'ArrowRight') $('#tourVai').click(); else if (e.key === 'ArrowLeft' && i) $('#tourVolta').click(); };
  $('#tourVai').onclick = () => { if (++i >= passos.length) { fim(); toast('Pronto! Qualquer dúvida, toque na Escalinha no canto da tela.'); } else mostra(); };
  $('#tourVolta').onclick = () => { i = Math.max(0, i - 1); mostra(); };
  $('#tourSai').onclick = fim;
  document.addEventListener('keydown', tecla, true); addEventListener('resize', mostra);
  setTimeout(mostra, cel ? 320 : 30);
}
window.tourInterface = tourInterface;

// carrossel dos banners em imagem: arrasta (scroll-snap), pontos, passa sozinho a cada 6s
// (para com toque, mouse ou foco; não passa sozinho com movimento reduzido)
function ligaCarrosselImg() {
  const t = $('#bnTrilho'); if (!t) return;
  const itens = [...t.children], n = itens.length;
  const reduz = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const idx = () => Math.round(t.scrollLeft / t.clientWidth);
  t.classList.add('anima');
  const vai = i => t.scrollTo({ left: ((i + n) % n) * t.clientWidth, behavior: reduz() ? 'auto' : 'smooth' });
  const marca = () => { const i = idx(); itens.forEach((x, j) => x.classList.toggle('ativo', j === i)); $('#bnN').textContent = `${i + 1}/${n}`; };
  t.onscroll = () => { cancelAnimationFrame(t.raf); t.raf = requestAnimationFrame(marca); };
  marca();
  $('#bnAnt').onclick = () => vai(idx() - 1);
  $('#bnProx').onclick = () => vai(idx() + 1);
  clearInterval(ligaCarrosselImg.t);
  if (n < 2 || reduz()) return;
  let parado = false;
  const caixa = t.closest('.bn-car'), para = () => { parado = true; }, volta = () => { parado = false; };
  caixa.addEventListener('pointerenter', para); caixa.addEventListener('pointerleave', volta);
  t.addEventListener('touchstart', para, { passive: true }); t.addEventListener('touchend', () => setTimeout(volta, 4000));
  caixa.addEventListener('focusin', para); caixa.addEventListener('focusout', volta);
  ligaCarrosselImg.t = setInterval(() => {
    if (!document.body.contains(t)) return clearInterval(ligaCarrosselImg.t);
    if (!parado && !document.hidden) vai(idx() + 1);
  }, 6000);
}

// ================= avisos no celular (web push; no app da Google Play aparecem como do app) =================
const pushPossivel = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const b64u8 = b => { const p = '='.repeat((4 - b.length % 4) % 4), r = atob((b + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, c => c.charCodeAt(0)); };
async function pushInscricao() { try { const r = await navigator.serviceWorker.getRegistration('/'); return r ? await r.pushManager.getSubscription() : null; } catch { return null; } }
async function ativaPush() {
  if (window.APP_IOS) { const ok = await AppIOS.ativaAvisos(); toast(ok ? 'Pronto. Os avisos chegam no iPhone mesmo com o app fechado.' : 'Os avisos estão desligados. Libere em Ajustes, Notificações, Sua Escala 5x2.'); pintaPush(); return ok; }
  if (!pushPossivel()) { toast('Este aparelho não recebe avisos. No Android, use o app da Google Play.'); return false; }
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') { toast(perm === 'denied' ? 'Os avisos estão bloqueados. Libere nas configurações do celular: Apps → Sua Escala 5x2 → Notificações.' : 'Tudo bem. Dá para ativar depois pelo sino.'); pintaPush(); return false; }
  try {
    const reg = await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready;
    const { chave } = await api('/api/push/chave');
    const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u8(chave) });
    await api('/api/push/inscrever', { method: 'POST', body: { inscricao: sub.toJSON(), android: !!window.APP_ANDROID } });
    toast('Pronto. Os avisos chegam no celular mesmo com o app fechado.'); pintaPush(); return true;
  } catch (err) { toast('Não deu para ativar os avisos neste aparelho.'); console.error(err); return false; }
}
// linha no painel do sino: aparece enquanto o aparelho não recebe os avisos
async function pintaPush() {
  const el = $('#notPush'); if (!el) return;
  if (window.APP_IOS) {
    const est = await AppIOS.estadoAvisos();
    el.hidden = est !== 'perguntar' && est !== 'negado'; if (el.hidden) return;
    el.innerHTML = est === 'negado' ? '<span>Avisos desligados neste iPhone. Libere em Ajustes, Notificações, Sua Escala 5x2.</span>'
      : '<span>Receba estes avisos no iPhone, mesmo com o app fechado.</span><button type="button" class="btn pq" id="notPushBtn">Ativar</button>';
    const b = $('#notPushBtn'); if (b) b.onclick = e => { e.stopPropagation(); ativaPush(); };
    return;
  }
  const ativo = pushPossivel() && Notification.permission === 'granted' && await pushInscricao();
  if (!pushPossivel() || ativo) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = Notification.permission === 'denied'
    ? '<span>Avisos bloqueados neste aparelho. Libere em Configurações do celular → Apps → Notificações.</span>'
    : '<span>Receba estes avisos no celular, mesmo com o app fechado.</span><button type="button" class="btn pq" id="notPushBtn">Ativar</button>';
  const b = $('#notPushBtn'); if (b) b.onclick = e => { e.stopPropagation(); ativaPush(); };
}
// pop-up uma vez por conta, no app da Google Play ou instalado na tela inicial (no computador fica só a linha do sino)
const CHAVE_PUSH = 'push_pop';
function popPush() {
  const instalado = window.APP_ANDROID || matchMedia('(display-mode: standalone)').matches;
  const cabe = window.APP_IOS ? window.AppIOS?.podePerguntar() : instalado && pushPossivel() && Notification.permission === 'default';
  if (!cabe || jaViu(CHAVE_PUSH) || $('#folha')?.open || $('#tour')) return false;
  if ((eu?.dias_uso || 0) < 1 && !eu?.vistos?.[CHAVE_NOVA]) return false;
  marcaVisto(CHAVE_PUSH);
  const cont = conta?.papel === 'contador';
  folha(`<div class="ni"><div class="ni-topo" aria-hidden="true"><img src="/img/mascote.svg" alt="" width="96" height="96"></div>
    <h2>Quer receber os avisos no celular?</h2>
    <p>${cont ? 'Quando um cliente liberar o acesso ou fechar a competência, chega um aviso, mesmo com o app fechado.' : 'Quando alguém da equipe pedir troca de folga, o gerente lançar uma ausência ou a contabilidade baixar o fechamento, chega um aviso, mesmo com o app fechado.'}</p>
    <button class="btn cheio" id="ppAtivar">Ativar avisos</button>
    <button class="btn sec cheio" id="ppDepois" style="margin-top:8px">Agora não</button>
    <p class="dica" style="margin-top:10px;text-align:center">Dá para ativar depois pelo sino, no topo.</p></div>`);
  $('#ppAtivar').onclick = async () => { fechaFolha(); await ativaPush(); };
  $('#ppDepois').onclick = fechaFolha;
  return true;
}
window.popPush = popPush;

// ================= notificações (sino no topo) =================
let notifs = { itens: [], nao_lidas: 0 };
const quando = d => {
  const min = Math.round((Date.now() - new Date(d)) / 6e4);
  if (min < 1) return 'agora'; if (min < 60) return `há ${min} min`; if (min < 24 * 60) return `há ${Math.round(min / 60)} h`;
  if (min < 48 * 60) return 'ontem'; const x = new Date(d); return `${String(x.getDate()).padStart(2, '0')}/${String(x.getMonth() + 1).padStart(2, '0')}`;
};
async function carregaNotificacoes() {
  if (!conta || document.hidden) return;
  try { notifs = await api('/api/notificacoes'); } catch { return; }
  pintaSino();
}
function pintaSino() {
  const n = notifs.nao_lidas, b = $('#sinoN');
  b.textContent = n > 9 ? '9+' : n; b.classList.toggle('hide', !n);
  $('#btnSino').setAttribute('aria-label', n ? `Notificações: ${n} ${n === 1 ? 'nova' : 'novas'}` : 'Notificações');
  $('#notTodas').classList.toggle('hide', !n);
  $('#notLista').innerHTML = notifs.itens.length ? notifs.itens.map(x => `<button type="button" class="not-item ${x.lida ? '' : 'nova'}" data-nid="${x.id}" data-link="${esc(x.link || '')}">
      <i aria-hidden="true"></i><b>${esc(x.titulo)}</b>${x.texto ? `<span>${esc(x.texto)}</span>` : ''}<small>${quando(x.criado_em)}${x.lida ? '' : ' · nova'}</small></button>`).join('')
    : '<p class="not-vazio">Nada por aqui ainda. Os avisos da sua escala aparecem aqui.</p>';
}
function abrePainelNot(abrir) {
  const p = $('#painelNot'), f = $('#notFundo');
  p.hidden = !abrir; f.hidden = !abrir; $('#btnSino').setAttribute('aria-expanded', String(abrir));
  if (abrir) { carregaNotificacoes(); pintaPush(); (p.querySelector('.not-item') || $('#notTodas')).focus({ preventScroll: true }); }
}
document.addEventListener('DOMContentLoaded', () => {
  $('#btnSino').onclick = e => { e.stopPropagation(); abrePainelNot($('#painelNot').hidden); };
  $('#notFundo').onclick = () => abrePainelNot(false);
  document.addEventListener('click', e => { if (!$('#painelNot').hidden && !e.target.closest('.topo-sino')) abrePainelNot(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#painelNot').hidden) { abrePainelNot(false); $('#btnSino').focus(); } });
  $('#notTodas').onclick = async () => {
    await api('/api/notificacoes/lidas', { method: 'POST' }).catch(() => {});
    notifs.itens.forEach(x => x.lida = true); notifs.nao_lidas = 0; pintaSino();
  };
  $('#notLista').onclick = async e => {
    const b = e.target.closest('.not-item'); if (!b) return;
    const x = notifs.itens.find(i => i.id === +b.dataset.nid);
    if (x && !x.lida) { x.lida = true; notifs.nao_lidas = Math.max(0, notifs.nao_lidas - 1); pintaSino(); api(`/api/notificacoes/${x.id}/lida`, { method: 'POST' }).catch(() => {}); }
    abrePainelNot(false);
    if (b.dataset.link) ir(b.dataset.link);
  };
  setInterval(carregaNotificacoes, 90e3);
  document.addEventListener('visibilitychange', carregaNotificacoes);
});

// ================= foto de perfil (Mais › Minha conta) =================
// Corta no centro com zoom, reduz para 256x256 (WebP; JPEG se o navegador não gerar WebP) e manda para o servidor.
let fotoEm = null;
const iniciaisDe = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(x => x[0] || '').join('').toUpperCase() || '?';
const avatar = (id, nome, v) => `<span class="av"><b>${esc(iniciaisDe(nome))}</b>${v ? `<img src="/api/usuarios/${id}/foto?v=${encodeURIComponent(new Date(v).getTime())}" alt="" onerror="this.remove()">` : ''}</span>`;
const meuAvatar = () => avatar(eu.id, eu.nome || eu.email, fotoEm);
async function carregaFoto() {
  try { fotoEm = (await api('/api/eu/foto/info')).foto_em; } catch { fotoEm = null; }
  pintaAvatares();
}
function pintaAvatares() {
  if (!eu) return;
  if ($('#btnUser')) $('#btnUser').innerHTML = meuAvatar();
  const q = $('#lateral .lat-quem i'); if (q) q.innerHTML = meuAvatar();
  if ($('#fpAvatar')) { $('#fpAvatar').innerHTML = meuAvatar(); $('#fpTirar').classList.toggle('hide', !fotoEm); }
}
document.addEventListener('DOMContentLoaded', () => {
  let img = null;
  const cv = $('#fpCanvas'), ctx = cv.getContext('2d');
  const desenha = () => {
    if (!img) return;
    const z = +$('#fpZoom').value, esc0 = Math.max(256 / img.width, 256 / img.height) * z;
    const w = img.width * esc0, h = img.height * esc0;
    const sobra = Math.max(0, h - 256);
    ctx.clearRect(0, 0, 256, 256); ctx.drawImage(img, (256 - w) / 2, (256 - h) / 2 - (+$('#fpY').value) * sobra / 2, w, h);
  };
  $('#fpArquivo').onchange = () => {
    const f = $('#fpArquivo').files[0]; $('#fpErro').textContent = '';
    if (!f) return;
    if (!/^image\//.test(f.type)) { $('#fpErro').textContent = 'Escolha uma imagem.'; return; }
    const url = URL.createObjectURL(f), im = new Image();
    im.onload = () => { img = im; $('#fpZoom').value = 1; $('#fpY').value = im.height > im.width ? -0.6 : 0; $('#fpCorte').classList.remove('hide'); desenha(); URL.revokeObjectURL(url); };
    im.onerror = () => { $('#fpErro').textContent = 'Não foi possível abrir essa imagem.'; };
    im.src = url;
  };
  $('#fpZoom').oninput = desenha; $('#fpY').oninput = desenha;
  $('#fpCancelar').onclick = () => { img = null; $('#fpCorte').classList.add('hide'); $('#fpArquivo').value = ''; };
  const blob = (tipo, q) => new Promise(r => cv.toBlob(r, tipo, q));
  $('#fpSalvar').onclick = async () => {
    const b = $('#fpSalvar'); b.disabled = true; $('#fpErro').textContent = '';
    try {
      let arq = null;
      for (const q of [0.85, 0.7, 0.55]) { arq = await blob('image/webp', q); if (!arq || arq.type !== 'image/webp') break; if (arq.size <= 40 * 1024) break; }
      if (!arq || arq.type !== 'image/webp') arq = await blob('image/jpeg', 0.82);
      const r = await fetch('/api/eu/foto', { method: 'PUT', credentials: 'same-origin', headers: { 'Content-Type': arq.type }, body: arq });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.erro || 'Não foi possível salvar a foto.');
      fotoEm = j.foto_em; img = null; $('#fpCorte').classList.add('hide'); $('#fpArquivo').value = '';
      pintaAvatares(); toast('Foto salva.');
    } catch (err) { $('#fpErro').textContent = err.message; }
    b.disabled = false;
  };
  $('#fpTirar').onclick = async () => {
    if (!confirm('Remover a foto de perfil?')) return;
    await api('/api/eu/foto', { method: 'DELETE' }).catch(() => {});
    fotoEm = null; pintaAvatares(); toast('Foto removida.');
  };
});

// ================= busca de páginas (topo no computador, gaveta no celular) =================
// Procura nas telas do menu e em palavras que o cliente usa ("férias", "pdf", "senha", "renovar"...).
const BUSCA_EXTRA = [
  ['colaboradores/ausencias', 'Ausências', 'atestado falta afastamento licenca folga extra'],
  ['colaboradores/ferias', 'Férias', 'ferias descanso anual 30 dias'],
  ['colaboradores/funcoes', 'Funções', 'funcao funcoes cargo cargos caixa gerente cozinha cadastrar funcao'],
  ['colaboradores/banco', 'Banco de horas', 'banco de horas hora extra compensar compensacao saldo credito atraso'],
  ['escala', 'Trocar uma folga', 'trocar folga mudar folga ajustar escala dia'],
  ['escala/publicar', 'Enviar escala', 'imprimir pdf whatsapp imagem excel planilha csv link da equipe compartilhar baixar'],
  ['conta', 'Minha conta', 'senha email e-mail foto nome'],
  ['empresa', 'Dados da empresa', 'logo cores cnpj razao social endereco'],
  ['funcionamento', 'Funcionamento', 'feriado horario abre fecha dias minimo cobertura domingo'],
  ['fechamento/contabilidade', 'Acesso da contabilidade', 'contador contabilidade escritorio convite'],
  ['plano', 'Meu plano', 'pagamento fatura renovar anual mensal plano vencimento historico compra extras'],
  ['materiais', 'Ferramentas', 'plaquinha plaquinhas kit rh calculadora custo modelos materiais'],
  ['aula', 'Aprenda mais', 'aula aulas video lei 5x2 6x1 curso'],
  ['noticias', 'Notícias', 'noticias noticia clt lei jornada governo stf ministerio trabalho'],
  ['relatorios', 'Relatórios', 'relatorio relatorios resumo do mes dias trabalhados domingos trabalhados feriados trabalhados ausencias cobertura quantos trabalham'],
  ['relatorios/domingos', 'Domingos e feriados trabalhados', 'domingo domingos feriado trabalhado pagar em dobro rodizio'],
  ['relatorios/cobertura', 'Cobertura por dia', 'cobertura quantos trabalham dia com pouca gente movimento'],
  ['feriados', 'Feriados', 'feriado natal ano novo carnaval calendario'],
  ['colaboradores/setores', 'Setores', 'setor acougue caixa cozinha'],
  ['unidades', 'Unidades e empresas', 'nova unidade filial loja outra empresa trocar empresa'],
  ['indique', 'Indique e ganhe', 'indicar indicacao link amigo comissao ganhar'],
  ['configuracoes', 'Recomeçar do zero', 'zerar apagar reiniciar recomecar comecar de novo resetar'],
];
const semAcento = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
function htmlBusca(id) {
  return `<div class="busca" role="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>
    <input id="busca-${id}" type="search" placeholder="Buscar no app" autocomplete="off" enterkeyhint="go" aria-label="Buscar páginas no app" role="combobox" aria-autocomplete="list" aria-controls="buscaRes-${id}" aria-expanded="false">
    <div class="busca-res" id="buscaRes-${id}" role="listbox" aria-label="Resultados" hidden></div></div>`;
}
function paginasBusca() {
  const { principal, recursos, config, meu } = itensMenu(), lista = [], visto = new Set();
  const add = (r, t, onde = '', chaves = '') => { const k = r + '|' + t; if (visto.has(k)) return; visto.add(k); lista.push({ r, t, onde, chaves: semAcento(`${t} ${onde} ${chaves}`) }); };
  [...principal, ...recursos, ...(meu ? [meu] : []), config].forEach(([r, t, subs]) => {
    if (!subs) return add(r, t);
    add(r, t); subs.forEach(([sr, st]) => add(sr, st, t));
  });
  const pode = new Set(lista.map(x => x.r));
  BUSCA_EXTRA.forEach(([r, t, k]) => { if (pode.has(r)) add(r, t, '', k); });
  if (!ehModoContador() && typeof funcs !== 'undefined' && Array.isArray(funcs)) funcs.forEach(f => add('colaboradores', f.nome, 'Colaborador', f.cargo || ''));
  add('central', 'Central de ajuda', '', 'ajuda suporte duvida whatsapp atendimento perguntas frequentes como faz');
  if (!ehModoContador()) add('escalinha', 'Escalinha, a IA da escala', '', 'ia inteligencia artificial chat conversar perguntar assistente');
  if (!ehModoContador()) add('#tour', 'Tour da nova interface', '', 'tour onde fica menu novo nova interface mudou guia');
  return lista;
}
function ligaBusca() {
  $$('.busca input:not([data-ok])').forEach(inp => {
    inp.dataset.ok = '1';
    const res = inp.parentElement.querySelector('.busca-res');
    let itens = [], sel = 0;
    const fecha = () => { res.hidden = true; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); };
    const vai = x => {
      fecha(); inp.value = ''; inp.blur();
      if (x.r === '#tour') { fechaGaveta(false); tourInterface(); return; }
      fechaGaveta(); ir(x.r);
    };
    const pinta = () => {
      const t = semAcento(inp.value.trim());
      if (!t) { fecha(); return; }
      const ps = t.split(/\s+/);
      itens = paginasBusca().filter(x => ps.every(p => x.chaves.includes(p)))
        .sort((a, b) => (semAcento(b.t).startsWith(t) ? 1 : 0) - (semAcento(a.t).startsWith(t) ? 1 : 0)).slice(0, 8);
      sel = 0;
      res.innerHTML = itens.length ? itens.map((x, i) => `<button type="button" role="option" id="${res.id}-${i}" data-i="${i}" aria-selected="${i === sel}" tabindex="-1"><b>${esc(x.t)}</b>${x.onde ? `<small>${esc(x.onde)}</small>` : ''}</button>`).join('')
        : `<p class="busca-nada">Nada com "${esc(inp.value.trim())}". Tente outra palavra ou abra a Central de ajuda.</p>`;
      res.hidden = false; inp.setAttribute('aria-expanded', 'true');
      if (itens.length) inp.setAttribute('aria-activedescendant', `${res.id}-0`);
    };
    const marca = () => { res.querySelectorAll('[role=option]').forEach((b, i) => b.setAttribute('aria-selected', String(i === sel))); inp.setAttribute('aria-activedescendant', `${res.id}-${sel}`); res.querySelector(`[data-i="${sel}"]`)?.scrollIntoView({ block: 'nearest' }); };
    inp.addEventListener('input', pinta);
    inp.addEventListener('focus', () => { if (inp.value.trim()) pinta(); });
    inp.addEventListener('keydown', e => {
      if (e.key === 'Escape') { if (!res.hidden) { e.stopPropagation(); fecha(); } else inp.blur(); return; }
      if (res.hidden || !itens.length) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % itens.length; marca(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + itens.length) % itens.length; marca(); }
      else if (e.key === 'Enter') { e.preventDefault(); vai(itens[sel]); }
    });
    res.addEventListener('mousedown', e => e.preventDefault()); // não perde o foco antes do clique
    res.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) vai(itens[+b.dataset.i]); });
    inp.addEventListener('blur', () => setTimeout(fecha, 120));
  });
}
document.addEventListener('DOMContentLoaded', () => {
  const lat = $('#lateral');
  const tb = $('#topoBusca'); if (tb) { tb.innerHTML = htmlBusca('topo'); ligaBusca(); }
  const aj = $('#btnTopoAjuda'); if (aj) aj.onclick = () => { if (window.ir) ir('central'); else location.href = '/ajuda'; };
  // atalho: "/" leva para a busca (fora de campos de texto)
  document.addEventListener('keydown', e => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || /input|textarea|select/i.test(document.activeElement?.tagName || '') || document.activeElement?.isContentEditable) return;
    const b = $('#busca-topo'); if (b && b.offsetParent) { e.preventDefault(); b.focus(); }
  });
  celular.addEventListener('change', () => { if (typeof conta !== 'undefined' && conta && rotaAtual) { pintaLateral(); const [v, x] = rotaAtual.split('/'); marcaLateral(v, x); } });
});

// ---------- Notícias: o que saiu sobre escala, jornada e CLT (as mesmas do blog, com a fonte original) ----------
let noticiasCache = null;
const carregaNoticias = () => noticiasCache || (noticiasCache = api('/api/noticias').catch(() => { noticiasCache = null; return []; }));
const lerVista = () => { try { return localStorage.getItem('noticiasVistas') || ''; } catch { return ''; } };
// bolinha no item do menu quando chegou notícia que a pessoa ainda não viu
async function marcaNoticiasNovas() {
  const l = await carregaNoticias(); const nova = l[0] && l[0].publicado > lerVista();
  $$('.lat-item[data-lat="noticias"]').forEach(b => b.classList.toggle('tem-novo', !!nova));
}
async function telaNoticias() {
  const el = $('#notCorpo'); if (!el) return;
  el.innerHTML = '<p class="dica">Carregando…</p>';
  const l = await carregaNoticias();
  try { if (l[0]) localStorage.setItem('noticiasVistas', l[0].publicado); } catch {}
  $$('.lat-item[data-lat="noticias"]').forEach(b => b.classList.remove('tem-novo'));
  if (!l.length) { el.innerHTML = '<p class="vazio">As primeiras notícias chegam em breve. Todo dia sai uma nova aqui.</p>'; return; }
  const dt = d => { const [a, m, dd] = d.split('-'); return `${+dd} de ${MES[+m - 1]} de ${a}`; };
  el.innerHTML = `<ul class="nt-lista">${l.map((n, i) => `<li class="nt-item${i ? '' : ' nt-dest'}">
      ${n.foto ? `<img src="${esc(n.foto)}" alt="" width="1200" height="630" loading="${i ? 'lazy' : 'eager'}" decoding="async">` : ''}
      <div><time datetime="${n.publicado}">${dt(n.publicado)}</time><h2>${esc(n.titulo)}</h2><p>${esc(n.resumo)}</p>
      <p class="nt-links">${window.APP_IOS ? '' : `<a class="btn sec" href="${esc(n.url)}" target="_blank" rel="noopener">Ler o resumo completo</a>`}${n.fonte_url ? `<a class="nt-fonte" href="${esc(n.fonte_url)}" target="_blank" rel="noopener nofollow">Fonte: ${esc(n.fonte_nome || 'matéria original')} ↗</a>` : ''}</p></div></li>`).join('')}</ul>
    <p class="dica" style="margin-top:14px">Resumos feitos pela equipe Sua Escala 5x2 a partir de matérias e publicações oficiais. Na dúvida, confira com sua contabilidade.</p>`;
}

// ================= Central de ajuda (#central) =================
// Diferente da Escalinha (conversa com a IA) e das Aulas (vídeos): aqui ficam as respostas prontas,
// por assunto, com o botão que leva à tela certa. A base é a mesma do suporte (suporte/faq.js).
function carregaFaqCentral() {
  if (window.SuporteFAQ) return Promise.resolve(window.SuporteFAQ);
  return new Promise((ok, falha) => {
    const s = document.createElement('script'); s.src = '/suporte/faq.js?v=9'; s.async = true;
    s.onload = () => window.SuporteFAQ ? ok(window.SuporteFAQ) : falha(new Error('Não foi possível abrir a Central de ajuda.'));
    s.onerror = () => falha(new Error('Não foi possível abrir a Central de ajuda. Confira a internet e tente de novo.'));
    document.head.appendChild(s);
  });
}
async function telaCentral(cat) {
  const el = $('#centralCorpo'); if (!el) return;
  el.innerHTML = '<p class="dica">Carregando…</p>';
  let F; try { F = await carregaFaqCentral(); } catch (e) { el.innerHTML = `<p class="vazio">${esc(e.message)}</p>`; return; }
  const mc = ehModoContador();
  const pergunta = q => `<details class="ca-q" id="ca-${esc(q.id)}"><summary>${esc(q.p)}</summary><div class="ca-r"><p>${esc(q.r)}</p>${q.ir ? `<button type="button" class="btn sec" data-ir="${esc(q.ir)}">${esc(q.botao || 'Ir para a tela')}</button>` : ''}</div></details>`;
  el.innerHTML = `<div class="ca-atalhos">
      <button type="button" class="ca-at" data-ir="aula">${icoMenu('aula')}<b>Aulas</b><span>Vídeos curtos de como usar o app e da nova lei.</span></button>
      ${mc ? '' : `<button type="button" class="ca-at" data-ir="escalinha"><img src="/img/mascote.svg" alt="" width="30" height="30"><b>Escalinha</b><span>Não achou aqui? Pergunte para a IA da escala, por texto ou áudio.</span></button>`}
      <button type="button" class="ca-at" data-ca-suporte>${icoMenu('ajuda')}<b>Falar com o suporte</b><span>Uma pessoa da nossa equipe continua pelo WhatsApp.</span></button>
    </div>
    <label class="ca-busca"><input type="search" id="caBusca" aria-label="Buscar na Central de ajuda" placeholder="Busque: trocar folga, férias, 12x36, contador…" autocomplete="off"></label>
    <div id="caLista"></div>`;
  const lista = $('#caLista');
  const pintaTudo = () => {
    lista.innerHTML = `<nav class="ca-cats" aria-label="Assuntos">${F.CATEGORIAS.map(c => `<a href="#central/${esc(c.id)}" data-cat="${esc(c.id)}">${esc(c.nome)}</a>`).join('')}</nav>`
      + F.CATEGORIAS.map(c => `<section class="ca-cat" id="cat-${esc(c.id)}"><h2>${esc(c.nome)}</h2><p class="sub">${esc(c.resumo || '')}</p>${c.perguntas.map(pergunta).join('')}</section>`).join('');
  };
  pintaTudo();
  const busca = $('#caBusca');
  busca.oninput = () => {
    const t = busca.value.trim();
    if (t.length < 2) return pintaTudo();
    const ach = F.buscar(t, 12);
    lista.innerHTML = ach.length ? `<section class="ca-cat"><h2>Resultados</h2>${ach.map(pergunta).join('')}</section>`
      : `<p class="vazio">Nada sobre "${esc(t)}" por aqui.${mc ? '' : ' <button type="button" class="link" data-ir="escalinha">Pergunte para a Escalinha</button>.'}</p>`;
    const d1 = lista.querySelector('details'); if (d1 && ach.length === 1) d1.open = true;
  };
  el.onclick = e => {
    const a = e.target.closest('[data-cat]');
    if (a) { e.preventDefault(); const s = $('#cat-' + a.dataset.cat); if (s) { s.scrollIntoView({ block: 'start', behavior: 'smooth' }); s.querySelector('details')?.setAttribute('open', ''); } return; }
    if (e.target.closest('[data-ca-suporte]') && window.abrirSuporte) window.abrirSuporte({ conversa: true });
  };
  if (cat) {
    const alvo = $('#cat-' + CSS.escape(cat)) || $('#ca-' + CSS.escape(cat));
    if (alvo) { if (alvo.tagName === 'DETAILS') alvo.open = true; else alvo.querySelector('details')?.setAttribute('open', ''); requestAnimationFrame(() => alvo.scrollIntoView({ block: 'start' })); }
  }
}
