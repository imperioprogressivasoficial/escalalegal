// Stories dos destaques do Instagram (1080x1920), um conjunto por destaque.
// Uso: node destaques.js   (Playwright; fontes do Google Fonts). Sai em destaques/<destaque>/NN.jpg
// Área segura dos stories: nada importante nos 250px de cima nem nos 320px de baixo.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const AQUI = __dirname, OUT = path.join(AQUI, 'destaques');
const IMG = 'file://' + path.join(AQUI, '../../app/public/img') + '/';
const PR = 'file://' + path.join(AQUI, '_prints') + '/';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

const base = (bg, fg) => `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@700;800&family=Public+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>*{box-sizing:border-box;margin:0}body{width:1080px;height:1920px;overflow:hidden;font-family:'Public Sans',sans-serif;position:relative;background:${bg};color:${fg}}
h1,h2,.t{font-family:Archivo,sans-serif;font-weight:800;letter-spacing:-1.5px}
.marca{position:absolute;left:80px;top:270px;display:flex;align-items:center;gap:18px;font-size:30px;font-weight:700}
.marca img{width:64px;height:64px;border-radius:16px}
.num{position:absolute;right:80px;top:286px;font-size:28px;font-weight:700;opacity:.7}
.pe{position:absolute;left:80px;right:80px;bottom:330px;font-size:34px;font-weight:700;display:flex;align-items:center;gap:16px}
.pe i{display:inline-block;width:14px;height:14px;border-radius:50%;background:#168821}</style>`;

const marca = (n, tot, claro) => `<div class="marca"><img src="${IMG}icone-512.png" alt=""><span>Sua Escala 5x2</span></div><div class="num">${n} de ${tot}</div>`;

// capa do destaque: título grande + a Escalinha
function capa({ titulo, sub }, n, tot) {
  return `${base('#1351b4', '#fff')}<style>
.w{position:absolute;left:80px;right:80px;top:420px}
h1{font-size:118px;line-height:.98}
.s{font-size:44px;line-height:1.35;margin-top:40px;color:#dce8fb;max-width:860px}
.ze{position:absolute;right:40px;bottom:330px;width:430px;filter:drop-shadow(0 30px 40px rgba(0,0,0,.25))}
.faixa{position:absolute;left:80px;top:400px;width:120px;height:12px;background:#ffcd07;border-radius:6px}
.pe{color:#dce8fb}</style>
${marca(n, tot)}<div class="faixa"></div><div class="w" style="top:450px"><h1>${esc(titulo)}</h1><p class="s">${esc(sub)}</p></div>
<img class="ze" src="${IMG}mascote.svg" alt=""><div class="pe"><i></i>Toque para ver</div>`;
}

// passo com print do app no celular
function tela({ titulo, txt, img, mold }, n, tot) {
  const src = mold ? IMG + img : PR + img;
  const quadro = mold
    ? `<img class="ip" src="${src}" alt="">`
    : `<div class="cel"><img src="${src}" alt=""></div>`;
  return `${base('#eaf1fc', '#0c1b33')}<style>
.w{position:absolute;left:80px;right:80px;top:380px}
h2{font-size:78px;line-height:1.02}.x{font-size:40px;line-height:1.38;margin-top:24px;color:#33445e}
.ip{position:absolute;left:50%;transform:translateX(-50%);bottom:300px;height:1000px}
.cel{position:absolute;left:50%;transform:translateX(-50%);bottom:300px;width:540px;height:960px;border:18px solid #0c1b33;border-radius:70px;overflow:hidden;background:#fff;box-shadow:0 30px 80px rgba(19,81,180,.28)}
.cel img{width:100%;display:block}
.marca{color:#0c1b33}.num{color:#0c1b33}</style>
${marca(n, tot)}<div class="w"><h2>${esc(titulo)}</h2><p class="x">${esc(txt)}</p></div>${quadro}`;
}

