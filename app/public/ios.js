// App do iPhone (pasta ios/): ponte entre as telas e o aparelho. No site e no Android só define autorizaIA() e sai.
// O app nativo se apresenta no user agent ("SuaEscalaiOS"); window.APP_IOS é definido no topo do app.html.
(function () {
  // ---------- autorização para usar a IA ----------
  // A Apple exige (regra 5.1.2) pedir permissão ANTES de mandar dado pessoal para uma IA de outra empresa.
  let pedindo = null;
  window.autorizaIA = function () {
    if (!window.APP_IOS) return Promise.resolve(true);
    try { if (localStorage.getItem('ia_ok') === '1' || (typeof eu !== 'undefined' && eu?.vistos?.ia_ok)) return Promise.resolve(true); } catch {}
    return pedindo ||= new Promise(ok => {
      const d = document.createElement('dialog');
      d.className = 'folha-ia'; d.setAttribute('aria-labelledby', 'iaTit');
      d.innerHTML = `<h2 id="iaTit">Posso usar inteligência artificial?</h2>
        <p style="margin:10px 0">Para responder, a Escalinha envia o que você escreve ou fala e os dados da sua escala (nomes, funções, horários e ausências) para a Anthropic (Claude) e o Google (Gemini).</p>
        <p style="margin:0 0 16px">Você pode usar o app inteiro sem isso. Saiba mais na <a href="/privacidade" target="_blank" rel="noopener">política de privacidade</a>.</p>
        <button type="button" class="btn cheio" data-ia="1">Autorizar</button>
        <button type="button" class="btn sec cheio" style="margin-top:8px" data-ia="0">Agora não</button>`;
      const fim = v => {
        if (v) { try { typeof marcaVisto === 'function' ? marcaVisto('ia_ok') : localStorage.setItem('ia_ok', '1'); } catch { try { localStorage.setItem('ia_ok', '1'); } catch {} } }
        d.close(); d.remove(); pedindo = null; ok(v);
      };
      d.addEventListener('cancel', e => { e.preventDefault(); fim(false); });
      d.querySelectorAll('[data-ia]').forEach(b => { b.onclick = () => fim(b.dataset.ia === '1'); });
      document.body.append(d); d.showModal();
    });
  };
  if (!window.APP_IOS) return;

  const nativo = window.webkit?.messageHandlers?.suaEscala;
  const ponte = (acao, dados = {}) => (nativo ? nativo.postMessage({ acao, ...dados }) : Promise.reject(new Error('Atualize o aplicativo.')));

  // ---------- compra pela App Store (mesma interface do play.js) ----------
  let cfg = null, precos = {}, geral = null;
  const configGeral = () => geral ||= fetch('/api/config').then(r => r.json()).catch(() => { geral = null; return {}; });
  const config = async () => (cfg = (await configGeral()).apple || false);
  async function pronto() {
    if (!nativo || !(await config())) return false;
    if (Object.keys(precos).length) return true;
    try { for (const p of await ponte('produtos', { ids: Object.values(cfg.produtos) })) precos[p.id] = p.preco; } catch { return false; }
    return Object.keys(precos).length > 0;
  }
  // enviar(token) manda a compra assinada ao servidor; só depois do "ok" o app dá a compra por concluída na Apple
  async function comprar(produto, enviar) {
    if (!(await pronto())) throw new Error('A compra não está disponível agora. Tente de novo mais tarde.');
    const c = await ponte('comprar', { id: cfg.produtos[produto] });
    if (!c || c.cancelada) return null;
    if (c.pendente) throw new Error('A compra está esperando aprovação. Quando for aprovada, abra o app de novo.');
    const r = await enviar(c.token);
    await ponte('concluir', { transacao: c.transacao }).catch(() => {});
    return r;
  }
  async function recuperar(enviarPor) {
    if (!(await pronto())) return [];
    const porId = Object.fromEntries(Object.entries(cfg.produtos).map(([k, v]) => [v, k]));
    const l = await ponte('pendentes').catch(() => []);
    return Promise.all(l.filter(c => porId[c.id]).map(async c => {
      try { const r = await enviarPor(porId[c.id], c.token); await ponte('concluir', { transacao: c.transacao }); return r; } catch { return null; }
    }));
  }
  window.Play = { loja: 'App Store', rota: '/api/apple/', pronto, preco: async k => (cfg && precos[cfg.produtos[k]]) || '', comprar, recuperar };

  // compra aprovada depois (ex.: autorização dos pais) ou que ficou no meio: envia de novo
  window.addEventListener('ios-compra', () => { if (typeof eu !== 'undefined' && eu && typeof iniciaPlay === 'function') iniciaPlay(); });

  // ---------- imprimir ----------
  // no iPhone quem abre a impressão é o app. As telas tiram as classes de impressão logo depois de chamar print(),
  // então guardamos como estava, devolvemos enquanto a folha é montada e desfazemos no fim.
  window.print = () => {
    const classe = document.body.className, estilos = [...document.head.querySelectorAll('style')].filter(s => /@page/.test(s.textContent)).map(s => s.cloneNode(true));
    const deitada = estilos.some(s => /landscape/.test(s.textContent));
    setTimeout(async () => {
      const antes = document.body.className; document.body.className = classe; document.head.append(...estilos);
      try { await ponte('imprimir', { deitada, titulo: document.title }); } catch (e) { window.toast?.('Não consegui abrir a impressão. Use Baixar PDF.'); }
      document.body.className = antes; estilos.forEach(s => s.remove());
    }, 0);
  };

  // ---------- escala guardada no aparelho (para abrir sem internet) ----------
  const ROTULO = { T: 'Trabalha', F: 'Folga', P: '' };
  function guardaSemana(r) {
    try {
      const e = r?.escala; if (!e?.dados?.length || !nativo) return;
      // e.dados[semana][pessoa][dia]; os dias de funcionamento valem para a escala inteira
      const abertos = Array.from({ length: 7 }, (_, d) => !!e.abertos?.[d]), visiveis = e.funcionarios.map((f, i) => i).filter(i => !e.funcionarios[i].oculto);
      const inicioDe = n => new Date(Date.parse(e.inicio + 'T12:00:00Z') + n * 7 * 864e5).toISOString().slice(0, 10);
      const semanas = e.dados.map((linhas, n) => ({ inicio: inicioDe(n), abertos, pessoas: visiveis.filter(f => linhas[f]).map(f => ({ nome: String(e.funcionarios[f].nome || ''), horario: String(e.funcionarios[f].horario || ''),
        dias: abertos.map((ab, d) => { const c = linhas[f][d]; return !ab ? 'Fechado' : String(ROTULO[c] ?? (typeof COD !== 'undefined' ? COD[c] : null) ?? c ?? ''); }) })) }));
      ponte('guardarEscala', { json: JSON.stringify({ unidade: typeof nomeVisao === 'function' ? nomeVisao() : atual.nome, guardada_em: new Date().toISOString(), semanas }) }).catch(() => {});
    } catch { /* a tela não pode parar por causa disso */ }
  }

  // ---------- avisos ----------
  const registraAvisos = async codigo => { if (codigo) { await api('/api/push/iphone', { method: 'POST', body: { codigo } }); try { localStorage.setItem('apns', codigo); } catch {} } };
  async function ativaAvisos() {
    const r = await ponte('ativarAvisos').catch(() => null);
    if (!r?.ok) return false;
    await registraAvisos(r.codigo).catch(() => {}); return true;
  }
  // só oferece aviso se o servidor já tem a chave de avisos da Apple; senão a pessoa autorizaria e nada chegaria
  let ultimo = 'indisponivel';
  const estadoAvisos = async () => (ultimo = (await configGeral()).avisos_iphone ? await ponte('estadoAvisos').catch(() => 'indisponivel') : 'indisponivel');
  estadoAvisos();
  // o app avisa quando a Apple troca o código do aparelho
  window.addEventListener('ios-avisos', e => { registraAvisos(e.detail).catch(() => {}); });
  async function sair() {
    let c = ''; try { c = localStorage.getItem('apns') || ''; localStorage.removeItem('apns'); } catch {}
    if (c) await api('/api/push/sair', { method: 'POST', body: { endpoint: 'apns:' + c } }).catch(() => {});
    await ponte('esquecer').catch(() => {});
  }

  // ---------- cartão em Conta: Face ID ----------
  async function pintaConta(el) {
    if (!el || !nativo) return;
    const t = await ponte('trava').catch(() => null);
    if (!t?.nome) { el.classList.add('hide'); return; }
    el.classList.remove('hide');
    el.innerHTML = `<h3>Neste iPhone</h3><p class="dica" style="margin:6px 0 12px">Pede ${t.nome} ao abrir o app, para ninguém ver os dados da equipe.</p>
      <button type="button" class="btn sec" id="iosTrava" aria-pressed="${t.ligada}">${t.ligada ? 'Desligar' : 'Ligar'} ${t.nome}</button>`;
    el.querySelector('#iosTrava').onclick = async () => { await ponte('trava', { ligar: !t.ligada }).catch(() => {}); pintaConta(el); };
  }
  // ---------- relógio e bateria legíveis: claro ou escuro conforme o topo da tela ----------
  let barra = null;
  function pintaBarra() {
    let el = document.elementFromPoint(innerWidth / 2, 4), claro = false;
    for (; el; el = el.parentElement) {
      const c = getComputedStyle(el); if (c.backgroundImage !== 'none') break; // foto ou degradê: os nossos são escuros
      const m = /rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?/.exec(c.backgroundColor);
      if (m && (m[4] === undefined || +m[4] > .5)) { claro = (+m[1] * 299 + +m[2] * 587 + +m[3] * 114) / 1000 > 150; break; }
    }
    if (claro !== barra) { barra = claro; ponte('barra', { claro }).catch(() => { barra = null; }); }
  }
  for (const ev of ['load', 'hashchange', 'click', 'scrollend']) window.addEventListener(ev, () => { setTimeout(pintaBarra, 60); setTimeout(pintaBarra, 600); });
  new MutationObserver(() => setTimeout(pintaBarra, 60)).observe(document.body, { attributes: true, childList: true, attributeFilter: ['class'] });

  window.AppIOS = { ponte, podePerguntar: () => ultimo === 'perguntar', guardaSemana, ativaAvisos, estadoAvisos, sair, pintaConta };
})();
