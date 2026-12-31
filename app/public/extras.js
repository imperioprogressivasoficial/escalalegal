// Sua Escala 5x2 — colocar o app na tela inicial, indique para quem conhece e outra empresa.

// ---------- app na tela inicial (PWA) ----------
let pedidoInstalar = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedidoInstalar = e; });
window.addEventListener('appinstalled', () => { gravar('instalado', '1'); toast('Pronto! O ícone está na sua tela inicial.'); });
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
const naTelaInicial = () => !!window.APP_IOS || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ehIphone = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const ehAndroid = () => /android/i.test(navigator.userAgent);
const ehCelular = () => ehIphone() || ehAndroid();
const ICO_COMPARTILHAR = '<svg viewBox="0 0 24 24" width="22" height="22" style="vertical-align:-5px"><path d="M12 3v12M7.5 7.5L12 3l4.5 4.5" fill="none" stroke="#1351b4" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 10H6a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1h-2" fill="none" stroke="#1351b4" stroke-width="2" stroke-linecap="round"/></svg>';
const ICO_PONTOS = '<b style="font-size:1.3rem;letter-spacing:-1px;vertical-align:-2px">⋮</b>';
function telaInstalar() {
  const v = $('#v-instalar');
  const passos = l => `<ol class="passos-inst">${l.map((t, i) => `<li><b>${i + 1}</b><span>${t}</span></li>`).join('')}</ol>`;
  let corpo;
  if (naTelaInicial()) corpo = '<div class="nota ok" style="font-size:1rem">Já está na sua tela inicial. Você está usando como aplicativo.</div>';
  else if (pedidoInstalar) corpo = `<p class="sub">Um toque e o ícone aparece junto dos seus aplicativos.</p><button class="btn cheio" id="btnInstalar">Colocar na tela inicial</button>`;
  else if (ehIphone()) corpo = `<p class="sub">No iPhone, use o Safari:</p>${passos([`Toque no botão <b>Compartilhar</b> ${ICO_COMPARTILHAR}, na barra de baixo do Safari.`, 'Role a lista e toque em <b>Adicionar à Tela de Início</b>.', 'Toque em <b>Adicionar</b>, no canto de cima.'])}
    <p class="dica">Se abriu o link pelo WhatsApp ou Instagram, toque nos três pontinhos e escolha <b>Abrir no Safari</b> antes.</p>`;
  else if (ehAndroid()) corpo = `<p class="sub">No Android, use o Chrome:</p>${passos([`Toque nos três pontinhos ${ICO_PONTOS}, no canto de cima.`, 'Toque em <b>Adicionar à tela inicial</b> ou <b>Instalar app</b>.', 'Confirme em <b>Instalar</b> ou <b>Adicionar</b>.'])}
    <p class="dica">Se abriu o link pelo WhatsApp ou Instagram, toque nos três pontinhos e escolha <b>Abrir no Chrome</b> antes.</p>`;
  else corpo = `<p class="sub">No computador, use o Chrome ou o Edge:</p>${passos(['Clique no ícone de instalar, no fim da barra de endereço (um monitor com uma seta).', 'Clique em <b>Instalar</b>.'])}
    <p class="dica">No celular é ainda melhor: abra este endereço no celular e volte aqui em Configurações › Colocar na tela inicial.</p>`;
  // Android: o app da Google Play primeiro (dentro dele não há o que instalar)
  if (ehAndroid() && !naTelaInicial() && !window.APP_ANDROID) corpo = `<a class="btn cheio" href="https://play.google.com/store/apps/details?id=com.suaescala5x2.app" target="_blank" rel="noopener">Baixar na Google Play</a>
    <p class="dica" style="margin:14px 0 6px">Ou, sem baixar, pelo Chrome:</p>` + corpo;
  v.innerHTML = `<button class="voltar" data-ir="configuracoes">‹ Configurações</button>
    <div class="inst-topo"><img src="/img/icone-192.png?v=20261115b" alt="" width="84" height="84"><div><h1>Coloque o app na tela inicial</h1><p class="dica">Abre como aplicativo, sem baixar em loja e sem ocupar espaço.</p></div></div>
    ${corpo}`;
  if ($('#btnInstalar')) $('#btnInstalar').onclick = async () => { pedidoInstalar.prompt(); const r = await pedidoInstalar.userChoice.catch(() => ({})); pedidoInstalar = null; if (r.outcome === 'accepted') gravar('instalado', '1'); telaInstalar(); };
}
// aviso na escala, só no celular e só até a pessoa instalar ou dispensar
function avisoInstalar() {
  if (naTelaInicial() || !ehCelular() || ler('instalado') || ler('instalarDispensado')) return '';
  return `<div class="aviso azul aviso-inst"><img src="/img/icone-192.png?v=20261115b" alt="" width="44" height="44"><span>Coloque o app na tela inicial do celular, como um aplicativo.</span>
    <div class="lado" style="margin-top:10px;width:100%"><button class="btn pq" data-ir="instalar">Ver como</button><button class="btn pq sec" id="dispInstalar">Agora não</button></div></div>`;
}
document.addEventListener('click', e => { if (e.target.id === 'dispInstalar') { gravar('instalarDispensado', '1'); e.target.closest('.aviso').remove(); } });