// número/fato grande
function fato({ grande, sub, txt, cor = 'escuro' }, n, tot) {
  const T = { escuro: ['#0c1b33', '#fff', '#a9b8d0', '#ffcd07'], branco: ['#fff', '#0c1b33', '#4a5a73', '#1351b4'], amarelo: ['#ffcd07', '#0c1b33', '#4a3d00', '#0c1b33'] }[cor];
  const g = grande.length <= 4 ? 300 : grande.length <= 7 ? 220 : grande.length <= 11 ? 160 : 120;
  return `${base(T[0], T[1])}<style>
.w{position:absolute;left:80px;right:80px;top:420px;bottom:420px;display:flex;flex-direction:column;justify-content:center}
.g{font-size:${g}px;line-height:.92;color:${T[3]}}
.s{font-size:64px;line-height:1.08;margin-top:30px;font-family:Archivo;font-weight:800;letter-spacing:-1px}
.x{font-size:42px;line-height:1.42;margin-top:60px;color:${T[2]};border-top:8px solid #168821;padding-top:44px}
.pe{color:${T[2]}}</style>
${marca(n, tot)}<div class="w"><h1 class="g">${esc(grande)}</h1><p class="s">${esc(sub)}</p><p class="x">${esc(txt)}</p></div>`;
}

// lista curta com bolinhas verdes
function lista({ titulo, itens, rodape }, n, tot) {
  return `${base('#fff', '#0c1b33')}<style>
.w{position:absolute;left:80px;right:80px;top:400px;bottom:400px;display:flex;flex-direction:column;justify-content:center}
h2{font-size:96px;line-height:1.02}
ul{list-style:none;padding:0;margin-top:70px;display:grid;gap:44px}
li{display:flex;gap:30px;align-items:flex-start;font-size:50px;line-height:1.28}
li i{flex:0 0 auto;width:54px;height:54px;border-radius:50%;background:#e3f1e5;position:relative;margin-top:2px}
li i::after{content:"";position:absolute;left:18px;top:11px;width:13px;height:24px;border:solid #168821;border-width:0 7px 7px 0;transform:rotate(45deg)}
li img{flex:0 0 auto;width:66px;height:66px}
.r{margin-top:56px;font-size:36px;line-height:1.4;color:#4a5a73}
.marca,.num{color:#0c1b33}</style>
${marca(n, tot)}<div class="w"><h2>${esc(titulo)}</h2><ul>${itens.map(it => Array.isArray(it)
    ? `<li><img src="${IMG}formatos/${it[0]}.svg" alt=""><span>${esc(it[1])}</span></li>`
    : `<li><i></i><span>${esc(it)}</span></li>`).join('')}</ul>${rodape ? `<p class="r">${esc(rodape)}</p>` : ''}</div>`;
}

// pergunta e resposta em balões
function pergunta({ q, a }, n, tot) {
  return `${base('#f3f5f9', '#0c1b33')}<style>
.q{position:absolute;left:80px;right:180px;top:440px;background:#fff;border-radius:44px 44px 44px 10px;padding:50px 54px;font-family:Archivo;font-weight:800;font-size:76px;line-height:1.06;letter-spacing:-1px;box-shadow:0 12px 34px rgba(12,27,51,.08)}
.a{position:absolute;left:180px;right:80px;top:var(--ta);background:#1351b4;color:#fff;border-radius:44px 44px 10px 44px;padding:54px 58px;font-size:50px;line-height:1.4}
.ze{position:absolute;left:80px;width:150px}
.marca,.num{color:#0c1b33}</style>
${marca(n, tot)}<p class="q" id="q">${esc(q)}</p><p class="a" id="a">${esc(a)}</p><img class="ze" id="ze" src="${IMG}mascote.svg" alt="">
<script>const q=document.getElementById('q'),a=document.getElementById('a'),z=document.getElementById('ze');
const h=q.offsetHeight+50+a.offsetHeight,t0=Math.max(420,Math.round(1010-h/2));q.style.top=t0+'px';const t=t0+q.offsetHeight+50;a.style.top=t+'px';z.style.top=(t+a.offsetHeight+30)+'px';</script>`;
}

