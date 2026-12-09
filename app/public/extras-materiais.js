// Sua Escala 5x2 — "Seus materiais": Kit RH, Calculadora e Plaquinhas (order bumps do checkout).
// Arquivo independente. Uso: renderizarMateriais(document.getElementById('v-materiais'))
// Comprou: botões de baixar cada arquivo. Não comprou: o que vem e o botão para o checkout.
(function () {
  const CSS = `
.mat{display:grid;gap:16px}
.mat-topo h1{margin:0 0 4px;font:800 1.6rem/1.15 var(--display,"Archivo",Arial,sans-serif);color:var(--tinta,#0c1b33)}
.mat-topo p{margin:0;color:var(--mut,#566173)}
.mat-card{background:var(--sup,#fff);border:1px solid var(--linha,#dfe3ea);border-radius:14px;overflow:hidden}
.mat-poster{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover}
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
.mat-faltando b{color:var(--vermelho,#c4161c)}`;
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
    return `<div class="mat-pers"><div class="mat-pers-titulo">Já vem com os dados da sua empresa</div>
      <p class="mat-pers-txt">${p.txt}</p><div class="mat-pers-botoes">${botoes}</div>
      <p class="mat-faltando" data-faltando="${extra}"></p>
      <p class="mat-pers-branco">Prefere o modelo em branco? Os arquivos abaixo continuam disponíveis.</p></div>`;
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
    try { faltando = await MP.resumoFaltando(); } catch { return; }
    const cadastraveis = (faltando || []).filter(x => !x.includes('não há campo no app'));
    document.querySelectorAll('[data-faltando]').forEach(el => {
      if (cadastraveis.length) el.innerHTML = `<b>Para ficar completo, falta cadastrar:</b> ${esc(cadastraveis.slice(0, 3).join(' · '))}${cadastraveis.length > 3 ? ' · …' : ''}`;
      else el.textContent = 'CPF, salário e testemunhas ficam marcados para preencher no documento.';
    });
  }

  function estilo() {
    if (document.getElementById('mat-css')) return;
    const s = document.createElement('style'); s.id = 'mat-css'; s.textContent = CSS; document.head.append(s);
  }

  function cartao(x, cid) {
    const capa = `<div class="mat-capa" aria-hidden="true"><span>${CAPA[x.extra] || ''}</span></div>`;
    const poster = CAPA_IMG[x.extra] ? `<img class="mat-poster" src="/img/capas/${CAPA_IMG[x.extra]}.webp?v=1" alt="" width="960" height="540" loading="lazy" decoding="async">` : '';
    const cab = `${poster}<div class="mat-cab">${CAPA_IMG[x.extra] ? '' : capa}<div><h2>${esc(x.nome)}</h2><p>${esc(x.resumo)}</p><span class="mat-formatos">${logos(x.extra)}</span>${x.comprado ? '<span class="mat-selo">Liberado para você</span>' : ''}</div></div>`;
    if (x.comprado) {
      const q = cid ? `?conta=${encodeURIComponent(cid)}` : '';
      const itens = x.arquivos.map(a => `<li><a class="${a.tipo === 'zip' ? 'mat-tudo' : ''}" href="${esc(a.url + q)}" download="${esc(a.arquivo)}">
        <img class="mat-logo" src="/img/formatos/${LOGO[a.tipo] || 'zip'}.svg?v=1" alt="" width="30" height="30" loading="lazy"><span class="mat-tipo ${esc(a.tipo)}">${esc(a.tipo.toUpperCase())}</span>
        <span class="mat-nome">${esc(a.titulo)}${a.bytes ? `<small>${kb(a.bytes)}</small>` : ''}</span>
        <span class="mat-baixar">Baixar</span></a></li>`).join('');
      return `<article class="mat-card">${cab}${secaoPersonalizada(x.extra)}<ul class="mat-lista">${itens}</ul></article>`;
    }
    if (window.APP_ANDROID) return ''; // no app da Play Store não há compra
    return `<article class="mat-card">${cab}<div class="mat-oferta"><div class="mat-preco">${reais(x.preco)}<small>acesso na hora</small></div>
      <a class="mat-comprar" href="${esc(x.checkout)}" target="_blank" rel="noopener">${esc(QUERO[x.extra] || 'Quero este material')}</a></div></article>`;
  }

  async function renderizarMateriais(container) {
    if (!container) return;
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
    const tem = lista.filter(x => x.comprado), falta = lista.filter(x => !x.comprado);
    container.innerHTML = `<div class="mat">
      <div class="mat-topo"><h1>Seus materiais</h1><p>${tem.length ? 'Baixe quando quiser, quantas vezes precisar.' : 'Materiais prontos para usar junto com a sua escala.'}</p></div>
      ${tem.map(x => cartao(x, cid)).join('')}
      ${falta.length && tem.length ? '<p class="mat-nota" style="margin-top:6px">Também pode ajudar:</p>' : ''}
      ${falta.map(x => cartao(x, cid)).join('')}
      <p class="mat-nota">Os modelos são de referência. Confira com o seu contador ou advogado antes de assinar.</p>
    </div>`;
    preencherFaltando();
    return lista;
  }

  window.renderizarMateriais = renderizarMateriais;
})();
