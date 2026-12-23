// Sua Escala 5x2 — gerador grátis do blog. Roda no navegador (depois do /scheduler.js) e no Node (testes).
// Versão grátis, com limites claros: 1 semana, até 10 pessoas, sem nomes, sem salvar, até 8h por dia.
// A escala sai do mesmo motor do app: 2 folgas por semana, mínimo por dia e por função, rodízio de domingo.
(function (root) {
  var Escala = root.Escala || (typeof require === 'function' ? require('../public/scheduler.js') : null);
  var LIMITES = { pessoas: 10, semanas: 1, horasDia: 8 };
  var DIAS = Escala.DIAS;

  // "Repositor(a)" vira "Repositor", "Garçom/Garçonete" vira "Garçom"
  function rotulo(f) { return String(f || '').replace(/\(a\)/gi, '').split('/')[0].replace(/\s+/g, ' ').trim() || 'Pessoa'; }
  // segunda-feira da semana da data
  function segundaDe(iso) { var d = new Date(iso + 'T12:00:00Z'), w = (d.getUTCDay() + 6) % 7; return Escala.somaDias(iso, -w); }
  // o máximo de gente da função que dá para ter todo dia aberto, com cada um trabalhando 5 dias
  function viavel(n, abertos) {
    var k = abertos.filter(Boolean).length; if (!k || !n) return 0;
    return Math.min(n, Math.floor(n * Math.min(5, k) / k));
  }
  function br(iso) { return iso.slice(8) + '/' + iso.slice(5, 7); }

  // Pré-preenchido por segmento: a função que não pode faltar e mais uma, para gerar em 3 toques
  function padrao(setor) {
    var s = Escala.SETORES[setor] || Escala.SETORES.outro;
    var crit = s.criticas.map(function (c) { return c.nome; });
    var nomes = crit.concat((s.funcoes || []).filter(function (f) { return crit.indexOf(f) < 0; }));
    if (!nomes.length) nomes = ['Funcionário(a)'];
    var funcoes = nomes.map(function (nome, i) {
      return { nome: nome, n: i === 0 ? 3 : i === 1 ? 2 : 0, critica: crit.indexOf(nome) >= 0 };
    });
    return { setor: setor, abertos: s.abertos.slice(), abre: s.abre, fecha: s.fecha, funcoes: funcoes };
  }

  // o: { setor, abertos[7], funcoes:[{nome, n, minimo}], abre, fecha, horasDia, inicio, uf }
  function montar(o) {
    o = o || {};
    var setor = Escala.SETORES[o.setor] ? o.setor : 'outro', s = Escala.SETORES[setor];
    var abertos = (Array.isArray(o.abertos) && o.abertos.length === 7 ? o.abertos : s.abertos).map(function (a) { return a ? 1 : 0; });
    if (!abertos.some(Boolean)) return { erro: 'Escolha pelo menos um dia que abre.' };
    var funcoes = (Array.isArray(o.funcoes) ? o.funcoes : []).map(function (f) {
      return { nome: String(f.nome || 'Funcionário(a)').slice(0, 40), n: Math.max(0, Math.floor(+f.n || 0)), minimo: f.minimo == null ? null : Math.max(0, Math.floor(+f.minimo || 0)) };
    }).filter(function (f) { return f.n > 0; });
    var total = funcoes.reduce(function (a, f) { return a + f.n; }, 0);
    if (!total) return { erro: 'Coloque pelo menos uma pessoa na equipe.' };
    if (total > LIMITES.pessoas) return { erro: 'A versão grátis vai até ' + LIMITES.pessoas + ' pessoas. Para equipes maiores, use a versão completa.' };
    // até 8h por dia (EC 141/2026): acima disso a versão grátis não monta
    var horasDia = Math.min(LIMITES.horasDia, Math.max(1, +o.horasDia || 8));
    var inicio = /^\d{4}-\d{2}-\d{2}$/.test(o.inicio || '') ? segundaDe(o.inicio) : segundaDe(new Date().toISOString().slice(0, 10));
    var domingoSemanas = Escala.domingoSemanasDe(setor);

    var funcionarios = [], grupos = [];
    funcoes.forEach(function (f) {
      var membros = [];
      for (var i = 1; i <= f.n; i++) { membros.push(funcionarios.length); funcionarios.push({ nome: rotulo(f.nome) + ' ' + i, cargo: f.nome, dias: 5 }); }
      f.max = viavel(f.n, abertos);
      f.minimo = f.minimo == null ? f.max : Math.min(f.minimo, f.max);
      if (f.minimo > 0) {
        var base = s.criticas.filter(function (c) { return c.nome === f.nome; })[0];
        grupos.push({ nome: f.nome, cargo: f.nome, membros: membros, minimo: abertos.map(function (a) { return a ? f.minimo : 0; }), explica: base ? base.explica : '' });
      }
    });
    var soma = funcoes.reduce(function (a, f) { return a + f.minimo; }, 0);
    var minimo = abertos.map(function (a) { return a ? Math.max(1, soma) : 0; });
    // feriados da semana: sem marcar, a empresa fecha e todos folgam; o: feriados { abre, removidos, extras }
    var ctx = { uf: o.uf && Escala.UFS.indexOf(o.uf) >= 0 ? o.uf : null, config: o.feriados || {} };
    var r = Escala.gerarEscala({ funcionarios: funcionarios, abertos: abertos, minimo: minimo, semanas: LIMITES.semanas, grupos: grupos, domingoSemanas: domingoSemanas,
      feriadosFechados: Escala.diasFeriadoFechado(inicio, 1, ctx, abertos) });
    var semana = r.escala[0];
    var analise = Escala.analisar({ inicio: inicio, semanas: 1, funcionarios: funcionarios, abertos: abertos, minimo: minimo, dados: r.escala },
      { horasDia: horasDia, ctx: ctx, criticas: grupos, domingoSemanas: domingoSemanas, abre: o.abre, fecha: o.fecha });
    var dias = DIAS.map(function (nome, d) {
      var iso = Escala.somaDias(inicio, d);
      return { nome: nome, iso: iso, br: br(iso), aberto: !!abertos[d], feriado: Escala.feriado(iso, ctx), ferFechado: !!abertos[d] && Escala.feriadoFechado(iso, ctx) };
    });
    var linhas = funcionarios.map(function (f, i) { return { nome: f.nome, cargo: f.cargo, dias: semana[i].map(function (c, d) { return abertos[d] ? c : 'F'; }) }; });
    var presentes = dias.map(function (_, d) { return semana.filter(function (x) { return x[d] === 'T'; }).length; });
    var limite = Math.min(Escala.limiteSemanal(inicio), Escala.limiteSemanal(Escala.somaDias(inicio, 6)));
    // críticas da função (farmacêutico, caixa, cozinha...) que a equipe pequena não cobre
    var avisos = [];
    s.criticas.forEach(function (c) {
      var f = funcoes.filter(function (x) { return x.nome === c.nome; })[0];
      var precisa = Math.max.apply(null, c.minimo.map(function (m, d) { return abertos[d] ? m : 0; }));
      if (!f) avisos.push({ ok: false, titulo: 'Ninguém de ' + rotulo(c.nome).toLowerCase(), texto: c.explica });
      else if (f.minimo < Math.min(1, precisa)) avisos.push({ ok: false, titulo: f.n + ' de ' + rotulo(c.nome).toLowerCase() + ' não cobre todos os dias', texto: c.explica + ' Com 5 dias de trabalho por pessoa, você precisa de mais gente nessa função.' });
    });
    return {
      setor: setor, inicio: inicio, fim: Escala.somaDias(inicio, 6), semanas: 1, dias: dias, linhas: linhas, presentes: presentes, minimo: minimo,
      horasDia: horasDia, horasSemana: horasDia * 5, limite: limite, domingoSemanas: domingoSemanas, comercio: !!s.comercio,
      domingoFolgam: abertos[6] ? linhas.filter(function (l) { return l.dias[6] === 'F'; }).map(function (l) { return l.nome; }) : [],
      analise: analise, avisos: avisos,
      avaliador: Escala.avaliar({ inicio: inicio, funcionarios: funcionarios, abertos: abertos, minimo: minimo, dados: r.escala }, { ctx: ctx, criticas: grupos, domingoSemanas: domingoSemanas }), alertas: r.alertas, funcoes: funcoes, limites: LIMITES,
    };
  }

  var api = { LIMITES: LIMITES, montar: montar, padrao: padrao, viavel: viavel, rotulo: rotulo, segundaDe: segundaDe };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GeradorGratis = api;
  if (typeof document === 'undefined') return;

  // ===================== tela =====================
  var $ = function (s) { return document.querySelector(s); };
  var form = $('#gerador'); if (!form) return;
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var st = padrao($('#gSetor').value), passo = 1, ultimo = null;
  var rastrear = function (ev, d) { if (window.rastrear) window.rastrear(ev, d); };

  function total() { return st.funcoes.reduce(function (a, f) { return a + f.n; }, 0); }
  function aplicaSetor(k) {
    st = padrao(k);
    $('#gAbre').value = st.abre; $('#gFecha').value = st.fecha;
    desenhaDias(); desenhaFuncoes();
  }
  function desenhaDias() {
    [].forEach.call(form.querySelectorAll('[data-dia]'), function (b) { b.setAttribute('aria-pressed', st.abertos[+b.dataset.dia] ? 'true' : 'false'); });
    var s = Escala.SETORES[st.setor] || Escala.SETORES.outro;
    $('#gDomingo').textContent = st.abertos[6]
      ? (s.comercio ? 'Abre no domingo: no comércio, cada pessoa folga pelo menos 1 domingo a cada 3 semanas (Lei 10.101). A escala já faz o rodízio.'
        : 'Abre no domingo: nesta atividade, a folga cai no domingo pelo menos 1 vez a cada 4 semanas (Portaria MTE 2.041/2026).')
      : 'Fechado no domingo: todo mundo folga no domingo e mais 1 dia na semana.';
  }
  function desenhaFuncoes() {
    var t = total(), s = Escala.SETORES[st.setor] || Escala.SETORES.outro;
    $('#gFuncoes').innerHTML = st.funcoes.map(function (f, i) {
      var max = viavel(f.n, st.abertos);
      if (f.minimo == null || f.auto) { f.minimo = max; f.auto = true; } else f.minimo = Math.min(f.minimo, max);
      var crit = s.criticas.filter(function (c) { return c.nome === f.nome; })[0];
      return '<div class="g-fn' + (f.n ? '' : ' vazio') + '"><div><b>' + esc(rotulo(f.nome)) + '</b>' + (crit ? '<span class="crit">Não pode faltar</span>' : '') + '</div>'
        + '<div class="passo"><button type="button" data-n="' + i + '" data-d="-1" aria-label="Menos uma pessoa em ' + esc(rotulo(f.nome)) + '"' + (f.n ? '' : ' disabled') + '>−</button>'
        + '<output aria-label="Pessoas em ' + esc(rotulo(f.nome)) + '">' + f.n + '</output>'
        + '<button type="button" data-n="' + i + '" data-d="1" aria-label="Mais uma pessoa em ' + esc(rotulo(f.nome)) + '"' + (t >= LIMITES.pessoas ? ' disabled' : '') + '>+</button></div>'
        + '<div class="min"><span>Trabalhando por dia, no mínimo</span><div class="passo"><button type="button" data-m="' + i + '" data-d="-1" aria-label="Mínimo menor"' + (f.minimo ? '' : ' disabled') + '>−</button>'
        + '<output>' + f.minimo + '</output><button type="button" data-m="' + i + '" data-d="1" aria-label="Mínimo maior"' + (f.minimo >= max ? ' disabled' : '') + '>+</button></div></div>'
        + (crit && f.n ? '<p class="explica">' + esc(crit.explica) + '</p>' : '') + '</div>';
    }).join('');
    $('#gTotal').textContent = t;
  }
  // feriados da semana escolhida: abre? remover? adicionar outro
  var fer = { abre: [], removidos: [], extras: [] };
  function desenhaFeriados() {
    var el = $('#gFeriados'); if (!el) return;
    var ini = $('#gSemana').value, lista = Escala.feriadosEntre(ini, Escala.somaDias(ini, 6), { uf: $('#gUf').value || null, config: fer }).filter(function (f) { return f.tipo !== 'facultativo'; });
    el.innerHTML = '<p class="g-dica">' + (lista.length ? 'Feriados nesta semana. Sem marcar, a empresa fecha e todos folgam.' : 'Nenhum feriado nesta semana.') + '</p>'
      + lista.map(function (f) {
        return '<div class="g-fer' + (f.removido ? ' removido' : '') + '"><b>' + br(f.data) + ' · ' + esc(f.nome) + '</b>'
          + (f.removido ? '<span> tratado como dia normal</span>' : '<label class="ck"><input type="checkbox" data-fabre="' + f.data + '"' + (f.abre ? ' checked' : '') + '> A empresa abre neste feriado</label>')
          + '<button type="button" class="link" data-f' + (f.removido ? 'volta' : 'tira') + '="' + f.data + '">' + (f.removido ? 'Voltar' : 'Remover') + '</button></div>';
      }).join('')
      + (lista.some(function (f) { return f.abre && !f.removido; }) ? '<p class="g-dica">Quem trabalha no feriado recebe em dobro ou ganha outra folga (Lei 605/49).</p>' : '')
      + '<details><summary class="link">Adicionar outro feriado</summary><div class="g-2"><div><label for="gFerData">Data</label><input id="gFerData" type="date" min="' + ini + '" max="' + Escala.somaDias(ini, 6) + '" value="' + ini + '"></div>'
      + '<div><label for="gFerNome">Nome</label><input id="gFerNome" placeholder="Ex.: Padroeiro"></div></div><button type="button" class="btn btn-sec" id="gFerAdd">Adicionar</button></details>';
  }
  function tiraDe(l, d) { var i = l.indexOf(d); if (i >= 0) l.splice(i, 1); }
  form.addEventListener('change', function (e) {
    var c = e.target; if (!c.dataset || c.dataset.fabre == null) return;
    tiraDe(fer.abre, c.dataset.fabre); if (c.checked) fer.abre.push(c.dataset.fabre); desenhaFeriados();
  });
  form.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.ftira) { var d = b.dataset.ftira; tiraDe(fer.abre, d); var ex = fer.extras.filter(function (x) { return x.data !== d; });
      if (ex.length < fer.extras.length) fer.extras = ex; else fer.removidos.push(d); desenhaFeriados(); }
    else if (b.dataset.fvolta) { tiraDe(fer.removidos, b.dataset.fvolta); desenhaFeriados(); }
    else if (b.id === 'gFerAdd') { var dt = $('#gFerData').value; if (!dt) return; tiraDe(fer.removidos, dt);
      fer.extras = fer.extras.filter(function (x) { return x.data !== dt; }); fer.extras.push({ data: dt, nome: $('#gFerNome').value.trim() || 'Feriado' }); desenhaFeriados(); }
  });
  function desenhaLimite() {
    desenhaFeriados();
    var ini = $('#gSemana').value, lim = Math.min(Escala.limiteSemanal(ini), Escala.limiteSemanal(Escala.somaDias(ini, 6))), h = +$('#gHoras').value;
    var ha = Escala.horasAberto($('#gAbre').value, $('#gFecha').value);
    $('#gLimite').textContent = 'Nesta semana o limite é ' + lim + 'h. Com ' + h + 'h por dia × 5 dias = ' + (h * 5) + 'h: dentro da lei.'
      + (ha && ha > h + 1 ? ' Aberto ' + Escala.hm(ha) + ' por dia: conte as pessoas de todos os turnos.' : '');
  }
  function vaiPara(p) {
    passo = p; form.className = 'g-card passo-' + p;
    [].forEach.call(form.querySelectorAll('.g-passos li'), function (li, i) { li.className = i + 1 === p ? 'on' : i + 1 < p ? 'feito' : ''; });
    $('#gErro').textContent = '';
    if (p === 2) desenhaFuncoes();
    if (p === 3) desenhaLimite();
    var leg = form.querySelector('[data-p="' + p + '"] legend');
    if (window.innerWidth < 900 && form.getBoundingClientRect().top < 0) form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (leg) { leg.setAttribute('tabindex', '-1'); leg.focus({ preventScroll: true }); }
  }

  $('#gSetor').onchange = function () { aplicaSetor(this.value); };
  form.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.dia != null) { var d = +b.dataset.dia; st.abertos[d] = st.abertos[d] ? 0 : 1; st.funcoes.forEach(function (f) { f.auto = true; }); desenhaDias(); return; }
    if (b.dataset.n != null) { var f = st.funcoes[+b.dataset.n], nv = f.n + +b.dataset.d; if (nv >= 0 && (b.dataset.d < 0 || total() < LIMITES.pessoas)) { f.n = nv; f.auto = true; } desenhaFuncoes(); return; }
    if (b.dataset.m != null) { var g = st.funcoes[+b.dataset.m]; g.minimo = Math.max(0, g.minimo + +b.dataset.d); g.auto = false; desenhaFuncoes(); return; }
    if (b.classList.contains('g-volta')) return vaiPara(passo - 1);
    if (b.classList.contains('g-prox')) {
      if (passo === 1 && !st.abertos.some(Boolean)) { $('#gErro').textContent = 'Escolha pelo menos um dia que abre.'; return; }
      if (passo === 2 && !total()) { $('#gErro').textContent = 'Coloque pelo menos uma pessoa na equipe.'; return; }
      return vaiPara(passo + 1);
    }
  });
  ['gSemana', 'gHoras', 'gAbre', 'gFecha', 'gUf'].forEach(function (id) { $('#' + id).addEventListener('change', desenhaLimite); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var r = montar({ setor: st.setor, abertos: st.abertos, funcoes: st.funcoes, abre: $('#gAbre').value, fecha: $('#gFecha').value,
      horasDia: +$('#gHoras').value, inicio: $('#gSemana').value, uf: $('#gUf').value, feriados: fer });
    if (r.erro) { $('#gErro').textContent = r.erro; return; }
    ultimo = r;
    rastrear('GerouEscala', { pessoas: r.linhas.length, setor: r.setor });
    if (vezes() >= MAX_TESTES) abreLimite(); else abreLead(r);
  });

  // animação da Escalinha correndo enquanto a escala "sai do forno" (a conta é na hora; a espera é só para a pessoa ver o que está acontecendo)
  function gerando(r) {
    var sec = $('#resultado'), n = r.linhas.length;
    sec.innerHTML = '<div class="g-gerando" role="status"><div class="ze-giro g-ze">' + (window.Carregando ? Carregando.svg('correndo') : '<img src="/img/mascote.svg" width="80" height="94" alt="">') + '</div>'
      + '<h2>Gerando a sua escala…</h2><p id="gGerTxt">Distribuindo as folgas de ' + n + (n === 1 ? ' pessoa' : ' pessoas') + ' dentro da lei.</p><div class="g-barra"><i></i></div></div>';
    sec.hidden = false; sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    var fases = ['Conferindo as 2 folgas de cada pessoa…', 'Garantindo o mínimo de gente por dia…', 'Colocando o domingo em rodízio…'];
    fases.forEach(function (t, i) { setTimeout(function () { var el = $('#gGerTxt'); if (el) el.textContent = t; }, 550 * (i + 1)); });
    setTimeout(function () { mostra(r); }, 2200);
  }
  // semanas seguintes com cadeado: mostram que a escala continua (o domingo muda de pessoa) e que isso está no app completo
  function trancadas(r) {
    var D = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'], linhas = r.linhas.slice(0, 4);
    var bloco = function (k) {
      return '<div class="tr-sem"><p>Semana ' + (k + 2) + '</p><table aria-hidden="true"><tr><th></th>' + D.map(function (d) { return '<th>' + d + '</th>'; }).join('') + '</tr>'
        + linhas.map(function (l, i) { return '<tr><th>' + esc(l.nome) + '</th>' + l.dias.map(function (c, d) { var j = (d + (k + 1) * (i + 2)) % 7; var cc = l.dias[j]; return '<td><i class="' + (cc === 'T' ? 'c-t' : 'c-f') + '"></i></td>'; }).join('') + '</tr>'; }).join('') + '</table></div>';
    };
    return '<section class="trancadas nao-imprime" aria-labelledby="tTranc"><div class="tr-grade">' + bloco(0) + bloco(1) + bloco(2) + '</div>'
      + '<div class="tr-capa"><svg width="34" height="40" viewBox="0 0 24 28" aria-hidden="true"><rect x="2" y="12" width="20" height="15" rx="3" fill="#1351b4"/><path d="M7 12V8a5 5 0 0 1 10 0v4" fill="none" stroke="#1351b4" stroke-width="3"/><circle cx="12" cy="19" r="2.2" fill="#ffcd07"/></svg>'
      + '<h3 id="tTranc">As próximas semanas estão no app completo</h3><p>Na semana 2 o domingo de folga passa para outras pessoas, e assim por diante. No app, o mês inteiro sai pronto, com o nome de cada um, e o rodízio fica certo sozinho.</p>'
      + '<a class="btn btn-amarelo" data-pago href="' + esc(window.linkPago ? linkPago(form.dataset.checkout) : form.dataset.checkout) + '">Ver o mês inteiro por R$ ' + esc(form.dataset.preco) + '</a></div></section>';
  }
  function mostra(r) {
    var sec = $('#resultado'), s = Escala.SETORES[r.setor];
    var cab = r.dias.map(function (d) { return '<th scope="col"' + (d.feriado ? ' class="fer"' : '') + '>' + d.nome + '<small>' + d.br + (d.feriado ? ' · feriado' : '') + '</small></th>'; }).join('');
    var corpo = r.linhas.map(function (l) {
      return '<tr><th scope="row">' + esc(l.nome) + '</th>' + l.dias.map(function (c, d) {
        return '<td>' + (!r.dias[d].aberto || r.dias[d].ferFechado ? '<i class="c-x">' + (r.dias[d].ferFechado ? 'Feriado' : 'Fechado') + '</i>' : c === 'T' ? '<i class="c-t">Trabalha</i>' : '<i class="c-f">Folga</i>') + '</td>';
      }).join('') + '</tr>';
    }).join('');
    var pe = '<tr><th scope="row">Trabalhando</th>' + r.presentes.map(function (p, d) {
      var ab = r.dias[d].aberto && !r.dias[d].ferFechado;
      return '<td' + (ab && p < r.minimo[d] ? ' class="baixo"' : '') + '>' + (ab ? p + ' de ' + r.minimo[d] : '—') + '</td>';
    }).join('') + '</tr>';
    var itens = r.analise.itens.filter(function (x) { return !/^Rodízio de domingo|^Domingo seguido/.test(x.titulo); }); // 1 semana: o domingo vai no item próprio
    var checks = r.avisos.concat(itens).map(function (x) {
      return '<li class="' + (x.ok === false ? 'nao' : x.ok === null ? 'info' : '') + '"><b>' + esc(x.titulo) + '</b>' + esc(String(x.texto || '').replace(/ Ajuste clicando no dia\.| Em Pessoas, edite[^.]*\./g, '')) + '</li>';
    });
    if (r.dias[6].aberto) checks.splice(1, 0, '<li class="info"><b>Domingo desta semana</b>' + (r.domingoFolgam.length
      ? 'Folgam no domingo: ' + esc(r.domingoFolgam.join(', ')) + '. Na semana seguinte, o domingo de folga passa para outras pessoas: '
      : 'Ninguém folga neste domingo. Nas próximas semanas, o domingo de folga precisa entrar em rodízio: ')
      + (r.comercio ? 'no comércio, cada pessoa folga pelo menos 1 domingo a cada 3 semanas (Lei 10.101).' : 'nesta atividade, pelo menos 1 domingo a cada 4 semanas.')
      + ' Mulheres folgam no domingo pelo menos a cada 15 dias (CLT, art. 386): no app completo você marca quem é e a escala já faz isso.</li>');
    var aval = (r.avaliador || []).length ? '<div class="g-avaliador"><h3>Por que a escala não fecha</h3><ul>' + r.avaliador.map(function (i) { return '<li><b>' + esc(i.titulo) + '</b> ' + esc(i.texto) + '</li>'; }).join('')
      + '</ul><div class="acoes"><button type="button" class="btn" data-vai="2">Ajustar mínimo por dia</button><button type="button" class="btn btn-sec" data-vai="2">Adicionar colaborador</button><button type="button" class="btn btn-sec" data-vai="1">Ver funcionamento</button></div></div>' : '';
    sec.innerHTML = '<div class="res-cab"><div><h2>Sua escala 5x2 está pronta</h2><p>' + esc(s.nome) + ' · semana de ' + r.dias[0].br + ' a ' + r.dias[6].br + '/' + r.fim.slice(0, 4) + ' · ' + r.linhas.length + (r.linhas.length === 1 ? ' pessoa' : ' pessoas') + ' · ' + r.horasDia + 'h por dia</p></div>'
      + '<button type="button" class="link nao-imprime" id="gEditar">Mudar as respostas</button></div>'
      + aval + '<div class="tabela-g"><table><caption class="sr" style="position:absolute;left:-9999px">Escala 5x2 da semana</caption><thead><tr><th scope="col">Pessoa</th>' + cab + '</tr></thead><tbody>' + corpo + '</tbody><tfoot>' + pe + '</tfoot></table></div>'
      + '<div class="legenda"><span><i class="c-t"></i>Trabalha</span><span><i class="c-f"></i>Folga</span><span><i class="c-x"></i>Fechado</span><span>' + r.horasSemana + 'h na semana por pessoa · limite ' + r.limite + 'h</span></div>'
      + '<p class="marca-dagua">Feito grátis em ' + esc(form.dataset.site) + ' · confira com seu contador</p>'
      + '<ul class="checks">' + checks.join('') + '</ul>'
      + trancadas(r)
      + '<p class="gratis-nota nao-imprime">Versão grátis: 1 semana, até 10 pessoas, sem nomes e nada fica salvo. Imprimir, baixar e mandar no WhatsApp ficam no app completo.</p>'
      + '<p class="g-enviado nao-imprime">Uma cópia desta escala foi para o seu e-mail.</p>'
      + '<section class="funil nao-imprime" aria-labelledby="tFunil"><p class="etq etq-claro">Gostou do teste?</p>'
      + '<h2 id="tFunil">Agora veja a escala completa, do jeito que a sua empresa precisa</h2>'
      + '<p class="funil-sub">No teste você viu 1 semana, sem nomes. No app, o mês inteiro sai pronto com o nome de cada pessoa, férias, faltas e o rodízio de domingo dentro da lei.</p>'
      + '<div class="funil-vsl"><video controls playsinline preload="none" poster="/video/vsl.jpg?v=3" width="1280" height="720"><source src="/video/vsl.mp4?v=4" type="video/mp4"></video></div>'
      + '<div class="funil-app"><img src="/img/iphone-semana.webp?v=20261211" width="675" height="1380" alt="A semana inteira no app Sua Escala 5x2, com o nome de cada colaborador" loading="lazy" decoding="async">'
      + '<div><h3>O que muda no app completo</h3><ul><li>4 semanas prontas, com o rodízio de domingo seguro</li><li>Nome de cada pessoa, folga fixa, férias e faltas</li><li>Link para a equipe ver a folga no celular</li><li>WhatsApp, PDF, Word, Excel e Google Planilhas</li><li>Acesso do contador com o mês fechado</li></ul>'
      + '<a class="btn btn-amarelo" data-pago href="' + esc(window.linkPago ? linkPago(form.dataset.checkout) : form.dataset.checkout) + '">Monte sua escala por R$ ' + esc(form.dataset.preco) + '</a>'
      + '<p class="funil-preco">1 mês, pagamento único, sem assinatura.</p>'
      + '<a class="funil-play" href="https://play.google.com/store/apps/details?id=com.suaescala5x2.app" target="_blank" rel="noopener"><img src="/img/google-play.svg?v=1" width="150" height="44" alt="Disponível no Google Play" loading="lazy"></a></div></div></section>';
    sec.hidden = false;
    sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    $('#gEditar').onclick = function () { form.scrollIntoView({ behavior: 'smooth', block: 'start' }); vaiPara(1); };
    [].forEach.call(sec.querySelectorAll('[data-vai]'), function (b) { b.onclick = function () { form.scrollIntoView({ behavior: 'smooth', block: 'start' }); vaiPara(+b.dataset.vai); }; });
    [].forEach.call(sec.querySelectorAll('.funil a[data-pago], .trancadas a[data-pago]'), function (a) { a.addEventListener('click', function () { rastrear('InitiateCheckout', { origem: 'blog-gerador' }); }); });
  }

  // antes de ver a escala: nome, WhatsApp e e-mail, toda vez que gerar (quem já preencheu encontra os campos prontos)
  var MAX_TESTES = 5;
  function vezes() { try { return +localStorage.getItem('se_teste_vezes') || 0; } catch (e) { return 0; } }
  function marcaVez(n) { try { localStorage.setItem('se_teste_vezes', String(n == null ? vezes() + 1 : n)); } catch (e) {} }
  // acabaram os testes grátis: em vez do cadastro, o convite para o app completo
  function abreLimite() {
    var velho = $('#gLead'); if (velho) velho.remove();
    var m = document.createElement('div'); m.className = 'g-modal'; m.id = 'gLead';
    var link = window.linkPago ? linkPago(form.dataset.checkout.replace('utm_campaign=resultado', 'utm_campaign=limite')) : form.dataset.checkout;
    m.innerHTML = '<div class="g-modal-caixa" role="dialog" aria-modal="true" aria-labelledby="gLimTit">'
      + '<button type="button" class="g-fecha" aria-label="Fechar">×</button>'
      + '<p class="etq">Teste grátis</p><h2 id="gLimTit">Você já usou os ' + MAX_TESTES + ' testes grátis</h2>'
      + '<p class="g-modal-sub">No app completo você gera quantas vezes quiser: o mês inteiro, com o nome de cada pessoa, férias, faltas e o rodízio de domingo dentro da lei.</p>'
      + '<a class="btn btn-gerar" data-pago href="' + esc(link) + '">Monte sua escala por R$ ' + esc(form.dataset.preco) + '</a>'
      + '<p class="mini">1 mês, pagamento único, sem assinatura.</p></div>';
    document.body.appendChild(m); document.body.classList.add('g-travado');
    var fecha = function () { m.remove(); document.body.classList.remove('g-travado'); };
    m.querySelector('.g-fecha').onclick = fecha;
    m.addEventListener('click', function (e) { if (e.target === m) fecha(); });
    m.querySelector('a[data-pago]').addEventListener('click', function () { rastrear('InitiateCheckout', { origem: 'blog-gerador-limite' }); });
    setTimeout(function () { m.classList.add('on'); }, 20);
    rastrear('LimiteTesteGratis');
  }
  function salvos() { try { return JSON.parse(localStorage.getItem('se_teste_dados') || '{}') || {}; } catch (e) { return {}; } }
  function fone(v) { var d = v.replace(/\D/g, '').slice(0, 11); return d.length > 6 ? '(' + d.slice(0, 2) + ') ' + d.slice(2, d.length - 4) + '-' + d.slice(-4) : d.length > 2 ? '(' + d.slice(0, 2) + ') ' + d.slice(2) : d; }
  function abreLead(r) {
    var velho = $('#gLead'); if (velho) velho.remove();
    var m = document.createElement('div'); m.className = 'g-modal'; m.id = 'gLead';
    m.innerHTML = '<form class="g-modal-caixa" novalidate role="dialog" aria-modal="true" aria-labelledby="gLeadTit">'
      + '<button type="button" class="g-fecha" aria-label="Fechar">×</button>'
      + '<p class="etq">Sua escala está pronta</p><h2 id="gLeadTit">Para onde mandamos a sua escala?</h2>'
      + '<p class="g-modal-sub">Preencha e veja o resultado na hora. Uma cópia vai para o seu e-mail.</p>'
      + '<label for="gNome">Seu nome</label><input id="gNome" autocomplete="name" maxlength="80" required>'
      + '<label for="gWhats">WhatsApp com DDD</label><input id="gWhats" type="tel" inputmode="tel" autocomplete="tel" placeholder="(71) 99999-9999" required>'
      + '<label for="gMail">E-mail</label><input id="gMail" type="email" inputmode="email" autocomplete="email" required>'
      + '<label class="ck"><input type="checkbox" id="gOk"> Autorizo a Sua Escala 5x2 a me mandar esta escala e falar comigo por WhatsApp e e-mail. Posso cancelar quando quiser.</label>'
      + '<button class="btn btn-gerar" type="submit">Ver minha escala</button><p class="g-erro" id="gLeadErro" role="alert"></p>'
      + '<p class="mini">Seus dados ficam só com a Sua Escala 5x2. <a href="' + esc(form.dataset.app) + '/privacidade" target="_blank" rel="noopener">Política de privacidade</a>.</p></form>';
    document.body.appendChild(m); document.body.classList.add('g-travado');
    var f = m.querySelector('form'), w = m.querySelector('#gWhats'), sv = salvos();
    if (sv.nome) m.querySelector('#gNome').value = sv.nome;
    if (sv.whatsapp) w.value = fone(sv.whatsapp);
    if (sv.email) m.querySelector('#gMail').value = sv.email;
    var fecha = function () { m.remove(); document.body.classList.remove('g-travado'); };
    m.querySelector('.g-fecha').onclick = fecha;
    m.addEventListener('click', function (e) { if (e.target === m) fecha(); });
    document.addEventListener('keydown', function esc1(e) { if (e.key === 'Escape') { fecha(); document.removeEventListener('keydown', esc1); } });
    w.addEventListener('input', function () { w.value = fone(w.value); });
    setTimeout(function () { m.classList.add('on'); m.querySelector('#gNome').focus(); }, 20);
    rastrear('AbriuCadastroTeste');
    f.onsubmit = function (e) { e.preventDefault(); enviaLead(r, f, fecha); };
  }
  function enviaLead(r, f, fecha) {
    var nome = f.querySelector('#gNome').value.trim(), zap = f.querySelector('#gWhats').value.replace(/\D/g, ''), mail = f.querySelector('#gMail').value.trim(), erro = f.querySelector('#gLeadErro');
    if (nome.length < 2) { erro.textContent = 'Informe o seu nome.'; return; }
    if (zap.length < 10) { erro.textContent = 'Informe o WhatsApp com DDD.'; return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) { erro.textContent = 'Confira o e-mail.'; return; }
    if (!f.querySelector('#gOk').checked) { erro.textContent = 'Marque a caixa autorizando o contato.'; return; }
    erro.textContent = '';
    var g = window.origemBlog || {}, utm = {};
    Object.keys(g).forEach(function (k) { if (k.indexOf('utm_') === 0) utm[k] = g[k]; });
    var b = f.querySelector('button[type=submit]'); b.disabled = true; b.textContent = 'Abrindo a sua escala…';
    fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
      body: JSON.stringify({ origem: 'blog-gerador', nome: nome, whatsapp: zap, email: mail, consentimento: true, novidades: true, setor: r.setor, ref: g.ind || '', utm: utm,
        escala: { inicio: r.inicio, linhas: r.linhas.map(function (l) { return { nome: l.nome, dias: l.dias.join('') }; }) } }) })
      .then(function (x) { return x.json().then(function (j) { if (!x.ok) { var er = new Error(j.erro || 'Não deu certo. Tente de novo.'); er.limite = !!j.limite; throw er; } }); })
      .then(function () {
        marcaVez();
        try { localStorage.setItem('se_teste_dados', JSON.stringify({ nome: nome, whatsapp: zap, email: mail })); } catch (e) {}
        rastrear('Lead', { origem: 'blog-gerador' }); fecha(); gerando(r);
      })
      .catch(function (err) { if (err.limite) { marcaVez(MAX_TESTES); fecha(); return abreLimite(); } erro.textContent = err.message; b.disabled = false; b.textContent = 'Ver minha escala'; });
  }



  aplicaSetor($('#gSetor').value);
})(typeof window !== 'undefined' ? window : this);
