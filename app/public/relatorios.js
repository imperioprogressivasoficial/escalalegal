// Relatórios (#relatorios, #relatorios/<tipo>): leituras prontas do mês, todas tiradas de /api/relatorio
// (o mesmo cálculo do Fechamento). Cada relatório tem planilha (.csv, feita no aparelho) e impressão.
// REL_TIPOS fica em inicio.js (o menu é pintado antes deste arquivo carregar)
let relDados = null, relTipo = '', relAtual = null;

const relNome = l => `<span class="nm-av">${avc(l.nome, 'pq')}<span><b>${esc(l.nome)}</b><small class="rel-cg">${esc([l.cargo, equipes.length > 1 && !$('#relEq').value ? l.equipe : ''].filter(Boolean).join(' · '))}</small></span></span>`;
const relN = v => v ? `<b>${v}</b>` : '<span class="dica">0</span>';
const relDm = d => d.slice(8) + '/' + d.slice(5, 7);
const relSoma = (L, k) => L.reduce((a, l) => a + (+l[k] || 0), 0);

// cada relatório devolve { intro, html, cab, linhas } (cab/linhas vão para a planilha)
const REL = {
  '': (f, L) => {
    const aus = l => l.faltas + l.atestado + l.ferias + l.afastamento;
    const cab = ['Colaborador', 'Função', 'Unidade', 'Dias trabalhados', 'Folgas', 'Domingos trabalhados', 'Feriados trabalhados', 'Dias de ausência', 'Folgas extras'];
    return {
      intro: `${plural(L.length, 'colaborador', 'colaboradores')} · ${plural(relSoma(L, 'trabalhados'), 'dia trabalhado', 'dias trabalhados')} · ${plural(L.reduce((a, l) => a + aus(l), 0), 'dia de ausência', 'dias de ausência')}`,
      html: `<table class="tab rel-tab"><thead><tr><th>Colaborador</th><th>Trabalhados</th><th>Folgas</th><th>Domingos</th><th>Feriados</th><th>Ausências</th><th>Folgas extras</th></tr></thead><tbody>
        ${L.map(l => `<tr><td>${relNome(l)}</td><td>${relN(l.trabalhados)}</td><td>${relN(l.folgas)}</td><td>${relN(l.domingos)}</td><td>${relN(l.feriados)}</td><td>${relN(aus(l))}</td><td>${relN(l.folga_extra)}</td></tr>`).join('')}</tbody></table>`,
      cab, linhas: L.map(l => [l.nome, l.cargo, l.equipe, l.trabalhados, l.folgas, l.domingos, l.feriados, aus(l), l.folga_extra]),
    };
  },
  domingos: (f, L) => {
    const cols = f.dias.map((d, i) => ({ ...d, i })).filter(d => d.dia === 'Dom' || d.feriado);
    const marca = c => c === 'T' ? '<span class="rel-t">Trabalhou</span>' : c === 'F' ? '<span class="rel-f">Folga</span>' : c ? `<span class="rel-a">${esc(COD[c] || c)}</span>` : '<span class="dica">–</span>';
    const ord = [...L].sort((a, b) => b.domingos - a.domingos || b.feriados - a.feriados || a.nome.localeCompare(b.nome));
    return {
      intro: `${plural(relSoma(L, 'domingos'), 'domingo trabalhado', 'domingos trabalhados')} e ${plural(relSoma(L, 'feriados'), 'feriado trabalhado', 'feriados trabalhados')} no mês. Feriado trabalhado é pago em dobro ou compensado com outra folga (Lei 605/49).`,
      html: cols.length ? `<table class="tab rel-tab"><thead><tr><th>Colaborador</th>${cols.map(d => `<th>${d.feriado ? `<span class="rel-fer">Feriado</span>` : 'Dom'}<br>${relDm(d.data)}</th>`).join('')}<th>Domingos</th><th>Feriados</th></tr></thead><tbody>
        ${ord.map(l => `<tr><td>${relNome(l)}</td>${cols.map(d => `<td>${marca(l.codigos[d.i])}</td>`).join('')}<td>${relN(l.domingos)}</td><td>${relN(l.feriados)}</td></tr>`).join('')}</tbody></table>` : '<p class="dica">Nenhum domingo ou feriado neste mês.</p>',
      cab: ['Colaborador', 'Unidade', ...cols.map(d => (d.feriado ? 'Feriado ' : 'Dom ') + relDm(d.data)), 'Domingos trabalhados', 'Feriados trabalhados'],
      linhas: ord.map(l => [l.nome, l.equipe, ...cols.map(d => { const c = l.codigos[d.i]; return c === 'T' ? 'Trabalhou' : c === 'F' ? 'Folga' : COD[c] || ''; }), l.domingos, l.feriados]),
    };
  },
  ausencias: (f, L) => {
    const com = L.filter(l => l.faltas + l.atestado + l.ferias + l.afastamento + l.folga_extra);
    const datas = l => { const g = {}; l.codigos.forEach((c, i) => { if ('XMVLE'.includes(c) && c) (g[c] ||= []).push(f.dias[i].data.slice(8)); }); return Object.entries(g).map(([c, ds]) => `${COD[c] || c}: ${ds.join(', ')}`).join(' · '); };
    return {
      intro: com.length ? `${plural(com.length, 'colaborador teve', 'colaboradores tiveram')} ausência no mês: ${relSoma(L, 'faltas')} de falta, ${relSoma(L, 'atestado')} de atestado, ${relSoma(L, 'ferias')} de férias, ${relSoma(L, 'afastamento')} de afastamento (em dias).` : '',
      html: com.length ? `<table class="tab rel-tab"><thead><tr><th>Colaborador</th><th>Faltas</th><th>Atestado</th><th>Férias</th><th>Afastamento</th><th>Folgas extras</th><th class="rel-esq">Dias</th></tr></thead><tbody>
        ${com.map(l => `<tr><td>${relNome(l)}</td><td>${relN(l.faltas)}</td><td>${relN(l.atestado)}</td><td>${relN(l.ferias)}</td><td>${relN(l.afastamento)}</td><td>${relN(l.folga_extra)}</td><td class="rel-esq rel-dias">${esc(datas(l))}</td></tr>`).join('')}</tbody></table>`
        : `<div class="rel-vazio"><p>Ninguém faltou, ficou de atestado ou saiu de férias neste mês.</p>${podeEditar() ? '<button type="button" class="btn sec" data-ir="colaboradores/ausencias">Lançar ausência</button>' : ''}</div>`,
      cab: ['Colaborador', 'Unidade', 'Faltas', 'Atestado (dias)', 'Férias (dias)', 'Afastamento (dias)', 'Folgas extras', 'Dias'],
      linhas: com.map(l => [l.nome, l.equipe, l.faltas, l.atestado, l.ferias, l.afastamento, l.folga_extra, datas(l)]),
    };
  },
  banco: (f, L) => {
    const com = [...L].filter(l => +l.horas_credito || +l.horas_debito || +l.banco_saldo).sort((a, b) => b.banco_saldo - a.banco_saldo);
    const cor = v => +v > 0 ? 'rel-pos' : +v < 0 ? 'rel-neg' : '';
    const h = v => +v ? `<span class="${cor(v)}">${hBR(v)}</span>` : '<span class="dica">0h</span>';
    return {
      intro: com.length ? `Saldo somado de todos: <b class="${cor(relSoma(com, 'banco_saldo'))}">${hBR(relSoma(com, 'banco_saldo'))}</b>. Horas a mais precisam ser compensadas no prazo do acordo (CLT, art. 59).` : '',
      html: com.length ? `<table class="tab rel-tab"><thead><tr><th>Colaborador</th><th>Horas a mais</th><th>Horas a menos</th><th>No mês</th><th>Saldo</th></tr></thead><tbody>
        ${com.map(l => `<tr><td>${relNome(l)}</td><td>${h(l.horas_credito)}</td><td>${h(-l.horas_debito)}</td><td>${h(l.banco_mes)}</td><td>${h(l.banco_saldo)}</td></tr>`).join('')}</tbody></table>`
        : `<div class="rel-vazio"><p>Nenhum lançamento de banco de horas até este mês.</p>${podeEditar() ? '<button type="button" class="btn sec" data-ir="colaboradores/banco">Abrir banco de horas</button>' : ''}</div>`,
      cab: ['Colaborador', 'Unidade', 'Horas a mais no mês', 'Horas a menos no mês', 'Banco no mês', 'Saldo'],
      linhas: com.map(l => [l.nome, l.equipe, hBR(l.horas_credito), hBR(-l.horas_debito), hBR(l.banco_mes), hBR(l.banco_saldo)]),
    };
  },
  cobertura: (f, L) => {
    const dias = f.dias.map((d, i) => { const n = { T: 0, F: 0, A: 0 }; L.forEach(l => { const c = l.codigos[i]; if (c === 'T') n.T++; else if (c === 'F' || c === 'E' || c === 'B') n.F++; else if (c) n.A++; }); return { ...d, ...n }; });
    const abertos = dias.filter(d => d.T), max = Math.max(1, ...dias.map(d => d.T)), min = abertos.length ? Math.min(...abertos.map(d => d.T)) : 0;
    const DIA = { Seg: 'segunda', Ter: 'terça', Qua: 'quarta', Qui: 'quinta', Sex: 'sexta', 'Sáb': 'sábado', Dom: 'domingo' };
    return {
      intro: abertos.length ? `Quantas pessoas trabalham em cada dia${equipes.length > 1 && !$('#relEq').value ? ' (todas as unidades somadas; escolha uma unidade para ver só ela)' : ''}. Os dias com menos gente ficam marcados.` : '',
      html: abertos.length ? `<ul class="rel-cob">${dias.map(d => `<li class="${d.T && d.T === min ? 'baixo' : ''} ${d.T ? '' : 'fechado'}"><span class="rc-d"><b>${relDm(d.data)}</b><small>${DIA[d.dia] || d.dia}${d.feriado ? ' · feriado' : ''}</small></span>
          <span class="rc-barra" aria-hidden="true"><i style="width:${Math.round(d.T / max * 100)}%"></i></span><span class="rc-n">${d.T ? `<b>${d.T}</b> trabalham` : 'Ninguém trabalha'}${d.A ? ` · ${d.A} ausente${d.A > 1 ? 's' : ''}` : ''}</span></li>`).join('')}</ul>`
        : '<p class="dica">Ainda não há escala neste mês.</p>',
      cab: ['Data', 'Dia', 'Feriado', 'Trabalham', 'Folgam', 'Ausentes'],
      linhas: dias.map(d => [relDm(d.data), DIA[d.dia] || d.dia, d.feriado ? 'sim' : '', d.T, d.F, d.A]),
    };
  },
};

