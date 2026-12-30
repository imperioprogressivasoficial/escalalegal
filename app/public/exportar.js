// Sua Escala 5x2 — a tabela pronta e as saídas: ver, PDF, Excel (.xlsx), imagem (JPG), WhatsApp e texto.
// Tudo é gerado no próprio aparelho, sem biblioteca de fora. Usa as variáveis do app.js (atual, conta, semana, semData...).

// ---------- o período: 4 semanas a partir da semana aberta ----------
async function carregaPeriodo(n = 4, todos = false) {
  const sems = [];
  for (let k = 0; k < n; k++) {
    const d = soma(semData, 7 * k);
    const r = k === 0 && semana?.inicio === semData ? semana : await api(`/api/equipes/${atual.id}/semana?data=${d}`);
    if (!r.escala) break;
    const e = r.escala;
    // com um setor escolhido na Escala, publica só o setor (e o mínimo dele)
    // olhinho: quem foi escondido não sai na escala enviada (a escala individual ainda pode mandar para a pessoa)
    const idx = e.funcionarios.map((_, i) => i).filter(i => (typeof naVisao !== 'function' || naVisao(e.funcionarios[i])) && (todos || !e.funcionarios[i].oculto));
    sems.push({inicio: d, funcionarios: idx.map(i => e.funcionarios[i]), abertos: e.abertos, minimo: typeof minVisto === 'function' ? minVisto(e.minimo) : e.minimo, linhas: idx.map(i => e.dados[r.semana][i]), ajustes: e.ajustes || []});
  }
  return sems;
}
// tira das semanas quem está com o olhinho fechado (só para a escala enviada)
const semOcultos = sems => (sems || []).map(w => { const k = w.funcionarios.map((f, i) => f?.oculto ? -1 : i).filter(i => i >= 0); return k.length === w.funcionarios.length ? w : {...w, funcionarios: k.map(i => w.funcionarios[i]), linhas: k.map(i => w.linhas[i])}; });
const rotuloCel = (c, aberto) => c === 'P' ? '–' : !aberto ? 'Fechado' : c === 'T' ? 'Trabalha' : c === 'F' ? 'FOLGA' : (COD[c] || '');
const fimSemana = w => soma(w.inicio, 6);

