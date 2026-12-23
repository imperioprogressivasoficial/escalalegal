// "Estamos atualizando": a Escalinha trabalhando no computador enquanto o servidor reinicia com a versão nova.
// No app: Atualizando.talvez() confere /api/health; se o servidor não responde, cobre a tela e volta sozinho quando ele volta.
// No service worker (importScripts): Atualizando.pagina() devolve uma página inteira, usada quando o servidor cai durante a atualização.
(function (raiz) {
  var AZUL = '#1351b4', ESC = '#071d41', VERDE = '#168821', AMAR = '#ffcd07';
  function desenho() {
    return '<svg class="at-ze" viewBox="0 0 300 270" role="img" aria-label="A Escalinha trabalhando no computador">'
      // engrenagem girando
      + '<g class="at-eng" style="transform-origin:258px 44px"><circle cx="258" cy="44" r="13" fill="none" stroke="' + AZUL + '" stroke-width="7" stroke-dasharray="6 4.2"/><circle cx="258" cy="44" r="6" fill="#fff" stroke="' + AZUL + '" stroke-width="4"/></g>'
      // dias da escala subindo do computador
      + '<rect class="at-q at-q1" x="70" y="150" width="16" height="13" rx="3" fill="' + VERDE + '"/>'
      + '<rect class="at-q at-q2" x="214" y="150" width="16" height="13" rx="3" fill="' + AMAR + '"/>'
      + '<rect class="at-q at-q3" x="142" y="150" width="16" height="13" rx="3" fill="' + AZUL + '"/>'
      // corpo calendário
      + '<rect x="74" y="34" width="152" height="170" rx="24" fill="#fff" stroke="' + ESC + '" stroke-width="6"/>'
      + '<path d="M74 58a24 24 0 0 1 24-24h104a24 24 0 0 1 24 24v18H74z" fill="' + AZUL + '" stroke="' + ESC + '" stroke-width="6" stroke-linejoin="round"/>'
      + '<rect x="110" y="18" width="12" height="32" rx="6" fill="' + ESC + '"/><rect x="178" y="18" width="12" height="32" rx="6" fill="' + ESC + '"/>'
      + '<text x="150" y="66" text-anchor="middle" font-family="Archivo,Arial,sans-serif" font-weight="800" font-size="17" fill="#fff" letter-spacing="1">5x2</text>'
      // olhos olhando para a tela (piscam)
      + '<g class="at-olhos"><ellipse cx="126" cy="110" rx="8" ry="10" fill="' + ESC + '"/><ellipse cx="174" cy="110" rx="8" ry="10" fill="' + ESC + '"/>'
      + '<circle cx="128" cy="114" r="2.6" fill="#fff"/><circle cx="176" cy="114" r="2.6" fill="#fff"/></g>'
      + '<rect x="98" y="122" width="20" height="12" rx="5" fill="' + AMAR + '"/><rect x="182" y="122" width="20" height="12" rx="5" fill="' + AMAR + '"/>'
      + '<path d="M138 132 Q150 141 162 132" fill="none" stroke="' + ESC + '" stroke-width="5" stroke-linecap="round"/>'
      // mesa
      + '<rect x="18" y="238" width="264" height="10" rx="5" fill="' + ESC + '"/>'
      // computador visto de trás (tampa) e a base
      + '<rect x="72" y="160" width="156" height="80" rx="10" fill="#24344f" stroke="' + ESC + '" stroke-width="5"/>'
      + '<rect x="60" y="234" width="180" height="8" rx="4" fill="#3a4a66"/>'
      + '<circle cx="150" cy="200" r="11" fill="none" stroke="#7f95bd" stroke-width="3"/><path d="M146 200h8M150 196v8" stroke="#7f95bd" stroke-width="3" stroke-linecap="round"/>'
      + '<rect class="at-luz" x="76" y="164" width="148" height="4" rx="2" fill="#9cc2ff" opacity=".5"/>'
      // braços digitando (alternados)
      + '<g class="at-bd"><path d="M78 140 C58 148 56 158 70 164" fill="none" stroke="' + ESC + '" stroke-width="12" stroke-linecap="round"/><circle cx="86" cy="163" r="10" fill="#fff" stroke="' + ESC + '" stroke-width="5"/></g>'
      + '<g class="at-be"><path d="M222 140 C242 148 244 158 230 164" fill="none" stroke="' + ESC + '" stroke-width="12" stroke-linecap="round"/><circle cx="214" cy="163" r="10" fill="#fff" stroke="' + ESC + '" stroke-width="5"/></g>'
      + '</svg>';
  }
  var CSS = '.at-tela{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:24px;background:#f4f7fc;color:#0c1b33;font-family:"Public Sans",system-ui,sans-serif;text-align:center}'
    + '.at-cx{max-width:420px}.at-ze{width:min(240px,62vw);height:auto;display:block;margin:0 auto 10px}'
    + '.at-tela h1{font:800 1.5rem/1.2 Archivo,system-ui,sans-serif;margin:0 0 8px;color:#071d41}'
    + '.at-tela p{margin:0 0 6px;color:#3d4a5c;font-size:1rem;line-height:1.5}'
    + '.at-barra{height:6px;border-radius:6px;background:#dbe5f5;overflow:hidden;margin:18px auto 0;max-width:260px}'
    + '.at-barra i{display:block;height:100%;width:40%;border-radius:6px;background:' + AZUL + ';animation:at-corre 1.4s ease-in-out infinite}'
    + '.at-bd{animation:at-tecla .36s ease-in-out infinite alternate;transform-box:fill-box}.at-be{animation:at-tecla .36s ease-in-out .18s infinite alternate;transform-box:fill-box}'
    + '.at-eng{animation:at-gira 2.4s linear infinite}.at-olhos{animation:at-pisca 4s infinite;transform-origin:150px 110px}'
    + '.at-q{opacity:0;animation:at-sobe 2.4s ease-out infinite;transform-box:fill-box}.at-q2{animation-delay:.8s}.at-q3{animation-delay:1.6s}'
    + '.at-luz{animation:at-luz 1.2s ease-in-out infinite alternate}'
    + '@keyframes at-tecla{to{transform:translateY(5px)}}@keyframes at-gira{to{transform:rotate(360deg)}}'
    + '@keyframes at-pisca{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}'
    + '@keyframes at-sobe{0%{opacity:0;transform:translateY(0)}20%{opacity:1}100%{opacity:0;transform:translateY(-120px)}}'
    + '@keyframes at-luz{to{opacity:.15}}@keyframes at-corre{0%{transform:translateX(-100%)}100%{transform:translateX(250%)}}'
    + '@media(prefers-reduced-motion:reduce){.at-tela *{animation:none!important}.at-q{opacity:0}}';
  var TITULO = 'Estamos atualizando o sistema';
  var TEXTO = '<p>Leva poucos minutos. Tudo o que você salvou continua guardado.</p><p>Esta tela volta sozinha quando terminar.</p>';
  function miolo() { return '<div class="at-cx">' + desenho() + '<h1>' + TITULO + '</h1>' + TEXTO + '<div class="at-barra" aria-hidden="true"><i></i></div></div>'; }
  // espera o servidor voltar e recarrega a página (para pegar a versão nova)
  var ESPERA = "(function(){var t=0;function v(){fetch('/api/health',{cache:'no-store'}).then(function(r){if(r.ok)location.reload();else s()}).catch(s)}function s(){t++;setTimeout(v,Math.min(3000+t*500,8000))}setTimeout(v,3000)})();";

  var A = {
    desenho: desenho,
    // página inteira (service worker)
    pagina: function () {
      return '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">'
        + '<title>Atualizando · Sua Escala 5x2</title><style>body{margin:0}' + CSS + '</style><body><div class="at-tela" role="status">' + miolo() + '</div><script>' + ESPERA + '</script></body></html>';
    },
    // no app: confere se o servidor caiu (e não a internet do aparelho) antes de cobrir a tela
    talvez: function () {
      if (typeof document === 'undefined' || A._ativo || A._conferindo) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      A._conferindo = true;
      fetch('/api/health', { cache: 'no-store' }).then(function (r) { A._conferindo = false; if (!r.ok) A.mostra(); })
        .catch(function () { A._conferindo = false; if (navigator.onLine !== false) A.mostra(); });
    },
    mostra: function () {
      if (A._ativo) return; A._ativo = true;
      var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
      var d = document.createElement('div'); d.className = 'at-tela'; d.setAttribute('role', 'status'); d.setAttribute('aria-live', 'polite');
      d.innerHTML = miolo(); document.body.appendChild(d);
      var t = 0;
      (function v() {
        setTimeout(function () {
          fetch('/api/health', { cache: 'no-store' }).then(function (r) { if (r.ok) location.reload(); else { t++; v(); } }).catch(function () { t++; v(); });
        }, Math.min(3000 + t * 500, 8000));
      })();
    }
  };
  raiz.Atualizando = A;
})(typeof self !== 'undefined' ? self : this);