async function telaRelatorios(tipo) {
  relTipo = REL[tipo] ? tipo : '';
  if (!$('#relMes').value) { const d = new Date(); $('#relMes').value = d.getDate() <= 10 ? new Date(d.getFullYear(), d.getMonth() - 1, 15).toISOString().slice(0, 7) : mesAtual(); }
  pintaMesNav('relMes', 'Mês do relatório');
  const v = $('#relEq').value;
  $('#relEq').innerHTML = '<option value="">Todas as unidades</option>' + equipes.map(e => `<option value="${e.id}">${esc(e.nome)}</option>`).join('');
  $('#relEq').value = v; $('#relEq').closest('div').classList.toggle('hide', equipes.length < 2);
  $('#relTit').textContent = REL_TIPOS.find(t => t[0] === relTipo)[1];
  $('#relCorpo').innerHTML = '<p class="dica">Carregando…</p>';
  relDados = await api(`/api/relatorio?mes=${$('#relMes').value}${$('#relEq').value ? '&equipe=' + $('#relEq').value : ''}`);
  const f = relDados, L = f.linhas;
  const nomeMes = new Date(f.de + 'T12:00:00').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  $('#relSub').textContent = `${f.empresa || ''}${$('#relEq').value ? ' · ' + (equipes.find(e => e.id == $('#relEq').value)?.nome || '') : ''} · ${nomeMes}${f.fechado ? ' · competência fechada' : ''}`;
  relAtual = L.length ? REL[relTipo](f, L) : null;
  $('#relAcoes').classList.toggle('hide', !relAtual || !relAtual.linhas.length);
  $('#relCorpo').innerHTML = !relAtual ? '<p class="dica">Ninguém neste mês.</p>'
    : `${relAtual.intro ? `<p class="rel-intro">${relAtual.intro}</p>` : ''}<div class="cartao rolagem rel-caixa" tabindex="0" role="region" aria-label="${esc($('#relTit').textContent)}">${relAtual.html}</div>`;
}
$('#relMes').onchange = () => telaRelatorios(relTipo);
$('#relEq').onchange = () => telaRelatorios(relTipo);
// Baixar: a pessoa escolhe o relatório e o formato (Excel, PDF, CSV), tudo feito no aparelho
const relNomeArq = t => `relatorio-${t || 'resumo'}-${$('#relMes').value}`;
function relCsv(r, t) {
  const cel = v => { const s = Escala.textoPlanilha(v); return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const csv = '\ufeff' + [r.cab, ...r.linhas].map(l => l.map(cel).join(';')).join('\r\n');
  baixar(new Blob([csv], { type: 'text/csv;charset=utf-8' }), relNomeArq(t) + '.csv');
}
function relImprime() { document.body.classList.add('print-rel'); window.print(); document.body.classList.remove('print-rel'); }
$('#btnRelImp').onclick = relImprime;
$('#btnRelBaixar').onclick = () => {
  if (!relDados) return;
  let escolhido = relTipo;
  const L = relDados.linhas;
  folha(`<h2>Baixar relatório</h2><p class="dica" style="margin-top:4px">${esc($('#relSub').textContent)}</p>
    <p style="margin:12px 0 6px;font-weight:700">Qual relatório?</p>
    <div class="rel-esc" role="radiogroup" aria-label="Qual relatório">${REL_TIPOS.map(([t, n]) => `<label class="chk"><input type="radio" name="relEsc" value="${t}" ${t === relTipo ? 'checked' : ''}> ${n}</label>`).join('')}</div>
    <p style="margin:14px 0 6px;font-weight:700">Em qual formato?</p>
    <div class="opcoes-grandes rel-fmt">
      <button type="button" data-fmt="xlsx">Excel (.xlsx)<small>Abre no Excel e no Google Planilhas, com as colunas certinhas</small></button>
      <button type="button" data-fmt="pdf">PDF<small>Para guardar ou mandar ao contador. Na tela de impressão, escolha Salvar como PDF</small></button>
      <button type="button" data-fmt="csv">CSV<small>Texto separado por ponto e vírgula, para outros sistemas</small></button>
    </div>`);
  $$('#folha [name=relEsc]').forEach(r => r.onchange = () => { escolhido = r.value; });
  $$('#folha [data-fmt]').forEach(b => b.onclick = async () => {
    const t = escolhido, r = L.length ? REL[t](relDados, L) : null;
    if (!r || !r.linhas.length) return toast('Esse relatório está vazio neste mês.');
    const nome = REL_TIPOS.find(x => x[0] === t)[1];
    fechaFolha();
    if (b.dataset.fmt === 'csv') { relCsv(r, t); toast('Relatório baixado em CSV.'); }
    else if (b.dataset.fmt === 'xlsx') { baixar(xlsxTabela(`${nome} · ${$('#relSub').textContent}`, r.cab, r.linhas.map(l => l.map(v => v == null ? '' : String(v))), [], nome), relNomeArq(t) + '.xlsx'); toast('Relatório baixado em Excel.'); }
    else { if (t !== relTipo) { history.replaceState(null, '', '#relatorios' + (t ? '/' + t : '')); await telaRelatorios(t); } relImprime(); }
  });
};