// ---------- quadro do mês: uma grade só, dia 1..31 (como o print) ----------
// sems: semanas já carregadas (mesmo formato de carregaPeriodo). Não mexe na escala:
// só reorganiza o que veio do servidor. Por pessoa e por dia do mês: o código da
// escala ('T', 'F', ...), 'X' no dia em que a unidade fecha e null no dia sem
// escala carregada (antes da primeira ou depois da última semana carregada).
// Quem entra ou sai no meio do mês aparece na grade: os dias de fora ficam em branco.
// ctx: feriados da unidade do quadro (no quadro de todas, cada unidade tem os seus; padrão: a unidade aberta)
function quadroMes(sems, ano, mes, ctx = ctxU()) {
  const ndias = new Date(ano, mes, 0).getDate(); // mes 1..12
  const funcs = [];
  const pos = new Map();
  // ordem da semana mais nova (a do cadastro de agora); quem só aparece em semanas antigas vem depois
  for (const w of [...sems].reverse()) for (const f of w.funcionarios) if (!pos.has(f.id)) { pos.set(f.id, funcs.length); funcs.push(f); }
  const dias = [];
  for (let d = 1; d <= ndias; d++) {
    const data = `${ano}-${String(mes).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const w = sems.find(x => data >= x.inicio && data <= fimSemana(x)) || null;
    let dia = -1;
    if (w) for (let k = 0; k < 7; k++) if (soma(w.inicio, k) === data) { dia = k; break; }
    dias.push({data, semana: w, dia, aberto: !!w && !!w.abertos[dia], feriado: Escala.feriado(data, ctx) || null, ferFechado: Escala.feriadoFechado(data, ctx), minimo: w ? (w.minimo[dia] || 0) : 0});
  }
  const linhas = funcs.map(() => dias.map(() => null));
  for (const w of sems) w.funcionarios.forEach((f, fi) => {
    const r = pos.get(f.id);
    dias.forEach((dd, i) => { if (dd.semana === w) linhas[r][i] = dd.aberto ? w.linhas[fi][dd.dia] : 'X'; });
  });
  // folgas: só os 'F' em dia aberto (mesma conta do resumo "Cada colaborador no período");
  // dia fechado (ex.: domingo) aparece como '–' e não entra na conta.
  // plantonista de fim de semana não tem "folgas": o resto da semana aparece como '–'
  const folgas = linhas.map((l, r) => funcs[r].soFds ? null : l.filter(c => c === 'F').length);
  const trabalhando = dias.map((dd, i) => dd.aberto ? linhas.filter(l => l[i] === 'T').length : 0);
  return {ano, mes, ndias, funcs, dias, linhas, folgas, trabalhando};
}

// Como a célula do mês aparece (não muda a escala): folga em feriado vira 'H' (FER, Feriado),
// o dia de folga do plantonista de fim de semana vira 'X' ('–': ele só tem os dias que trabalha).
function celMes(q, fi, i) {
  const c = q.linhas[fi][i], d = q.dias[i];
  if (c === 'F' && q.funcs[fi]?.soFds) return 'X';
  if (d?.feriado && (c === 'F' || (c === 'X' && d.ferFechado))) return 'H';
  return c;
}

// Conferência do mês (o "Tudo certo" do print): folgas, domingos e cobertura.
// Reaproveita o diagnóstico da lei do resumo do período (folgas por semana, rodízio
// de domingo, funções que não podem faltar) e soma os furos de cobertura dia a dia
// e os dias do mês sem escala carregada. A cobertura do diagnóstico da lei fica de
// fora para não listar o mesmo dia duas vezes.
function conferenciaMes(q, sems, soCobertura = false) {
  const problemas = [];
  // dia que já passou sem escala (a conta começou no meio do mês) não é problema: só os de hoje em diante
  const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  const semDados = q.dias.filter(d => !d.semana && d.data >= hoje && d.data >= Escala.INICIO_5X2);
  if (semDados.length) problemas.push(`${plural(semDados.length, 'dia sem', 'dias sem')} escala carregada (${semDados.map(d => d.data.slice(8)).join(', ')})`);
  q.dias.forEach((d, i) => { if (d.aberto && !d.ferFechado && q.trabalhando[i] < d.minimo) problemas.push(`${dm(d.data)}: ${q.trabalhando[i]} trabalhando, mínimo ${d.minimo}`); });
  // outra unidade (quadro de todas): só cobertura e dias sem escala; a análise da lei usa a unidade aberta
  if (soCobertura) return {ok: !problemas.length, problemas};
  const r = resumoPeriodo(sems);
  const mm = String(q.mes).padStart(2, '0');
  r.problemas.filter(p => !/abaixo do mínimo/.test(p.titulo)).forEach(p => {
    const t = `${p.titulo}: ${p.texto}`, datas = [...t.matchAll(/\b\d{2}\/(\d{2})\b/g)].map(m => m[1]);
    if (datas.length && !datas.includes(mm)) return; // só fala de dias de outro mês
    if (!problemas.includes(t)) problemas.push(t);
  });
  return {ok: !problemas.length, problemas};
}

// ---------- todas as unidades numa imagem só ----------
// Uma semana (a semana aberta) de cada unidade da conta, empilhadas num único JPG/PDF.
// 4 semanas de todas as unidades ficariam altas demais para ler no celular, por isso é só
// a semana em curso. Abrir a semana de cada unidade pode refazer semanas futuras desatualizadas,
// igual a abrir a escala de cada unidade uma por uma.
async function carregaTodasEquipes(n = 1) {
  const lista = await api('/api/equipes');
  const blocos = [];
  for (const eq of lista) {
    const sems = [];
    for (let k = 0; k < n; k++) {
      const d = soma(semData, 7 * k);
      const r = await api(`/api/equipes/${eq.id}/semana?data=${d}`);
      if (!r.escala) break;
      const e = r.escala;
      sems.push({inicio: d, funcionarios: e.funcionarios, abertos: e.abertos, minimo: e.minimo, linhas: e.dados[r.semana], ajustes: e.ajustes || []});
    }
    if (sems.length) blocos.push({nome: eq.nome, sems});
  }
  return blocos;
}
async function canvasTodasEquipes(blocos) {
  try { await Promise.all(['800 26px Archivo', '700 18px "Public Sans"', '500 14px "Public Sans"'].map(f => document.fonts.load(f))); } catch {}
  const W = 1240, M = 40, esc2 = 2;
  const altBloco = w => 48 + 48 + w.linhas.length * 46 + 40 + 30;
  const altEq = b => 54 + b.sems.reduce((a, w) => a + altBloco(w), 0);
  const H = 90 + blocos.reduce((a, b) => a + altEq(b) + 20, 0) + 50;
  const cv = document.createElement('canvas'); cv.width = W * esc2; cv.height = H * esc2;
  const ctx = cv.getContext('2d'); ctx.scale(esc2, esc2);
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
  const logo = await logoEmpresa();
  ctx.textBaseline = 'middle';
  const titulo = conta?.empresa || 'Todas as unidades';
  if (logo) {
    const k = Math.min(260 / logo.naturalWidth, 54 / logo.naturalHeight), lw = logo.naturalWidth * k, lh = logo.naturalHeight * k;
    ctx.drawImage(logo, M, 35 - lh / 2, lw, lh);
    ctx.fillStyle = corMarca() || '#d5dce6'; ctx.fillRect(M, 68, W - 2 * M, corMarca() ? 3 : 1);
    ctx.fillStyle = '#0c1b33'; ctx.textAlign = 'right'; ctx.font = '700 20px "Public Sans", Arial, sans-serif'; ctx.fillText(titulo, W - M, 35);
  } else {
    ctx.fillStyle = corMarca() ? escuroDe(corMarca()) : '#071d41'; ctx.fillRect(0, 0, W, 70);
    ctx.textAlign = 'left'; ctx.font = '800 26px Archivo, Arial, sans-serif';
    ctx.fillStyle = '#fff'; ctx.fillText('SuaEscala', M, 35); const lx = M + ctx.measureText('SuaEscala').width; ctx.fillStyle = '#7be08a'; ctx.fillText('5x2', lx, 35);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'right'; ctx.font = '700 20px "Public Sans", Arial, sans-serif'; ctx.fillText(titulo, W - M, 35);
  }
  let y = 90;
  for (const b of blocos) {
    ctx.fillStyle = '#0c1b33'; ctx.textAlign = 'left'; ctx.font = '800 24px Archivo, Arial, sans-serif';
    ctx.fillText(b.nome, M, y + 16); y += 54;
    for (const w of b.sems) { desenhaBloco(ctx, M, y, W - 2 * M, w); y += altBloco(w); }
    y += 20;
  }
  ctx.textAlign = 'center'; ctx.fillStyle = '#6b778a'; ctx.font = '500 14px "Public Sans", Arial, sans-serif';
  ctx.fillText(`Feita em ${br(hojeIso())} na Sua Escala 5x2 · suaescala5x2.com`, W / 2, H - 22);
  return cv;
}
async function jpgTodasEquipes(blocos) { return jpgBlob(await canvasTodasEquipes(blocos)); }
async function pdfTodasEquipes(blocos) {
  const paginas = [];
  for (const b of blocos) paginas.push(await canvasTodasEquipes([b]));
  const imgs = [];
  for (const cv of paginas) imgs.push({bytes: new Uint8Array(await (await jpgBlob(cv)).arrayBuffer()), w: cv.width, h: cv.height});
  return pdfDeJpegs(imgs);
}
async function exportarTodasEquipes(tipo, b) {
  const sm = b.querySelector('small'), antes = sm?.textContent; b.disabled = true; if (sm) sm.textContent = 'Preparando…';
  try {
    const blocos = await carregaTodasEquipes();
    if (!blocos.length) throw new Error('Ainda não tem escala para baixar.');
    const nome = `escalas-todas-${semData}`;
    if (tipo === 'todas-jpg') baixar(await jpgTodasEquipes(blocos), nome + '.jpg');
    else baixar(await pdfTodasEquipes(blocos), nome + '.pdf');
    toast('Baixado. Confira a pasta de downloads.');
  } catch (err) { toast(err.message); }
  b.disabled = false; if (sm) sm.textContent = antes;
}

// ---------- a lei e o prejuízo: o que o dono precisa saber ----------
function resumoPeriodo(sems) {
  const pessoas = new Map(); let ferTrab = 0;
  const feriados = [];
  for (const w of sems) {
    for (let d = 0; d < 7; d++) { const f = Escala.feriado(soma(w.inicio, d), ctxU()); if (f && w.abertos[d]) feriados.push({data: soma(w.inicio, d), nome: f}); }
    w.funcionarios.forEach((f, i) => {
      const p = pessoas.get(f.id) || {nome: f.nome, folgas: 0, dom: 0, fer: 0, dias: 0};
      w.linhas[i].forEach((c, d) => {
        if (!w.abertos[d]) return;
        if (c === 'F') p.folgas++;
        if (c === 'T') { p.dias++; if (d === 6) p.dom++; if (Escala.feriado(soma(w.inicio, d), ctxU())) { p.fer++; ferTrab++; } }
      });
      pessoas.set(f.id, p);
    });
  }
  // análise da lei nas semanas seguidas com a mesma equipe
  const ids = w => w.funcionarios.map(f => f.id).join(',');
  const mesma = []; for (const w of sems) { if (mesma.length && ids(w) !== ids(mesma[0])) break; mesma.push(w); }
  const a = mesma.length ? Escala.analisar({inicio: mesma[0].inicio, semanas: mesma.length, funcionarios: mesma[0].funcionarios, abertos: mesma[0].abertos, minimo: mesma[0].minimo, dados: mesma.map(w => w.linhas)}, opcoesAnalise(atual, mesma[0].funcionarios)) : null;
  const s = seg(atual.setor), ds = Escala.domingoSemanasDe(atual.setor), lim = Escala.limiteSemanal(sems[0].inicio);
  const h = +atual.horas_dia || 8, hmLei = x => { const m = Math.round(x * 60); return `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`; };
  const regras = [
    ...(sems[0].inicio < Escala.INICIO_5X2 ? ['Até 15/12/2026 vale a 6x1: 1 folga por semana. A partir de 16/12/2026, a 5x2 da nova lei.'] : []),
    'Cada pessoa tem 2 folgas por semana. Ninguém trabalha 6 dias seguidos (Emenda 141/2026).',
    `${hmLei(h)} por dia, ${hmLei(h * 5)} por semana. O limite agora é ${lim}h${lim > 40 ? ` e cai para ${lim === 44 ? '42h em 16/12/2026 e 40h em 16/12/2027' : '40h em 16/12/2027'}` : ''}. Sem reduzir salário.`,
    `Domingo: cada pessoa folga pelo menos 1 domingo a cada ${ds} semanas${s.comercio ? ' (comércio, Lei 10.101)' : ' (Portaria do Ministério do Trabalho)'}.`,
    'Feriado trabalhado: pague o dia em dobro ou dê outra folga na mesma semana (Lei 605/49).',
    'Entre um dia e outro, a pessoa descansa pelo menos 11 horas (CLT, art. 66).',
  ];
  const problemas = a ? a.itens.filter(i => i.ok === false) : [];
  return {pessoas: [...pessoas.values()], ferTrab, feriados, regras, problemas, ok: !problemas.length};
}

function htmlPrejuizo(r) {
  return `<div class="cartao prejuizo">
    <div class="diag-topo ${r.ok ? 'ok' : 'ruim'}"><img src="/img/mascote.svg?v=20261115b" alt=""><div><b>${r.ok ? 'Essa escala está dentro da lei' : `${plural(r.problemas.length, 'ponto precisa', 'pontos precisam')} de atenção`}</b>Como ela funciona para você não ter prejuízo</div></div>
    ${r.problemas.length ? `<ul class="diag">${r.problemas.map(i => `<li><span class="ic ruim">!</span><div><b>${esc(i.titulo)}</b><span>${esc(i.texto)}</span></div></li>`).join('')}</ul>` : ''}
    <ul class="diag" style="margin-top:8px">${r.regras.map(t => `<li><span class="ic ok">✓</span><div><span>${esc(t)}</span></div></li>`).join('')}</ul>
    ${r.feriados.length ? `<div class="nota" style="margin-top:12px"><b>Feriados no período:</b> ${r.feriados.map(f => `${dm(f.data)} (${esc(f.nome)})`).join(', ')}. ${r.ferTrab ? `São ${plural(r.ferTrab, 'dia trabalhado', 'dias trabalhados')} em feriado: pague em dobro ou dê outra folga (Lei 605/49).` : 'A unidade fecha: todos folgam.'}</div>` : ''}
    <h3 style="margin:16px 0 8px">Cada colaborador no período</h3>
    <div class="rolagem" tabindex="0" role="region" aria-label="Horas e folgas por colaborador"><table class="tab"><thead><tr><th>Colaborador</th><th class="n">Trabalhou</th><th class="n">Folgas</th><th class="n">Domingos</th><th class="n">Feriados</th></tr></thead>
    <tbody>${r.pessoas.map(p => `<tr><td><b>${esc(p.nome)}</b></td><td class="n">${p.dias}</td><td class="n">${p.folgas}</td><td class="n">${p.dom}</td><td class="n">${p.fer ? `<b style="color:#8a5a00">${p.fer}</b>` : 0}</td></tr>`).join('')}</tbody></table></div>
  </div>`;
}

// ---------- folha: baixar ou enviar ----------
// cada saída: código, selo do formato, título e para que serve
const SAIDAS = {
  zap: ['WhatsApp', 'WhatsApp', 'A escala como imagem'],
  link: ['LINK', 'Link da equipe', 'Cada colaborador vê as próprias folgas'],
  copiar: ['TEXTO', 'Copiar texto', 'Para colar em qualquer mensagem'],
  pdf: ['PDF', 'PDF', 'Para imprimir ou arquivar'],
  docx: ['DOCX', 'Word', 'Documento editável'],
  pptx: ['PPTX', 'PowerPoint', 'Para TV e mural'],
  xlsx: ['XLSX', 'Excel', 'Planilha com as cores'],
  csv: ['CSV', 'CSV', 'Abre em qualquer planilha'],
  sheets: ['SHEETS', 'Google Planilhas', 'Na sua planilha, sempre atualizada'],
  jpg: ['JPG', 'Imagem', 'Foto da tabela'],
  imprimir: ['IMPRIMIR', 'Imprimir', 'Para o mural'],
};
function botoesExportar() {
  const LOGO = {zap: 'whatsapp', link: 'link', copiar: 'texto', pdf: 'pdf', docx: 'word', xlsx: 'excel', pptx: 'powerpoint', csv: 'csv', sheets: 'sheets', jpg: 'jpg', imprimir: 'imprimir'};
  const ed = podeEditar(), tile = k => `<button class="tile" data-x="${k}"><img class="logo" src="/img/formatos/${LOGO[k]}.svg?v=20261115b" alt=""><span><b>${SAIDAS[k][1]}</b><small>${SAIDAS[k][2]}</small></span></button>`;
  return `<p class="saida-tit">Compartilhar com a equipe</p><div class="tiles">${['zap', ...(ed ? ['link'] : []), 'copiar'].map(tile).join('')}</div>
    <p class="saida-tit">Arquivos e contabilidade</p><div class="tiles">${['pdf', 'docx', 'xlsx', 'pptx', ...(ed ? ['sheets'] : []), 'jpg', 'imprimir', 'csv'].map(tile).join('')}</div>`;
}
function folhaExportar() {
  folha(`<h2>Enviar escala ${ii('enviar')}</h2><p style="margin-top:4px" class="dica">${modoEsc === 'mes' ? 'O mês inteiro numa página só, com o resumo da lei.' : `4 semanas a partir de ${dm(semData)}, com o resumo da lei.`}</p>
    <button class="previa" data-ir="escala/mes"><img id="previaImg" alt="Prévia da escala"><span>Ver o mês ›</span></button>
    <p class="saida-tit">Para um colaborador</p><div class="tiles"><button class="tile tile-larga" data-x="individual"><img class="logo" src="/img/formatos/whatsapp.svg?v=20261115b" alt=""><span><b>Escala individual</b><small>A agenda do mês de cada colaborador, para mandar no WhatsApp dele</small></span></button></div>
    ${botoesExportar()}
    <p class="saida-tit">Todas as unidades juntas</p><div class="tiles">
      <button class="tile" data-x="todas-jpg"><img class="logo" src="/img/formatos/jpg.svg?v=20261115b" alt=""><span><b>Todas em uma imagem</b><small>As escalas de todas as unidades num JPG só</small></span></button>
      <button class="tile" data-x="todas-pdf"><img class="logo" src="/img/formatos/pdf.svg?v=20261115b" alt=""><span><b>Todas em PDF</b><small>Uma página por unidade</small></span></button>
    </div>`);
  ligaExportar(null);
  // prévia: a primeira semana como imagem, para a pessoa ver o que vai mandar
  carregaPeriodo(1).then(s => s.length && canvasDaEscala(s, false)).then(cv => { if (cv && $('#previaImg')) $('#previaImg').src = cv.toDataURL('image/jpeg', .7); }).catch(() => {});
}
async function folhaSheets() {
  const {link} = await api(`/api/equipes/${atual.id}/link`, {method: 'POST', body: {}});
  const url = link.replace('/e/', '/api/publico/planilha/'), formula = `=IMPORTDATA("${url}")`;
  folha(`<h2>Escala no Google Planilhas</h2>
    <p style="margin-top:6px">A escala vai para uma planilha sua e <b>se atualiza sozinha</b> quando você mudar alguma folga aqui.</p>
    <ol class="passos-sheets"><li>Toque no botão verde. Ele copia a escala e abre uma planilha nova.</li><li>Na planilha, toque na primeira célula (A1).</li><li>Cole (no celular: segure o dedo na célula e toque em <b>Colar</b>).</li></ol>
    <button class="btn cheio" id="shAbrir">Copiar e abrir o Google Planilhas</button>
    <p class="dica" style="margin-top:12px">O Google confere a escala de hora em hora. Quem tiver o link vê a escala, como no link da equipe.</p>
    <details style="margin-top:10px"><summary class="link">Ver o que vai ser colado</summary><input readonly value="${esc(formula)}" style="margin-top:8px;font-size:.85rem" onclick="this.select()"></details>`);
  $('#shAbrir').onclick = async () => {
    try { await navigator.clipboard.writeText(formula); } catch { prompt('Copie e cole na célula A1:', formula); }
    window.open('https://sheets.new', '_blank', 'noopener');
    $('#shAbrir').textContent = 'Copiado! Agora cole na célula A1';
  };
}
function ligaExportar(semsProntas) {
  $$('[data-x]').forEach(b => b.onclick = async () => {
    const tipo = b.dataset.x, txt = b.innerHTML;
    window.marcaEnviada?.(); // conta como escala enviada no progresso da tela inicial
    if (tipo === 'link') return folhaLink();
    if (tipo === 'individual') return folhaIndividual();
    if (tipo === 'sheets') { try { return await folhaSheets(); } catch (err) { return toast(err.message); } }
    if (tipo === 'todas-jpg' || tipo === 'todas-pdf') return exportarTodasEquipes(tipo, b);
    const sm = b.querySelector('small'), antes = sm?.textContent; b.disabled = true; if (sm) sm.textContent = 'Preparando…';
    try {
      const sems = semsProntas || await carregaPeriodo();
      if (!sems.length) throw new Error('Ainda não tem escala para baixar.');
      const nome = `escala-${slug(nomeVisao())}-${emModoMes() ? (() => { const {ano, mes} = mesDoPeriodo(); return ano + '-' + String(mes).padStart(2, '0'); })() : sems[0].inicio}`;
      if (tipo === 'pdf') baixar(await pdfDaEscala(sems), nome + '.pdf');
      else if (tipo === 'xlsx') baixar(xlsxDaEscala(sems), nome + '.xlsx');
      else if (tipo === 'docx') baixar(new Blob([Ooxml.zipBytes(Ooxml.arquivosDocx(dadosOoxml(sems)))], {type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}), nome + '.docx');
      else if (tipo === 'pptx') baixar(new Blob([Ooxml.zipBytes(Ooxml.arquivosPptx(dadosOoxml(sems)))], {type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation'}), nome + '.pptx');
      else if (tipo === 'csv') baixar(csvDaEscala(sems), nome + '.csv');
      else if (tipo === 'jpg') baixar(await jpgDaEscala(sems), nome + '.jpg');
      else if (tipo === 'copiar') await copiar(textoDaEscala(sems), 'Copiado. Cole no WhatsApp ou onde quiser.');
      else if (tipo === 'imprimir') { if ($('#folha').open) fechaFolha(); imprimirSems(sems); }
      else if (tipo === 'zap') await enviaZap(sems, nome);
      if (['pdf', 'docx', 'xlsx', 'pptx', 'csv', 'jpg'].includes(tipo)) toast('Baixado. Confira a pasta de downloads.');
    } catch (err) { toast(err.message); }
    b.disabled = false; if (sm) sm.textContent = antes;
  });
}
// link da equipe: cada colaborador abre, toca no próprio nome e vê as folgas
async function folhaLink() {
  try {
    const {link} = await api(`/api/equipes/${atual.id}/link`, {method: 'POST', body: {}});
    const msg = `Escala da equipe: ${link}\nAbra o link e toque no seu nome para ver suas folgas.`;
    if (navigator.share) { try { await navigator.share({text: msg}); return; } catch (e) { if (e.name === 'AbortError') return; } }
    folha(`<h2>Link da equipe</h2><p style="margin-top:6px">Cada colaborador abre o link, toca no próprio nome e vê as folgas. Não é preciso instalar nada.</p>
      <div class="opcoes-grandes"><a class="btn cheio btn-zap" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener"><img src="/img/formatos/whatsapp-branco.svg" alt="" width="26" height="26">Enviar no WhatsApp</a>
      <button id="lkCopiar">Copiar o link</button></div><button class="link" id="lkVolta" style="margin-top:12px">‹ Outras formas de enviar</button>`);
    $('#lkCopiar').onclick = () => copiar(msg, 'Link copiado. Cole no grupo da equipe.');
    $('#lkVolta').onclick = folhaExportar;
  } catch (err) { toast(err.message); }
}
// Word e PowerPoint (ooxml.js): a mesma escala, em tabela por semana
// nome com o horário da pessoa, quando tem (meio período, turno): "Ana (08:00–14:00)"
const nomeH = f => f ? f.nome + (f.horario ? ` (${f.horario})` : '') : '';
function dadosOoxml(sems) {
  return {empresa: conta.empresa || atual.nome, unidade: nomeVisao(), semanas: sems.map(w => ({
    titulo: `Semana de ${br(w.inicio)} a ${br(fimSemana(w))}`,
    dias: DIAS.map((d, i) => `${d} ${dm(soma(w.inicio, i))}`),
    feriados: DIAS.map((_, i) => !!Escala.feriado(soma(w.inicio, i), ctxU())),
    linhas: w.linhas.map((l, f) => ({nome: nomeH(w.funcionarios[f]), cels: l.map((c, d) => ({txt: rotuloCel(c, w.abertos[d]), tipo: !w.abertos[d] || c === 'P' ? 'X' : COD[c] ? 'A' : c}))})),
    total: DIAS.map((_, d) => w.abertos[d] ? `${w.linhas.filter(x => x[d] === 'T').length} (mín. ${w.minimo[d]})` : '–'),
  }))};
}
const slug = t => String(t || 'escala').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'escala';
function baixar(blob, nome) {
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
async function enviaZap(sems, nome) {
  const blob = await jpgDaEscala(sems), arq = new File([blob], nome + '.jpg', {type: 'image/jpeg'});
  const texto = `Escala de ${nomeVisao()}: ${br(sems[0].inicio)} a ${br(fimSemana(sems[sems.length - 1]))}`;
  if (navigator.canShare?.({files: [arq]})) { try { await navigator.share({files: [arq], text: texto}); return; } catch (e) { if (e.name === 'AbortError') return; } }
  baixar(blob, nome + '.jpg');
  window.open(`https://wa.me/?text=${encodeURIComponent(texto + '\n\n' + textoDaEscala(sems))}`, '_blank', 'noopener');
  toast('A imagem foi baixada. No WhatsApp, anexe a imagem ou mande o texto.');
}
function textoDaEscala(sems) {
  let t = `*${nomeVisao()} — Escala*\n`;
  for (const w of sems) {
    t += `\n*Semana de ${dm(w.inicio)} a ${dm(fimSemana(w))}*\n`;
    w.linhas.forEach((l, f) => {
      const folgas = l.map((c, d) => c === 'F' && w.abertos[d] ? `${DIAS[d].toLowerCase()} ${dm(soma(w.inicio, d))}` : null).filter(Boolean);
      const fora = [...new Set(l.map(c => COD[c]).filter(Boolean))];
      t += `${nomeH(w.funcionarios[f])}: ${folgas.length ? 'folga ' + folgas.join(' e ') : 'sem folga'}${fora.length ? ` (${fora.join(', ').toLowerCase()})` : ''}\n`;
    });
  }
  return t + '\nFeita na Sua Escala 5x2, dentro da nova lei.';
}
// logomarca da empresa (Dados da empresa): baixada uma vez por versão; quem não tem segue com o cabeçalho da Sua Escala 5x2
let logoCache = {em: null, img: null};
async function logoEmpresa() {
  const em = conta?.logo_em || null;
  if (!em) return null;
  if (logoCache.em === em) return logoCache.img;
  try {
    const r = await fetch('/api/empresa/logo', {credentials: 'same-origin', headers: conta?.id ? {'x-conta': conta.id} : {}});
    if (!r.ok) return null;
    const url = URL.createObjectURL(await r.blob());
    const img = await new Promise((ok, falha) => { const i = new Image(); i.onload = () => ok(i); i.onerror = falha; i.src = url; });
    if (logoCache.img) URL.revokeObjectURL(logoCache.img.src);
    logoCache = {em, img}; return img;
  } catch { return null; }
}

async function imprimirSems(sems) {
  if (emModoMes()) {
    const pags = await paginasDaEscala(sems);
    $('#areaImpressao').innerHTML = pags.map(cv => `<img class="imp-pag" src="${cv.toDataURL('image/jpeg', 0.92)}" alt="">`).join('');
    const pg = document.createElement('style'); pg.textContent = '@page{size:A4 landscape;margin:8mm}'; document.head.appendChild(pg);
    document.body.classList.add('print-mes');
    await Promise.all([...$('#areaImpressao').querySelectorAll('img')].map(i => i.decode().catch(() => {})));
    window.print(); document.body.classList.remove('print-mes'); pg.remove();
    return;
  }
  const logo = await logoEmpresa();
  $('#areaImpressao').style.setProperty('--cor-esc-fundo', corMarca() ? corTrabalho()[0] : '#fff');
  $('#areaImpressao').style.setProperty('--cor-folga', corFolga()[0]); $('#areaImpressao').style.setProperty('--cor-folga-tx', corFolga()[1]);
  $('#areaImpressao').innerHTML = (logo ? `<img class="imp-logo" src="${logo.src}" alt="">` : '') + sems.map(w => `<h2>${esc(nomeVisao())} · semana de ${br(w.inicio)} a ${br(fimSemana(w))}</h2><table><thead><tr><th></th>${DIAS.map((d, i) => `<th>${d} ${dm(soma(w.inicio, i))}</th>`).join('')}</tr></thead><tbody>
    ${w.linhas.map((l, f) => `<tr><td>${esc(w.funcionarios[f].nome)}${w.funcionarios[f].horario ? `<br><small>${esc(w.funcionarios[f].horario)}</small>` : ''}</td>${l.map((c, d) => `<td class="${w.abertos[d] && c !== 'P' && !(c === 'F' && w.funcionarios[f].soFds) ? c : ''}">${!w.abertos[d] || c === 'P' ? '–' : c === 'T' ? '' : c === 'F' ? (w.funcionarios[f].soFds ? '–' : Escala.feriado(soma(w.inicio, d), ctxU()) ? 'FERIADO' : 'FOLGA') : esc(COD[c] || '')}</td>`).join('')}</tr>`).join('')}</tbody></table>`).join('')
    + '<p style="font-size:.8rem"><b>Legenda:</b> em branco = trabalha · FOLGA = dia de folga · FÉRIAS · ATEST. = atestado · FALTA · AFAST. = afastamento · FOLGA EXTRA · FOLGA BANCO = folga descontada do banco de horas. Feito na Sua Escala 5x2, dentro da nova lei.</p>';
  window.print();
}

// ---------- imagem (canvas): usada no JPG, no PDF e no WhatsApp ----------
const COR = {T: ['#e8f0fb', '#1351b4'], F: ['#ffcd07', '#4a3a00'], A: ['#ece7fb', '#4b2a9a'], fc: ['#f3f5f8', '#9aa3b2']};
// cor da marca da empresa (Dados da empresa): dia de trabalho num tom claro dela e o texto num tom escuro, para ler bem até com amarelo
const corMarca = () => /^#[0-9a-f]{6}$/i.test(conta?.cor_marca || '') ? conta.cor_marca : null;
const rgbDe = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hexDe = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const mistura = (h, alvo, t) => hexDe(rgbDe(h).map((v, i) => v + (alvo[i] - v) * t));
const luz = h => { const [r, g, b] = rgbDe(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
function escuroDe(h) { let c = h, n = 0; while (luz(c) > 0.12 && n++ < 20) c = mistura(c, [0, 0, 0], 0.15); return c; }
function corTrabalho(c = corMarca()) { return c ? [mistura(c, [255, 255, 255], 0.84), escuroDe(c)] : COR.T; }
// folga: a cor cheia, com texto branco ou escuro conforme o fundo
const corFolgaMarca = () => /^#[0-9a-f]{6}$/i.test(conta?.cor_folga || '') ? conta.cor_folga : null;
function corFolga(c = corFolgaMarca()) { return c ? [c, luz(c) > 0.35 ? escuroDe(c) : '#ffffff'] : COR.F; }
function desenhaBloco(ctx, x0, y0, W, w) {
  const nomeW = 250, colW = (W - nomeW) / 7, linH = 46;
  let y = y0;
  ctx.fillStyle = '#0c1b33'; ctx.font = '800 26px Archivo, Arial, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.fillText(`Semana de ${dm(w.inicio)} a ${dm(fimSemana(w))}`, x0, y + 18); y += 48;
  ctx.font = '700 17px "Public Sans", Arial, sans-serif'; ctx.textAlign = 'center';
  DIAS.forEach((d, i) => {
    const data = soma(w.inicio, i), f = Escala.feriado(data, ctxU()), cx = x0 + nomeW + colW * i + colW / 2;
    ctx.fillStyle = f ? '#8a5a00' : '#3d4a5c'; ctx.fillText(d, cx, y + 12);
    ctx.font = '500 14px "Public Sans", Arial, sans-serif'; ctx.fillText(dm(data) + (f ? ' feriado' : ''), cx, y + 32); ctx.font = '700 17px "Public Sans", Arial, sans-serif';
  });
  y += 48;
  w.linhas.forEach((l, f) => {
    ctx.fillStyle = f % 2 ? '#ffffff' : '#fafbfc'; ctx.fillRect(x0, y, W, linH);
    ctx.fillStyle = '#0c1b33'; ctx.textAlign = 'left'; ctx.font = '700 18px "Public Sans", Arial, sans-serif';
    let nome = w.funcionarios[f].nome; while (ctx.measureText(nome).width > nomeW - 16 && nome.length > 3) nome = nome.slice(0, -2) + '…';
    const hr = w.funcionarios[f].horario;
    ctx.fillText(nome, x0 + 8, hr ? y + 16 : y + linH / 2);
    if (hr) { ctx.fillStyle = '#566173'; ctx.font = '500 13px "Public Sans", Arial, sans-serif'; ctx.fillText(hr, x0 + 8, y + 34); }
    l.forEach((c0, d) => {
      // folga em feriado sai como FERIADO; plantonista de fim de semana fica com '–' nos dias em que não trabalha
      const pl = c0 === 'F' && w.funcionarios[f].soFds, fe = c0 === 'F' && !pl && w.abertos[d] && Escala.feriado(soma(w.inicio, d), ctxU());
      const c = pl ? 'P' : c0;
      const k = !w.abertos[d] || c === 'P' ? 'fc' : COD[c] ? 'A' : c, [fundo, tinta] = k === 'T' ? corTrabalho() : k === 'F' ? corFolga() : COR[k] || corTrabalho(), cx = x0 + nomeW + colW * d;
      ctx.fillStyle = fundo; arred(ctx, cx + 4, y + 5, colW - 8, linH - 10, 8);
      ctx.fillStyle = tinta; ctx.textAlign = 'center'; ctx.font = `${c === 'F' ? 800 : 600} 16px "Public Sans", Arial, sans-serif`;
      ctx.fillText(fe ? 'FERIADO' : rotuloCel(c, w.abertos[d]), cx + colW / 2, y + linH / 2);
    });
    y += linH;
  });
  if (w.individual) return y + 10 - y0; // escala de uma pessoa: sem a linha de cobertura da equipe
  ctx.font = '700 15px "Public Sans", Arial, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#6b778a'; ctx.fillText('Trabalhando (mín.)', x0 + 8, y + 20);
  DIAS.forEach((_, d) => {
    if (!w.abertos[d]) return; const p = w.linhas.filter(x => x[d] === 'T').length, ok = p >= w.minimo[d];
    ctx.fillStyle = ok ? '#168821' : '#c4161c'; ctx.textAlign = 'center'; ctx.fillText(`${p} (mín. ${w.minimo[d]})`, x0 + nomeW + colW * d + colW / 2, y + 20);
  });
  return y + 40 - y0;
}
// ---------- quadro do mês em imagem (PDF do mês): a mesma grade da tela ----------
async function canvasQuadroMes(q, sems, titulo = nomeVisao(), soCobertura = false, parte = null) {
  // parte: {indices, pagina, paginas, conf} — quadro grande sai em páginas horizontais legíveis,
  // em vez de encolher numa faixa vertical na folha (unidade com muita gente, ex.: AB Hosp).
  const indices = parte?.indices || q.funcs.map((_, i) => i);
  // sem títulos de setor na folha: a cliente prefere a lista limpa, em ordem alfabética, numa folha só
  const nomeSetorDe = f => (typeof setoresU !== 'undefined' ? setoresU.find(x => x.id === f.setor_id)?.nome : null) || (f.setor_id ? 'Setor' : 'Sem setor');
  const mostrarSetores = false;
  const cabSetores = 0;
  try { await Promise.all(['800 26px Archivo', '700 18px "Public Sans"', '500 14px "Public Sans"'].map(f => document.fonts.load(f))); } catch {}
  const W = 1240, M = 32, esc2 = 2;
  // coluna do nome no tamanho do maior nome: nome curto não rouba largura dos dias (dias imprensados)
  const medirNome = document.createElement('canvas').getContext('2d'); medirNome.font = '700 17px "Public Sans", Arial, sans-serif';
  const maiorNome = Math.max(0, ...indices.map(i => medirNome.measureText(q.funcs[i].nome).width));
  const nomeW = Math.max(170, Math.min(250, maiorNome + 28)), folW = 56, colW = (W - 2 * M - nomeW - folW) / q.ndias, linH = parte?.linH || 42;
  // folha impressa limpa: sem caixa de conferência/pontos de atenção (isso fica só na tela do app)
  const conf = {ok: true, problemas: []};
  const confLinhas = [];
  const medir = document.createElement('canvas').getContext('2d'); medir.font = '500 16px "Public Sans", Arial, sans-serif';
  const confQuebra = confLinhas.flatMap(t => quebra(medir, t, W - 2 * M));
  const H = 90 + 40 + 48 + indices.length * linH + cabSetores * 30 + 12 + (confQuebra.length ? 24 + confQuebra.length * 24 + 20 : 0) + 70 + 50;
  const cv = document.createElement('canvas'); cv.width = W * esc2; cv.height = H * esc2;
  const ctx = cv.getContext('2d'); ctx.scale(esc2, esc2);
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
  const logo = await logoEmpresa();
  ctx.textBaseline = 'middle';
  if (logo) {
    const k = Math.min(260 / logo.naturalWidth, 54 / logo.naturalHeight), lw = logo.naturalWidth * k, lh = logo.naturalHeight * k;
    ctx.drawImage(logo, M, 35 - lh / 2, lw, lh);
    ctx.fillStyle = corMarca() || '#d5dce6'; ctx.fillRect(M, 68, W - 2 * M, corMarca() ? 3 : 1);
    ctx.fillStyle = '#0c1b33'; ctx.textAlign = 'right'; ctx.font = '700 20px "Public Sans", Arial, sans-serif'; ctx.fillText(titulo, W - M, 35);
  } else {
    ctx.fillStyle = corMarca() ? escuroDe(corMarca()) : '#071d41'; ctx.fillRect(0, 0, W, 70);
    ctx.textAlign = 'left'; ctx.font = '800 26px Archivo, Arial, sans-serif';
    ctx.fillStyle = '#fff'; ctx.fillText('SuaEscala', M, 35); const lx = M + ctx.measureText('SuaEscala').width; ctx.fillStyle = '#7be08a'; ctx.fillText('5x2', lx, 35);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'right'; ctx.font = '700 20px "Public Sans", Arial, sans-serif'; ctx.fillText(titulo, W - M, 35);
  }
  let y = 90;
  const mesNome = MES[q.mes - 1][0].toUpperCase() + MES[q.mes - 1].slice(1);
  ctx.fillStyle = '#0c1b33'; ctx.font = '800 26px Archivo, Arial, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`Escala ${mesNome} ${q.ano}${parte && parte.paginas > 1 ? ` · página ${parte.pagina} de ${parte.paginas}` : ''}`, M, y + 16); y += 40;
  ctx.font = '700 15px "Public Sans", Arial, sans-serif'; ctx.textAlign = 'center';
  q.dias.forEach((d, i) => {
    const cx = M + nomeW + colW * i + colW / 2;
    ctx.fillStyle = d.feriado ? '#8a5a00' : '#3d4a5c'; ctx.fillText(d.data.slice(8), cx, y + 12);
    ctx.font = '500 12px "Public Sans", Arial, sans-serif'; ctx.fillText(DIA_LONGO[(new Date(d.data + 'T12:00:00').getDay() + 6) % 7].slice(0, 1).toLowerCase(), cx, y + 30); ctx.font = '700 15px "Public Sans", Arial, sans-serif';
  });
  ctx.fillStyle = '#3d4a5c'; ctx.fillText('Folgas', M + nomeW + colW * q.ndias + folW / 2, y + 12);
  y += 48;
  indices.forEach((fi, pos) => {
    const f = q.funcs[fi];
    // bloco de setor identificado pelo nome (sem isso apareciam três blocos e ninguém sabia qual era qual)
    if (mostrarSetores && (pos === 0 || (f.setor_id ?? null) !== (q.funcs[indices[pos - 1]].setor_id ?? null))) {
      ctx.fillStyle = '#e8eef7'; arred(ctx, M, y + 3, W - 2 * M, 24, 6);
      ctx.fillStyle = '#0c1b33'; ctx.textAlign = 'left'; ctx.font = '800 15px "Public Sans", Arial, sans-serif';
      ctx.fillText(nomeSetorDe(f).toUpperCase(), M + 10, y + 15);
      y += 30;
    }
    ctx.fillStyle = pos % 2 ? '#ffffff' : '#fafbfc'; ctx.fillRect(M, y, W - 2 * M, linH);
    ctx.fillStyle = '#0c1b33'; ctx.textAlign = 'left'; ctx.font = '700 17px "Public Sans", Arial, sans-serif';
    let nome = f.nome; while (ctx.measureText(nome).width > nomeW - 16 && nome.length > 3) nome = nome.slice(0, -2) + '…';
    ctx.fillText(nome, M + 8, y + linH / 2 - (f.horario ? 8 : 0));
    if (f.horario) { ctx.fillStyle = '#5a6a82'; ctx.font = '500 12px "Public Sans", Arial, sans-serif'; ctx.fillText(f.horario, M + 8, y + linH / 2 + 10); ctx.fillStyle = '#0c1b33'; }
    q.linhas[fi].forEach((_, i) => {
      const c = celMes(q, fi, i), cx = M + nomeW + colW * i;
      if (c === null || c === 'X') { ctx.fillStyle = '#f3f5f8'; arred(ctx, cx + 3, y + 5, colW - 6, linH - 10, 6); ctx.fillStyle = '#9aa3b2'; ctx.textAlign = 'center'; ctx.font = '600 15px "Public Sans", Arial, sans-serif'; ctx.fillText('–', cx + colW / 2, y + linH / 2); return; }
      const k = c === 'P' ? 'fc' : c === 'H' ? 'F' : COD[c] ? 'A' : c, [fundo, tinta] = k === 'T' ? corTrabalho() : k === 'F' ? corFolga() : COR[k] || corTrabalho();
      ctx.fillStyle = fundo; arred(ctx, cx + 3, y + 5, colW - 6, linH - 10, 6);
      ctx.fillStyle = tinta; ctx.textAlign = 'center'; ctx.font = c === 'H' ? '800 13px "Public Sans", Arial, sans-serif' : `${c === 'F' ? 800 : 600} 15px "Public Sans", Arial, sans-serif`;
      if (c === 'H') { let fs = 13; while (fs > 8 && ctx.measureText('FER').width > colW - 10) { fs--; ctx.font = `800 ${fs}px "Public Sans", Arial, sans-serif`; } }
      ctx.fillText(c === 'H' ? 'FER' : CURTO[c] || '', cx + colW / 2, y + linH / 2);
    });
    ctx.fillStyle = '#0c1b33'; ctx.textAlign = 'center'; ctx.font = '800 17px "Public Sans", Arial, sans-serif';
    ctx.fillText(q.folgas[fi] == null ? '–' : String(q.folgas[fi]), M + nomeW + colW * q.ndias + folW / 2, y + linH / 2);
    y += linH;
  });
  y += 12;
  if (confQuebra.length) {
    ctx.fillStyle = conf.ok ? '#e3f5e1' : '#fff5c2'; arred(ctx, M - 10, y, W - 2 * M + 20, 24 + confQuebra.length * 24, 14);
    ctx.textAlign = 'left'; ctx.fillStyle = '#0c1b33'; ctx.font = '700 17px "Public Sans", Arial, sans-serif';
    confQuebra.forEach(l => { ctx.fillText(l, M, y + 22); y += 24; });
  }
  // legenda: o que cada sigla quer dizer (só as que aparecem no quadro de verdade, mais Trabalha e Folga)
  y += 40;
  const usados = new Set(indices.flatMap(fi => q.linhas[fi].map((_, i) => celMes(q, fi, i))).filter(Boolean));
  const LEG = [['T', 'T', 'Trabalha'], ['F', 'F', 'Folga'], ['H', 'FER', 'Feriado'], ['V', 'FE', 'Férias'], ['M', 'AT', 'Atestado'], ['L', 'AF', 'Afastamento'], ['E', 'FX', 'Folga extra'], ['B', 'FB', 'Folga banco']]
    .filter(([c]) => c === 'T' || c === 'F' || usados.has(c));
  ctx.textAlign = 'left'; ctx.font = '600 15px "Public Sans", Arial, sans-serif';
  let lx = M, ly = y + 14;
  if (usados.has('X') || indices.some(fi => q.linhas[fi].includes(null))) LEG.push(['-', '–', indices.some(fi => q.funcs[fi].soFds) ? 'Não trabalha (plantonista), unidade fechada ou sem escala' : 'Dia sem escala ou unidade fechada']);
  for (const [c, sig, nome] of LEG) {
    const k = c === 'H' ? 'F' : COD[c] ? 'A' : c, [fundo, tinta] = c === '-' ? ['#f3f5f8', '#9aa3b2'] : k === 'T' ? corTrabalho() : k === 'F' ? corFolga() : COR[k] || corTrabalho();
    const larg = 34 + ctx.measureText(nome).width + 22;
    if (lx + larg > W - M && lx > M) { lx = M; ly += 30; }
    ctx.fillStyle = fundo; arred(ctx, lx, ly - 11, 30, 22, 6);
    ctx.fillStyle = tinta; ctx.textAlign = 'center'; ctx.font = '700 12px "Public Sans", Arial, sans-serif'; ctx.fillText(sig, lx + 15, ly);
    ctx.fillStyle = '#3d4a5c'; ctx.textAlign = 'left'; ctx.font = '600 15px "Public Sans", Arial, sans-serif'; ctx.fillText(nome, lx + 38, ly);
    lx += larg;
  }
  ctx.textAlign = 'center'; ctx.fillStyle = '#6b778a'; ctx.font = '500 14px "Public Sans", Arial, sans-serif';
  ctx.fillText(`Feita em ${br(hojeIso())} na Sua Escala 5x2 · suaescala5x2.com`, W / 2, H - 22);
  return cv;
}
function arred(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.fill(); }
function quebra(ctx, texto, larg) { const palavras = texto.split(' '), linhas = []; let l = ''; for (const p of palavras) { const t = l ? l + ' ' + p : p; if (ctx.measureText(t).width > larg && l) { linhas.push(l); l = p; } else l = t; } if (l) linhas.push(l); return linhas; }
async function canvasDaEscala(sems, comLei = true, titulo = nomeVisao()) {
  try { await Promise.all(['800 26px Archivo', '700 18px "Public Sans"', '500 14px "Public Sans"'].map(f => document.fonts.load(f))); } catch {}
  const W = 1240, M = 40, esc2 = 2, r = resumoPeriodo(sems);
  const medir = document.createElement('canvas').getContext('2d'); medir.font = '500 17px "Public Sans", Arial, sans-serif';
  const leiLinhas = comLei ? [...(r.problemas.length ? r.problemas.map(p => '! ' + p.titulo) : ['✓ Dentro da lei']), ...r.regras.map(t => '• ' + t),
    ...(r.ferTrab ? [`• Neste período: ${plural(r.ferTrab, 'dia trabalhado', 'dias trabalhados')} em feriado. Pague em dobro ou dê outra folga (Lei 605/49).`] : [])].flatMap(t => quebra(medir, t, W - 2 * M)) : [];
  const altBlocos = sems.map(w => 48 + 48 + w.linhas.length * 46 + (w.individual ? 40 : 70));
  const H = 90 + altBlocos.reduce((a, b) => a + b, 0) + (comLei ? 50 + leiLinhas.length * 26 : 0) + 50;
  const cv = document.createElement('canvas'); cv.width = W * esc2; cv.height = H * esc2;
  const ctx = cv.getContext('2d'); ctx.scale(esc2, esc2);
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
  const logo = await logoEmpresa();
  ctx.textBaseline = 'middle';
  if (logo) {
    // com a logomarca: cabeçalho branco, logo à esquerda (até 260x54) e o nome da unidade à direita
    const k = Math.min(260 / logo.naturalWidth, 54 / logo.naturalHeight), lw = logo.naturalWidth * k, lh = logo.naturalHeight * k;
    ctx.drawImage(logo, M, 35 - lh / 2, lw, lh);
    ctx.fillStyle = corMarca() || '#d5dce6'; ctx.fillRect(M, 68, W - 2 * M, corMarca() ? 3 : 1);
    ctx.fillStyle = '#0c1b33'; ctx.textAlign = 'right'; ctx.font = '700 20px "Public Sans", Arial, sans-serif'; ctx.fillText(titulo, W - M, 35);
  } else {
    ctx.fillStyle = corMarca() ? escuroDe(corMarca()) : '#071d41'; ctx.fillRect(0, 0, W, 70);
    ctx.textAlign = 'left'; ctx.font = '800 26px Archivo, Arial, sans-serif';
    ctx.fillStyle = '#fff'; ctx.fillText('SuaEscala', M, 35); const lx = M + ctx.measureText('SuaEscala').width; ctx.fillStyle = '#7be08a'; ctx.fillText('5x2', lx, 35);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'right'; ctx.font = '700 20px "Public Sans", Arial, sans-serif'; ctx.fillText(titulo, W - M, 35);
  }
  let y = 90;
  sems.forEach((w, i) => { desenhaBloco(ctx, M, y, W - 2 * M, w); y += altBlocos[i]; });
  if (comLei) {
    ctx.fillStyle = r.ok ? '#e3f5e1' : '#fff5c2'; arred(ctx, M - 10, y - 6, W - 2 * M + 20, 50 + leiLinhas.length * 26, 14);
    ctx.textAlign = 'left'; ctx.fillStyle = '#0c1b33'; ctx.font = '800 22px Archivo, Arial, sans-serif'; ctx.fillText('Como funciona para você não ter prejuízo', M, y + 18); y += 46;
    ctx.font = '500 17px "Public Sans", Arial, sans-serif'; ctx.fillStyle = '#3d4a5c';
    leiLinhas.forEach(l => { ctx.fillText(l, M, y); y += 26; });
  }
  ctx.textAlign = 'center'; ctx.fillStyle = '#6b778a'; ctx.font = '500 14px "Public Sans", Arial, sans-serif';
  ctx.fillText(`Feita em ${br(hojeIso())} na Sua Escala 5x2 · suaescala5x2.com`, W / 2, H - 22);
  return cv;
}
const jpgBlob = cv => new Promise(res => cv.toBlob(res, 'image/jpeg', 0.9));
async function jpgDaEscala(sems) { return jpgBlob(await canvasDaEscala(sems)); }

// ---------- PDF: uma página por semana + a página da lei (feito à mão, sem biblioteca) ----------
// No modo Mês, o PDF é a grade do mês (a mesma da tela, com as mesmas semanas) + a
// página da lei — em vez de uma página por semana. Fora do mês, continua como antes.
// Quadro do mês em páginas horizontais: ordem alfabética, sem títulos de setor, quebrando
// só quando não cabe legível numa folha A4 deitada (conferência na última página).
// Páginas equilibradas: nunca sobra uma folha com uma pessoa só se der para repartir.
async function canvasPaginasQuadroMes(q, sems, titulo = (typeof atual !== 'undefined' && atual?.nome) || nomeVisao(), soCobertura = false) { // topo só com o nome da unidade (ex.: AB Hosp), sem setores
  const indices = q.funcs.map((_, i) => i).sort((a, b) => q.funcs[a].nome.localeCompare(q.funcs[b].nome, 'pt-BR') || a - b);
  const confH = 0; // sem caixa de conferência na folha: sobra altura para nome e horário respirarem
  const base = 90 + 40 + 48 + 12 + 70 + 50, Hmax = 880;
  // unidade pequena/média sai sempre numa folha só, apertando a linha o quanto precisar
  const linH = indices.length <= 16 ? Math.max(34, Math.min(48, Math.floor((Hmax - base - confH) / Math.max(1, indices.length)))) : 42;
  const altura = (n, comConf) => base + n * linH + (comConf ? confH : 0);
  let partes = [indices];
  for (let nPag = indices.length <= 16 ? 1 : 1; ; nPag++) {
    if (indices.length <= 16) { partes = [indices]; break; }
    const porPagina = Math.ceil(indices.length / nPag);
    partes = [];
    for (let i = 0; i < indices.length; i += porPagina) partes.push(indices.slice(i, i + porPagina));
    if (partes.every((parte, i) => altura(parte.length, i === partes.length - 1) <= Hmax) || nPag > indices.length) break;
  }
  const paginas = [];
  for (let i = 0; i < partes.length; i++)
    paginas.push(await canvasQuadroMes(q, sems, titulo, soCobertura, {indices: partes[i], pagina: i + 1, paginas: partes.length, conf: i === partes.length - 1, linH}));
  return paginas;
}
async function paginasDaEscala(sems) {
  const paginas = [];
  const emMes = typeof modoEsc !== 'undefined' && modoEsc === 'mes' && typeof semsMes !== 'undefined' && semsMes && semsMes.length && typeof quadroMesAtual !== 'undefined' && quadroMesAtual;
  if (emMes && typeof mesTodasDados !== 'undefined' && mesTodasDados && mesTodasDados.length) {
    // todas as unidades: uma página por unidade
    const {ano, mes} = mesDoPeriodo();
    for (const u of mesTodasDados) { const ss = semOcultos(u.sems); paginas.push(...await canvasPaginasQuadroMes(quadroMes(ss, ano, mes), ss, u.nome, u.id !== atual.id)); }
    paginas.push(...await canvasPaginasLei(semOcultos(semsMes)));
  } else if (emMes) {
    const {ano, mes} = mesDoPeriodo(), ss = semOcultos(semsMes);
    paginas.push(...await canvasPaginasQuadroMes(quadroMes(ss, ano, mes), ss));
    paginas.push(...await canvasPaginasLei(ss));
  } else {
    for (const w of sems) paginas.push(await canvasDaEscala([w], false));
    paginas.push(...await canvasPaginasLei(sems));
  }
  return paginas;
}
const emModoMes = () => typeof modoEsc !== 'undefined' && modoEsc === 'mes' && typeof semsMes !== 'undefined' && semsMes && semsMes.length && typeof quadroMesAtual !== 'undefined' && quadroMesAtual;
async function pdfDaEscala(sems) {
  const paginas = await paginasDaEscala(sems);
  const imgs = [];
  for (const cv of paginas) imgs.push({bytes: new Uint8Array(await (await jpgBlob(cv)).arrayBuffer()), w: cv.width, h: cv.height});
  return pdfDeJpegs(imgs);
}
async function canvasPaginasLei(sems) {
  const r = resumoPeriodo(sems), porPagina = 12, partes = [];
  for (let i = 0; i < Math.max(1, r.pessoas.length); i += porPagina) partes.push([i, Math.min(r.pessoas.length, i + porPagina)]);
  const paginas = [];
  for (let i = 0; i < partes.length; i++) paginas.push(await canvasLei(sems, {de: partes[i][0], ate: partes[i][1], pagina: i + 1, paginas: partes.length}));
  return paginas;
}
async function canvasLei(sems, parte = null) {
  const r = resumoPeriodo(sems), W = 1240, M = 40, esc2 = 2;
  const medir = document.createElement('canvas').getContext('2d'); medir.font = '500 18px "Public Sans", Arial, sans-serif';
  const linhas = parte && parte.pagina > 1 ? [] : [...r.problemas.flatMap(p => quebra(medir, `! ${p.titulo}: ${p.texto}`, W - 2 * M)), ...r.regras.flatMap(t => quebra(medir, '✓ ' + t, W - 2 * M))];
  const pessoas = parte ? r.pessoas.slice(parte.de, parte.ate) : r.pessoas;
  const H = 140 + linhas.length * 28 + 70 + pessoas.length * 34 + 60;
  const cv = document.createElement('canvas'); cv.width = W * esc2; cv.height = H * esc2;
  const ctx = cv.getContext('2d'); ctx.scale(esc2, esc2); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.fillStyle = '#0c1b33'; ctx.font = '800 30px Archivo, Arial, sans-serif'; ctx.fillText((r.ok ? 'Essa escala está dentro da lei' : 'Pontos de atenção na escala') + (parte && parte.paginas > 1 ? ` · página ${parte.pagina} de ${parte.paginas}` : ''), M, 50);
  ctx.font = '500 18px "Public Sans", Arial, sans-serif'; ctx.fillStyle = '#6b778a'; ctx.fillText(`${nomeVisao()} · ${br(sems[0].inicio)} a ${br(fimSemana(sems[sems.length - 1]))}`, M, 88);
  let y = 130; ctx.fillStyle = '#3d4a5c';
  linhas.forEach(l => { ctx.fillStyle = l.startsWith('!') ? '#c4161c' : '#3d4a5c'; ctx.fillText(l, M, y); y += 28; });
  y += 30; ctx.font = '700 17px "Public Sans", Arial, sans-serif'; ctx.fillStyle = '#6b778a';
  const cols = [['Pessoa', M], ['Dias trabalhados', 520], ['Folgas', 720], ['Domingos trab.', 860], ['Feriados trab.', 1040]];
  cols.forEach(([t, x]) => ctx.fillText(t, x, y)); y += 34;
  ctx.font = '500 17px "Public Sans", Arial, sans-serif';
  pessoas.forEach((p, i) => { if (i % 2 === 0) { ctx.fillStyle = '#f6f7f9'; ctx.fillRect(M - 6, y - 16, W - 2 * M + 12, 32); } ctx.fillStyle = '#0c1b33'; [p.nome, p.dias, p.folgas, p.dom, p.fer].forEach((v, k) => ctx.fillText(String(v), cols[k][1], y)); y += 34; });
  return cv;
}
function pdfDeJpegs(imgs) {
  const enc = new TextEncoder(), partes = [], offs = []; let pos = 0;
  const add = x => { const b = typeof x === 'string' ? enc.encode(x) : x; partes.push(b); pos += b.length; };
  const obj = (num, corpo) => { offs[num] = pos; add(`${num} 0 obj\n`); corpo(); add('\nendobj\n'); };
  const n = imgs.length, P = [842, 595], m = 24;
  add('%PDF-1.4\n');
  obj(1, () => add('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => add(`<< /Type /Pages /Kids [${imgs.map((_, i) => `${3 + 3 * i} 0 R`).join(' ')}] /Count ${n} >>`));
  imgs.forEach((im, i) => {
    const sc = Math.min((P[0] - 2 * m) / im.w, (P[1] - 2 * m) / im.h), w = im.w * sc, h = im.h * sc, x = (P[0] - w) / 2, y = P[1] - m - h;
    obj(3 + 3 * i, () => add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${P[0]} ${P[1]}] /Resources << /XObject << /Im${i} ${5 + 3 * i} 0 R >> >> /Contents ${4 + 3 * i} 0 R >>`));
    const cs = `q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)} cm /Im${i} Do Q`;
    obj(4 + 3 * i, () => add(`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`));
    obj(5 + 3 * i, () => { add(`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bytes.length} >>\nstream\n`); add(im.bytes); add('\nendstream'); });
  });
  const xref = pos, total = 3 + 3 * n;
  add(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for (let k = 1; k < total; k++) add(String(offs[k]).padStart(10, '0') + ' 00000 n \n');
  add(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(partes, {type: 'application/pdf'});
}

// ---------- Excel (.xlsx): planilha de verdade, com cores (zip feito à mão) ----------
const xmlEsc = t => String(t ?? '').replace(/[<>&"]/g, c => ({'<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;'}[c]));
const colL = i => String.fromCharCode(65 + i);
function xlsxDaEscala(sems) {
  const r = resumoPeriodo(sems), linhas = []; let n = 0;
  const linha = cels => { n++; linhas.push(`<row r="${n}">${cels.map((c, i) => c == null ? '' : typeof c.v === 'number' ? `<c r="${colL(i)}${n}" s="${c.s || 0}"><v>${c.v}</v></c>` : `<c r="${colL(i)}${n}" t="inlineStr" s="${c.s || 0}"><is><t xml:space="preserve">${xmlEsc(c.v)}</t></is></c>`).join('')}</row>`); };
  const t = (v, s) => ({v, s});
  linha([t(`${nomeVisao()} — Escala ${br(sems[0].inicio)} a ${br(fimSemana(sems[sems.length - 1]))}`, 2)]);
  linha([t('Feita na Sua Escala 5x2, dentro da nova lei (Emenda 141/2026).', 0)]);
  for (const w of sems) {
    linha([]); linha([t(`Semana de ${dm(w.inicio)} a ${dm(fimSemana(w))}`, 1)]);
    linha([t('Pessoa', 6), ...DIAS.map((d, i) => { const data = soma(w.inicio, i), f = Escala.feriado(data, ctxU()); return t(`${d} ${dm(data)}${f ? ' (feriado)' : ''}`, 6); })]);
    w.linhas.forEach((l, f) => linha([t(nomeH(w.funcionarios[f]), 7), ...l.map((c, d) => t(rotuloCel(c, w.abertos[d]), !w.abertos[d] || c === 'P' ? 8 : c === 'F' ? 3 : c === 'T' ? 4 : 5))]));
    linha([t('Trabalhando (mínimo)', 7), ...DIAS.map((_, d) => w.abertos[d] ? t(`${w.linhas.filter(x => x[d] === 'T').length} (mín. ${w.minimo[d]})`, 6) : t('–', 8))]);
  }
  linha([]); linha([t('Como funciona para você não ter prejuízo', 2)]);
  linha([t(r.ok ? 'Essa escala está dentro da lei.' : `${plural(r.problemas.length, 'ponto precisa', 'pontos precisam')} de atenção:`, 1)]);
  r.problemas.forEach(p => linha([t(`! ${p.titulo}: ${p.texto}`, 0)]));
  r.regras.forEach(x => linha([t('• ' + x, 0)]));
  if (r.ferTrab) linha([t(`• Neste período: ${plural(r.ferTrab, 'dia trabalhado', 'dias trabalhados')} em feriado. Pague em dobro ou dê outra folga (Lei 605/49).`, 0)]);
  linha([]); linha([t('Pessoa', 6), t('Dias trabalhados', 6), t('Folgas', 6), t('Domingos trabalhados', 6), t('Feriados trabalhados', 6)]);
  r.pessoas.forEach(p => linha([t(p.nome, 7), t(p.dias, 6), t(p.folgas, 6), t(p.dom, 6), t(p.fer, 6)]));
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols><col min="1" max="1" width="28" customWidth="1"/><col min="2" max="8" width="16" customWidth="1"/></cols><sheetData>${linhas.join('')}</sheetData><pageSetup orientation="landscape" fitToWidth="1"/></worksheet>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font></fonts>
<fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFFFCD07"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8F0FB"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFECE7FB"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF3F5F8"/></patternFill></fill></fills>
<borders count="2"><border/><border><left style="thin"><color rgb="FFDFE3EA"/></left><right style="thin"><color rgb="FFDFE3EA"/></right><top style="thin"><color rgb="FFDFE3EA"/></top><bottom style="thin"><color rgb="FFDFE3EA"/></bottom></border></borders>
<cellStyleXfs count="1"><xf/></cellStyleXfs>
<cellXfs count="9"><xf/><xf fontId="1" applyFont="1"/><xf fontId="2" applyFont="1"/>
<xf fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf>
<xf fillId="3" borderId="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf>
<xf fillId="4" borderId="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf>
<xf fontId="1" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf>
<xf fontId="1" borderId="1" applyFont="1" applyBorder="1"/>
<xf fillId="5" borderId="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf></cellXfs>
</styleSheet>`;
  const ns = 'http://schemas.openxmlformats.org';
  return zipar([
    {nome: '[Content_Types].xml', texto: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="${ns}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`},
    {nome: '_rels/.rels', texto: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="${ns}/package/2006/relationships"><Relationship Id="rId1" Type="${ns}/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`},
    {nome: 'xl/workbook.xml', texto: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="${ns}/spreadsheetml/2006/main" xmlns:r="${ns}/officeDocument/2006/relationships"><sheets><sheet name="Escala" sheetId="1" r:id="rId1"/></sheets></workbook>`},
    {nome: 'xl/_rels/workbook.xml.rels', texto: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="${ns}/package/2006/relationships"><Relationship Id="rId1" Type="${ns}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${ns}/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`},
    {nome: 'xl/styles.xml', texto: styles},
    {nome: 'xl/worksheets/sheet1.xml', texto: sheet},
  ], 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}
// planilha simples (uma tabela) com cabeçalho; tipos por coluna: 'dom' cinza, 'fer' verde (ex.: banco de horas do mês)
function xlsxTabela(titulo, cab, linhas, tipos = [], aba = 'Banco de horas') {
  const col = i => { let t = ''; i++; while (i) { const r = (i - 1) % 26; t = String.fromCharCode(65 + r) + t; i = Math.floor((i - 1) / 26); } return t; };
  let n = 0; const L = [], fill = {dom: 2, fer: 3};
  const linha = (cels, st) => { n++; L.push(`<row r="${n}">${cels.map((v, i) => `<c r="${col(i)}${n}" t="inlineStr" s="${typeof st === 'function' ? st(i) : st}"><is><t xml:space="preserve">${xmlEsc(v)}</t></is></c>`).join('')}</row>`); };
  linha([titulo], 1); linha([], 0);
  linha(cab, i => tipos[i] === 'dom' ? 4 : tipos[i] === 'fer' ? 5 : 3);
  linhas.forEach(l => linha(l, i => i === 0 ? 6 : tipos[i] === 'dom' ? 4 : tipos[i] === 'fer' ? 5 : 3));
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane xSplit="1" ySplit="3" topLeftCell="B4" activePane="bottomRight" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="28" customWidth="1"/><col min="2" max="${cab.length}" width="9" customWidth="1"/></cols><sheetData>${L.join('')}</sheetData><pageSetup orientation="landscape" fitToWidth="1"/></worksheet>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="12"/><name val="Calibri"/></font></fonts>
<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD9DDE3"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDDF1E0"/></patternFill></fill></fills>
<borders count="2"><border/><border><left style="thin"><color rgb="FFDFE3EA"/></left><right style="thin"><color rgb="FFDFE3EA"/></right><top style="thin"><color rgb="FFDFE3EA"/></top><bottom style="thin"><color rgb="FFDFE3EA"/></bottom></border></borders>
<cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="7"><xf/><xf fontId="1" applyFont="1"/><xf/>
<xf borderId="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf>
<xf fillId="2" borderId="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf>
<xf fillId="3" borderId="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf>
<xf fontId="1" borderId="1" applyFont="1" applyBorder="1"/></cellXfs></styleSheet>`;
  const ns = 'http://schemas.openxmlformats.org';
  return zipar([
    {nome: '[Content_Types].xml', texto: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="${ns}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`},
    {nome: '_rels/.rels', texto: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="${ns}/package/2006/relationships"><Relationship Id="rId1" Type="${ns}/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`},
    {nome: 'xl/workbook.xml', texto: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="${ns}/spreadsheetml/2006/main" xmlns:r="${ns}/officeDocument/2006/relationships"><sheets><sheet name="${xmlEsc(String(aba).slice(0, 31))}" sheetId="1" r:id="rId1"/></sheets></workbook>`},
    {nome: 'xl/_rels/workbook.xml.rels', texto: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="${ns}/package/2006/relationships"><Relationship Id="rId1" Type="${ns}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${ns}/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`},
    {nome: 'xl/styles.xml', texto: styles},
    {nome: 'xl/worksheets/sheet1.xml', texto: sheet},
  ], 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}
const TAB_CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = TAB_CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zipar(arquivos, tipo) {
  const enc = new TextEncoder(), partes = [], central = []; let off = 0;
  for (const a of arquivos) {
    const nome = enc.encode(a.nome), dados = enc.encode(a.texto), crc = crc32(dados);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
    h.setUint16(10, 0, true); h.setUint16(12, 0x21, true); h.setUint32(14, crc, true); h.setUint32(18, dados.length, true); h.setUint32(22, dados.length, true);
    h.setUint16(26, nome.length, true); h.setUint16(28, 0, true);
    partes.push(new Uint8Array(h.buffer), nome, dados);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
    c.setUint16(12, 0, true); c.setUint16(14, 0x21, true); c.setUint32(16, crc, true); c.setUint32(20, dados.length, true); c.setUint32(24, dados.length, true);
    c.setUint16(28, nome.length, true); c.setUint32(42, off, true);
    central.push(new Uint8Array(c.buffer), nome);
    off += 30 + nome.length + dados.length;
  }
  const tamC = central.reduce((s, b) => s + b.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, arquivos.length, true); e.setUint16(10, arquivos.length, true); e.setUint32(12, tamC, true); e.setUint32(16, off, true);
  return new Blob([...partes, ...central, new Uint8Array(e.buffer)], {type: tipo});
}

// ---------- CSV: separado por ponto e vírgula, com BOM, para o Excel brasileiro abrir certo ----------
function csvDaEscala(sems) {
  const c = v => `"${Escala.textoPlanilha(v).replace(/"/g, '""')}"`, L = []; // sem fórmula vinda de nome
  for (const w of sems) {
    L.push(['Semana', 'Pessoa', ...DIAS.map((d, i) => `${d} ${dm(soma(w.inicio, i))}${Escala.feriado(soma(w.inicio, i), ctxU()) ? ' (feriado)' : ''}`)]);
    w.linhas.forEach((l, f) => L.push([`${dm(w.inicio)} a ${dm(fimSemana(w))}`, nomeH(w.funcionarios[f]), ...l.map((x, d) => rotuloCel(x, w.abertos[d]))]));
    L.push([]);
  }
  return new Blob(['\ufeff' + L.map(l => l.map(c).join(';')).join('\r\n')], {type: 'text/csv;charset=utf-8'});
}

// Enviar escala › Escala individual: a agenda do MÊS de um colaborador, com o banner "Agenda de junho · Maria, segue sua agenda".
// Sai como imagem (WhatsApp), PDF, link pessoal (abre no celular dele) ou texto.
const MES_NOME = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const maiusc = t => t.charAt(0).toUpperCase() + t.slice(1);
// dias do mês da pessoa: [{data, c, rot, sub, tipo, fer}]
async function agendaDoMes(f, ano, mes) {
  const sems = await carregaMes(ano, mes), q = quadroMes(sems, ano, mes);
  const k = q.funcs.findIndex(x => x.id === f.id);
  return q.dias.map((d, i) => {
    const c = k < 0 ? null : q.linhas[k][i];
    const fer = d.feriado || null;
    let tipo, rot, sub = '';
    if (c === null || c === undefined) { tipo = 'nada'; rot = ''; }
    else if (c === 'T') { tipo = 'T'; rot = 'Trabalha'; sub = f.horarios_datas?.[d.data] || f.horarios?.[(new Date(d.data + 'T12:00:00').getDay() + 6) % 7] || (f.hora_base !== undefined ? f.hora_base : f.horario) || ''; }
    else if (c === 'F') { tipo = 'F'; rot = 'Folga'; }
    else if (c === 'X' || c === 'P') { tipo = 'X'; rot = fer ? 'Feriado' : 'Fechado'; }
    else { tipo = 'A'; rot = COD[c] || c; }
    return { data: d.data, c, tipo, rot, sub, fer };
  });
}
const resumoAgenda = ds => ({ trab: ds.filter(d => d.tipo === 'T').length, folgas: ds.filter(d => d.tipo === 'F').length, aus: ds.filter(d => d.tipo === 'A').length });
function textoAgenda(f, ano, mes, ds) {
  const r = resumoAgenda(ds), folgas = ds.filter(d => d.tipo === 'F').map(d => d.data.slice(8, 10) + '/' + d.data.slice(5, 7));
  const linhas = [`Olá, ${nomeCurto(f.nome)}! Segue sua agenda de ${MES_NOME[mes - 1]}${conta?.empresa ? ' na ' + conta.empresa : ''}${atual ? ' (' + atual.nome + ')' : ''}.`, '',
    `Trabalha ${r.trab} ${r.trab === 1 ? 'dia' : 'dias'}${(b => b ? ', das ' + b.replace('–', ' às ') : '')(f.hora_base !== undefined ? f.hora_base : f.horario)}${Object.entries(f.horarios || {}).map(([d, t]) => `; ${['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'][d]}, das ${t.replace('–', ' às ')}`).join('')}.`,
    folgas.length ? `*Folgas:* ${folgas.join(', ')}` : 'Sem folga registrada neste mês.'];
  const aus = ds.filter(d => d.tipo === 'A'); if (aus.length) linhas.push(`*${aus[0].rot}:* ${aus.map(d => d.data.slice(8, 10) + '/' + d.data.slice(5, 7)).join(', ')}`);
  const fer = ds.filter(d => d.fer); if (fer.length) linhas.push(`Feriados: ${fer.map(d => `${d.data.slice(8, 10)}/${d.data.slice(5, 7)} ${d.fer}`).join(', ')}`);
  linhas.push('', 'Qualquer dúvida, fale com a gente.');
  return linhas.join('\n');
}
// ilustração do feriado dentro do canvas
const imgFer = {};
function carregaIcoFer(nome) {
  const svg = (window.icoFer ? icoFer(nome) : '').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
  if (!svg) return Promise.resolve(null);
  return imgFer[svg] ||= new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
}
// personalização da agenda individual (cor do topo, dos dias, logo, Escalinha, frase, rodapé): guardada no aparelho, por empresa
const EST_PADRAO = { topo: null, trab: null, folga: null, logo: 'empresa', masc: true, rodape: true, frase: 'segue sua agenda' };
const chaveEst = () => 'agenda:estilo:' + (conta?.id || '');
function estiloAgenda() { try { return { ...EST_PADRAO, ...JSON.parse(localStorage.getItem(chaveEst()) || '{}') }; } catch { return { ...EST_PADRAO }; } }
function guardaEstilo(e) { try { localStorage.setItem(chaveEst(), JSON.stringify({ ...e, logo: e.logo === 'arquivo' ? 'empresa' : e.logo })); } catch {} }
let logoArquivo = null; // imagem escolhida só para esta agenda (não vai para o servidor)
const imgDeUrl = u => new Promise(ok => { if (!u) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; });
async function logoDaAgenda(est) {
  if (est.logo === 'nenhuma') return null;
  if (est.logo === 'arquivo' && logoArquivo) return logoArquivo;
  if (est.logo === 'unidade' && atual?.logo_em) { const i = await imgDeUrl(`/api/equipes/${atual.id}/logo?v=${encodeURIComponent(atual.logo_em)}`); if (i) return i; }
  return logoEmpresa().catch(() => null);
}
async function canvasAgenda(f, ano, mes, ds, est = estiloAgenda()) {
  await Promise.all([document.fonts?.load('900 64px Archivo'), document.fonts?.load('700 24px "Public Sans"')].map(p => p && p.catch(() => {})));
  const W = 1080, cel = 140, gap = 8, x0 = (W - (cel * 7 + gap * 6)) / 2;
  const off = (new Date(ds[0].data + 'T12:00:00').getDay() + 6) % 7, linhas = Math.ceil((off + ds.length) / 7), celH = 124;
  const topo = 330, H = topo + 150 + 50 + linhas * (celH + gap) + 120;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d'), ret = (a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
  x.fillStyle = '#f3f5f8'; x.fillRect(0, 0, W, H);
  // banner
  const tp = /^#[0-9a-f]{6}$/i.test(est.topo || '') ? est.topo : null, claro = tp && luz(tp) > 0.35;
  const g = x.createLinearGradient(0, 0, W, topo);
  if (tp) { g.addColorStop(0, claro ? tp : escuroDe(tp)); g.addColorStop(1, claro ? mistura(tp, [255, 255, 255], .35) : tp); } else { g.addColorStop(0, '#061533'); g.addColorStop(.6, '#0b2d6b'); g.addColorStop(1, '#1351b4'); }
  const txTopo = tp ? (claro ? escuroDe(tp) : '#ffffff') : '#ffffff', txFrase = tp ? txTopo : '#ffcd07', txSub = tp ? (claro ? escuroDe(tp) : 'rgba(255,255,255,.78)') : '#b7c8e6';
  x.fillStyle = g; x.fillRect(0, 0, W, topo);
  x.strokeStyle = claro ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.05)'; x.lineWidth = 2; for (let i = 0; i < W; i += 48) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, topo); x.stroke(); } for (let j = 0; j < topo; j += 48) { x.beginPath(); x.moveTo(0, j); x.lineTo(W, j); x.stroke(); }
  const logo = await logoDaAgenda(est), masc = est.masc ? await imgDeUrl('/img/mascote.svg') : null;
  if (logo) { const h = 70, w = Math.min(260, logo.width * h / logo.height); x.fillStyle = '#fff'; ret(60, 46, w + 28, h + 20, 16); x.fill(); x.drawImage(logo, 74, 56, w, h); }
  else if (est.logo !== 'nenhuma') { x.fillStyle = txFrase; x.font = '800 26px "Public Sans"'; x.fillText(conta?.empresa || 'Sua Escala 5x2', 60, 80, W - 340); }
  if (masc) x.drawImage(masc, W - 250, 70, 190, 190);
  const frase = String(est.frase ?? '').trim();
  x.fillStyle = txFrase; x.font = '800 30px "Public Sans"'; x.fillText(frase ? `${nomeCurto(f.nome)}, ${frase}` : nomeCurto(f.nome), 60, 190, masc ? W - 330 : W - 120);
  x.fillStyle = txTopo; x.font = '900 76px Archivo'; x.fillText(`${maiusc(MES_NOME[mes - 1])} de ${ano}`, 60, 266);
  x.fillStyle = txSub; x.font = '600 24px "Public Sans"'; x.fillText([atual?.nome, conta?.empresa].filter(Boolean).join(' · ').slice(0, 60), 60, 306);
  // resumo
  const cT = corTrabalho(est.trab || corMarca()), cF = corFolga(est.folga || corFolgaMarca());
  const r = resumoAgenda(ds), chips = [[`${r.trab}`, r.trab === 1 ? 'dia de trabalho' : 'dias de trabalho', cT[0], cT[1]], [`${r.folgas}`, r.folgas === 1 ? 'folga' : 'folgas', cF[0], cF[1]]];
  // horário: o normal em cima e os dias diferentes embaixo ("09:00–18:24" / "horário · Dom 13:00–21:00"), sem passar da caixa
  if (f.horario) { const [base, ...extra] = String(f.horario).split(' · '); chips.push([f.hora_base || base, ['horário', ...(f.hora_base ? String(f.horario).split(' · ').filter(t => t !== f.hora_base) : extra)].join(' · '), '#e3f5e1', '#0f5c17']); }
  if (r.aus) chips.push([`${r.aus}`, (ds.find(d => d.tipo === 'A')?.rot || 'ausência').toLowerCase(), '#ece7fb', '#4b2a9a']);
  let cx = 60; const cy = topo + 30, cw = (W - 120 - (chips.length - 1) * 14) / chips.length;
  for (const [n, t, bg, tx] of chips) { x.fillStyle = bg; ret(cx, cy, cw, 96, 18); x.fill(); x.fillStyle = tx;
    const cabe = (txt, peso, tam, fam, min) => { let z = tam; do { x.font = `${peso} ${z}px ${fam}`; } while (x.measureText(txt).width > cw - 40 && --z > min); return z; };
    cabe(n, 900, 40, 'Archivo', 20); x.fillText(n, cx + 20, cy + 50, cw - 40); cabe(t, 700, 20, '"Public Sans"', 13); x.fillText(t, cx + 20, cy + 80, cw - 40); cx += cw + 14; }
  // calendário
  let y = topo + 160;
  x.font = '800 20px "Public Sans"'; x.fillStyle = '#566173'; x.textAlign = 'center';
  ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].forEach((d, i) => x.fillText(d, x0 + i * (cel + gap) + cel / 2, y + 22));
  y += 40;
  const cores = { T: cT, F: cF, A: ['#ece7fb', '#4b2a9a'], X: ['#e3e7ee', '#7a8496'], nada: ['#ffffff', '#c2c8d2'] };
  for (let i = 0; i < ds.length; i++) {
    const d = ds[i], p = off + i, col = p % 7, lin = Math.floor(p / 7), cx2 = x0 + col * (cel + gap), cy2 = y + lin * (celH + gap);
    const [bg, tx] = cores[d.tipo]; x.fillStyle = bg; ret(cx2, cy2, cel, celH, 16); x.fill();
    if (d.tipo === 'nada') { x.strokeStyle = '#dfe3ea'; x.lineWidth = 2; x.stroke(); }
    x.textAlign = 'left'; x.fillStyle = tx; x.font = '900 34px Archivo'; x.fillText(String(+d.data.slice(8)), cx2 + 14, cy2 + 42);
    x.font = '800 21px "Public Sans"'; x.fillText(d.rot, cx2 + 14, cy2 + 84);
    if (d.sub) { x.font = '600 16px "Public Sans"'; x.fillText(d.sub, cx2 + 14, cy2 + 108); }
    if (d.fer) { const ic = await carregaIcoFer(d.fer); if (ic) x.drawImage(ic, cx2 + cel - 50, cy2 + 10, 40, 40); if (!d.sub) { x.font = '600 15px "Public Sans"'; x.fillText(d.fer.slice(0, 16), cx2 + 14, cy2 + 108); } }
  }
  x.textAlign = 'center'; x.fillStyle = '#566173'; x.font = '600 20px "Public Sans"';
  if (est.rodape) x.fillText('Feita na Sua Escala 5x2 · dentro da nova lei (EC 141/2026)', W / 2, H - 50);
  else if (conta?.empresa) x.fillText(conta.empresa, W / 2, H - 50);
  return cv;
}
// painel Personalizar da agenda: bolinhas de cor (padrão, cores da logo, cores prontas e qualquer cor), logo, Escalinha, rodapé e frase
const CORES_PRONTAS = ['#1351b4', '#168821', '#b42318', '#6b2fb3', '#d4570d', '#0f766e', '#be185d', '#111827', '#ffcd07'];
async function painelEstilo(el, pega, muda) {
  if (!el) return;
  const logoE = await logoEmpresa().catch(() => null), daLogo = typeof coresDaLogo === 'function' ? coresDaLogo(logoE, 4) : [];
  const cores = [...new Set([...daLogo, ...CORES_PRONTAS])].slice(0, 11);
  const linhaCor = (k, rot, padrao) => { const v = pega()[k];
    return `<div class="ap-linha"><span class="ap-rot">${rot}</span><div class="ap-cores" role="group" aria-label="${rot}">
      <button type="button" class="ap-cor ap-pad${!v ? ' on' : ''}" data-ap="${k}" data-c="" style="--c:${padrao}" title="Padrão" aria-label="Padrão" aria-pressed="${!v}"></button>
      ${cores.map(c => `<button type="button" class="ap-cor${v === c ? ' on' : ''}" data-ap="${k}" data-c="${c}" style="--c:${c}" aria-label="Cor ${c}" aria-pressed="${v === c}"></button>`).join('')}
      <label class="ap-cor ap-mais${v && !cores.includes(v) ? ' on' : ''}" style="--c:${v && !cores.includes(v) ? v : '#fff'}" title="Outra cor">+<input type="color" data-apc="${k}" value="${v || padrao}" aria-label="Outra cor"></label></div></div>`; };
  const pinta = () => { const e = pega();
    el.innerHTML = linhaCor('topo', 'Topo', '#0b2d6b') + linhaCor('trab', 'Dia de trabalho', corTrabalho()[0]) + linhaCor('folga', 'Folga', corFolga()[0]) + `
      <div class="ap-linha"><span class="ap-rot">Logo</span><div class="ap-chips">
        ${[['empresa', 'Da empresa'], ...(atual?.logo_em ? [['unidade', 'Da unidade']] : []), ['arquivo', 'Outra imagem'], ['nenhuma', 'Sem logo']].map(([k, t]) => `<button type="button" class="chip${e.logo === k ? ' on' : ''}" data-aplogo="${k}" aria-pressed="${e.logo === k}">${t}</button>`).join('')}
        <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" id="apArq" hidden></div></div>
      ${!logoE && e.logo === 'empresa' ? '<p class="dica ap-dica">Sua empresa ainda não tem logo. Ponha em Menu → Configurações → Dados da empresa, ou escolha "Outra imagem".</p>' : ''}
      <div class="ap-linha"><label class="ap-rot" for="apFrase">Frase</label><div class="ap-frase"><span>${'Nome,'}</span><input id="apFrase" maxlength="60" value="${esc(e.frase ?? '')}" placeholder="segue sua agenda"></div></div>
      <label class="ap-sw"><input type="checkbox" id="apMasc" ${e.masc ? 'checked' : ''}> Mostrar a Escalinha</label>
      <label class="ap-sw"><input type="checkbox" id="apRod" ${e.rodape ? 'checked' : ''}> Mostrar "Feita na Sua Escala 5x2" no rodapé</label>
      <button type="button" class="link" id="apVolta">Voltar ao padrão</button>`;
    el.querySelectorAll('[data-ap]').forEach(b => b.onclick = () => troca({ [b.dataset.ap]: b.dataset.c || null }));
    el.querySelectorAll('[data-apc]').forEach(i => i.onchange = () => troca({ [i.dataset.apc]: i.value }));
    el.querySelectorAll('[data-aplogo]').forEach(b => b.onclick = () => b.dataset.aplogo === 'arquivo' ? el.querySelector('#apArq').click() : troca({ logo: b.dataset.aplogo }));
    el.querySelector('#apArq').onchange = async ev => { const a = ev.target.files?.[0]; if (!a) return;
      if (a.size > 5e6) return toast('Imagem grande demais (até 5 MB).');
      const i = await imgDeUrl(URL.createObjectURL(a)); if (!i) return toast('Não deu para abrir essa imagem.');
      logoArquivo = i; troca({ logo: 'arquivo' }); };
    let tm; el.querySelector('#apFrase').oninput = ev => { clearTimeout(tm); tm = setTimeout(() => troca({ frase: ev.target.value }, false), 500); };
    el.querySelector('#apMasc').onchange = ev => troca({ masc: ev.target.checked });
    el.querySelector('#apRod').onchange = ev => troca({ rodape: ev.target.checked });
    el.querySelector('#apVolta').onclick = () => { logoArquivo = null; troca({ ...EST_PADRAO }); };
  };
  const troca = async (mud, repinta = true) => { await muda({ ...pega(), ...mud }); if (repinta) pinta(); };
  pinta();
}
// escolher o colaborador
async function folhaIndividual() {
  let sems;
  try { sems = await carregaPeriodo(4, true); } catch (err) { return toast(err.message); }
  if (!sems.length) return toast('Ainda não tem escala para enviar.');
  const pessoas = sems[0].funcionarios.filter(f => typeof naVisao !== 'function' || naVisao(f));
  folha(`<h2>Escala individual</h2><p class="dica" style="margin-top:4px">Escolha o colaborador. Ele recebe a agenda do mês, só com os dias dele.</p>
    <ul class="ind-lista">${pessoas.map((f, i) => `<li><button type="button" data-ind="${i}">${typeof avc === 'function' ? avc(f.nome) : ''}<span><b>${esc(f.nome)}</b><small>${esc([f.cargo, f.horario].filter(Boolean).join(' · ') || 'Toque para montar a agenda dele')}</small></span><span class="seta">›</span></button></li>`).join('')}</ul>
    <button class="link" id="indVolta" style="margin-top:12px">‹ Outras formas de enviar</button>`);
  $('#indVolta').onclick = folhaExportar;
  $$('[data-ind]').forEach(b => b.onclick = () => individual(pessoas[+b.dataset.ind]));
}
async function individual(f, ano, mes) {
  const hoje = hojeIso(); ano ||= +hoje.slice(0, 4); mes ||= +hoje.slice(5, 7);
  const opMes = [0, 1, 2].map(n => { const m = (+hoje.slice(5, 7) - 1 + n) % 12 + 1, a = +hoje.slice(0, 4) + Math.floor((+hoje.slice(5, 7) - 1 + n) / 12); return [a, m]; });
  const tel = String((typeof funcs !== 'undefined' ? funcs.find(x => x.id === f.id)?.telefone : '') || '').replace(/\D/g, '');
  const num = tel.length >= 10 ? (tel.length <= 11 ? '55' + tel : tel) : '', nm = nomeCurto(f.nome);
  folha(`<h2>Agenda de ${esc(nm)}</h2>
    <div class="ag-meses" role="group" aria-label="Mês">${opMes.map(([a, m]) => `<button type="button" class="chip ${a === ano && m === mes ? 'on' : ''}" data-am="${a}-${m}" aria-pressed="${a === ano && m === mes}">${maiusc(MES_NOME[m - 1])}</button>`).join('')}</div>
    <div class="ag-prev" id="agPrev"><p class="dica">Montando a agenda de ${MES_NOME[mes - 1]}…</p></div>
    <details class="ag-pers" id="agPers"><summary>Personalizar: cores, logo e frase</summary><div id="agPersCorpo"></div></details>
    <div class="opcoes-grandes" id="agBts" hidden><button class="btn cheio btn-zap" id="agZap"><img src="/img/formatos/whatsapp-branco.svg" alt="" width="26" height="26">${num ? `Enviar no WhatsApp de ${esc(nm)}` : 'Enviar no WhatsApp'}</button>
      <button id="agPdf">PDF da agenda</button><button id="agImg">Baixar a imagem</button><button id="agLink">Link da escala dele (abre no celular)</button><button id="agTxt">Copiar em texto</button></div>
    ${num ? '' : '<p class="dica" style="margin-top:8px">Para abrir direto a conversa dele, cadastre o telefone no cadastro do colaborador.</p>'}
    <button class="link" id="indOutro" style="margin-top:12px">‹ Escolher outro colaborador</button>`);
  $('#indOutro').onclick = folhaIndividual;
  $$('[data-am]').forEach(b => b.onclick = () => { const [a, m] = b.dataset.am.split('-').map(Number); individual(f, a, m); });
  let ds, cv, jpg, arqJpg, url, est = estiloAgenda();
  const base = `agenda-${String(nm).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-')}-${MES_NOME[mes - 1].normalize('NFD').replace(/[^a-z]/g, '')}`;
  const monta = async () => {
    cv = await canvasAgenda(f, ano, mes, ds, est); jpg = await jpgBlob(cv); arqJpg = new File([jpg], base + '.jpg', { type: 'image/jpeg' });
    if (!$('#agPrev')) return;
    if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(jpg);
    $('#agPrev').innerHTML = `<img src="${url}" alt="Agenda de ${esc(nm)} em ${MES_NOME[mes - 1]}">`;
  };
  try { ds = await agendaDoMes(f, ano, mes); await monta(); }
  catch (e) { if ($('#agPrev')) $('#agPrev').innerHTML = `<p class="erro">Não deu para montar a agenda. ${esc(e.message || '')}</p>`; return; }
  if (!$('#agPrev')) return;
  $('#agBts').hidden = false; window.marcaEnviada?.();
  painelEstilo($('#agPersCorpo'), () => est, async novo => { est = novo; guardaEstilo(est); try { await monta(); } catch (e) { toast(e.message); } });
  const txt = textoAgenda(f, ano, mes, ds);
  const pdf = async () => new File([pdfDeJpegs([{ bytes: new Uint8Array(await jpg.arrayBuffer()), w: cv.width, h: cv.height }])], base + '.pdf', { type: 'application/pdf' });
  const manda = async (arq, aviso) => {
    if (navigator.canShare?.({ files: [arq] })) { try { await navigator.share({ files: [arq], text: txt.split('\n')[0] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    baixar(arq, arq.name); toast(aviso);
  };
  $('#agZap').onclick = async () => {
    // no celular: compartilha a imagem direto no WhatsApp; no computador: baixa a imagem e abre a conversa com o texto
    if (navigator.canShare?.({ files: [arqJpg] })) { try { await navigator.share({ files: [arqJpg], text: txt.split('\n')[0] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    baixar(jpg, arqJpg.name); open(`https://wa.me/${num}?text=${encodeURIComponent(txt)}`, '_blank', 'noopener');
    toast('Imagem baixada. Anexe na conversa que abriu.');
  };
  $('#agPdf').onclick = async () => manda(await pdf(), 'PDF baixado. Anexe na conversa do colaborador.');
  $('#agImg').onclick = () => manda(arqJpg, 'Imagem baixada. Anexe na conversa do colaborador.');
  $('#agTxt').onclick = () => copiar(txt, 'Copiado. Cole na conversa do colaborador.');
  // link pessoal: o colaborador abre no celular e vê só os dias dele (hoje, próxima folga, 4 semanas), sem login
  $('#agLink').onclick = async ev => {
    const bt = ev.currentTarget; bt.disabled = true;
    try {
      const r = await api(`/api/equipes/${atual.id}/link`, { method: 'POST', body: {} });
      const u = `${r.link}?eu=${encodeURIComponent(f.nome)}`, msg = `Olá, ${nm}! Aqui você vê a sua escala sempre atualizada, quando trabalha e quando folga: ${u}`;
      folha(`<h2>Link da escala de ${esc(nm)}</h2><p class="dica" style="margin-top:4px">Abre no celular dele, sem senha, e mostra hoje, a próxima folga e as próximas semanas. Se a escala mudar, o link mostra a nova.</p>
        <div class="ind-link" style="margin-top:12px"><input readonly value="${esc(u)}" onclick="this.select()" aria-label="Link da escala"><button class="btn pq sec" id="ilCop">Copiar</button></div>
        <div class="opcoes-grandes" style="margin-top:12px"><a class="btn cheio btn-zap" href="https://wa.me/${num}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener"><img src="/img/formatos/whatsapp-branco.svg" alt="" width="26" height="26">${num ? 'Mandar no WhatsApp dele' : 'Mandar no WhatsApp'}</a><a href="${esc(u)}" target="_blank" rel="noopener">Ver como ele vê</a></div>
        <button class="link" id="ilVolta" style="margin-top:12px">‹ Voltar para a agenda</button>`);
      $('#ilCop').onclick = () => copiar(u, 'Link copiado.');
      $('#ilVolta').onclick = () => individual(f, ano, mes);
    } catch (e) { toast(e.message); bt.disabled = false; }
  };
}
