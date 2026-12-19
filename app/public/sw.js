// Service worker mínimo: deixa a Sua Escala 5x2 ser instalada na tela inicial.
// Nada fica guardado no aparelho (a escala sempre vem do servidor). Sem internet, mostra um aviso simples;
// com o servidor reiniciando (atualização), mostra a Escalinha trabalhando e volta sozinho.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
importScripts('/atualizando.js?v=2');
const atualizando = () => new Response(self.Atualizando.pagina(), { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  // servidor reiniciando durante a atualização: o proxy devolve 502/503/504 ou "404 page not found" em texto
  e.respondWith(fetch(e.request).then(r => ([502, 503, 504].includes(r.status) || (r.status === 404 && /text\/plain/.test(r.headers.get('content-type') || ''))) ? atualizando() : r).catch(() => self.navigator.onLine === false ? new Response(
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sem internet</title>' +
    '<body style="font:16px system-ui;padding:40px 24px;text-align:center;color:#0c1b33"><h1 style="font-size:22px">Sem internet</h1>' +
    '<p>Conecte o celular e toque em tentar de novo.</p><button onclick="location.reload()" style="font:600 16px system-ui;padding:12px 20px;border:0;border-radius:10px;background:#168821;color:#fff">Tentar de novo</button></body>',
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } }) : atualizando()));
});
// Avisos no celular (pedido de troca de folga, contabilidade, ausência lançada pelo gerente...). Tocar abre o app na tela do aviso.
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { d = { titulo: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.titulo || 'Sua Escala 5x2', {
    body: d.texto || '', icon: '/img/icone-192.png', badge: '/img/favicon-96.png', tag: d.link || 'aviso', renotify: true,
    data: { url: '/app' + (d.link ? '#' + d.link : '') }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || '/app', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    const c = l.find(x => x.url.startsWith(self.location.origin + '/app'));
    if (c) return c.focus().then(w => (w || c).navigate ? (w || c).navigate(url) : null).catch(() => self.clients.openWindow(url));
    return self.clients.openWindow(url);
  }));
});
