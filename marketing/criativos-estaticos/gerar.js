// Criativos estáticos v2: cada peça segue uma referência (caixinha, POV, tela do computador, cartão escuro, preço gigante, título em caixas).
// Regra de organização: nada fica por cima de nada. Aparelho mora dentro de .palco (corta sozinho) e o botão tem faixa própria.
const { chromium } = require('playwright'); const fs = require('fs'); const D = __dirname;
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,500..900&family=Public+Sans:wght@400;500;600;700;800&family=Lora:ital,wght@0,500;0,600;1,500&family=Inter:wght@400;500;600;700&display=swap');
*{box-sizing:border-box;margin:0;padding:0}
body{width:1080px;height:1920px;overflow:hidden;font-family:'Public Sans',sans-serif;color:#fff;background:#061533;position:relative}
.bg{position:absolute;inset:0}
.marinho{background:radial-gradient(120% 70% at 80% 0%,#12397f 0%,#071d41 45%,#061533 100%)}
.col{position:absolute;left:80px;right:80px;top:270px;bottom:370px;display:flex;flex-direction:column}
.logo{height:60px;align-self:flex-start;flex:none}
.logo.c{align-self:center}
h1{font-family:'Archivo',sans-serif;font-stretch:78%;font-weight:900;line-height:1;letter-spacing:-.01em;flex:none}
h1 mark{background:#ffcd07;color:#071d41;padding:0 16px 4px;border-radius:14px;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.sub{font-size:44px;line-height:1.3;font-weight:500;color:#dbe6fb;flex:none}
.sub b{font-weight:800;color:#fff}
.esc{color:#071d41}.esc .sub{color:#23375c}.esc .sub b{color:#071d41}
.cta{flex:none;align-self:center;white-space:nowrap;font-family:'Archivo',sans-serif;font-stretch:88%;font-weight:800;font-size:50px;line-height:1;padding:32px 66px;border-radius:999px;background:#168821;color:#fff;box-shadow:0 16px 36px rgba(0,0,0,.3)}
.cta.am{background:#ffcd07;color:#071d41}.cta.az{background:#1351b4}.cta.mar{background:#071d41;color:#fff}.cta.esq{align-self:flex-start}
.palco{flex:1;min-height:0;position:relative;overflow:hidden;margin:0 -80px}
.palco img.dev{position:absolute;filter:drop-shadow(0 30px 40px rgba(0,0,0,.45))}
.g{flex:none}
`;
const P = {}, logoE = '<img class="logo" src="logo-escuro-completo.webp">', logoC = '<img class="logo" src="logo-claro-completo.webp">';
const gap = h => `<div class="g" style="height:${h}px"></div>`;

// ---------- caixinha de pergunta nativa do Instagram (referência 1) ----------
const caixinha = (fundo, pergunta, faixa) => `<div class="bg" style="background:${fundo}"></div>
<div style="position:absolute;left:0;right:0;top:880px;height:118px;background:${faixa};border-radius:60px 60px 0 0"></div>
<div style="position:absolute;left:186px;width:708px;top:800px;background:#fff;border-radius:44px;padding:118px 40px 48px;text-align:center;font-family:Inter,sans-serif;color:#262626;box-shadow:0 10px 40px rgba(0,0,0,.18)">
  <div style="position:absolute;left:50%;top:-54px;transform:translateX(-50%);width:108px;height:108px;border-radius:50%;background:#1351b4;border:5px solid #fff;display:grid;place-items:center;overflow:hidden"><img src="icone.png" style="width:108px;height:108px"></div>
  <div style="font-size:35px;font-weight:600;color:#6b7280;margin-top:-22px">Sua Escala 5x2</div>
  <div style="font-size:47px;font-weight:500;line-height:1.22;margin:34px 6px 34px;letter-spacing:-.01em">${pergunta}</div>
  <div style="background:#eff0f2;border-radius:28px;padding:38px 0;font-size:36px;color:#a3a8b0">Digite algo...</div>
</div>`;
P['n1-a'] = caixinha('linear-gradient(180deg,#0a2a8c 0%,#0b2a8f 60%,#071d5e 100%)', 'Sua escala já tem 2 folgas por semana para cada um?', 'rgba(255,255,255,.2)');
P['n2-a'] = caixinha('linear-gradient(180deg,#071d41 0%,#0b2d6b 100%)', 'Qual a sua maior dúvida para montar a escala 5x2?', 'rgba(255,255,255,.14)');

// ---------- N1-b: 6x1 riscado, 5x2 (tipografia) ----------
P['n1-b'] = `<div class="bg marinho"></div><div class="col">${logoE}${gap(70)}
<div class="g" style="font-family:Archivo;font-stretch:70%;font-weight:900;font-size:400px;line-height:.86;color:rgba(255,255,255,.22)"><span style="position:relative">6x1<i style="position:absolute;left:-20px;right:-20px;top:50%;height:22px;background:#ffcd07;border-radius:11px;transform:rotate(-7deg)"></i></span></div>
<div class="g" style="font-family:Archivo;font-stretch:70%;font-weight:900;font-size:400px;line-height:.9;color:#ffcd07">5x2</div>${gap(50)}
<h1 style="font-size:100px;white-space:nowrap">A escala 6x1 <mark>acabou.</mark></h1>${gap(34)}
<div class="sub">A partir de <b>16/12/2026</b>, cada colaborador tem 2 folgas por semana.</div>
<div style="flex:1"></div><div class="cta am">Veja o que muda</div></div>`;

// ---------- N2-b: conversa da equipe ----------
const bal = (t, [n, c, h]) => `<div style="background:#fff;color:#111b21;border-radius:0 26px 26px 26px;padding:22px 30px 18px;font-size:45px;line-height:1.25;white-space:nowrap;margin-bottom:26px;box-shadow:0 2px 4px rgba(0,0,0,.12);width:fit-content;font-family:Inter,sans-serif"><div style="font-size:32px;font-weight:700;color:${c};margin-bottom:4px">${n}</div>${t}<span style="font-size:27px;color:#8696a0;margin-left:22px">${h}</span></div>`;
P['n2-b'] = `<div class="bg" style="background:#efe7dd"></div><div class="bg" style="height:740px;background:#071d41"></div><div class="col">${logoE}${gap(60)}
<h1 style="font-size:106px">Todo mundo perguntando da <mark>folga?</mark></h1>${gap(120)}
<div class="g">${bal('Chefe, sábado é minha folga, né?', ['Juliana', '#1f7aec', '20:14'])}${bal('Quem trabalha domingo agora?', ['Marcos', '#c4532d', '20:16'])}${bal('Eu folgo que dia essa semana?', ['Luana', '#a83280', '20:21'])}${bal('A escala nova já saiu?', ['Diego', '#168821', '20:30'])}</div>
<div style="flex:1"></div><div class="cta">Responda com 1 link</div></div>`;

// ---------- N3-a: cartão escuro limpo (referência do cartão) ----------
P['n3-a'] = `<div class="bg" style="background:linear-gradient(180deg,#050d24 0%,#071d41 100%)"></div><div class="col">${logoE}${gap(64)}
<div class="g" style="font-size:54px;line-height:1.25;font-weight:400;color:#e6ecfa">Você já sabe que cada um<br>precisa de 2 folgas por semana,</div>${gap(44)}
<div class="g" style="height:560px;border-radius:34px;overflow:hidden;background:#fff;box-shadow:0 30px 70px rgba(0,0,0,.5)"><img src="dev/raw-d-semana.png" style="width:1560px;margin:-325px 0 0 -500px"></div>${gap(60)}
<h1 style="font-size:88px;text-align:center;font-stretch:84%;font-weight:800">por que não receber<br>a conta pronta?</h1>
<div style="flex:1"></div><div class="cta az" style="background:#5b8def;color:#071d41">Monte a sua escala</div></div>`;

// ---------- N3-b: tela do computador de lado, texto solto (referência do notebook) ----------
P['n3-b'] = `<div class="bg" style="background:linear-gradient(115deg,#3b2a18 0%,#8a6a3e 38%,#d9b98a 62%,#e9dcc3 100%)"></div>
<div class="bg" style="background:radial-gradient(60% 40% at 78% 30%,rgba(255,236,190,.75),transparent 70%),radial-gradient(50% 35% at 85% 78%,rgba(196,120,52,.55),transparent 70%)"></div>
<div style="position:absolute;inset:0;perspective:2400px;perspective-origin:10% 40%"><div style="position:absolute;left:-60px;top:290px;width:620px;height:860px;transform:rotateY(24deg) rotateZ(-3deg);transform-origin:left center;background:#111;border-radius:22px;padding:20px 20px 46px;box-shadow:40px 60px 90px rgba(0,0,0,.55)"><div style="width:100%;height:100%;overflow:hidden;border-radius:6px;background:#fff"><img src="dev/raw-d-semana.png" style="height:1060px;margin:-96px 0 0 -336px"></div></div></div>
<div class="bg" style="background:linear-gradient(90deg,rgba(0,0,0,0) 45%,rgba(20,12,4,.35) 100%)"></div>
<div style="position:absolute;left:590px;right:50px;top:560px;font-family:Lora,serif;font-weight:500;font-size:50px;line-height:1.3;text-align:center;color:#fff;text-shadow:0 2px 14px rgba(0,0,0,.6)">Sério, a escala da loja ficou pronta em 2 minutos. E já saiu com as 2 folgas de cada um<div style="font-size:40px;margin-top:22px;text-decoration:underline;text-underline-offset:8px">@suaescala5x2</div></div>
<div style="position:absolute;left:80px;right:80px;top:1300px;font-family:Lora,serif;font-weight:500;font-size:50px;line-height:1.3;text-align:center;color:#fff;text-shadow:0 2px 14px rgba(0,0,0,.75)">E a equipe toda já recebeu<br>no WhatsApp</div>`;

// ---------- N4-a: POV com o celular (referência do POV) ----------
P['n4-a'] = `<div class="bg" style="background:linear-gradient(160deg,#d8cdbd 0%,#b8a58b 35%,#6d5a43 70%,#2b2118 100%)"></div>
<div class="bg" style="background:radial-gradient(45% 30% at 22% 18%,rgba(255,255,255,.75),transparent 70%),radial-gradient(50% 32% at 82% 40%,rgba(30,22,14,.55),transparent 70%),linear-gradient(180deg,rgba(0,0,0,0) 52%,rgba(22,15,8,.8) 78%)"></div>
<img src="dev/i-e-semana.png" style="position:absolute;left:335px;top:270px;width:410px;filter:drop-shadow(0 40px 50px rgba(0,0,0,.5))">
<div style="position:absolute;left:70px;right:70px;top:1170px;text-align:center;font-family:Inter,sans-serif;font-weight:700;font-size:60px;line-height:1.24;letter-spacing:-.01em;text-shadow:0 2px 12px rgba(0,0,0,.45)">POV: você é dono de loja e a escala da semana já está pronta na palma da mão com a <span style="background:#ffcd07;color:#071d41;padding:2px 14px 6px;border-radius:10px;text-shadow:none;white-space:nowrap">Sua Escala 5x2.</span></div>
<div style="position:absolute;left:0;right:0;top:1500px;text-align:center;font-family:Inter,sans-serif;font-size:42px;color:#eef2f7;text-decoration:underline;text-underline-offset:10px">Clique e monte a sua em 2 minutos</div>`;

// ---------- N4-b: título em caixas (referência do empresário), com o app ao fundo ----------
const cx = (t, cor, fundo, fs = 82) => `<span style="display:inline-block;background:${fundo};color:${cor};font-family:Inter,sans-serif;font-weight:800;font-size:${fs}px;line-height:1.12;padding:10px 26px 14px;border-radius:16px;margin-top:-4px">${t}</span>`;
P['n4-b'] = `<div class="bg" style="background:#071d41"></div>
<img src="dev/raw-d-semana.png" style="position:absolute;left:-560px;top:420px;height:1260px;opacity:.9">
<div class="bg" style="background:linear-gradient(180deg,#071d41 14%,rgba(7,29,65,.25) 34%,rgba(7,29,65,.1) 52%,rgba(7,29,65,.9) 72%,#071d41 86%)"></div>
<div style="position:absolute;left:60px;right:60px;top:290px;text-align:center">${cx('Empresário,', '#fff', '#000')}<br>${cx('a escala 5x2', '#ffcd07', '#000')}<br>${cx('já sai pronta!', '#ffcd07', '#000')}</div>
<div style="position:absolute;left:90px;right:90px;top:1150px;text-align:center;background:#fff;color:#0b1220;border-radius:22px;padding:26px 30px 30px;font-family:Inter,sans-serif;font-weight:700;font-size:47px;line-height:1.24">Você diz os dias que abre e quantas pessoas tem. O sistema monta a escala com as 2 folgas de cada um</div>
<div style="position:absolute;left:50%;top:1432px;transform:translateX(-50%);white-space:nowrap;background:#23b53a;color:#fff;font-family:Inter,sans-serif;font-weight:800;font-size:56px;padding:22px 50px 26px;border-radius:14px">Monte a sua aqui</div>`;

// ---------- N5-a: preço gigante (referência da oferta) ----------
P['n5-a'] = `<div class="bg" style="background:#ffcd07"></div><div class="col esc">${logoC.replace('class="logo"', 'class="logo c"')}${gap(70)}
<div class="g" style="text-align:center;font-family:Archivo;font-stretch:80%;font-weight:900;font-size:64px;letter-spacing:.02em;text-transform:uppercase;color:#168821">Escala 5x2 pronta</div>
<div class="g" style="text-align:center;font-family:Archivo;font-stretch:74%;font-weight:900;font-size:50px;text-transform:uppercase;color:#071d41;margin-top:6px">o ano inteiro por</div>${gap(10)}
<div class="g" style="display:flex;justify-content:center;align-items:flex-start;font-family:Archivo;font-stretch:72%;font-weight:900;color:#071d41;line-height:.9"><span style="font-size:96px;margin-top:56px;margin-right:10px">R$</span><span style="font-size:440px">97</span><span style="font-size:150px;margin-top:44px">,90</span></div>${gap(26)}
<div class="g" style="align-self:center;background:#071d41;color:#fff;font-family:Archivo;font-stretch:78%;font-weight:900;font-size:76px;line-height:1;padding:22px 40px 26px;border-radius:22px">Dá R$ 8,16 por mês</div>${gap(40)}
<div class="sub" style="text-align:center">Ou <b>R$ 19,90</b> no plano mensal.<br>Cancele quando quiser.</div>
<div style="flex:1"></div><div class="cta mar">Monte a sua agora</div></div>`;

// ---------- N5-b: dia 16 ----------
P['n5-b'] = `<div class="bg marinho"></div><div class="col">${logoE}${gap(70)}
<div class="g" style="width:330px;border-radius:36px;overflow:hidden;background:#fff;text-align:center;font-family:Archivo;font-stretch:76%;font-weight:900;box-shadow:0 30px 50px rgba(0,0,0,.4);transform:rotate(-4deg)"><div style="background:#c0261c;color:#fff;font-size:56px;padding:14px 0;letter-spacing:.12em">DEZ</div><div style="color:#071d41;font-size:230px;line-height:1.05;padding-bottom:12px">16</div></div>${gap(80)}
<h1 style="font-size:116px">A 5x2 começa dia 16. Sua escala <mark>está pronta?</mark></h1>${gap(40)}
<div class="sub">Monte hoje, em 2 minutos.<br><b>R$ 97,90 por ano</b> ou <b>R$ 19,90 por mês</b>.</div>
<div style="flex:1"></div><div class="cta am">Monte a sua agora</div></div>`;

(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const so = process.argv.slice(2); fs.mkdirSync(D + '/out2', { recursive: true });
  for (const [n, corpo] of Object.entries(P)) { if (so.length && !so.includes(n)) continue;
    fs.writeFileSync(`${D}/v2-${n}.html`, `<!doctype html><meta charset="utf-8"><style>${CSS}</style><body>${corpo}</body>`);
    await p.goto('file://' + D + '/v2-' + n + '.html', { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
    await p.screenshot({ path: `${D}/out2/${n}.png` }); console.log(n); }
  await b.close();
})();