// fim: chamada para o link da bio
function fim({ titulo, txt }, n, tot) {
  return `${base('#168821', '#fff')}<style>
.w{position:absolute;left:80px;right:80px;top:430px}
h1{font-size:110px;line-height:.98}
.x{font-size:46px;line-height:1.38;margin-top:40px;color:#e3f6e6;max-width:880px}
.b{position:absolute;left:80px;right:80px;bottom:520px;background:#fff;color:#0c1b33;border-radius:999px;padding:40px 0;text-align:center;font-family:Archivo;font-weight:800;font-size:52px}
.ze{position:absolute;right:70px;bottom:690px;width:300px}
.play{position:absolute;left:50%;transform:translateX(-50%);bottom:380px;height:96px}
.marca,.num{color:#fff}</style>
${marca(n, tot)}<div class="w"><h1>${esc(titulo)}</h1><p class="x">${esc(txt)}</p></div>
<img class="ze" src="${IMG}mascote.svg" alt=""><div class="b">Toque no link da bio</div><img class="play" src="${IMG}google-play.svg" alt="Disponível no Google Play">`;
}

const T = { capa, tela, fato, lista, pergunta, fim };
const FIM = { tipo: 'fim', titulo: 'Monte a escala da sua equipe.', txt: 'Dentro da nova lei, pronta para mandar no WhatsApp. Também no app Android.' };