// ---------- indique para quem conhece ----------
async function telaIndique() {
  const v = $('#v-indique');
  v.innerHTML = '<p class="dica" style="text-align:center;padding:30px">Carregando…</p>';
  const r = await api('/api/indicacao');
  const pct = +r.percentual || 0, rs = n => (+n || 0).toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'});
  const msg = `A partir de 16 de dezembro toda empresa tem que sair da 6x1 e usar a escala 5x2. Achei um app que monta a escala dentro da nova lei em 2 minutos, respondendo umas perguntas. Vale a pena: ${r.link}`;
  v.innerHTML = `<h1>Indique e ganhe</h1>
    <p class="sub">Mande o seu link para outros empresários: o dono da loja vizinha, o grupo da associação, os amigos.</p>
    ${pct ? `<div class="ind-ganho"><b>${pct}%</b><div><strong>de desconto no seu plano a cada empresa que comprar pelo seu link</strong><span>Empreendedor ajuda empreendedor: você mostra a ferramenta para quem também precisa sair da 6x1 e paga menos no próximo mês.</span></div></div>` : ''}
    ${r.cupom ? `<div class="ind-cupom"><div><small>Você tem ${r.liberados} ${r.liberados === 1 ? 'desconto liberado' : 'descontos liberados'}</small><b>${esc(r.cupom)}</b><span>Use este cupom no próximo pagamento: ${pct}% de desconto.</span></div><button class="btn" data-ir="plano">Renovar com desconto</button></div>` : ''}
    <a class="btn cheio btn-zap" style="margin-top:16px" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener"><img src="/img/formatos/whatsapp-branco.svg?v=20261115b" alt="" width="26" height="26">Mandar no WhatsApp</a>
    ${navigator.share ? '<button class="btn cheio sec" id="indOutros" style="margin-top:8px">Mandar de outro jeito</button>' : ''}
    <label style="margin-top:18px">Ou copie o link</label>
    <div class="ind-link"><input readonly aria-label="Seu link de indicação" value="${esc(r.link)}" onclick="this.select()"><button class="btn pq sec" id="indCopiar">Copiar</button></div>
    ${pct ? `<div class="ind-numeros"><div><b>${+r.vendas || 0}</b><span>compras pelo seu link</span></div><div><b>${+r.liberados || 0}</b><span>${+r.liberados === 1 ? 'desconto liberado' : 'descontos liberados'}</span></div><div><b>${+r.usados || 0}</b><span>já usados</span></div></div>
    ${+r.em_espera ? `<p class="dica" style="margin-top:8px">${r.em_espera} ${+r.em_espera === 1 ? 'desconto libera' : 'descontos liberam'} em até 7 dias.</p>` : ''}
    <ol class="ind-passos"><li>Mande o seu link para outro empresário.</li><li>Ele compra o plano de 1 mês ou de 1 ano pelo link.</li><li>Em 7 dias, você ganha ${pct}% de desconto no seu próximo pagamento.</li></ol>
    <p class="dica" style="margin-top:10px">Um desconto por pagamento seu; indicou mais de uma empresa, os descontos ficam guardados para as próximas renovações. Reembolso do indicado cancela o desconto. <a href="/termos#indique" target="_blank" rel="noopener">Regras completas</a></p>` : ''}`;
  $('#indCopiar').onclick = () => copiar(r.link, 'Link copiado.');
  if ($('#indOutros')) $('#indOutros').onclick = () => navigator.share({text: msg}).catch(() => {});
}

// ---------- outra empresa ----------
function folhaOutraEmpresa() {
  folha(`<h2>Cadastrar outra empresa</h2>
    <p style="margin-top:6px">Outro CNPJ, uma empresa da família ou a empresa de um cliente. Cada uma tem as suas lojas, a sua equipe e a sua escala.</p>
    <label for="oeNome">Nome da empresa</label><input id="oeNome" placeholder="Ex.: Padaria Pão Quente" autocomplete="off">
    <p class="erro" id="oeErro"></p>
    <button class="btn cheio" id="oeCriar">Criar e montar a escala</button>`);
  $('#oeNome').focus();
  const criar = async () => {
    try {
      const r = await api('/api/empresas', {method: 'POST', body: {nome: $('#oeNome').value}});
      gravar('conta', r.id); gravar('unidade', ''); location.hash = 'comecar'; location.reload();
    } catch (err) { $('#oeErro').textContent = err.message; }
  };
  $('#oeCriar').onclick = criar;
  $('#oeNome').onkeydown = e => { if (e.key === 'Enter') criar(); };
}
