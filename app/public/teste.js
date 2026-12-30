// Sua Escala 5x2 — teste grátis dentro do app (tela de entrada, para quem ainda não tem conta).
// Mesmo motor e limites do gerador do blog (GeradorGratis em /gerador.js): 1 semana, até 10 pessoas, sem nomes.
// No site e no Android, antes de ver a escala pede nome, WhatsApp e e-mail com autorização; o lead vai para /api/leads com origem 'app-teste'
// e a fonte (android | web + utm da URL) para o /admin separar de onde veio. No app Android não há link de compra (regra do Google Play).
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  var st = null, cfg = null;
  var loja = function () { return !!window.APP_LOJA; }; // app da Google Play ou da App Store: compra só pela loja
  var rastrear = function (ev, d) { try { if (window.rastrear) window.rastrear(ev, d); } catch (e) {} };

  // utm da URL do app (anúncio que leva direto para /app) + de onde abriu
  function utm() {
    var u = { fonte: window.APP_IOS ? 'ios' : window.APP_ANDROID ? 'android' : 'web' };
    try {
      var p = new URLSearchParams(location.search);
      ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(function (k) { if (p.get(k)) u[k] = p.get(k).slice(0, 120); });
      var s = JSON.parse(sessionStorage.getItem('teste_utm') || 'null');
      if (s) Object.keys(s).forEach(function (k) { if (!u[k]) u[k] = s[k]; });
      sessionStorage.setItem('teste_utm', JSON.stringify(u));
    } catch (e) {}
    return u;
  }
  utm(); // guarda os utm na hora em que a tela abre, antes de o endereço mudar

  function carregaGerador() {
    if (window.GeradorGratis) return Promise.resolve();
    return new Promise(function (ok, falha) {
      var s = document.createElement('script'); s.src = '/gerador.js?v=1'; s.onload = ok; s.onerror = function () { falha(new Error('Não carregou. Confira a internet e tente de novo.')); };
      document.head.appendChild(s);
    });
  }

  function abre() {
    rastrear('ViewContent', { origem: 'app-teste' });
    carregaGerador().then(function () {
      if (!cfg) fetch('/api/config').then(function (r) { return r.json(); }).then(function (c) { cfg = c; }).catch(function () {});
      st = GeradorGratis.padrao('mercado');
      passo1();
    }).catch(function (e) { alert(e.message); });
  }

  function total() { return st.funcoes.reduce(function (a, f) { return a + f.n; }, 0); }

  function passo1() {
    var setores = Escala.SETORES;
    folha('<div class="tg">' +
      '<p class="tg-passo">Teste grátis' + (window.APP_IOS ? '' : ' · 1 de 2') + '</p>' +
      '<h2>Monte uma semana de escala 5x2</h2>' +
      '<p class="dica">Grátis, sem cadastro de cartão. Até ' + GeradorGratis.LIMITES.pessoas + ' pessoas, 1 semana.</p>' +
      '<label for="tgSetor">Tipo de negócio</label><select id="tgSetor">' +
      Object.keys(setores).map(function (k) { return '<option value="' + k + '"' + (k === st.setor ? ' selected' : '') + '>' + esc(setores[k].nome) + '</option>'; }).join('') + '</select>' +
      '<p class="tg-rot">Dias que abre</p><div class="tg-dias" id="tgDias"></div>' +
      '<p class="tg-rot">Quantas pessoas em cada função</p><div class="tg-fun" id="tgFun"></div>' +
      '<p class="tg-total" id="tgTotal"></p>' +
      '<p class="erro" id="tgErro" role="alert"></p>' +
      '<div class="lado tg-pe"><button type="button" class="btn sec" id="tgFechar">Fechar</button><button type="button" class="btn" id="tgVer">Gerar minha escala</button></div>' +
      '</div>');
    $('#tgSetor').onchange = function () { st = GeradorGratis.padrao(this.value); pinta(); };
    $('#tgFechar').onclick = function () { $('#folha').close(); };
    $('#tgVer').onclick = function () {
      var r = monta();
      if (r.erro) { $('#tgErro').textContent = r.erro; return; }
      // no iPhone a escala do teste aparece sem pedir dado pessoal (regra 5.1.1 da App Store); o e-mail só é pedido para comprar
      if (window.APP_IOS) return resultado(r, dadosSalvos().nome);
      passo2(r);
    };
    pinta();
  }

  function pinta() {
    $('#tgDias').innerHTML = DIAS.map(function (d, i) { return '<button type="button" class="tg-dia' + (st.abertos[i] ? ' on' : '') + '" data-d="' + i + '" aria-pressed="' + !!st.abertos[i] + '">' + d + '</button>'; }).join('');
    $('#tgFun').innerHTML = st.funcoes.map(function (f, i) {
      return '<div class="tg-linha"><span>' + esc(GeradorGratis.rotulo(f.nome)) + (f.critica ? ' <small>não pode faltar</small>' : '') + '</span>' +
        '<span class="tg-cont"><button type="button" data-m="' + i + '" aria-label="Menos ' + esc(GeradorGratis.rotulo(f.nome)) + '">−</button><b>' + f.n + '</b><button type="button" data-p="' + i + '" aria-label="Mais ' + esc(GeradorGratis.rotulo(f.nome)) + '">+</button></span></div>';
    }).join('');
    var t = total(), max = GeradorGratis.LIMITES.pessoas;
    $('#tgTotal').textContent = t + (t === 1 ? ' pessoa' : ' pessoas') + (t >= max ? ' (máximo do teste)' : '');
    $('#tgErro').textContent = '';
    document.querySelectorAll('#tgDias [data-d]').forEach(function (b) { b.onclick = function () { var d = +b.dataset.d; st.abertos[d] = st.abertos[d] ? 0 : 1; pinta(); }; });
    document.querySelectorAll('#tgFun [data-m]').forEach(function (b) { b.onclick = function () { var f = st.funcoes[+b.dataset.m]; f.n = Math.max(0, f.n - 1); pinta(); }; });
    document.querySelectorAll('#tgFun [data-p]').forEach(function (b) { b.onclick = function () { if (total() >= max) return; st.funcoes[+b.dataset.p].n++; pinta(); }; });
  }

  function monta() {
    return GeradorGratis.montar({ setor: st.setor, abertos: st.abertos, funcoes: st.funcoes.map(function (f) { return { nome: f.nome, n: f.n }; }), abre: st.abre, fecha: st.fecha, horasDia: 8 });
  }

  function dadosSalvos() { try { return JSON.parse(localStorage.getItem('se_teste_dados') || '{}') || {}; } catch (e) { return {}; } }

  function passo2(r) {
    var d = dadosSalvos();
    folha('<form class="tg" id="tgForm" novalidate>' +
      '<p class="tg-passo">Teste grátis · 2 de 2</p>' +
      '<h2>Sua escala está pronta</h2>' +
      '<p class="dica">Diga para quem é. A gente manda uma cópia no seu e-mail.</p>' +
      '<label for="tgNome">Seu nome</label><input id="tgNome" autocomplete="name" value="' + esc(d.nome) + '">' +
      '<label for="tgZap">WhatsApp com DDD</label><input id="tgZap" type="tel" inputmode="tel" autocomplete="tel" placeholder="(71) 99999-9999" value="' + esc(d.whatsapp) + '">' +
      '<label for="tgMail">E-mail</label><input id="tgMail" type="email" autocomplete="email" value="' + esc(d.email) + '">' +
      '<label class="tg-ok"><input type="checkbox" id="tgAut"> Autorizo a Sua Escala 5x2 a falar comigo por WhatsApp e e-mail sobre a escala. <a class="link" href="/privacidade" target="_blank" rel="noopener">Privacidade</a></label>' +
      '<p class="erro" id="tgErro" role="alert"></p>' +
      '<div class="lado tg-pe"><button type="button" class="btn sec" id="tgVolta">‹ Voltar</button><button class="btn" id="tgEnviar">Ver minha escala</button></div>' +
      '</form>');
    $('#tgVolta').onclick = passo1;
    $('#tgForm').onsubmit = function (e) {
      e.preventDefault();
      var nome = $('#tgNome').value.trim(), zap = $('#tgZap').value.replace(/\D/g, ''), mail = $('#tgMail').value.trim(), erro = $('#tgErro'), b = $('#tgEnviar');
      if (nome.length < 2) return void (erro.textContent = 'Informe o seu nome.');
      if (zap.length < 10 || zap.length > 13) return void (erro.textContent = 'Informe o WhatsApp com DDD.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return void (erro.textContent = 'Informe um e-mail válido.');
      if (!$('#tgAut').checked) return void (erro.textContent = 'Marque a caixa autorizando o contato.');
      b.disabled = true; b.textContent = 'Montando…'; erro.textContent = '';
      fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ origem: 'app-teste', nome: nome, whatsapp: zap, email: mail, consentimento: true, novidades: true, setor: r.setor, utm: utm(),
          escala: { inicio: r.inicio, linhas: r.linhas.map(function (l) { return { nome: l.nome, dias: l.dias.join('') }; }) } }) })
        .then(function (x) { return x.json().catch(function () { return {}; }).then(function (j) { if (!x.ok) throw new Error(j.erro || 'Não deu certo. Tente de novo.'); }); })
        .then(function () {
          try { localStorage.setItem('se_teste_dados', JSON.stringify({ nome: nome, whatsapp: zap, email: mail })); } catch (e) {}
          rastrear('Lead', { origem: 'app-teste' });
          resultado(r, nome);
        })
        .catch(function (err) { erro.textContent = err.message; b.disabled = false; b.textContent = 'Ver minha escala'; });
    };
  }

  function resultado(r, nome) {
    var lei = (r.analise && r.analise.foraDaLei) || [];
    var cab = '<tr><th></th>' + r.dias.map(function (d) { return '<th>' + d.nome + '<small>' + d.br + '</small></th>'; }).join('') + '</tr>';
    var linhas = r.linhas.map(function (l) {
      return '<tr><th>' + esc(l.nome) + '</th>' + l.dias.map(function (c, i) {
        var fechado = !r.dias[i].aberto;
        return '<td class="' + (c === 'T' ? 't' : 'f') + '">' + (c === 'T' ? 'T' : fechado ? '–' : 'F') + '</td>';
      }).join('') + '</tr>';
    }).join('');
    var pres = '<tr class="tg-pres"><th>No dia</th>' + r.presentes.map(function (n, i) { return '<td>' + (r.dias[i].aberto ? n : '') + '</td>'; }).join('') + '</tr>';
    var primeiro = String(nome || '').split(' ')[0];
    var fim = window.APP_IOS
      ? '<div class="tg-fim"><b>Pronto' + (primeiro ? ', ' + esc(primeiro) : '') + '.</b> Na versão completa sai o mês inteiro, com os nomes, faltas, férias, envio para a equipe e acesso do contador.</div>' +
        '<div class="lado tg-pe"><button type="button" class="btn sec" id="tgDeNovo">Montar outra</button><button type="button" class="btn" id="tgFechar">Fechar</button></div>'
      : loja()
      ? '<div class="tg-fim"><b>Pronto' + (primeiro ? ', ' + esc(primeiro) : '') + '.</b> A nossa equipe vai te chamar no WhatsApp para mostrar a versão completa: o mês inteiro, com os nomes, faltas, férias e envio para a equipe.</div>' +
        '<div class="lado tg-pe"><button type="button" class="btn sec" id="tgDeNovo">Montar outra</button><button type="button" class="btn" id="tgFechar">Fechar</button></div>'
      : '<div class="tg-fim"><b>Gostou' + (primeiro ? ', ' + esc(primeiro) : '') + '?</b> Na versão completa sai o mês inteiro, com os nomes, faltas, férias, envio pelo WhatsApp e acesso do contador.</div>' +
        '<a class="btn cheio" id="tgComprar" href="' + esc(linkCompra()) + '" target="_blank" rel="noopener">Monte sua escala por R$ 19,90</a>' +
        '<p class="tg-mini">1 mês, sem assinatura.</p>' +
        '<div class="lado tg-pe"><button type="button" class="btn sec" id="tgDeNovo">Montar outra</button><button type="button" class="btn sec" id="tgFechar">Fechar</button></div>';
    folha('<div class="tg">' +
      '<p class="tg-passo">Teste grátis</p>' +
      '<h2>Semana de ' + r.dias[0].br + ' a ' + r.dias[6].br + '</h2>' +
      '<p class="' + (lei.length ? 'tg-alerta' : 'tg-certo') + '">' + (lei.length ? 'Ajuste a equipe: ' + esc(lei[0] || 'tem um ponto fora da lei') : 'Dentro da lei: 2 folgas por semana para cada um.') + '</p>' +
      '<div class="tg-tab"><table><thead>' + cab + '</thead><tbody>' + linhas + pres + '</tbody></table></div>' +
      '<p class="tg-leg"><span class="t">T</span> trabalha <span class="f">F</span> folga</p>' +
      (r.avisos || []).map(function (a) { return '<p class="tg-alerta">' + esc(a.titulo) + '</p>'; }).join('') +
      fim + '</div>');
    $('#tgDeNovo').onclick = passo1;
    $('#tgFechar').onclick = function () { $('#folha').close(); };
    if (loja()) ofertaPlay();
    var c = $('#tgComprar'); if (c) c.onclick = function () { rastrear('InitiateCheckout', { value: 19.9, currency: 'BRL', origem: 'app-teste' }); };
  }

  // no app da Play Store, quem gostou do teste assina pelo pagamento do Google; a conta nasce da compra e o link de criar a senha vai por e-mail
  function ofertaPlay() {
    if (!window.Play) return;
    window.Play.pronto().then(function (ok) {
      var fim = $('#folha .tg-fim'), d = dadosSalvos();
      if (!ok || !fim || (!d.email && !window.APP_IOS)) return;
      var box = document.createElement('div'); box.className = 'planos-bt play-bt';
      var campo = window.APP_IOS ? '<label for="tgMailCompra">Seu e-mail</label><input id="tgMailCompra" type="email" autocomplete="email" value="' + esc(d.email) + '">' +
        '<small>É para criar a sua conta: o link da senha chega nele.</small><p class="erro" id="tgErroCompra" role="alert"></p>' : '';
      box.innerHTML = campo + '<button type="button" class="btn cheio" data-tp="anual">Plano anual: <span data-tpp="anual"></span></button><small>1 ano de acesso.</small>' +
        '<button type="button" class="btn sec cheio" data-tp="mensal">1 mês: <span data-tpp="mensal"></span></button><small>Pagamento único pela ' + window.Play.loja + ', sem cobrança automática.</small>';
      fim.insertAdjacentElement('afterend', box);
      ['anual', 'mensal'].forEach(function (k) {
        var fallback = k === 'anual' ? 'R$ 97,90' : 'R$ 19,90';
        box.querySelector('[data-tpp="' + k + '"]').textContent = fallback;
        window.Play.preco(k).then(function (v) { if (v) box.querySelector('[data-tpp="' + k + '"]').textContent = v; });
      });
      box.addEventListener('click', function (ev) {
        var bt = ev.target.closest('[data-tp]'); if (!bt || bt.disabled) return;
        if (window.APP_IOS) {
          d.email = $('#tgMailCompra').value.trim(); $('#tgErroCompra').textContent = '';
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return void ($('#tgErroCompra').textContent = 'Informe um e-mail válido.');
        }
        var produto = bt.getAttribute('data-tp'); bt.disabled = true;
        window.Play.comprar(produto, function (token) {
          return fetch(window.Play.rota + 'comprar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: d.email, nome: d.nome, whatsapp: d.whatsapp, produto: produto, token: token }) })
            .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.erro || 'Não consegui concluir a compra.'); return j; }); });
        }).then(function (r) {
          if (!r) { bt.disabled = false; return; }
          folha('<div class="tg"><h2>Pagamento aprovado.</h2><p>Enviamos para <b>' + esc(d.email) + '</b> o link para você criar a sua senha. Confira também o spam.</p>' +
            '<div class="lado tg-pe"><button type="button" class="btn" id="tgFechar">Entendi</button></div></div>');
          $('#tgFechar').onclick = function () { $('#folha').close(); };
        }, function (e) { bt.disabled = false; toast(e.message || 'Não consegui concluir a compra.'); });
      });
    });
  }

  function linkCompra() {
    var base = (cfg && cfg.checkouts && cfg.checkouts.mensal) || 'https://pay.kiwify.com.br/TNDknXA';
    var u = utm(), p = new URLSearchParams();
    p.set('utm_source', u.utm_source || 'app'); p.set('utm_medium', 'teste-app'); p.set('utm_campaign', u.utm_campaign || 'teste-gratis');
    return base + (base.indexOf('?') < 0 ? '?' : '&') + p.toString();
  }

  window.abreTesteGratis = abre;
  var b = document.getElementById('btnTesteGratis'); if (b) b.onclick = abre;
})();
