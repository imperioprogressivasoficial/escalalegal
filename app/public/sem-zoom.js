// Sem zoom no app: pinça no celular (o iPhone ignora user-scalable=no), toque duplo e Ctrl + roda/teclas no computador.
(() => {
  const nao = e => e.preventDefault();
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, nao, {passive: false}));
  document.addEventListener('touchmove', e => { if (e.touches.length > 1 || (e.scale && e.scale !== 1)) e.preventDefault(); }, {passive: false});
  let ultimo = 0;
  document.addEventListener('touchend', e => { const t = Date.now(); if (t - ultimo < 300 && !e.target.closest('input,textarea,select,[contenteditable]')) e.preventDefault(); ultimo = t; }, {passive: false});
  addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey) e.preventDefault(); }, {passive: false});
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && ['+', '-', '=', '_', '0'].includes(e.key)) e.preventDefault(); });
  const s = document.createElement('style'); s.textContent = 'html{touch-action:pan-x pan-y;-webkit-text-size-adjust:100%;text-size-adjust:100%}';
  document.head.appendChild(s);
})();
