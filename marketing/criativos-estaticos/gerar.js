const { chromium } = require('playwright'); const fs = require('fs'); const D = __dirname;
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,500..900&family=Public+Sans:wght@400;500;600;700;800&family=Caveat:wght@500;700&display=swap');
*{box-sizing:border-box;margin:0;padding:0}
body.claro,body.amarelo{color:#071d41}
body{width:1080px;height:1920px;overflow:hidden;font-family:'Public Sans',sans-serif;color:#fff;background:#061533;position:relative}
.bg{position:absolute;inset:0}
.marinho{background:radial-gradient(120% 70% at 80% 0%,#12397f 0%,#071d41 45%,#061533 100%)}
.azul{background:linear-gradient(170deg,#1351b4 0%,#0c3c8c 55%,#071d41 100%)}
.claro{background:#f3f5f9;color:#071d41}
.amarelo{background:#ffcd07;color:#071d41}
.logo{position:absolute;top:268px;left:80px;height:62px}
.logo.c{left:50%;transform:translateX(-50%)}
h1{font-family:'Archivo',sans-serif;font-stretch:78%;font-weight:900;line-height:.98;letter-spacing:-.01em;position:absolute;left:80px;right:80px}
h1 mark{background:#ffcd07;color:#071d41;padding:0 18px 4px;border-radius:14px;box-decoration-break:clone;-webkit-box-decoration-break:clone}
h1 em{font-style:normal;color:#ffcd07}
.claro h1 em,.amarelo h1 em{color:#1351b4}
.amarelo h1 mark{background:#071d41;color:#fff}
.sub{position:absolute;left:80px;right:80px;font-size:44px;line-height:1.28;font-weight:500;color:#dbe6fb}
.claro .sub,.amarelo .sub{color:#23375c}
.sub b{font-weight:800;color:#fff}.claro .sub b,.amarelo .sub b{color:#071d41}
.cta{position:absolute;left:50%;transform:translateX(-50%);bottom:372px;white-space:nowrap;font-family:'Archivo',sans-serif;font-stretch:88%;font-weight:800;font-size:50px;padding:30px 66px;border-radius:999px;background:#168821;color:#fff;box-shadow:0 18px 40px rgba(0,0,0,.35)}
.cta.am{background:#ffcd07;color:#071d41}.cta.az{background:#1351b4}.cta.mar{background:#071d41;color:#fff}
.dev{position:absolute;filter:drop-shadow(0 50px 60px rgba(0,0,0,.5))}
.claro .dev{filter:drop-shadow(0 40px 50px rgba(7,29,65,.3))}
.tag{position:absolute;left:80px;font-family:'Archivo';font-stretch:90%;font-weight:800;font-size:30px;letter-spacing:.14em;text-transform:uppercase;color:#ffcd07}
.claro .tag{color:#1351b4}
`;
const P = {};
// N1-a: 6x1 acabou (tipografia)
P['n1-a'] = `<div class="bg marinho"></div><img class="logo" src="logo-escuro-completo.webp">
<div style="position:absolute;left:80px;top:430px;font-family:Archivo;font-stretch:70%;font-weight:900;font-size:430px;line-height:.85;color:rgba(255,255,255,.22)"><span style="position:relative">6x1<i style="position:absolute;left:-20px;right:-20px;top:52%;height:26px;background:#ffcd07;border-radius:13px;transform:rotate(-7deg)"></i></span></div>
<div style="position:absolute;left:80px;top:790px;font-family:Archivo;font-stretch:70%;font-weight:900;font-size:430px;line-height:.85;color:#ffcd07">5x2</div>
<h1 style="top:1170px;font-size:100px;white-space:nowrap">A escala 6x1 <mark>acabou.</mark></h1>
<div class="sub" style="top:1300px">A partir de <b>16/12/2026</b>, cada colaborador tem 2 folgas por semana.</div>
<div class="cta am">Veja o que muda</div>`;
// N1-b: a loja abre igual, a escala muda
P['n1-b'] = `<div class="bg claro"></div><img class="logo" src="logo-claro-completo.webp">
<h1 style="top:390px;font-size:112px">A loja abre igual.<br>A escala <mark>muda toda.</mark></h1>
<div class="sub" style="top:740px">Nova regra a partir de <b>16/12/2026</b>: 2 folgas por semana para cada colaborador.</div>
<img class="dev" src="dev/i-e-semana.png" style="width:800px;left:140px;top:950px">
<div class="cta az">Saiba mais</div>`;
// N2-a: caderno
const linhas = [['Ana','T','T','F','T','T','T','F'],['Marcos','F','T','T','T','?','T','T'],['Juliana','T','F','T','T','T','?','?'],['Diego','T','T','T','F','F','T','T'],['Luana','T','T','?','T','T','F','T']];
const caderno = `<div style="position:absolute;left:70px;right:70px;top:790px;height:640px;background:#fffdf3;border-radius:10px;transform:rotate(-2.5deg);box-shadow:0 40px 70px rgba(0,0,0,.45);background-image:repeating-linear-gradient(#fffdf3 0 74px,#b9cdea 74px 76px);padding:22px 40px 0 110px;font-family:Caveat;color:#1b2f5e;font-size:62px;line-height:76px">
<i style="position:absolute;left:84px;top:0;bottom:0;width:3px;background:#e8a0a0"></i>
<div style="display:grid;grid-template-columns:230px repeat(7,1fr);font-weight:700"><span>escala</span><span>S</span><span>T</span><span>Q</span><span>Q</span><span>S</span><span>S</span><span>D</span></div>
${linhas.map((l,i)=>`<div style="display:grid;grid-template-columns:230px repeat(7,1fr)">${l.map((c,k)=>`<span style="${c==='?'?'color:#c0261c;font-weight:700':''}${(i===2&&k===2)||(i===3&&k===5)?';text-decoration:line-through;text-decoration-color:#c0261c':''}">${c}</span>`).join('')}</div>`).join('')}
<div style="color:#c0261c;font-weight:700;margin-top:0;transform:rotate(-2deg)">sábado: quem cobre???</div></div>`;
P['n2-a'] = `<div class="bg marinho"></div><img class="logo" src="logo-escuro-completo.webp">
<h1 style="top:390px;font-size:108px">Duas folgas para cada um. E o <mark>sábado?</mark></h1>
${caderno}<div class="cta">Tem jeito mais fácil</div>`;
// N2-b: conversa
const bal = (t,h,l)=>`<div style="background:#fff;color:#111b21;border-radius:0 26px 26px 26px;padding:24px 30px 18px;font-size:46px;line-height:1.25;max-width:900px;white-space:nowrap;margin:0 0 26px ${l||0}px;box-shadow:0 2px 4px rgba(0,0,0,.12);width:fit-content"><b style="display:block;font-size:32px;color:${h[1]};margin-bottom:4px">${h[0]}</b>${t}<span style="float:right;font-size:26px;color:#667781;margin:14px 0 0 24px">${h[2]}</span></div>`;
P['n2-b'] = `<div class="bg" style="background:#efe7dd"></div><div class="bg" style="height:700px;background:#071d41"></div><img class="logo" src="logo-escuro-completo.webp">
<h1 style="top:380px;font-size:108px">Todo mundo perguntando da <mark>folga?</mark></h1>
<div style="position:absolute;left:70px;top:780px;right:70px">
${bal('Chefe, sábado é minha folga, né?',['Juliana','#1f7aec','20:14'])}
${bal('Quem trabalha domingo agora?',['Marcos','#c4532d','20:16'])}
${bal('Eu folgo que dia essa semana?',['Luana','#a83280','20:21'])}
${bal('A escala nova já saiu?',['Diego','#168821','20:30'])}
</div>
<div class="cta">Responda com 1 link</div>`;
// N3-a: redistribuir
P['n3-a'] = `<div class="bg azul"></div><img class="logo" src="logo-escuro-completo.webp">
<h1 style="top:390px;font-size:104px">Não precisa contratar. É só <mark>redistribuir</mark> as folgas.</h1>
<img class="dev" src="dev/i-e-dia.png" style="width:780px;left:150px;top:900px">
<div class="cta am">Veja como fica</div>`;
// N3-b: caderno x 2 minutos
P['n3-b'] = `<div class="bg claro"></div><img class="logo" src="logo-claro-completo.webp">
<h1 style="top:390px;font-size:112px">Escala no caderno ou em <mark>2 minutos?</mark></h1>
<div class="sub" style="top:650px">Você diz os dias que abre e quantas pessoas tem. A conta das folgas sai pronta.</div>
<div style="position:absolute;left:60px;top:900px;width:1500px;height:800px;border-radius:28px;overflow:hidden;box-shadow:0 40px 70px rgba(7,29,65,.35);border:10px solid #0b1220;transform:rotate(-2deg)"><img src="dev/raw-d-semana.png" style="width:1900px;margin:-385px 0 0 -350px"></div>
<div class="cta">Monte a sua agora</div>`;
// N4-a: responda umas perguntas
P['n4-a'] = `<div class="bg marinho"></div><img class="logo" src="logo-escuro-completo.webp">
<h1 style="top:390px;font-size:106px">Responda umas perguntas. A escala <mark>sai pronta.</mark></h1>
<img class="dev" src="dev/i-q-funcoes.png" style="width:620px;left:40px;top:860px;transform:rotate(-5deg)">
<img class="dev" src="dev/i-e-semana.png" style="width:620px;left:440px;top:960px;transform:rotate(4deg)">
<div class="cta am">Monte a sua agora</div>`;
// N4-b: produto no computador + saídas
P['n4-b'] = `<div class="bg claro"></div><img class="logo" src="logo-claro-completo.webp">
<h1 style="top:390px;font-size:104px">A escala 5x2 da sua empresa, <mark>dentro da lei.</mark></h1>
<div class="sub" style="top:740px">Pronta para mandar no WhatsApp, em PDF ou Excel. A partir de <b>R$ 8,16 por mês</b>.</div>
<img class="dev" src="dev/m-d-semana.png" style="width:1500px;left:40px;top:930px">
<img class="dev" src="dev/i-e-publicar.png" style="width:330px;left:60px;top:1010px">
<div class="cta az">Conheça a Sua Escala 5x2</div>`;
// N5-a: preço
P['n5-a'] = `<div class="bg amarelo"></div><img class="logo" src="logo-claro-completo.webp">
<div class="tag" style="top:400px;color:#071d41">Plano anual</div>
<div style="position:absolute;left:80px;top:440px;font-family:Archivo;font-stretch:72%;font-weight:900;color:#071d41;line-height:1"><span style="font-size:90px;vertical-align:top;position:relative;top:50px">R$</span><span style="font-size:340px">97</span><span style="font-size:130px;vertical-align:top;position:relative;top:44px">,90</span></div>
<h1 style="top:800px;font-size:96px">por ano. Dá<br><mark>R$ 8,16 por mês.</mark></h1>
<div class="sub" style="top:1030px;right:300px">Ou <b>R$ 19,90</b> no plano mensal. Cancele quando quiser.</div>
<img class="dev" src="dev/i-e-semana.png" style="width:600px;left:470px;top:1230px;transform:rotate(5deg);filter:drop-shadow(0 40px 50px rgba(7,29,65,.4))">
<div class="cta mar" style="left:80px;transform:none">Monte a sua agora</div>`;
// N5-b: prazo
P['n5-b'] = `<div class="bg marinho"></div><img class="logo" src="logo-escuro-completo.webp">
<div style="position:absolute;left:80px;top:400px;width:330px;border-radius:36px;overflow:hidden;background:#fff;text-align:center;font-family:Archivo;font-stretch:76%;font-weight:900;box-shadow:0 30px 50px rgba(0,0,0,.4);transform:rotate(-4deg)"><div style="background:#c0261c;color:#fff;font-size:56px;padding:14px 0;letter-spacing:.08em">DEZ</div><div style="color:#071d41;font-size:230px;line-height:1.05;padding-bottom:10px">16</div></div>
<h1 style="top:800px;font-size:118px">A 5x2 começa dia 16. Sua escala <mark>está pronta?</mark></h1>
<div class="sub" style="top:1220px">Monte hoje, em 2 minutos.<br><b>R$ 97,90 por ano</b> ou <b>R$ 19,90 por mês</b>.</div>
<div class="cta am">Monte a sua agora</div>`;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const so = process.argv.slice(2);
  for (const [n, corpo] of Object.entries(P)) { if (so.length && !so.includes(n)) continue;
    fs.writeFileSync(`${D}/${n}.html`, `<!doctype html><meta charset="utf-8"><style>${CSS}</style><body class="${/bg (claro|amarelo)/.test(corpo)?RegExp.$1:''}">${corpo}</body>`);
    await p.goto('file://' + D + '/' + n + '.html', { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
    await p.screenshot({ path: `${D}/out/${n}.png` }); console.log(n); }
  await b.close();
})();
