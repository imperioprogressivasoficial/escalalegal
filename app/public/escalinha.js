// Escalinha no app: ouvir (áudio inteiro, sem limite de tempo) e conversar no estilo chat com a IA (Claude, pelo n8n).
// Escuta: usa o reconhecimento de voz do aparelho (ao vivo, em português) e, se o navegador não tiver,
// grava o áudio e manda para o servidor transcrever (/api/escalinha/audio).
(function () {
  const contaAtual = () => (typeof conta !== 'undefined' ? conta : null), euAtual = () => (typeof eu !== 'undefined' ? eu : null);
  const SR = () => window.SpeechRecognition || window.webkitSpeechRecognition;
  function cabecalhos(extra = {}) { const h = { ...extra }; if (contaAtual()?.id) h['x-conta'] = contaAtual().id; return h; }

  // aoTexto(texto): chamado enquanto a pessoa fala (só no modo ao vivo). Áudio longo (10 minutos ou mais): o reconhecimento
  // religa sozinho a cada pausa e guarda o que já ouviu; no Android ouve frase a frase (o modo contínuo de lá repete frases).
  const MAX_MIN = 30;
  function Escuta({ aoTexto = () => {}, aoErro = () => {}, aoFim = () => {} } = {}) {
    const Rec = window.APP_IOS ? null : SR(); // no app do iPhone grava e transcreve no servidor
    const podeGravar = !!(window.MediaRecorder && navigator.mediaDevices?.getUserMedia);
    const android = /android/i.test(navigator.userAgent);
    let rec = null, ativo = false, base = '', fim = '', sessao = '', media = null, pedacos = [], fluxo = null, comecou = 0, limite = null;
    const modo = Rec ? 'ao-vivo' : podeGravar ? 'gravar' : null;
    const texto = meio => (base + fim + sessao + (meio || '')).replace(/\s+/g, ' ').trimStart();
    const novaSessao = () => {
      rec = new Rec(); rec.lang = 'pt-BR'; rec.continuous = !android; rec.interimResults = true; rec.maxAlternatives = 1;
      rec.onresult = ev => { let f = '', m = ''; for (const r of ev.results) r.isFinal ? (f += r[0].transcript + ' ') : (m += r[0].transcript); sessao = f; aoTexto(texto(m)); };
      rec.onerror = ev => { if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') { ativo = false; aoErro('Libere o microfone para o app.'); aoFim(); } };
      rec.onend = () => { fim += sessao; sessao = ''; if (ativo) { try { novaSessao(); rec.start(); } catch { setTimeout(() => { if (ativo) { try { novaSessao(); rec.start(); } catch { ativo = false; aoFim(); } } }, 300); } } };
    };
    async function comeca(antes = '') {
      base = antes.trim() ? antes.trim() + ' ' : ''; fim = ''; sessao = ''; comecou = Date.now();
      clearTimeout(limite); limite = setTimeout(() => { if (ativo) aoFim(true); }, MAX_MIN * 60e3);
      if (modo === 'ao-vivo') { novaSessao(); rec.start(); ativo = true; return; }
      if (modo === 'gravar') {
        fluxo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        pedacos = [];
        // voz em 24 kbps: 30 minutos cabem em uns 5 MB
        try { media = new MediaRecorder(fluxo, { audioBitsPerSecond: 24000 }); } catch { media = new MediaRecorder(fluxo); }
        media.ondataavailable = e => { if (e.data?.size) pedacos.push(e.data); };
        media.start(1000); ativo = true; return;
      }
      throw new Error('Este aparelho não grava aqui. Escreva a mensagem.');
    }
    async function para() {
      clearTimeout(limite);
      if (!ativo) return texto();
      ativo = false;
      if (modo === 'ao-vivo') { await new Promise(r => { const o = rec.onend; rec.onend = () => { o?.(); r(); }; try { rec.stop(); } catch { r(); } setTimeout(r, 1500); }); return texto(); }
      await new Promise(r => { media.onstop = r; try { media.stop(); } catch { r(); } });
      fluxo?.getTracks().forEach(t => t.stop());
      const blob = new Blob(pedacos, { type: media.mimeType || 'audio/webm' });
      const r = await fetch('/api/escalinha/audio', { method: 'POST', headers: cabecalhos({ 'Content-Type': blob.type || 'audio/webm' }), body: blob });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.erro || 'Não deu para ouvir o áudio. Escreva a mensagem.');
      fim = (j.texto || '') + ' '; return texto();
    }
    const tempo = () => { const s = Math.floor((Date.now() - comecou) / 1000); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
    return { modo, comeca, para, tempo, get ativo() { return ativo; } };
  }
  window.Escuta = Escuta;

  // ---------------- conversa ----------------
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // markdown simples: **negrito**, listas com "-" e quebras de linha
  function md(t) {
    const linhas = esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split('\n');
    let html = '', lista = false;
    for (const l of linhas) {
      const m = l.match(/^\s*[-•]\s+(.*)/);
      if (m) { if (!lista) { html += '<ul>'; lista = true; } html += `<li>${m[1]}</li>`; continue; }
      if (lista) { html += '</ul>'; lista = false; }
      html += l.trim() ? `<p>${l}</p>` : '';
    }
    return html + (lista ? '</ul>' : '');
  }
  // ---------------- botões que fazem a ação ----------------
  // a resposta traz marcas como [[baixar:pdf]] ou [[abrir:escala/mes]]; o app troca por botões
  const MARCA = /\[\[\s*([a-z]+)(?::([a-z0-9\/_-]+))?\s*\]\]/gi;
  const FORMATO = { pdf: 'pdf', imagem: 'jpg', jpg: 'jpg', excel: 'xlsx', xlsx: 'xlsx', word: 'docx', docx: 'docx', powerpoint: 'pptx', pptx: 'pptx', csv: 'csv' };
  const LOGO = { pdf: 'pdf', jpg: 'jpg', xlsx: 'excel', docx: 'word', pptx: 'powerpoint', csv: 'csv', zap: 'whatsapp', copiar: 'texto', imprimir: 'imprimir', link: 'link', individual: 'whatsapp', 'todas-pdf': 'pdf', 'todas-jpg': 'jpg' };
  const TELAS = { escala: 'Escala do dia', 'escala/semana': 'Escala da semana', 'escala/mes': 'Escala do mês', 'escala/pedidos': 'Pedidos e ciência', 'escala/publicar': 'Enviar escala',
    colaboradores: 'Colaboradores', 'colaboradores/ausencias': 'Ausências', 'colaboradores/ferias': 'Férias', 'colaboradores/funcoes': 'Funções', 'colaboradores/banco': 'Banco de horas',
    fechamento: 'Fechamento', 'fechamento/contabilidade': 'Acesso da contabilidade', relatorios: 'Relatórios', feriados: 'Feriados', unidades: 'Unidades e empresas', plano: 'Meu plano', aula: 'Aulas', ajuda: 'Central de ajuda' };
  // marca → {x: código de exportar.js, ou ir: rota}
  function acaoDe(tipo, arg) {
    tipo = tipo.toLowerCase(); arg = (arg || '').toLowerCase();
    if (tipo === 'baixar' && FORMATO[arg]) return { x: FORMATO[arg] };
    if (tipo === 'whatsapp' || tipo === 'zap') return { x: 'zap' };
    if (['copiar', 'imprimir', 'individual', 'link'].includes(tipo)) return { x: tipo };
    if (tipo === 'todas') return { x: arg === 'imagem' || arg === 'jpg' ? 'todas-jpg' : 'todas-pdf' };
    if (tipo === 'enviar') return { ir: 'escala/publicar' };
    if (tipo === 'abrir' && TELAS[arg]) return { ir: arg };
    return null;
  }
  function separa(t) {
    const acoes = [], vistos = new Set();
    const texto = String(t || '').replace(MARCA, (_, tipo, arg) => { const a = acaoDe(tipo, arg), k = a && (a.x || a.ir); if (k && !vistos.has(k)) { vistos.add(k); acoes.push(a); } return ''; }).replace(/\n{3,}/g, '\n\n').trim();
    return { texto, acoes };
  }
  // se a pessoa pediu para baixar/mandar e a resposta não trouxe botão, o app põe os botões certos
  function acoesDoPedido(pedido) {
    const p = String(pedido || '').toLowerCase();
    if (!/(baix|download|pdf|excel|planilha|imprim|imagem|foto|word|powerpoint|whats|zap|mand|envi|compartilh)/.test(p)) return [];
    const a = [];
    if (/pdf/.test(p)) a.push({ x: 'pdf' });
    if (/excel|planilha/.test(p)) a.push({ x: 'xlsx' });
    if (/imagem|foto|jpg/.test(p)) a.push({ x: 'jpg' });
    if (/word/.test(p)) a.push({ x: 'docx' });
    if (/powerpoint|slide/.test(p)) a.push({ x: 'pptx' });
    if (/imprim/.test(p)) a.push({ x: 'imprimir' });
    if (/whats|zap/.test(p)) a.push({ x: 'zap' });
    if (!a.length) a.push({ x: 'pdf' }, { x: 'jpg' });
    a.push({ ir: 'escala/publicar' });
    return a.slice(0, 4);
  }
  const unidadeAberta = () => (typeof atual !== 'undefined' && atual ? atual.nome : '');
  function htmlAcoes(acoes) {
    if (!acoes?.length) return '';
    return `<div class="eshc-acoes">${acoes.map(a => {
      if (a.ir) return `<button type="button" class="eshc-acao ir" data-ir-esh="${esc(a.ir)}"><span><b>${esc(a.ir === 'escala/publicar' ? 'Ver todos os formatos' : 'Abrir ' + TELAS[a.ir])}</b></span><i aria-hidden="true">›</i></button>`;
      const s = (typeof SAIDAS !== 'undefined' && SAIDAS[a.x]) || [];
      const nome = { individual: 'Escala individual', 'todas-pdf': 'Todas as unidades em PDF', 'todas-jpg': 'Todas as unidades em imagem', imprimir: 'Imprimir', link: 'Link da equipe', zap: 'Mandar no WhatsApp' }[a.x] || (a.x === 'copiar' ? 'Copiar texto' : 'Baixar ' + (s[1] || a.x.toUpperCase()));
      const sub = a.x.startsWith('todas') ? 'Todas as unidades' : a.x === 'individual' ? 'Escolha o colaborador' : unidadeAberta();
      return `<button type="button" class="eshc-acao" data-acao-x="${esc(a.x)}"><img src="/img/formatos/${LOGO[a.x] || 'pdf'}.svg?v=20261115b" alt=""><span><b>${esc(nome)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span></button>`;
    }).join('')}</div>`;
  }
  // roda a mesma saída da folha Enviar escala (exportar.js), sem sair da conversa
  function ligaAcoes(caixa) {
    caixa.querySelectorAll('[data-ir-esh]').forEach(b => b.onclick = () => { location.hash = '#' + b.dataset.irEsh; });
    const bts = [...caixa.querySelectorAll('[data-acao-x]')];
    if (!bts.length) return;
    if (typeof ligaExportar !== 'function') { bts.forEach(b => b.onclick = () => { location.hash = '#escala/publicar'; }); return; }
    bts.forEach(b => b.dataset.x = b.dataset.acaoX);
    try { if (typeof semData !== 'undefined' && !semData && typeof semanaInicial === 'function') semData = semanaInicial(); } catch {}
    ligaExportar(null);
    bts.forEach(b => { const f = b.onclick; b.onclick = e => {
      if (typeof atual === 'undefined' || !atual) { if (!b.dataset.x.startsWith('todas')) return window.toast?.('Escolha a unidade no topo do app e toque de novo.'); }
      return f.call(b, e);
    }; });
  }

  // ---------------- conversas guardadas (no servidor, em qualquer aparelho) ----------------
  const chaveAberta = () => 'escalinha:aberta:' + (contaAtual()?.id || '');
  const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const novaConversa = () => ({ id: novoId(), msgs: [], titulo: '' });
  const SUGESTOES = ['Quem folga amanhã?', 'Quero baixar a escala do mês', 'Quantas horas cada um trabalha por semana?', 'Como troco a folga de alguém?'];
  const quando = iso => { const d = new Date(iso), h = new Date(); const dias = Math.floor((new Date(h.toDateString()) - new Date(d.toDateString())) / 864e5);
    return dias <= 0 ? 'Hoje' : dias === 1 ? 'Ontem' : dias < 7 ? 'Últimos 7 dias' : dias < 30 ? 'Últimos 30 dias' : 'Mais antigas'; };

  function telaEscalinha(raiz) {
    let c = novaConversa(), ocupado = false, escuta = null, conversas = [];
    const nome = (euAtual()?.nome || '').split(' ')[0];
    raiz.innerHTML = `<div class="eshc-wrap">
      <aside class="eshc-lado" id="eshLado" aria-label="Conversas">
        <button type="button" class="eshc-nova" id="eshNova"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>Nova conversa</button>
        <div class="eshc-lista" id="eshLista"></div>
      </aside>
      <div class="eshc-chat">
      <header class="eshc-topo"><button type="button" class="eshc-hist" id="eshHist" aria-label="Conversas" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
        <img src="/img/mascote.svg?v=20261115b" alt="" width="36" height="36"><div class="eshc-tt"><b>Escalinha</b><small id="eshTitulo">Pergunte, peça para baixar ou mandar a escala</small></div>
        <button type="button" class="eshc-nova2" id="eshNova2" aria-label="Nova conversa"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button></header>
      <div class="eshc-msgs" id="eshMsgs" aria-live="polite"></div>
      <form class="eshc-caixa" id="eshForm">
        <textarea id="eshTxt" rows="1" maxlength="6000" placeholder="Pergunte para a Escalinha" aria-label="Mensagem para a Escalinha"></textarea>
        <button type="button" class="eshc-mic" id="eshMic" aria-pressed="false" aria-label="Falar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0M12 17v4m-3 0h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
        <button type="submit" class="eshc-env" id="eshEnv" aria-label="Enviar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      </form>
      <p class="eshc-aviso">A Escalinha pode errar. Confira na escala antes de mudar algo.</p></div></div>`;
    const wrap = raiz.querySelector('.eshc-wrap'), lista = raiz.querySelector('#eshMsgs'), txt = raiz.querySelector('#eshTxt'), mic = raiz.querySelector('#eshMic'), lLista = raiz.querySelector('#eshLista'), hist = raiz.querySelector('#eshHist');
    const MASC = '<img src="/img/mascote.svg?v=20261115b" alt="" width="28" height="28">';
    function pinta() {
      raiz.querySelector('#eshTitulo').textContent = c.titulo || 'Pergunte, peça para baixar ou mandar a escala';
      lista.innerHTML = c.msgs.length ? c.msgs.map((m, i) => {
        if (m.de === 'eu') return `<div class="eshc-m eu"><div>${esc(m.t).replace(/\n/g, '<br>')}</div></div>`;
        const { texto, acoes } = separa(m.t), extra = !acoes.length && !m.erro ? acoesDoPedido(c.msgs[i - 1]?.t) : [];
        return `<div class="eshc-m ela">${MASC}<div class="eshc-bal"><div class="${m.erro ? 'erro' : ''}">${md(texto)}</div>${htmlAcoes(acoes.length ? acoes : extra)}
          ${m.erro ? '' : `<button type="button" class="eshc-copia" data-copia="${i}">Copiar</button>`}</div></div>`;
      }).join('') + (ocupado ? `<div class="eshc-m ela">${MASC}<div class="eshc-bal"><div class="eshc-dig"><i></i><i></i><i></i></div></div></div>` : '')
        : `<div class="eshc-vazio"><img src="/img/mascote.svg?v=20261115b" alt="" width="72" height="72"><h2>Oi${nome ? ', ' + esc(nome) : ''}. Em que posso ajudar?</h2>
            <p>Pergunte sobre a escala e a lei, ou peça: "baixa o PDF", "manda no WhatsApp", "abre o banco de horas". Pode falar, até áudio longo.</p>
            <div class="eshc-sug">${SUGESTOES.map(s => `<button type="button" data-sug="${esc(s)}">${esc(s)}</button>`).join('')}</div></div>`;
      lista.querySelectorAll('[data-sug]').forEach(b => b.onclick = () => envia(b.dataset.sug));
      lista.querySelectorAll('[data-copia]').forEach(b => b.onclick = async () => {
        const t = separa(c.msgs[+b.dataset.copia]?.t).texto.replace(/\*\*/g, '');
        try { await navigator.clipboard.writeText(t); b.textContent = 'Copiado'; setTimeout(() => { b.textContent = 'Copiar'; }, 1500); } catch { window.toast?.('Não deu para copiar.'); }
      });
      ligaAcoes(lista);
      lista.scrollTop = lista.scrollHeight;
    }
    function pintaLista() {
      let grupo = '';
      lLista.innerHTML = conversas.length ? conversas.map(x => {
        const g = quando(x.atualizado_em), cab = g !== grupo ? `<p class="eshc-grupo">${g}</p>` : ''; grupo = g;
        return `${cab}<div class="eshc-it${x.id === c.id ? ' sel' : ''}"><button type="button" data-conv="${esc(x.id)}" title="${esc(x.titulo)}">${esc(x.titulo || 'Conversa')}</button><button type="button" class="eshc-apaga" data-apaga="${esc(x.id)}" aria-label="Apagar conversa"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>`;
      }).join('') : '<p class="eshc-semconv">Suas conversas ficam guardadas aqui.</p>';
      lLista.querySelectorAll('[data-conv]').forEach(b => b.onclick = () => abre(b.dataset.conv));
      lLista.querySelectorAll('[data-apaga]').forEach(b => b.onclick = async () => {
        if (!confirm('Apagar esta conversa?')) return;
        try { await api('/api/escalinha/conversas/' + b.dataset.apaga, { method: 'DELETE' }); } catch (e) { return window.toast?.(e.message); }
        conversas = conversas.filter(x => x.id !== b.dataset.apaga);
        if (b.dataset.apaga === c.id) { c = novaConversa(); guardaAberta(); pinta(); }
        pintaLista();
      });
    }
    const guardaAberta = () => { try { localStorage.setItem(chaveAberta(), c.msgs.length ? c.id : ''); } catch {} };
    const listaAberta = on => { wrap.classList.toggle('lista-on', on); hist.setAttribute('aria-expanded', on); };
    async function carregaLista() { try { conversas = (await api('/api/escalinha/conversas')).conversas || []; } catch { conversas = []; } pintaLista(); }
    async function abre(id) {
      listaAberta(false);
      if (id === c.id) return;
      try { const r = await api('/api/escalinha/conversas/' + encodeURIComponent(id)); c = { id: r.id, titulo: r.titulo, msgs: Array.isArray(r.msgs) ? r.msgs : [] }; }
      catch (e) { return window.toast?.(e.message); }
      guardaAberta(); pinta(); pintaLista();
    }
    const ajusta = () => { txt.style.height = 'auto'; txt.style.height = Math.min(txt.scrollHeight, 180) + 'px'; };
    async function envia(t) {
      t = String(t || '').trim(); if (!t || ocupado) return;
      if (!(await autorizaIA())) return;
      const conv = c;
      conv.msgs.push({ de: 'eu', t }); txt.value = ''; ajusta(); ocupado = true; pinta();
      try {
        const r = await fetch('/api/escalinha/mensagem', { method: 'POST', headers: cabecalhos({ 'Content-Type': 'application/json' }), body: JSON.stringify({ mensagem: t, conversa_id: conv.id }) });
        const j = await r.json().catch(() => ({}));
        conv.msgs.push(r.ok ? { de: 'ela', t: j.resposta } : { de: 'ela', t: j.erro || 'Não consegui responder agora.', erro: true });
        if (r.ok) {
          conv.titulo = j.titulo || conv.titulo;
          const ja = conversas.find(x => x.id === conv.id), agora = new Date().toISOString();
          conversas = [{ id: conv.id, titulo: conv.titulo, atualizado_em: agora }, ...conversas.filter(x => x !== ja)];
        }
      } catch { conv.msgs.push({ de: 'ela', t: 'Sem conexão. Tente de novo em instantes.', erro: true }); }
      ocupado = false;
      if (conv === c) { guardaAberta(); pinta(); }
      pintaLista();
    }
    raiz.querySelector('#eshForm').onsubmit = e => { e.preventDefault(); envia(txt.value); };
    txt.oninput = ajusta;
    txt.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); envia(txt.value); } };
    const nova = () => { listaAberta(false); if (ocupado) return; c = novaConversa(); guardaAberta(); pinta(); pintaLista(); txt.focus(); };
    raiz.querySelector('#eshNova').onclick = nova; raiz.querySelector('#eshNova2').onclick = nova;
    hist.onclick = () => listaAberta(!wrap.classList.contains('lista-on'));
    wrap.addEventListener('click', e => { if (wrap.classList.contains('lista-on') && e.target === wrap) listaAberta(false); });
    const aviso = raiz.querySelector('.eshc-aviso'), avisoTxt = aviso.textContent; let relogio = null;
    const micOn = on => {
      mic.classList.toggle('on', on); mic.setAttribute('aria-pressed', on); mic.setAttribute('aria-label', on ? 'Parar e enviar' : 'Falar');
      txt.placeholder = on ? 'Ouvindo… fale à vontade, pode ser um áudio longo' : 'Pergunte para a Escalinha';
      clearInterval(relogio);
      if (on) { const p = () => { aviso.textContent = `Gravando ${escuta.tempo()} · toque no microfone para enviar`; }; p(); relogio = setInterval(p, 1000); }
      else aviso.textContent = avisoTxt;
    };
    const paraEEnvia = async () => {
      micOn(false); mic.disabled = true;
      try { const t = await escuta.para(); txt.value = t; ajusta(); if (t.trim()) envia(t); }
      catch (e) { window.toast?.(e.message); }
      mic.disabled = false;
    };
    mic.onclick = async () => {
      if (escuta?.ativo) return paraEEnvia();
      escuta = Escuta({ aoTexto: t => { txt.value = t; ajusta(); }, aoErro: m => { micOn(false); window.toast?.(m); }, aoFim: limite => { if (limite) window.toast?.('Chegou a 30 minutos: enviei o que você falou.'); if (escuta?.ativo) paraEEnvia(); else micOn(false); } });
      if (!escuta.modo) return window.toast?.('Este aparelho não grava aqui. Escreva a mensagem.');
      if (!(await autorizaIA())) return;
      try { await escuta.comeca(txt.value); micOn(true); } catch (e) { window.toast?.(e.message || 'Não deu para usar o microfone.'); }
    };
    pinta();
    carregaLista().then(() => { let id = ''; try { id = localStorage.getItem(chaveAberta()) || ''; } catch {} if (id && conversas.some(x => x.id === id)) abre(id); });
    if (window.matchMedia('(min-width: 900px)').matches) txt.focus();
  }
  window.telaEscalinha = telaEscalinha;
})();
