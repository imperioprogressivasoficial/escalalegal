// Gera os posts do Instagram (1080x1350) a partir de conteudo.js.
// Uso: node gerar.js   (precisa do playwright; fontes do Google Fonts)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const C = require('./conteudo');

const AQUI = __dirname, MKT = path.join(AQUI, '..'), OUT = path.join(AQUI, 'posts');
const IMGAPP = path.join(MKT, '../app/public/img/');
const abs = p => 'file://' + (p.startsWith('_prints/') ? path.join(AQUI, p) : path.join(MKT, p));
const ICONE = 'file://' + IMGAPP + 'icone-512.png';
const LOGO_B = 'file://' + IMGAPP + 'logo-escuro-completo.webp'; // texto branco
const LOGO_A = 'file://' + IMGAPP + 'logo-claro-completo.webp'; // texto azul
const ZE = 'file://' + IMGAPP + 'mascote.svg';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

const TEMAS = {
  claro: { bg: '#ffffff', fg: '#0c1b33', sub: '#4a5a73', logo: LOGO_A },
  azul: { bg: '#1351b4', fg: '#ffffff', sub: '#cfe0fb', logo: LOGO_B },
  amarelo: { bg: '#ffcd07', fg: '#0c1b33', sub: '#5a4a00', logo: LOGO_A },
  escuro: { bg: '#0c1b33', fg: '#ffffff', sub: '#a9b8d0', logo: LOGO_B },
};
const base = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@700;800&family=Public+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>*{box-sizing:border-box;margin:0}body{width:1080px;height:1350px;overflow:hidden;font-family:'Public Sans',sans-serif;position:relative}
h1,h2,.t{font-family:Archivo,sans-serif;font-weight:800;letter-spacing:-1px}
.pe{position:absolute;left:80px;right:80px;bottom:64px;display:flex;justify-content:space-between;align-items:center;font-size:26px;font-weight:600}
.pe img{height:40px}</style>`;
const rodape = (t, extra = 'suaescala5x2.com') => `<div class="pe" style="color:${t.sub}"><img src="${t.logo}" alt=""><span>${extra}</span></div>`;
const tam = s => s.length < 60 ? 80 : s.length < 100 ? 68 : s.length < 140 ? 58 : 50;

const tpl = {
  texto(txt, tema) {
    const t = TEMAS[tema];
    return `${base}<style>body{background:${t.bg};color:${t.fg}}
.cab{position:absolute;left:80px;top:96px;display:flex;align-items:center;gap:22px}
.cab img{width:92px;height:92px;border-radius:50%}.cab b{display:block;font-size:34px}.cab span{font-size:28px;color:${t.sub}}
.t{position:absolute;left:80px;right:80px;top:300px;bottom:200px;display:flex;align-items:center;font-size:${tam(txt)}px;line-height:1.14}</style>
<div class="cab"><img src="${ICONE}" alt=""><div><b>Sua Escala 5x2</b><span>suaescala5x2.com</span></div></div>
<p class="t">${esc(txt)}</p>${rodape(t, '')}`;
  },
  dica(grande, sub, txt, tema) {
    const t = TEMAS[tema];
    const g = grande.length <= 7 ? 190 : grande.length <= 11 ? 140 : 110;
    return `${base}<style>body{background:${t.bg};color:${t.fg}}
