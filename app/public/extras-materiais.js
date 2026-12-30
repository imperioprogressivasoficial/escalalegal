// Sua Escala 5x2 — "Seus materiais": Kit RH, Calculadora e Plaquinhas (order bumps do checkout).
// Arquivo independente. Uso: renderizarMateriais(document.getElementById('v-materiais'))
// Comprou: botões de baixar cada arquivo. Não comprou: o que vem e o botão para o checkout.
(function () {
  const CSS = `
.mat{display:grid;gap:16px}
.mat-topo h1{margin:0 0 4px;font:800 1.6rem/1.15 var(--display,"Archivo",Arial,sans-serif);color:var(--tinta,#0c1b33)}
.mat-topo p{margin:0;color:var(--mut,#566173)}
.mat-card{background:var(--sup,#fff);border:1px solid var(--linha,#dfe3ea);border-radius:14px;overflow:hidden}
.mat-poster{flex:none;display:block;width:176px;height:auto;aspect-ratio:16/9;object-fit:cover;border-radius:10px}
@media (max-width:520px){.mat-poster{width:104px;border-radius:8px}}
.mat-grade{display:grid;gap:16px}@media (min-width:900px){.mat-grade{grid-template-columns:repeat(3,minmax(0,1fr))}}
.mat-cab{display:flex;gap:14px;align-items:flex-start;padding:18px 18px 14px}
.mat-capa{flex:none;width:52px;height:64px;border-radius:6px;background:var(--azul,#1351b4);position:relative;box-shadow:0 6px 14px -8px rgba(7,29,65,.6)}
.mat-capa::before{content:"";position:absolute;left:0;right:0;top:0;height:9px;background:var(--amarelo,#ffcd07);border-radius:6px 6px 0 0}
.mat-capa span{position:absolute;left:6px;right:6px;bottom:7px;color:#fff;font:800 .62rem/1.1 var(--display,"Archivo",Arial,sans-serif);text-transform:uppercase}
.mat-cab h2{margin:0;font:800 1.15rem/1.2 var(--display,"Archivo",Arial,sans-serif);color:var(--tinta,#0c1b33)}
.mat-cab p{margin:4px 0 0;color:var(--texto,#3d4a5c);font-size:.93rem;line-height:1.45}
.mat-selo{display:inline-block;margin-top:8px;font-size:.75rem;font-weight:800;padding:3px 9px;border-radius:99px;background:var(--verde-claro,#e3f5e1);color:var(--verde,#168821)}
.mat-lista{list-style:none;margin:0;padding:0;border-top:1px solid var(--linha,#dfe3ea)}
.mat-lista li{border-bottom:1px solid var(--linha,#dfe3ea)}.mat-lista li:last-child{border-bottom:0}
.mat-lista a{display:flex;align-items:center;gap:12px;padding:12px 18px;text-decoration:none;color:var(--tinta,#0c1b33);font-weight:600;font-size:.94rem}
.mat-lista a:hover{background:var(--cinza,#f3f5f8)}
.mat-lista a.mat-tudo{background:var(--azul-claro,#e8f0fb);font-weight:800}
.mat-logo{flex:none;width:30px;height:30px;object-fit:contain}
.mat-formatos{display:flex;gap:8px;margin-top:10px}.mat-formatos img{width:22px;height:22px;object-fit:contain}
.mat-tipo{flex:none;width:40px;text-align:center;font:800 .62rem/1 var(--corpo,system-ui,sans-serif);padding:4px 0;border-radius:5px;color:var(--mut,#566173);background:var(--cinza,#f3f5f8);letter-spacing:.03em}

.mat-nome{flex:1;min-width:0}.mat-nome small{display:block;color:var(--mut,#566173);font-weight:500;font-size:.78rem}
.mat-baixar{flex:none;color:var(--azul,#1351b4);font-weight:800;font-size:.85rem}
.mat-oferta{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:14px 18px;border-top:1px solid var(--linha,#dfe3ea);background:var(--cinza,#f3f5f8)}
.mat-preco{font:800 1.25rem/1 var(--display,"Archivo",Arial,sans-serif);color:var(--tinta,#0c1b33)}
.mat-preco small{display:block;font:500 .75rem var(--corpo,system-ui,sans-serif);color:var(--mut,#566173);margin-top:3px}
.mat-comprar{display:inline-block;background:var(--verde,#168821);color:#fff;text-decoration:none;font-weight:800;padding:11px 18px;border-radius:10px}
.mat-nota{font-size:.82rem;color:var(--mut,#566173);margin:0}
.mat-erro{background:var(--vermelho-claro,#fde0e0);color:var(--vermelho,#c4161c);padding:12px 14px;border-radius:10px}
@media (max-width:520px){.mat-cab{padding:16px 14px 12px}.mat-lista a{padding:12px 14px}.mat-oferta{padding:14px}.mat-comprar{width:100%;text-align:center}}
.mat-pers{padding:14px 18px;border-top:1px solid var(--linha,#dfe3ea);background:var(--azul-claro,#e8f0fb)}
.mat-pers-titulo{font-weight:800;color:var(--azul,#1351b4)}
.mat-pers-txt{margin:6px 0 10px;color:var(--texto,#3d4a5c);font-size:.92rem;line-height:1.45}
.mat-pers-botoes{display:flex;flex-wrap:wrap;gap:8px}
.mat-pers-botao{border:1px solid var(--azul,#1351b4);background:#fff;color:var(--azul,#1351b4);font-weight:800;font-size:.88rem;padding:9px 13px;border-radius:10px;cursor:pointer}
.mat-pers-botao:disabled{opacity:.6;cursor:wait}
.mat-pers-branco{margin:10px 0 0;font-size:.82rem;color:var(--mut,#566173)}
.mat-faltando{margin:10px 0 0;font-size:.82rem;color:var(--mut,#566173)}
.mat-faltando b{color:var(--vermelho,#c4161c)}
.mat-editar{display:inline-block;margin-top:10px;border:0;background:var(--azul,#1351b4);color:#fff;font-weight:800;font-size:.92rem;padding:11px 16px;border-radius:10px;cursor:pointer}
.mat-editar.sec{background:#fff;color:var(--azul,#1351b4);border:1px solid var(--azul,#1351b4)}
.mat-resumo{margin:10px 0 0;font-size:.88rem;color:var(--texto,#3d4a5c);background:#fff;border:1px dashed var(--linha,#dfe3ea);border-radius:10px;padding:10px 12px;line-height:1.45}
.mat-resumo b{color:var(--azul,#1351b4)}
.mat-calc-nota{margin:0;padding:12px 18px;border-top:1px solid var(--linha,#dfe3ea);background:var(--cinza,#f3f5f8);font-size:.88rem;color:var(--texto,#3d4a5c);line-height:1.5}
.ed{display:grid;gap:16px}
.ed h1{margin:0 0 4px;font:800 1.6rem/1.15 var(--display,"Archivo",Arial,sans-serif);color:var(--tinta,#0c1b33)}
.ed-sec{background:var(--sup,#fff);border:1px solid var(--linha,#dfe3ea);border-radius:14px;padding:16px 18px}
.ed-sec h3{margin:0 0 4px;font:800 1.1rem/1.2 var(--display,"Archivo",Arial,sans-serif);color:var(--tinta,#0c1b33)}
.ed-sec p{margin:0 0 12px;color:var(--mut,#566173);font-size:.88rem}
.ed-grade{display:grid;gap:10px}@media (min-width:640px){.ed-grade{grid-template-columns:1fr 1fr}}
.ed label{display:block;font-size:.82rem;font-weight:700;color:var(--mut,#566173)}
.ed input,.ed select{width:100%;padding:10px 12px;border:1px solid var(--linha,#dfe3ea);border-radius:10px;font:inherit;margin-top:4px;box-sizing:border-box;background:#fff;color:var(--tinta,#0c1b33)}
.ed-func{border-top:1px solid var(--linha,#dfe3ea);padding-top:14px;margin-top:14px}
.ed-func:first-of-type{border-top:0;padding-top:0;margin-top:0}
.ed-func b{font-size:1rem;color:var(--tinta,#0c1b33)}
.ed-dias{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
.ed-dias button{border:1px solid var(--linha,#dfe3ea);background:#fff;border-radius:99px;padding:7px 11px;font-weight:700;cursor:pointer;color:var(--texto,#3d4a5c)}
.ed-dias button.on{background:var(--azul,#1351b4);color:#fff;border-color:var(--azul,#1351b4)}
.ed-dias button:disabled{opacity:.45;cursor:not-allowed}
.ed-acoes{display:flex;gap:10px;flex-wrap:wrap}
.ed-erro{color:var(--vermelho,#c4161c);font-weight:700}
.ed-check{display:flex;gap:8px;flex-wrap:wrap}
.ed-check label{display:flex;align-items:center;gap:6px;font-weight:600;color:var(--texto,#3d4a5c)}
.ed-check input{width:auto;margin:0}
.mat-ferr{padding:16px 18px;border-top:1px solid var(--linha,#dfe3ea)}
.mat-ferr h3{margin:0 0 4px;font:800 1.08rem/1.2 var(--display,"Archivo",Arial,sans-serif);color:var(--tinta,#0c1b33)}
.mat-ferr>p{margin:0 0 12px;color:var(--mut,#566173);font-size:.9rem;line-height:1.45}
.calc-grade{display:grid;gap:10px}@media (min-width:640px){.calc-grade{grid-template-columns:repeat(3,minmax(0,1fr))}}
.calc-grade label{display:block;font-size:.82rem;font-weight:700;color:var(--mut,#566173)}
.calc-grade input,.calc-grade select{width:100%;padding:10px 12px;border:1px solid var(--linha,#dfe3ea);border-radius:10px;font:inherit;margin-top:4px;box-sizing:border-box;background:var(--sup,#fff);color:var(--tinta,#0c1b33)}
.calc-grade small{display:block;font-size:.76rem;color:var(--mut,#566173);margin-top:3px;font-weight:500}
.calc-res{margin-top:14px;display:grid;gap:10px}@media (min-width:640px){.calc-res{grid-template-columns:repeat(3,minmax(0,1fr))}}
.calc-box{border:1px solid var(--linha,#dfe3ea);border-radius:12px;padding:12px 14px;background:var(--sup,#fff)}
.calc-box small{display:block;color:var(--mut,#566173);font-size:.8rem;font-weight:700}
.calc-box b{display:block;font:800 1.35rem/1.2 var(--display,"Archivo",Arial,sans-serif);color:var(--tinta,#0c1b33);margin-top:4px}
.calc-box span{display:block;font-size:.82rem;color:var(--texto,#3d4a5c);margin-top:4px;line-height:1.4}
.calc-box.destaque{border-color:var(--azul,#1351b4);background:var(--azul-claro,#e8f0fb)}
.calc-aviso{margin:12px 0 0;font-size:.86rem;line-height:1.5;color:var(--texto,#3d4a5c)}
.calc-aviso b{color:var(--tinta,#0c1b33)}
.mat-acoes{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
.plq-grade{display:grid;gap:12px;grid-template-columns:repeat(2,minmax(0,1fr))}@media (min-width:900px){.plq-grade{grid-template-columns:repeat(4,minmax(0,1fr))}}
.plq{border:1px solid var(--linha,#dfe3ea);border-radius:12px;overflow:hidden;background:var(--sup,#fff);display:flex;flex-direction:column}
.plq-img{background:var(--cinza,#f3f5f8);aspect-ratio:1240/1754;display:grid;place-items:center;overflow:hidden}
.plq-img img{width:100%;height:100%;object-fit:contain;display:block}
.plq-img p{font-size:.8rem;color:var(--mut,#566173);padding:10px;text-align:center;margin:0}
.plq-tx{padding:10px 12px;flex:1;display:flex;flex-direction:column;gap:8px}
.plq-tx b{font-size:.92rem;color:var(--tinta,#0c1b33)}.plq-tx small{color:var(--mut,#566173);font-size:.78rem;line-height:1.35}
.plq-bts{display:flex;gap:6px;margin-top:auto}
.plq-bts button{flex:1;border:1px solid var(--azul,#1351b4);background:var(--sup,#fff);color:var(--azul,#1351b4);font-weight:800;font-size:.82rem;padding:8px 6px;border-radius:9px;cursor:pointer}
.plq-bts button.cheio{background:var(--azul,#1351b4);color:#fff}
.plq-bts button:disabled{opacity:.5;cursor:not-allowed}
.mat-modelos summary{cursor:pointer;padding:12px 18px;font-weight:800;color:var(--azul,#1351b4);border-top:1px solid var(--linha,#dfe3ea);list-style:none}
.mat-modelos summary::-webkit-details-marker{display:none}
.mat-modelos summary::after{content:" ▾"}.mat-modelos[open] summary::after{content:" ▴"}
#matPrint{display:none}
@media print{body.mat-print>*:not(#matPrint){display:none!important}body.mat-print #matPrint{display:block}
  #matPrint img{width:100%;height:auto;page-break-after:always;break-after:page}#matPrint img:last-child{page-break-after:auto;break-after:auto}
  #matPrint .calc-print{font:12pt/1.45 "Public Sans",Arial,sans-serif;color:#000}#matPrint .calc-print h1{font:800 18pt Archivo,Arial,sans-serif;margin:0 0 4pt}
  #matPrint table{width:100%;border-collapse:collapse;margin:10pt 0}#matPrint td{border:1px solid #999;padding:6pt 8pt}#matPrint td:last-child{text-align:right;font-weight:700}}
`;
  const QUERO = { kit_rh: 'Quero o Kit RH', calculadora: 'Quero a Calculadora', plaquinhas: 'Quero as Plaquinhas' };
  const CAPA = { kit_rh: 'Kit RH', calculadora: 'Calcu&shy;ladora', plaquinhas: 'Plaqui&shy;nhas' };
  const CAPA_IMG = { kit_rh: 'mat-kit', calculadora: 'mat-calc', plaquinhas: 'mat-placas' };
  // logos oficiais dos formatos (img/formatos: Word, Excel, PowerPoint e PDF do Wikimedia Commons; ZIP é desenho próprio)
  const LOGO = { pdf: 'pdf', docx: 'word', xlsx: 'excel', pptx: 'powerpoint', zip: 'zip' };
  const FORMATOS = { kit_rh: [['word', 'Word'], ['excel', 'Excel'], ['pdf', 'PDF']], calculadora: [['excel', 'Excel'], ['sheets', 'Google Planilhas']], plaquinhas: [['pdf', 'PDF'], ['powerpoint', 'PowerPoint']] };
  const logos = k => (FORMATOS[k] || []).map(([f, n]) => `<img src="/img/formatos/${f}.svg?v=1" alt="${n}" title="${n}" width="22" height="22" loading="lazy">`).join('');
  const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const kb = b => !b ? '' : b > 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
  const reais = v => 'R$ ' + Number(v).toFixed(2).replace('.', ',');
  const contaId = () => { try { return typeof conta !== 'undefined' && conta && conta.id ? conta.id : null; } catch { return null; } };
  const podeEditarMat = () => { try { return typeof conta === 'undefined' || !conta || conta.papel !== 'contador'; } catch { return true; } };
  const apiMat = () => (typeof api === 'function' ? api : null);
  const toastMat = msg => { if (typeof toast === 'function') toast(msg); };
  // dados da conta (empresa, unidade, funcionários, semana) carregados uma vez por visita à tela
  let containerMat = null, dadosMatPromise = null;
  const carregaDadosMat = () => {
    const MP = window.MateriaisPersonalizados;
    if (!MP || typeof MP.carregaDados !== 'function') return Promise.reject(new Error('Atualize o app para conferir os dados.'));
    if (!dadosMatPromise) dadosMatPromise = MP.carregaDados();
    return dadosMatPromise;
  };

  // ---------- versão já personalizada (dados da conta logada, sem digitar nada) ----------
  // Gera no navegador, na hora do download. Sem o módulo (app desatualizado), só aparece o
  // modelo em branco de sempre — nada quebra.
  const PERS = {
    plaquinhas: { grupo: 'plaquinha', titulo: 'Já vem com os dados da sua empresa', txt: 'Baixou, já está pronto: nome, horários, funcionários e a escala da semana em curso, sem digitar nada. O quadro da semana já vem com os nomes e as folgas.', botoes: [['quadro', 'Quadro da semana (PDF)'], ['folga', 'Aviso de folga (PDF)'], ['horario', 'Horário de funcionamento (PDF)'], ['clientes', 'Aviso aos clientes (PDF)'], ['todas', 'Todas as plaquinhas (PDF)']] },
    kit_rh: { grupo: 'kitrh', titulo: 'Já vem com os dados da sua empresa', txt: 'Baixou, já está pronto: razão social, CNPJ, endereço, responsável, funcionários, cargos e jornada 5x2. O que o app não guarda (CPF, salário e testemunhas) fica marcado no documento para preencher.', botoes: [['termo', 'Termo aditivo (Word)'], ['comunicado', 'Comunicado (Word)'], ['banco', 'Banco de horas (Word)'], ['aviso', 'Aviso aos empregados (Word)'], ['ponto', 'Folha de ponto (PDF)'], ['todos', 'Kit RH completo']] },
  };
  function secaoPersonalizada(extra) {
    const p = PERS[extra];
    if (!p || typeof window === 'undefined' || !window.MateriaisPersonalizados) return '';
    const botoes = p.botoes.map(([tipo, rot]) => `<button type="button" class="mat-pers-botao" onclick="baixarPers('${p.grupo}','${tipo}',this)">${rot}</button>`).join('');
    // Conferir e editar dentro do app: o dado corrigido aqui já sai certo no próximo download.
    // Nada de baixar para editar no Word/Excel/PowerPoint fora do app.
    const editar = podeEditarMat() ? `<button type="button" class="mat-editar" onclick="abrirEditorMateriais('${extra}')">Conferir e editar os dados</button>` : '';
    return `<div class="mat-pers"><div class="mat-pers-titulo">Já vem com os dados da sua empresa</div>
      <p class="mat-pers-txt">${p.txt}</p><div class="mat-pers-botoes">${botoes}</div>
      <p class="mat-resumo" data-resumo="${extra}">Carregando o que vai sair no documento…</p>
      ${editar}
      <p class="mat-faltando" data-faltando="${extra}"></p>
      <p class="mat-pers-branco">Prefere o modelo em branco? Os arquivos abaixo continuam disponíveis.</p></div>`;
  }
  // resumo do que vai para o documento (para conferir sem precisar baixar)
  async function preencherResumo() {
    const MP = window.MateriaisPersonalizados;
    if (!MP || typeof MP.resumoPreview !== 'function') return;
    let dados;
    try { dados = await carregaDadosMat(); } catch { return; }
    document.querySelectorAll('[data-resumo]').forEach(el => { el.innerHTML = `<b>Vai sair assim:</b> ${esc(MP.resumoPreview(dados))}`; });
  }
  window.baixarPers = async function (grupo, tipo, btn) {
    const MP = window.MateriaisPersonalizados;
    if (!MP) { alert('Atualize o app para baixar a versão personalizada.'); return; }
    const original = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Gerando...'; }
    try {
      if (grupo === 'plaquinha') await MP.baixarPlaquinha(tipo);
      else await MP.baixarKitRh(tipo);
    } catch (e) { alert(e && e.message ? e.message : 'Não deu para gerar. Tente de novo.'); }
    finally { if (btn) { btn.disabled = false; btn.textContent = original; } }
  };
  // mostra o que ainda falta cadastrar para a personalização ficar completa
  async function preencherFaltando() {
    const MP = window.MateriaisPersonalizados;
    if (!MP || typeof MP.resumoFaltando !== 'function') return;
    let faltando;
    try { faltando = (await carregaDadosMat()).faltando || []; } catch { return; }
    document.querySelectorAll('[data-faltando]').forEach(el => {
      if (faltando.length) el.innerHTML = `<b>Para ficar completo, falta cadastrar:</b> ${esc(faltando.slice(0, 3).join(' · '))}${faltando.length > 3 ? ' · …' : ''}`;
      else el.textContent = 'Tudo preenchido. O download já sai completo.';
    });
  }


  // ---------- editor dos dados dos documentos, DENTRO do app ----------
  // O usuário confere e corrige aqui: empresa, unidade, funcionários (CPF, salário,
  // matrícula, admissão, horários, folga fixa) e testemunhas. Depois de salvar, o
  // próximo download personalizado já sai com o dado corrigido. Nada de baixar para
  // editar no Word, Excel ou PowerPoint fora do app.
  const UFS_ED = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];
  const DIAS_ED = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
  const DIAS_CURTO_ED = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  let fixasEd = {};
  const valEd = id => { const el = document.getElementById(id); return el ? el.value : ''; };
  window.edMascaraCpf = function (el) {
    const d = String(el.value || '').replace(/\D/g, '').slice(0, 11);
    el.value = d.replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/^(\d{3})\.(\d{3})\.(\d{3})(\d)/, '$1.$2.$3-$4');
  };
  window.edTrocaFolga = function (fid, dia, btn) {
    const lista = fixasEd[fid] || [];
    const i = lista.indexOf(dia);
    if (i >= 0) lista.splice(i, 1);
    else { if (lista.length >= 2) lista.shift(); lista.push(dia); }
    fixasEd[fid] = lista;
    btn.closest('.ed-dias').querySelectorAll('button').forEach(b => b.classList.toggle('on', lista.includes(+b.dataset.dia)));
  };
  window.abrirEditorMateriais = async function (extra, foco) {
    const MP = window.MateriaisPersonalizados, apiFn = apiMat();
    if (!MP || !apiFn || !containerMat) { alert('Atualize o app para editar os dados.'); return; }
    containerMat.innerHTML = '<div class="mat"><p class="mat-nota">Carregando os dados…</p></div>';
    let dados;
    try { dados = await carregaDadosMat(); } catch (e) { containerMat.innerHTML = '<div class="mat"><div class="mat-erro">' + esc(e.message || 'Não deu para carregar os dados.') + '</div></div>'; return; }
    const e = dados.empresa, u = dados.unidade || {};
    fixasEd = {};
    (dados.funcionarios || []).forEach(f => { fixasEd[f.id] = [...(f.folga_fixa || [])]; });
    const campo = (id, rot, valor, tipo, extra) => `<div><label for="${id}">${rot}</label><input id="${id}" type="${tipo || 'text'}" value="${esc(valor ?? '')}" ${extra || ''}></div>`;
    const funcBloco = f => {
      const sal = f.salario_mensal ? MP.formataSalario(f.salario_mensal) : '';
      const chips = DIAS_CURTO_ED.map((d, i) => `<button type="button" data-dia="${i}" class="${(f.folga_fixa || []).includes(i) ? 'on' : ''}" ${u.abertos && !u.abertos[i] ? 'disabled title="A unidade fecha neste dia"' : ''} onclick="edTrocaFolga(${f.id},${i},this)">${d}</button>`).join('');
      return `<div class="ed-func" data-fid="${f.id}"><b>${esc(f.nome || 'Sem nome')}</b>
        <div class="ed-grade" style="margin-top:10px">
          ${campo('f-' + f.id + '-nome', 'Nome', f.nome)}
          ${campo('f-' + f.id + '-cargo', 'Cargo / função', f.cargo)}
          ${campo('f-' + f.id + '-mat', 'Matrícula', f.matricula)}
          ${campo('f-' + f.id + '-adm', 'Admissão', f.admissao ? String(f.admissao).slice(0, 10) : '', 'date')}
          ${campo('f-' + f.id + '-ent', 'Entrada', f.entrada || '', 'time')}
          ${campo('f-' + f.id + '-sai', 'Saída', f.saida || '', 'time')}
          <div><label for="f-${f.id}-alm">Almoço (intervalo)</label><select id="f-${f.id}-alm">${[[0, 'Sem intervalo'], [30, '30 minutos'], [45, '45 minutos'], [60, '1 hora'], [90, '1 hora e 30'], [120, '2 horas']].map(([v, r]) => `<option value="${v}" ${(+f.intervalo_min || 0) === v ? 'selected' : ''}>${r}</option>`).join('')}</select></div>
          ${campo('f-' + f.id + '-cpf', 'CPF', f.cpf ? MP.mascaraCpf(f.cpf) : '', 'text', 'data-cpf oninput="edMascaraCpf(this)" inputmode="numeric" placeholder="000.000.000-00"')}
          ${campo('f-' + f.id + '-sal', 'Salário mensal (R$)', sal, 'text', 'inputmode="decimal" placeholder="Ex.: 2.500,00"')}
        </div>
        <label style="margin-top:10px">Folga fixa (só se vocês combinaram — no máximo 2 dias)</label>
        <div class="ed-dias">${chips}</div>
        <p class="mat-nota" style="margin-top:8px">Dias de preferência e jornada: edite em Colaboradores, na tela da equipe.</p>
      </div>`;
    };
    containerMat.innerHTML = `<div class="ed">
      <div><h1>Conferir e editar os dados</h1><p class="mat-nota">O que você mudar aqui já vai certo no próximo download — plaquinha ou Kit RH. Nada sai do app, não precisa baixar para editar no Word ou no Excel.</p></div>
      <section class="ed-sec"><h3>Empresa</h3><p>Vai no cabeçalho dos documentos e no quadro da escala.</p><div class="ed-grade">
        ${campo('ed-nome', 'Nome da empresa (como aparece)', e.fantasia)}
        ${campo('ed-razao', 'Razão social', e.razao)}
        ${campo('ed-cnpj', 'CNPJ', e.cnpj ? String(e.cnpj).replace(/\D/g, '').replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5') : '', 'text', 'inputmode="numeric" placeholder="00.000.000/0000-00"')}
        ${campo('ed-end', 'Endereço', e.endereco)}
        ${campo('ed-cidade', 'Cidade', e.cidade)}
        <div><label for="ed-uf">Estado</label><select id="ed-uf"><option value="">—</option>${UFS_ED.map(x => `<option ${e.uf === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
        ${campo('ed-cep', 'CEP', e.cep, 'text', 'inputmode="numeric"')}
        ${campo('ed-tel', 'Telefone / WhatsApp', e.telefone, 'tel')}
        ${campo('ed-resp', 'Responsável', e.responsavel)}
        ${campo('ed-cargoresp', 'Cargo do responsável', e.responsavelCargo)}
      </div></section>
      <section class="ed-sec"><h3>Unidade — ${esc(u.nome || 'sem unidade')}</h3><p>Horário e dias que aparecem na plaquinha de funcionamento e no quadro da semana.</p><div class="ed-grade">
        ${campo('ed-unome', 'Nome da unidade', u.nome)}
        ${campo('ed-abre', 'Abre às', u.abre || '', 'time')}
        ${campo('ed-fecha', 'Fecha às', u.fecha || '', 'time')}
        ${campo('ed-horas', 'Horas por dia', u.horasDia || 8, 'number', 'min="1" max="12"')}
      </div>
      <label style="margin-top:10px">Dias em que abre</label>
      <div class="ed-check">${DIAS_ED.map((d, i) => `<label><input type="checkbox" id="ed-dia-${i}" ${u.abertos && u.abertos[i] ? 'checked' : ''}> ${d}</label>`).join('')}</div></section>
      <section class="ed-sec" id="ed-sec-func"><h3>Funcionários (${(dados.funcionarios || []).length})</h3><p>Nome, cargo, matrícula, admissão, horários, CPF e salário — é o que vai no termo, no banco de horas e na folha de ponto.</p>
        ${(dados.funcionarios || []).length ? dados.funcionarios.map(funcBloco).join('') : '<p class="mat-nota">Nenhum funcionário nesta unidade ainda. Cadastre na tela de Colaboradores.</p>'}</section>
      <section class="ed-sec"><h3>Testemunhas</h3><p>Assinam o termo aditivo e o acordo de banco de horas, junto com a empresa e o funcionário.</p><div class="ed-grade">
        ${campo('ed-t1-nome', 'Testemunha 1 — nome', e.testemunha1Nome)}
        ${campo('ed-t1-cpf', 'Testemunha 1 — CPF', e.testemunha1Cpf ? MP.mascaraCpf(e.testemunha1Cpf) : '', 'text', 'data-cpf oninput="edMascaraCpf(this)" inputmode="numeric" placeholder="000.000.000-00"')}
        ${campo('ed-t2-nome', 'Testemunha 2 — nome', e.testemunha2Nome)}
        ${campo('ed-t2-cpf', 'Testemunha 2 — CPF', e.testemunha2Cpf ? MP.mascaraCpf(e.testemunha2Cpf) : '', 'text', 'data-cpf oninput="edMascaraCpf(this)" inputmode="numeric" placeholder="000.000.000-00"')}
      </div></section>
      <p class="ed-erro" id="ed-erro"></p>
      <div class="ed-acoes">
        <button type="button" class="mat-editar" id="ed-salvar" onclick="salvarEditorMateriais()">Salvar e voltar para Seus materiais</button>
        <button type="button" class="mat-editar sec" onclick="voltarMateriais()">Voltar sem salvar</button>
      </div>
      <p class="mat-nota">Depois de salvar, baixe de novo: o documento já sai com os dados corrigidos.</p>
    </div>`;
    if (foco === 'funcionarios') { const s = document.getElementById('ed-sec-func'); if (s) s.scrollIntoView(); }
    window._dadosEditor = dados;
  };
  window.voltarMateriais = function () { dadosMatPromise = null; if (containerMat) renderizarMateriais(containerMat); };
  window.salvarEditorMateriais = async function () {
    const MP = window.MateriaisPersonalizados, apiFn = apiMat(), dados = window._dadosEditor;
    const erroEl = document.getElementById('ed-erro');
    const falha = msg => { if (erroEl) erroEl.textContent = msg; const b = document.getElementById('ed-salvar'); if (b) { b.disabled = false; b.textContent = 'Salvar e voltar para Seus materiais'; } };
    const b = document.getElementById('ed-salvar'); if (b) { b.disabled = true; b.textContent = 'Salvando…'; }
    if (!MP || !apiFn || !dados) return falha('Não deu para salvar. Abra de novo.');
    // valida CPF e salário antes de mandar (o servidor valida de novo)
    const cpfs = [['ed-t1-cpf', 'da testemunha 1'], ['ed-t2-cpf', 'da testemunha 2']];
    for (const [id, quem] of cpfs) { const v = valEd(id); if (v && !MP.validaCpf(v)) return falha('O CPF ' + quem + ' precisa ter 11 números.'); }
    for (const f of dados.funcionarios || []) {
      const cpf = valEd('f-' + f.id + '-cpf'), sal = valEd('f-' + f.id + '-sal');
      if (cpf && !MP.validaCpf(cpf)) return falha('O CPF de ' + (f.nome || 'um funcionário') + ' precisa ter 11 números.');
      if (sal && MP.parseSalario(sal) == null) return falha('O salário de ' + (f.nome || 'um funcionário') + ' precisa ser um valor maior que zero.');
    }
    const erros = [];
    const cnpj = valEd('ed-cnpj').replace(/\D/g, '');
    try {
      await apiFn('/api/empresa', { method: 'PUT', body: { nome: valEd('ed-nome'), razao_social: valEd('ed-razao'), cnpj, endereco: valEd('ed-end'), cidade: valEd('ed-cidade'), uf: valEd('ed-uf'), cep: valEd('ed-cep'), telefone: valEd('ed-tel'), responsavel: valEd('ed-resp'), responsavel_cargo: valEd('ed-cargoresp'), sem_cnpj: !cnpj, testemunha1_nome: valEd('ed-t1-nome'), testemunha1_cpf: valEd('ed-t1-cpf'), testemunha2_nome: valEd('ed-t2-nome'), testemunha2_cpf: valEd('ed-t2-cpf') } });
    } catch (e) { erros.push('Empresa: ' + (e.message || 'não salvou')); }
    const u = dados.unidade;
    if (u) {
      try {
        await apiFn('/api/equipes/' + u.id, { method: 'PUT', body: { nome: valEd('ed-unome'), abre: valEd('ed-abre'), fecha: valEd('ed-fecha'), horas_dia: +valEd('ed-horas') || 8, abertos: DIAS_ED.map((_, i) => { const el = document.getElementById('ed-dia-' + i); return el && el.checked ? 1 : 0; }) } });
      } catch (e) { erros.push('Unidade: ' + (e.message || 'não salvou')); }
    }
    for (const f of dados.funcionarios || []) {
      const corpo = MP.corpoFuncionario(f, {
        nome: valEd('f-' + f.id + '-nome'), cargo: valEd('f-' + f.id + '-cargo'), matricula: valEd('f-' + f.id + '-mat'),
        admissao: valEd('f-' + f.id + '-adm'), entrada: valEd('f-' + f.id + '-ent'), saida: valEd('f-' + f.id + '-sai'),
        intervalo_min: valEd('f-' + f.id + '-alm') === '' ? null : +valEd('f-' + f.id + '-alm'),
        cpf: valEd('f-' + f.id + '-cpf'), salario_mensal: valEd('f-' + f.id + '-sal'),
        folga_fixa: fixasEd[f.id] || [],
      });
      try { await apiFn('/api/funcionarios/' + f.id, { method: 'PUT', body: corpo }); }
      catch (e) { erros.push((f.nome || 'Funcionário') + ': ' + (e.message || 'não salvou')); }
    }
    if (erros.length) return falha('Não salvou tudo: ' + erros.join(' '));
    dadosMatPromise = null; window._dadosEditor = null;
    toastMat('Dados salvos. O próximo download já sai com os dados novos.');
    await renderizarMateriais(containerMat);
  };


  // ---------- impressão: só o conteúdo pedido (plaquinha ou resultado da calculadora) ----------
  function imprimirMat(html) {
    let el = document.getElementById('matPrint');
    if (!el) { el = document.createElement('div'); el.id = 'matPrint'; document.body.append(el); }
    el.innerHTML = html; document.body.classList.add('mat-print');
    const fim = () => { document.body.classList.remove('mat-print'); el.innerHTML = ''; window.removeEventListener('afterprint', fim); };
    window.addEventListener('afterprint', fim);
    const imgs = [...el.querySelectorAll('img')];
    Promise.all(imgs.map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))).then(() => { window.print(); setTimeout(fim, 1500); });
  }

  // ---------- Calculadora de custo, dentro do app ----------
  // Quanto a empresa precisa para cobrir as horas que somem com a jornada menor: hora extra ou contratar.
  // Valor da hora = salário / (horas semanais x 5), o mesmo divisor da CLT (220 para 44h).
  const brl = v => (Number.isFinite(v) ? v : 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const hNum = v => String(Math.round(v * 10) / 10).replace('.', ',') + 'h';
  function htmlCalc() {
    const hoje = new Date().toISOString().slice(0, 10), lim = hoje < '2027-12-16' ? 42 : 40;
    return `<div class="mat-ferr" id="calcBox"><h3>Calcule aqui</h3><p>Coloque os números da sua equipe. A conta mostra quantas horas por semana deixam de existir com a jornada menor e quanto custa cobrir: com hora extra ou contratando.</p>
      <div class="calc-grade">
        <div><label for="cN">Colaboradores</label><input id="cN" type="number" min="1" max="999" inputmode="numeric"></div>
        <div><label for="cSal">Salário médio (R$)</label><input id="cSal" inputmode="decimal" placeholder="Ex.: 2.000,00"><small>Do cadastro, quando tiver</small></div>
        <div><label for="cEnc">Encargos sobre a folha (%)</label><input id="cEnc" type="number" min="0" max="200" inputmode="decimal" placeholder="Ex.: o que seu contador usa"><small>Em branco, conta só o salário</small></div>
        <div><label for="cHoje">Jornada de hoje (horas por semana)</label><input id="cHoje" type="number" min="1" max="60" step="0.5" value="44"></div>
        <div><label for="cLim">Nova jornada</label><select id="cLim"><option value="42" ${lim === 42 ? 'selected' : ''}>42h por semana (até 15/12/2027)</option><option value="40" ${lim === 40 ? 'selected' : ''}>40h por semana (desde 16/12/2027)</option></select></div>
      </div>
      <div class="calc-res" id="calcRes" aria-live="polite"></div>
      <p class="calc-aviso"><b>O salário não pode diminuir</b> por causa da jornada menor (EC 141/2026). Hora extra: no máximo 2 por dia, com pelo menos 50% a mais (CLT, art. 59). A conta é uma estimativa e não inclui reflexos de hora extra em DSR, férias e 13º: confira com o seu contador.</p>
      <div class="mat-acoes"><button type="button" class="mat-editar" id="calcImp">Imprimir o resultado</button></div></div>`;
  }
  function contaCalc() {
    const val = id => document.getElementById(id)?.value || '';
    const MP = window.MateriaisPersonalizados;
    const n = Math.max(0, Math.floor(+val('cN') || 0)), sal = (MP ? MP.parseSalario(val('cSal')) : +val('cSal')) || 0;
    const enc = Math.max(0, +val('cEnc') || 0), atual = +val('cHoje') || 44, lim = +val('cLim') || 42;
    const falta = Math.max(0, n * (atual - lim)), horaAntes = sal / (atual * 5), horaDepois = sal / (lim * 5);
    const extra = falta * 5 * horaDepois * 1.5 * (1 + enc / 100), pessoas = falta ? Math.ceil(falta / lim) : 0, contratar = pessoas * sal * (1 + enc / 100);
    const porPessoa = n ? (atual - lim) : 0, passa = porPessoa > 10;
    return { n, sal, enc, atual, lim, falta, horaAntes, horaDepois, extra, pessoas, contratar, porPessoa, passa };
  }
  function pintaCalc() {
    const r = contaCalc(), el = document.getElementById('calcRes'); if (!el) return r;
    if (!r.n || !r.sal) { el.innerHTML = '<p class="mat-nota">Preencha colaboradores e salário para ver a conta.</p>'; return r; }
    if (r.atual <= r.lim) { el.innerHTML = '<p class="mat-nota">A jornada de hoje já cabe na nova regra: nenhuma hora para cobrir.</p>'; return r; }
    const melhor = r.extra <= r.contratar ? 'extra' : 'contratar';
    el.innerHTML = `<div class="calc-box"><small>Horas por semana para cobrir</small><b>${hNum(r.falta)}</b><span>${r.n} × (${hNum(r.atual)} − ${hNum(r.lim)}). A hora de cada um passa de ${brl(r.horaAntes)} para ${brl(r.horaDepois)}.</span></div>
      <div class="calc-box${melhor === 'extra' ? ' destaque' : ''}"><small>Cobrir com hora extra</small><b>${brl(r.extra)} por mês</b><span>${hNum(r.porPessoa)} a mais por pessoa na semana, com 50%.${r.passa ? ' Passa de 2h por dia: não dá só com hora extra.' : ''}</span></div>
      <div class="calc-box${melhor === 'contratar' ? ' destaque' : ''}"><small>Contratar</small><b>${brl(r.contratar)} por mês</b><span>${r.pessoas} ${r.pessoas === 1 ? 'pessoa nova' : 'pessoas novas'} de ${hNum(r.lim)}${r.enc ? `, com ${String(r.enc).replace('.', ',')}% de encargos` : ', só o salário'}.</span></div>`;
    return r;
  }
  async function ligaCalc() {
    const box = document.getElementById('calcBox'); if (!box) return;
    try {
      const d = await carregaDadosMat(), fs = d.funcionarios || [];
      if (fs.length && !document.getElementById('cN').value) document.getElementById('cN').value = fs.length;
      const sals = fs.map(f => +f.salario_mensal).filter(v => v > 0);
      if (sals.length && !document.getElementById('cSal').value) {
        const media = sals.reduce((a, b) => a + b, 0) / sals.length;
        document.getElementById('cSal').value = media.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      }
    } catch { /* sem dados: a pessoa digita */ }
    box.querySelectorAll('input,select').forEach(i => i.addEventListener('input', pintaCalc));
    pintaCalc();
    document.getElementById('calcImp').onclick = () => {
      const r = pintaCalc(); if (!r.n || !r.sal) return toastMat('Preencha colaboradores e salário.');
      let emp = ''; try { emp = (typeof conta !== 'undefined' && conta && conta.empresa) || ''; } catch { /* */ }
      imprimirMat(`<div class="calc-print"><h1>Custo da nova jornada${emp ? ' · ' + esc(emp) : ''}</h1><p>Calculado em ${new Date().toLocaleDateString('pt-BR')} no Sua Escala 5x2.</p>
        <table><tr><td>Colaboradores</td><td>${r.n}</td></tr><tr><td>Salário médio</td><td>${brl(r.sal)}</td></tr><tr><td>Encargos</td><td>${r.enc ? String(r.enc).replace('.', ',') + '%' : 'não informado'}</td></tr>
        <tr><td>Jornada de hoje / nova</td><td>${hNum(r.atual)} / ${hNum(r.lim)} por semana</td></tr><tr><td>Horas por semana para cobrir</td><td>${hNum(r.falta)}</td></tr>
        <tr><td>Valor da hora (antes / depois)</td><td>${brl(r.horaAntes)} / ${brl(r.horaDepois)}</td></tr>
        <tr><td>Cobrir com hora extra (50%)</td><td>${brl(r.extra)} por mês${r.passa ? ' (passa de 2h por dia)' : ''}</td></tr>
        <tr><td>Contratar ${r.pessoas} ${r.pessoas === 1 ? 'pessoa' : 'pessoas'}</td><td>${brl(r.contratar)} por mês</td></tr></table>
        <p>O salário não pode diminuir por causa da jornada menor (EC 141/2026). Hora extra: no máximo 2 por dia, com pelo menos 50% a mais (CLT, art. 59). Estimativa sem reflexos em DSR, férias e 13º: confira com o seu contador.</p></div>`);
    };
  }

  // ---------- Plaquinhas, dentro do app: prévia de cada uma, imprimir ou baixar em PDF ----------
  const PLAQ = [
    ['horario', 'Horário de funcionamento', 'Dias e horário da unidade, para a porta.', 'canvasHorario'],
    ['quadro', 'Quadro da semana', 'A escala da semana com os nomes e as folgas, para o mural.', 'canvasQuadroSemana'],
    ['folga', 'Aviso de folga', 'Quem está de folga hoje, para o balcão.', 'canvasAvisoFolga'],
    ['clientes', 'Aviso aos clientes', 'Explica a nova escala para quem compra.', 'canvasAvisoClientes'],
  ];
  const htmlPlaq = () => `<div class="mat-ferr" id="plqBox"><h3>Suas plaquinhas</h3><p>Já saem com o nome da empresa, o horário e a escala da semana. Confira a prévia e imprima direto daqui.</p>
    <div class="plq-grade">${PLAQ.map(([k, t, d]) => `<div class="plq"><div class="plq-img" data-plq-img="${k}"><p>Gerando…</p></div>
      <div class="plq-tx"><b>${t}</b><small>${d}</small><div class="plq-bts"><button type="button" class="cheio" data-plq-imp="${k}" disabled>Imprimir</button><button type="button" data-plq-pdf="${k}" disabled>PDF</button></div></div></div>`).join('')}</div>
    ${podeEditarMat() ? `<div class="mat-acoes"><button type="button" class="mat-editar sec" onclick="abrirEditorMateriais('plaquinhas')">Conferir e editar os dados</button></div>` : ''}</div>`;
  async function ligaPlaq() {
    const box = document.getElementById('plqBox'), MP = window.MateriaisPersonalizados; if (!box || !MP) return;
    let dados; try { dados = await carregaDadosMat(); } catch (e) { box.querySelectorAll('[data-plq-img]').forEach(el => { el.innerHTML = `<p>${esc(e.message || 'Não deu para carregar.')}</p>`; }); return; }
    for (const [k, , , fn] of PLAQ) {
      const alvo = box.querySelector(`[data-plq-img="${k}"]`);
      try {
        let cvs;
        if (k === 'folga') { const ps = MP.folguistasDeHoje(dados); cvs = ps.length ? await Promise.all(ps.map(p => MP.canvasAvisoFolga(dados, p))) : [await MP.canvasAvisoFolga(dados, null)]; }
        else cvs = [await MP[fn](dados)];
        const urls = cvs.map(c => c.toDataURL('image/png'));
        alvo.innerHTML = `<img src="${urls[0]}" alt="Prévia: ${esc(PLAQ.find(p => p[0] === k)[1])}">`;
        const bi = box.querySelector(`[data-plq-imp="${k}"]`), bp = box.querySelector(`[data-plq-pdf="${k}"]`);
        bi.disabled = bp.disabled = false;
        bi.onclick = () => imprimirMat(urls.map(u => `<img src="${u}" alt="">`).join(''));
        bp.onclick = () => window.baixarPers('plaquinha', k, bp);
      } catch (e) { alvo.innerHTML = `<p>${esc(e.message || 'Não deu para gerar.')}</p>`; }
    }
  }

  function estilo() {
    if (document.getElementById('mat-css')) return;
    const s = document.createElement('style'); s.id = 'mat-css'; s.textContent = CSS; document.head.append(s);
  }

  function cartao(x, cid) {
    const capa = `<div class="mat-capa" aria-hidden="true"><span>${CAPA[x.extra] || ''}</span></div>`;
    const poster = CAPA_IMG[x.extra] ? `<img class="mat-poster" src="/img/capas/${CAPA_IMG[x.extra]}.webp?v=1" alt="" width="960" height="540" loading="lazy" decoding="async">` : '';
    const cab = `<div class="mat-cab">${CAPA_IMG[x.extra] ? poster : capa}<div><h2>${esc(x.nome)}</h2><p>${esc(x.resumo)}</p><span class="mat-formatos">${logos(x.extra)}</span>${x.comprado ? '<span class="mat-selo">Liberado para você</span>' : ''}</div></div>`;
    if (x.comprado) {
      const q = cid ? `?conta=${encodeURIComponent(cid)}` : '';
      const itens = x.arquivos.map(a => `<li><a class="${a.tipo === 'zip' ? 'mat-tudo' : ''}" href="${esc(a.url + q)}" download="${esc(a.arquivo)}">
        <img class="mat-logo" src="/img/formatos/${LOGO[a.tipo] || 'zip'}.svg?v=1" alt="" width="30" height="30" loading="lazy"><span class="mat-tipo ${esc(a.tipo)}">${esc(a.tipo.toUpperCase())}</span>
        <span class="mat-nome">${esc(a.titulo)}${a.bytes ? `<small>${kb(a.bytes)}</small>` : ''}</span>
        <span class="mat-baixar">Baixar</span></a></li>`).join('');
      // Calculadora: é uma planilha para baixar, mas o salário e os horários que ela usa
      // também se editam aqui dentro do app (não só na planilha).
      const calcNota = x.extra === 'calculadora' && podeEditarMat()
        ? `<p class="mat-calc-nota">A calculadora usa o salário e os horários do cadastro. Para mudar esses dados, edite aqui dentro do app: <button type="button" class="mat-editar sec" onclick="abrirEditorMateriais('calculadora','funcionarios')">Editar salários e horários</button></p>` : '';
      if (x.extra === 'calculadora') return `<article class="mat-card">${cab}${htmlCalc()}<details class="mat-modelos"><summary>Planilha para baixar (Excel e Google Planilhas)</summary><ul class="mat-lista">${itens}</ul></details></article>`;
      if (x.extra === 'plaquinhas' && window.MateriaisPersonalizados) return `<article class="mat-card">${cab}${htmlPlaq()}<details class="mat-modelos"><summary>Modelos em branco para baixar</summary><ul class="mat-lista">${itens}</ul></details></article>`;
      return `<article class="mat-card">${cab}${secaoPersonalizada(x.extra)}<ul class="mat-lista">${itens}</ul>${calcNota}</article>`;
    }
    if (window.APP_LOJA) return ''; // nos apps das lojas não há compra de material
    return `<article class="mat-card">${cab}<div class="mat-oferta"><div class="mat-preco">${reais(x.preco)}<small>acesso na hora</small></div>
      <a class="mat-comprar" href="${esc(typeof comEmail === 'function' ? comEmail(x.checkout) : x.checkout)}" target="_blank" rel="noopener">${esc(QUERO[x.extra] || 'Quero este material')}</a></div></article>`;
  }

  async function renderizarMateriais(container, so) {
    if (!container) return;
    containerMat = container; dadosMatPromise = null;
    estilo();
    container.innerHTML = '<div class="mat"><p class="mat-nota">Carregando seus materiais...</p></div>';
    const cid = contaId();
    let lista;
    try {
      const r = await fetch('/api/extras', { credentials: 'same-origin', headers: cid ? { 'x-conta': String(cid) } : {} });
      if (r.status === 401) { location.href = '/app'; return; }
      if (!r.ok) throw new Error();
      lista = await r.json();
    } catch {
      container.innerHTML = '<div class="mat"><div class="mat-erro">Não deu para carregar os materiais. Confira a internet e tente de novo.</div></div>';
      return;
    }
    if (so && lista.some(x => x.extra === so)) lista = lista.filter(x => x.extra === so);
    const tem = lista.filter(x => x.comprado), falta = lista.filter(x => !x.comprado);
    container.innerHTML = `<div class="mat">
      <div class="mat-topo"><h1>${so && lista.length === 1 ? esc(lista[0].nome) : 'Ferramentas'}</h1><p>${tem.length ? 'Use aqui dentro do app e imprima quando precisar.' : 'Ferramentas prontas para usar junto com a sua escala.'}</p></div>
      ${tem.map(x => cartao(x, cid)).join('')}
      ${falta.length && tem.length ? '<p class="mat-nota" style="margin-top:6px">Também pode ajudar:</p>' : ''}
      ${falta.map(x => cartao(x, cid)).join('')}
      <p class="mat-nota">Os modelos são de referência. Confira com o seu contador ou advogado antes de assinar.</p>
    </div>`;
    await Promise.all([preencherResumo(), preencherFaltando(), ligaCalc(), ligaPlaq()]);
    return lista;
  }

  window.renderizarMateriais = renderizarMateriais;
})();
