// Cobrança pelo Google Play dentro do app Android (Trusted Web Activity): Digital Goods API + Payment Request.
// Só funciona no app da Play Store (window.APP_ANDROID) com o servidor configurado (/api/config → play). No site nada muda.
(function () {
  var METODO = 'https://play.google.com/billing';
  var cfg = null, svc = null, detalhes = {};

  function config() {
    if (cfg !== null) return Promise.resolve(cfg);
    return fetch('/api/config').then(function (r) { return r.json(); }).then(function (j) { cfg = (j && j.play) || false; return cfg; }, function () { cfg = false; return cfg; });
  }
  // true quando dá para vender pelo Google Play neste aparelho
  function pronto() {
    if (!window.APP_ANDROID || !window.getDigitalGoodsService || !window.PaymentRequest) return Promise.resolve(false);
    return config().then(function (c) {
      if (!c) return false;
      if (svc) return true;
      return window.getDigitalGoodsService(METODO).then(function (s) { svc = s; return true; }, function () { return false; });
    });
  }
  // preço que o Google mostra para a pessoa (ex. "R$ 19,90"); vazio se não conseguir
  function preco(produto) {
    if (!cfg || !svc) return Promise.resolve('');
    var id = cfg.produtos[produto];
    if (detalhes[id]) return Promise.resolve(detalhes[id]);
    return svc.getDetails([id]).then(function (l) {
      var d = l && l[0], p = d && d.price;
      if (!p) return '';
      try { detalhes[id] = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: p.currency }).format(+p.value); } catch (e) { detalhes[id] = ''; }
      return detalhes[id];
    }, function () { return ''; });
  }
  // abre a tela de pagamento do Google. enviar(token) manda a compra ao servidor; o Google só dá a compra por concluída se der certo.
  // devolve null se a pessoa fechou a tela.
  function comprar(produto, enviar) {
    return pronto().then(function (ok) {
      if (!ok) throw new Error('A compra pelo Google Play não está disponível neste aparelho.');
      var req = new PaymentRequest([{ supportedMethods: METODO, data: { sku: cfg.produtos[produto] } }],
        { total: { label: 'Total', amount: { currency: 'BRL', value: '0' } } });
      return req.show().then(function (resp) {
        var d = resp.details || {}, token = d.purchaseToken || d.token;
        if (!token) return resp.complete('fail').then(function () { throw new Error('O Google não devolveu a compra. Tente de novo.'); });
        return Promise.resolve(enviar(token)).then(function (r) { return resp.complete('success').then(function () { return r; }); },
          function (e) { return resp.complete('fail').then(function () { throw e; }); });
      }, function (e) { if (e && (e.name === 'AbortError' || e.name === 'NotAllowedError')) return null; throw e; });
    });
  }
  // compra que o Google cobrou mas o app não chegou a registrar (fechou no meio, sem internet): confirma de novo ao abrir
  function recuperar(enviarPor) {
    return pronto().then(function (ok) {
      if (!ok || !svc.listPurchases) return [];
      return svc.listPurchases().then(function (l) {
        var porId = {}; Object.keys(cfg.produtos).forEach(function (k) { porId[cfg.produtos[k]] = k; });
        return Promise.all((l || []).filter(function (c) { return porId[c.itemId]; }).map(function (c) {
          return enviarPor(porId[c.itemId], c.purchaseToken).catch(function () { return null; });
        }));
      }, function () { return []; });
    });
  }
  window.Play = { loja: 'Google Play', rota: '/api/play/', pronto: pronto, preco: preco, comprar: comprar, recuperar: recuperar };
})();