const DESTAQUES = {
  'como-funciona': [
    { tipo: 'capa', titulo: 'Como funciona', sub: 'Sua escala 5x2 pronta em poucos minutos, sem planilha.' },
    { tipo: 'tela', titulo: 'Responda umas perguntas', txt: 'Dias que a loja abre e quantas pessoas em cada função.', img: 'iphone-quiz.webp', mold: true },
    { tipo: 'tela', titulo: 'A escala sai pronta', txt: '2 folgas por semana para cada um, domingo no rodízio da lei.', img: 'iphone-escala.webp', mold: true },
    { tipo: 'tela', titulo: 'Ajuste com um toque', txt: 'Toque no nome para trocar a folga ou lançar férias, atestado e falta.', img: 'iphone-semana.webp', mold: true },
    { tipo: 'tela', titulo: 'O mês inteiro numa tela', txt: 'Cada dia com a palavra escrita: Trabalha, Folga, Férias.', img: 'mes.png' },
    { tipo: 'tela', titulo: 'Mande para a equipe', txt: 'WhatsApp, PDF, Excel ou o link da equipe.', img: 'iphone-saidas.webp', mold: true },
    FIM,
  ],
  'nova-lei': [
    { tipo: 'capa', titulo: 'A nova lei da escala', sub: 'A 6x1 acabou. Veja o que muda na sua empresa.' },
    { tipo: 'fato', grande: '16/12/2026', sub: 'A escala 6x1 deixa de valer.', txt: 'A Emenda Constitucional 141/2026 garante 2 folgas por semana para quem trabalha com carteira assinada.', cor: 'escuro' },
    { tipo: 'fato', grande: '5x2', sub: '5 dias de trabalho, 2 de folga.', txt: 'Toda semana, para cada pessoa da equipe. Folgas seguidas quando der.', cor: 'branco' },
    { tipo: 'fato', grande: '42h', sub: 'por semana a partir de 16/12/2026.', txt: 'E 40 horas a partir de 16/12/2027.', cor: 'amarelo' },
    { tipo: 'lista', titulo: 'E o domingo?', itens: ['Comércio: folga no domingo 1 vez a cada 3 semanas', 'Demais atividades: 1 vez a cada 4 semanas', 'Mulheres: domingo de folga a cada 15 dias'], rodape: 'Lei 10.101, Portaria MTE 2.041/2026 e CLT, art. 386. A convenção da sua categoria pode ter regra própria.' },
    { tipo: 'fato', grande: '15/01/2027', sub: 'Prazo do eSocial.', txt: 'Todo contrato precisa estar atualizado com os dias, as folgas, os horários e a carga semanal. Fale com sua contabilidade.', cor: 'escuro' },
    FIM,
  ],
  'como-publicar': [
    { tipo: 'capa', titulo: 'Como enviar a escala', sub: 'A equipe recebe do jeito que preferir.' },
    { tipo: 'tela', titulo: 'Toque em Enviar escala', txt: 'Na tela da escala. Escolha o formato e pronto.', img: 'iphone-saidas.webp', mold: true },
    { tipo: 'lista', titulo: 'Os formatos', itens: [['whatsapp', 'Imagem para o WhatsApp'], ['pdf', 'PDF para imprimir e colar no mural'], ['excel', 'Excel'], ['sheets', 'Google Planilhas'], ['link', 'Link da equipe, sem login']] },
    { tipo: 'fato', grande: '1 para cada', sub: 'A escala individual.', txt: 'Cada pessoa recebe só a agenda do mês dela, direto no WhatsApp.', cor: 'branco' },
    { tipo: 'fato', grande: 'Li e estou ciente', sub: 'Você sabe quem viu.', txt: 'Pelo link, cada pessoa confirma que viu a escala e pode pedir troca de folga. Você aprova ou recusa no app.', cor: 'escuro' },
    FIM,
  ],
  'seu-contador': [
    { tipo: 'capa', titulo: 'Seu contador no app', sub: 'Ele vê a escala e o fechamento sem você mandar planilha.' },
    { tipo: 'lista', titulo: 'Libere o acesso', itens: ['Menu → Fechamento → Acesso da contabilidade', 'Coloque o e-mail do contador', 'Ele entra com o login dele e só lê e baixa'] },
    { tipo: 'tela', titulo: 'Tudo da competência', txt: 'Faltas, atestados, férias, domingos, feriados e banco de horas do mês.', img: 'ausencias.png' },
    { tipo: 'tela', titulo: 'Painel do contador', txt: 'Todas as empresas clientes numa tela, com quem tem pendência.', img: 'contador.png' },
    { tipo: 'fato', grande: 'Fechou', sub: 'O mês fica congelado.', txt: 'Ao fechar a competência, os números não mudam mais e o contador recebe aviso por e-mail.', cor: 'escuro' },
    FIM,
  ],
  'duvidas': [
    { tipo: 'capa', titulo: 'Dúvidas', sub: 'As perguntas que mais chegam para a gente.' },
    { tipo: 'pergunta', q: 'Quanto custa?', a: 'R$ 19,90 por 1 mês, sem assinatura. No pagamento dá para levar o ano inteiro por + R$ 78,00.' },
    { tipo: 'pergunta', q: 'Vai cobrar todo mês sozinho?', a: 'Não. É pagamento único, sem renovação automática. Só paga de novo se quiser continuar.' },
    { tipo: 'pergunta', q: 'Tem aplicativo?', a: 'Tem, na Google Play. No iPhone e no computador funciona pelo navegador.' },
    { tipo: 'pergunta', q: 'Tenho gente na 12x36. Funciona?', a: 'Funciona. Marque a pessoa como 12x36 no cadastro: ela trabalha dia sim, dia não e conta na cobertura do dia.' },
    { tipo: 'pergunta', q: 'Tenho mais de uma loja.', a: 'Cada loja vira uma unidade, com dias, horários e feriados próprios. Dá para ver o mês de todas juntas.' },
    { tipo: 'pergunta', q: 'E o feriado da minha cidade?', a: 'Os nacionais e estaduais já vêm. Os da sua cidade você coloca uma vez em Menu → Configurações → Dados da empresa.' },
    FIM,
  ],
};

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  for (const [nome, lista] of Object.entries(DESTAQUES)) {
    const dir = path.join(OUT, nome); fs.mkdirSync(dir, { recursive: true });
    for (const [i, s] of lista.entries()) {
      const html = T[s.tipo](s, i + 1, lista.length);
      const f = path.join(dir, 'tmp.html'); fs.writeFileSync(f, html);
      await p.goto('file://' + f, { waitUntil: 'networkidle' });
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(250);
      await p.screenshot({ path: path.join(dir, String(i + 1).padStart(2, '0') + '.jpg'), type: 'jpeg', quality: 90 });
      fs.unlinkSync(f);
    }
    console.log(nome, lista.length);
  }
  await b.close();
})();
