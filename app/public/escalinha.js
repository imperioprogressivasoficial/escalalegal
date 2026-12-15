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
    const Rec = SR();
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
  const chave = () => 'escalinha:conversa:' + (contaAtual()?.id || '');
  function carrega() { try { const c = JSON.parse(localStorage.getItem(chave()) || 'null'); if (c?.id && Array.isArray(c.msgs)) return c; } catch {} return { id: Math.random().toString(36).slice(2, 12), msgs: [] }; }
  function salva(c) { try { localStorage.setItem(chave(), JSON.stringify({ id: c.id, msgs: c.msgs.slice(-60) })); } catch {} }
  const SUGESTOES = ['Quem folga amanhã?', 'Como fica o domingo na nova lei?', 'Quantas horas cada um trabalha por semana?', 'Como troco a folga de alguém?'];

  function telaEscalinha(raiz) {
    let c = carrega(), ocupado = false, escuta = null;
    const nome = (euAtual()?.nome || '').split(' ')[0];
    raiz.innerHTML = `<div class="eshc-chat">
      <header class="eshc-topo"><img src="/img/mascote.svg?v=20261115b" alt="" width="36" height="36"><div><b>Escalinha</b><small>Pergunte sobre a sua escala, a equipe e a nova lei</small></div>
        <button type="button" class="link" id="eshNova">Nova conversa</button></header>
      <div class="eshc-msgs" id="eshMsgs" aria-live="polite"></div>
      <form class="eshc-caixa" id="eshForm">
        <textarea id="eshTxt" rows="1" maxlength="6000" placeholder="Pergunte para a Escalinha" aria-label="Mensagem para a Escalinha"></textarea>
        <button type="button" class="eshc-mic" id="eshMic" aria-pressed="false" aria-label="Falar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0M12 17v4m-3 0h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
        <button type="submit" class="eshc-env" id="eshEnv" aria-label="Enviar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      </form>
      <p class="eshc-aviso">A Escalinha pode errar. Confira na escala antes de mudar algo.</p></div>`;
    const lista = raiz.querySelector('#eshMsgs'), txt = raiz.querySelector('#eshTxt'), mic = raiz.querySelector('#eshMic');
    function pinta() {
      lista.innerHTML = c.msgs.length ? c.msgs.map(m => m.de === 'eu'
        ? `<div class="eshc-m eu"><div>${esc(m.t).replace(/\n/g, '<br>')}</div></div>`
        : `<div class="eshc-m ela"><img src="/img/mascote.svg?v=20261115b" alt="" width="28" height="28"><div class="${m.erro ? 'erro' : ''}">${md(m.t)}</div></div>`).join('')
        + (ocupado ? '<div class="eshc-m ela"><img src="/img/mascote.svg?v=20261115b" alt="" width="28" height="28"><div class="eshc-dig"><i></i><i></i><i></i></div></div>' : '')
        : `<div class="eshc-vazio"><img src="/img/mascote.svg?v=20261115b" alt="" width="72" height="72"><h2>Oi${nome ? ', ' + esc(nome) : ''}. Em que posso ajudar?</h2>
            <p>Escreva ou toque no microfone e fale do seu jeito, pode ser um áudio longo.</p>
            <div class="eshc-sug">${SUGESTOES.map(s => `<button type="button" data-sug="${esc(s)}">${esc(s)}</button>`).join('')}</div></div>`;
      lista.querySelectorAll('[data-sug]').forEach(b => b.onclick = () => envia(b.dataset.sug));
      lista.scrollTop = lista.scrollHeight;
    }
    const ajusta = () => { txt.style.height = 'auto'; txt.style.height = Math.min(txt.scrollHeight, 180) + 'px'; };
    async function envia(t) {
      t = String(t || '').trim(); if (!t || ocupado) return;
      c.msgs.push({ de: 'eu', t }); txt.value = ''; ajusta(); ocupado = true; pinta(); salva(c);
      try {
        const r = await fetch('/api/escalinha/mensagem', { method: 'POST', headers: cabecalhos({ 'Content-Type': 'application/json' }), body: JSON.stringify({ mensagem: t, conversa_id: c.id }) });
        const j = await r.json().catch(() => ({}));
        c.msgs.push(r.ok ? { de: 'ela', t: j.resposta } : { de: 'ela', t: j.erro || 'Não consegui responder agora.', erro: true });
      } catch { c.msgs.push({ de: 'ela', t: 'Sem conexão. Tente de novo em instantes.', erro: true }); }
      ocupado = false; pinta(); salva(c);
    }
    raiz.querySelector('#eshForm').onsubmit = e => { e.preventDefault(); envia(txt.value); };
    txt.oninput = ajusta;
    txt.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); envia(txt.value); } };
    raiz.querySelector('#eshNova').onclick = () => { c = { id: Math.random().toString(36).slice(2, 12), msgs: [] }; salva(c); pinta(); txt.focus(); };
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
      try { await escuta.comeca(txt.value); micOn(true); } catch (e) { window.toast?.(e.message || 'Não deu para usar o microfone.'); }
    };
    pinta(); if (window.matchMedia('(min-width: 900px)').matches) txt.focus();
  }
  window.telaEscalinha = telaEscalinha;
})();