.w{position:absolute;left:80px;right:80px;top:80px;bottom:200px;display:flex;flex-direction:column;justify-content:center}
.g{font-size:${g}px;line-height:.95;color:${tema === 'azul' || tema === 'escuro' ? '#ffcd07' : '#1351b4'}}
.s{font-size:54px;margin-top:22px;font-family:Archivo;font-weight:700}
.x{font-size:40px;line-height:1.4;margin-top:70px;color:${t.sub};max-width:880px;border-top:6px solid #168821;padding-top:40px}</style>
<div class="w"><h1 class="g">${esc(grande)}</h1><p class="s">${esc(sub)}</p><p class="x">${esc(txt)}</p></div>${rodape(t)}`;
  },
  segmento(foto, titulo, txt) {
    const t = TEMAS.claro;
    return `${base}<style>body{background:#fff;color:#0c1b33}
.f{position:absolute;left:0;top:0;width:1080px;height:760px;object-fit:cover;object-position:center 30%}
.w{position:absolute;left:80px;right:80px;top:820px}
h2{font-size:76px;line-height:1}.x{font-size:38px;line-height:1.4;margin-top:28px;color:#33445e}</style>
<img class="f" src="${abs(foto)}" alt=""><div class="w"><h2>${esc(titulo)}</h2><p class="x">${esc(txt)}</p></div>${rodape(t)}`;
  },
  app(img, titulo, txt, tipo) {
    const t = TEMAS.claro;
    const tela = tipo === 'cel'
      ? `<div class="cel"><img src="${abs(img)}" alt=""></div>`
      : `<img class="${tipo === 'largo' ? 'mac' : 'ip'}" src="${abs(img)}" alt="">`;
    return `${base}<style>body{background:#eaf1fc;color:#0c1b33}
.w{position:absolute;left:80px;right:80px;top:96px}h2{font-size:66px;line-height:1.04}.x{font-size:36px;line-height:1.35;margin-top:20px;color:#33445e}
.ip{position:absolute;left:50%;transform:translateX(-50%);top:430px;height:1000px}
.mac{position:absolute;left:60px;right:60px;width:960px;top:470px}
.cel{position:absolute;left:50%;transform:translateX(-50%);top:430px;width:470px;height:1000px;border:16px solid #0c1b33;border-bottom:0;border-radius:64px 64px 0 0;overflow:hidden;background:#fff;box-shadow:0 30px 80px rgba(19,81,180,.25)}
.cel img{width:100%;display:block}
.pe{background:#eaf1fc;padding-top:14px}</style>
<div class="w"><h2>${esc(titulo)}</h2><p class="x">${esc(txt)}</p></div>${tela}`;
  },
  pergunta(q, a) {
    return `${base}<style>body{background:#f3f5f9;color:#0c1b33}
.top{position:absolute;left:80px;top:96px;font-size:30px;font-weight:700;color:#4a5a73}
.q{position:absolute;left:80px;right:200px;top:190px;background:#fff;border-radius:40px 40px 40px 8px;padding:44px 48px;font-family:Archivo;font-weight:800;font-size:58px;line-height:1.1;box-shadow:0 10px 30px rgba(12,27,51,.08)}
.a{position:absolute;left:200px;right:80px;top:560px;background:#1351b4;color:#fff;border-radius:40px 40px 8px 40px;padding:44px 48px;font-size:38px;line-height:1.42}
.ze{position:absolute;left:62px;top:${'{ZE}'}px;width:120px}</style>
<p class="top">Pergunta que chegou para a gente</p><p class="q">${esc(q)}</p><p class="a" id="a">${esc(a)}</p>
<img class="ze" id="ze" src="${ZE}" alt="">${rodape(TEMAS.claro)}
<script>const a=document.getElementById('a'),q=document.querySelector('.q');a.style.top=(q.offsetTop+q.offsetHeight+60)+'px';document.getElementById('ze').style.top=(a.offsetTop+a.offsetHeight-120)+'px'</script>`;
  },
  imagem(arq) { return `${base}<style>body{background:#fff}img{width:1080px;height:1350px;object-fit:cover}</style><img src="${abs(arq)}" alt="">`; },
  capa(titulo, foto, total) {
    const t = foto ? TEMAS.escuro : TEMAS.azul;
    return `${base}<style>body{background:${t.bg};color:#fff}
.f{position:absolute;inset:0;width:1080px;height:1350px;object-fit:cover}
.s{position:absolute;inset:0;background:linear-gradient(180deg,rgba(12,27,51,.05) 25%,rgba(12,27,51,.92) 72%)}
h1{position:absolute;left:80px;right:80px;bottom:230px;font-size:${titulo.length > 34 ? 92 : 108}px;line-height:1}
.ar{position:absolute;left:80px;bottom:150px;font-size:32px;font-weight:700;color:#ffcd07}
.pe{color:#cfe0fb}</style>
${foto ? `<img class="f" src="${abs(foto)}" alt=""><div class="s"></div>` : ''}<h1>${esc(titulo)}</h1><p class="ar">Arraste para o lado · ${total} cartões</p>${rodape(TEMAS.azul)}`;
  },
  slide(i, total, titulo, txt) {
    const t = TEMAS.claro;
    return `${base}<style>body{background:#fff;color:#0c1b33}
.n{position:absolute;right:80px;top:96px;font-size:30px;font-weight:700;color:#1351b4;background:#eaf1fc;border-radius:30px;padding:10px 24px}
.w{position:absolute;left:80px;right:80px;top:160px;bottom:200px;display:flex;flex-direction:column;justify-content:center}
h2{font-size:${titulo.length > 22 ? 74 : 92}px;line-height:1.02;color:#1351b4}.x{font-size:44px;line-height:1.4;margin-top:40px;color:#0c1b33;border-left:8px solid #ffcd07;padding-left:34px}</style>
<p class="n">${i}/${total}</p><div class="w"><h2>${esc(titulo)}</h2><p class="x">${esc(txt)}</p></div>${rodape(t)}`;
  },
  fim(contador) {
    const t = TEMAS.azul;
    return `${base}<style>body{background:#1351b4;color:#fff}
.w{position:absolute;left:80px;right:80px;top:300px}h2{font-size:92px;line-height:1}
.x{font-size:42px;line-height:1.4;margin-top:40px;color:#cfe0fb}.b{display:inline-block;margin-top:60px;background:#168821;color:#fff;font-family:Archivo;font-weight:800;font-size:44px;padding:30px 48px;border-radius:20px}
.ze{position:absolute;right:70px;bottom:150px;width:230px}</style>
<div class="w">${contador
      ? `<h2>Crie sua conta de contador</h2><p class="x">É grátis. Seus clientes liberam o acesso e aparecem no seu painel.</p><p class="b">suaescala5x2.com/app?contador</p>`
      : `<h2>Sua escala 5x2 pronta em minutos</h2><p class="x">Dentro da lei, com as 2 folgas de cada um e o domingo no rodízio. R$ 19,90 por 1 mês, sem assinatura.</p><p class="b">suaescala5x2.com</p>`}
</div><img class="ze" src="${ZE}" alt="">${rodape(t, '')}`;
  },
};

// ---- monta a lista de posts com legenda ----
const CTA = '\n\nMonte a sua escala 5x2 em suaescala5x2.com (link na bio).';
const CTA_CONT = '\n\nCrie sua conta de contador grátis em suaescala5x2.com/app?contador';
const temas = ['claro', 'azul', 'amarelo', 'escuro'];
const grupos = {
  texto: C.textos.map(([t], i) => ({ tipo: 'texto', html: tpl.texto(t, temas[i % 4]), leg: t + CTA })),
  dica: C.dicas.map(([g, s, x], i) => ({ tipo: 'lei', html: tpl.dica(g, s, x, i % 2 ? 'escuro' : 'azul'), leg: `${g} ${s}. ${x}` + CTA })),
  seg: C.segmentos.map(([f, t, x]) => ({ tipo: 'negocio', html: tpl.segmento(f, t, x), leg: `${t}: ${x}` + CTA })),
  app: C.app.map(([f, t, x, k]) => ({ tipo: 'app', html: tpl.app(f, t, x, k), leg: `${t} ${x}` + CTA })),
  perg: C.perguntas.map(([q, a]) => ({ tipo: 'pergunta', html: tpl.pergunta(q, a), leg: `${q}\n\n${a}\n\nTem outra dúvida? Manda nos comentários.` + CTA })),
  cont: C.contador.map(c => c[0] === 'texto' ? { tipo: 'contador', html: tpl.texto(c[1], 'escuro'), leg: c[1] + CTA_CONT }
    : c[0] === 'imagem' ? { tipo: 'contador', html: tpl.imagem(c[1]), leg: 'Contador, todos os seus clientes num painel só: quem fechou o mês, faltas, atestados e o fechamento pronto para baixar.' + CTA_CONT }
      : { tipo: 'contador', html: tpl.dica(c[1], c[2], c[3], 'azul'), leg: `${c[1]} ${c[2]}. ${c[3]}` + CTA_CONT }),
  car: C.carrosseis.map(([titulo, foto, slides, leg], k) => {
    const ehCont = /contador/i.test(titulo), total = slides.length + 2;
    return { tipo: 'carrossel', titulo, leg: leg + (ehCont ? CTA_CONT : CTA), paginas: [tpl.capa(titulo, foto, total), ...slides.map(([t, x], i) => tpl.slide(i + 2, total, t, x)), tpl.fim(ehCont)] };
  }),
};
// ordem de postagem: intercala os tipos
// espalha cada tipo ao longo do calendário, na proporção de quantos posts ele tem
const ordem = Object.values(grupos).flatMap((g, gi) => g.map((p, k) => ({ p, chave: (k + 0.5) / g.length + gi * 1e-4 })))
  .sort((a, b) => a.chave - b.chave).map(x => x.p);
// os existentes que já estão no repositório entram no fim, só como lista (ver LEIA.md)

const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

(async () => {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  const br = await chromium.launch();
  const pg = await br.newPage({ viewport: { width: 1080, height: 1350 } });
  const tmp = path.join(AQUI, '_tmp.html');
  const render = async (html, arq) => { fs.writeFileSync(tmp, html); await pg.goto('file://' + tmp, { waitUntil: 'networkidle' }); await pg.evaluate(() => document.fonts.ready); await pg.screenshot({ path: arq, type: 'jpeg', quality: 92 }); };
  const linhas = [['ordem', 'arquivo', 'tipo', 'legenda']];
  for (const [i, p] of ordem.entries()) {
    const n = String(i + 1).padStart(3, '0');
    if (p.paginas) {
      const dir = `${n}-carrossel-${slug(p.titulo)}`; fs.mkdirSync(path.join(OUT, dir));
      for (const [j, h] of p.paginas.entries()) await render(h, path.join(OUT, dir, `${j + 1}.jpg`));
      linhas.push([n, dir + '/', p.tipo, p.leg + '\n\n' + C.HASH]);
    } else {
      const arq = `${n}-${p.tipo}.jpg`; await render(p.html, path.join(OUT, arq));
      linhas.push([n, arq, p.tipo, p.leg + '\n\n' + C.HASH]);
    }
  }
  fs.unlinkSync(tmp);
  await br.close();
  const csv = linhas.map(l => l.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\n');
  fs.writeFileSync(path.join(OUT, 'legendas.csv'), '﻿' + csv);
  fs.writeFileSync(path.join(OUT, 'legendas.md'), '# Legendas dos posts\n\n' + linhas.slice(1).map(l => `## ${l[0]} · ${l[1]} (${l[2]})\n\n${l[3]}\n`).join('\n'));
  console.log(ordem.length, 'posts');
})();
