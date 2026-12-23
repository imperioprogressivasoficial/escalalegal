// Tira os prints reais do app (servidor local) para o vídeo do banco de horas.
// Uso: SEED=caminho/seed.json NODE_PATH=../../app/node_modules:$(npm root -g) node capturar.js [etapa]
// seed.json: {"cookie":"sid=..."} de uma conta de exemplo logada (Mercado Bom Preço, Loja Centro).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const BASE = process.env.BASE || 'http://127.0.0.1:3999';
const seed = JSON.parse(fs.readFileSync(process.env.SEED));
const T = n => path.join(__dirname, 'telas', n + '.jpg');
const etapa = process.argv[2] || 'tudo';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const [n, v] = seed.cookie.split(/=(.*)/);
  await ctx.addCookies([{ name: n, value: v, url: BASE }]);
  await ctx.addInitScript(() => { try { localStorage.setItem('novaInterface4', '1'); localStorage.setItem('novaInterface3', '1'); } catch {} });
  const p = await ctx.newPage();
  const limpa = () => p.evaluate(() => document.querySelectorAll('.pop-nova, .modal-fundo, .sp-balao').forEach(e => e.remove()));
  const foto = async (nome, op = {}) => { await limpa(); await p.waitForTimeout(400); await p.screenshot({ path: T(nome), type: 'jpeg', quality: 88, ...op }); console.log('ok', nome); };
  const vai = async h => { await p.goto(BASE + '/app#' + h); await p.waitForTimeout(2500); await limpa(); };
  if (etapa === 'tudo' || etapa === 'banco') {
    await vai('colaboradores/banco');
    await p.setViewportSize({ width: 1440, height: 1060 });
    await p.click('#bhPlan'); await p.waitForTimeout(1500); await p.mouse.move(700, 1050); await foto('planilha');
    // colar: a linha da Íris vem da planilha do ponto (Ctrl+V espalha pelas colunas)
    await p.evaluate(() => { const r = document.querySelector('tr[data-p="1144"]'); r.querySelectorAll('input[data-d]').forEach(i => { i.value = ''; }); });
    await p.locator('tr[data-p="1144"] input[data-d="2026-12-01"]').click(); await p.waitForTimeout(200); await foto('antes-colar');
    await p.evaluate(() => { const i = document.querySelector('tr[data-p="1144"] input[data-d="2026-12-01"]'); const dt = new DataTransfer();
      dt.setData('text/plain', '00:25\t-00:15\t\t00:40\t00:45\t\t01:05\t00:30\t\t00:30\t-00:20\t00:50'); i.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); });
    await p.waitForTimeout(2500); await foto('colado');
    // digitando: célula vazia do André no dia 10
    const c = p.locator('tr[data-p="1136"] input[data-d="2026-12-10"]');
    await c.click(); await p.keyboard.type('01:20', { delay: 60 }); await p.waitForTimeout(150); await foto('digita');
    await p.keyboard.press('Tab'); await p.waitForTimeout(2500); await foto('salvo');
    // rola a tabela para o fim do mês (Natal e totais)
    await p.evaluate(() => { const w = document.querySelector('.bhm-wrap'); w.scrollLeft = w.scrollWidth; });
    await p.evaluate(() => document.activeElement.blur()); await p.mouse.move(700, 1050); await p.waitForTimeout(300); await foto('fim-mes');
    await p.evaluate(() => { const w = document.querySelector('.bhm-wrap'); w.scrollLeft = 0; });
    // o PDF de verdade (o mesmo do Imprimir ou PDF), virado em imagem com pdftoppm
    await p.evaluate(() => document.body.classList.add('print-bh'));
    await p.pdf({ path: path.join(__dirname, 'telas', 'banco.pdf'), format: 'A4', landscape: true, printBackground: true });
    await p.evaluate(() => document.body.classList.remove('print-bh'));
    require('child_process').execFileSync('pdftoppm', ['-jpeg', '-r', '200', '-f', '1', '-l', '1', '-singlefile', path.join(__dirname, 'telas', 'banco.pdf'), path.join(__dirname, 'telas', 'pdf')]);
    await p.setViewportSize({ width: 1440, height: 900 });
  }
  if (etapa === 'tudo' || etapa === 'folga') {
    // folga extra que desconta do banco (a folha real de Lançar ausência)
    await vai('colaboradores/ausencias');
    await p.evaluate(() => folhaAusencia({ fid: 1136, tipo: 'folga_extra', data: '2026-12-17', compensa: true })); await p.waitForTimeout(900); await foto('folga');
    await p.click('#odSalvar'); await p.waitForTimeout(2500);
  }
  if (etapa === 'tudo' || etapa === 'saldos') { await vai('colaboradores/banco'); await p.waitForTimeout(1500); await foto('saldos'); }
  if (etapa === 'tudo' || etapa === 'mes') {
    await vai('escala/mes');
    const curto = () => p.evaluate(() => document.querySelector('#mesCurto')?.getAttribute('aria-checked') === 'true');
    if (await curto()) { await p.click('#mesCurto'); await p.waitForTimeout(800); }
    await p.click('#mesCurto'); await p.waitForTimeout(1000); await foto('mes-curto');
    await p.click('#mesCurto'); await p.waitForTimeout(500);
  }
  if (etapa === 'tudo' || etapa === 'fechamento') { await vai('fechamento'); await foto('fechamento');
    await p.evaluate(() => { const t = [...document.querySelectorAll('th')].find(x => x.textContent.trim() === 'Banco'); t.closest('table').scrollIntoView({ block: 'start' }); window.scrollBy(0, -170); });
    await p.waitForTimeout(500); await foto('fechamento-tabela'); }
  await b.close();
})();
