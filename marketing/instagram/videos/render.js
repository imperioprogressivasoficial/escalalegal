// Renderiza os Reels de roteiros.js em mp4 1080x1920, 30 fps, até ~6,3 MB cada (limite do envio ao Drive).
// Uso: node render.js 1-20            (vídeos 1 a 20, 4 em paralelo)
//      node render.js amostra 5 0,2000,6000   (quadros soltos em amostras/ para conferir)
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const ROTEIROS = require('./roteiros.js');
const FPS = 30, PAR = +process.env.PAR || 4, SAIDA = path.join(__dirname, 'saida'), MAX = 6.3 * 1024 * 1024;

async function pagina(b, v) {
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('file://' + path.join(__dirname, 'molde.html') + '?v=' + v);
  await p.evaluate(() => window.pronto);
  await p.waitForTimeout(400);
  return p;
}
const quadro = (p, t) => p.evaluate(t => { desenha(t); }, t).then(() => p.screenshot({ type: 'jpeg', quality: 90 }));

function codifica(entrada, saida, dur, kbps) {
  const args = ['-y', '-v', 'error', '-i', entrada, '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-shortest',
    '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-r', String(FPS)];
  if (kbps) args.push('-b:v', kbps + 'k', '-maxrate', Math.round(kbps * 1.5) + 'k', '-bufsize', kbps * 2 + 'k');
  else args.push('-crf', '21', '-maxrate', '2400k', '-bufsize', '4800k');
  args.push('-c:a', 'aac', '-b:a', '64k', '-movflags', '+faststart', '-t', String(dur), saida);
  execFileSync('ffmpeg', args);
}

async function video(b, v) {
  const r = ROTEIROS[v - 1];
  const p = await pagina(b, v);
  const total = await p.evaluate(() => TOTAL);
  const bruto = path.join(SAIDA, r.arq + '.bruto.mp4'), final = path.join(SAIDA, r.arq + '.mp4');
  // quadros direto para o ffmpeg, sem perda visível (crf 12); depois comprime no tamanho certo
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '12', '-pix_fmt', 'yuv420p', bruto]);
  const fim = new Promise((ok, er) => ff.on('close', c => c ? er(new Error('ffmpeg ' + c)) : ok()));
  const n = Math.round(total / 1000 * FPS);
  for (let f = 0; f < n; f++) {
    const buf = await quadro(p, f * 1000 / FPS);
    if (!ff.stdin.write(buf)) await new Promise(ok => ff.stdin.once('drain', ok));
  }
  ff.stdin.end(); await fim; await p.close();
  const dur = n / FPS;
  codifica(bruto, final, dur);
  if (fs.statSync(final).size > MAX) codifica(bruto, final, dur, Math.floor(MAX * 8 / dur / 1000 * 0.93 - 64));
  fs.rmSync(bruto);
  console.log(`${r.arq}.mp4  ${dur.toFixed(1)} s  ${(fs.statSync(final).size / 1048576).toFixed(2)} MB`);
}

(async () => {
  fs.mkdirSync(SAIDA, { recursive: true });
  const [a, b2, c] = process.argv.slice(2);
  const b = await chromium.launch();
  if (a === 'amostra') {
    const dir = process.env.AMOSTRAS || path.join(__dirname, 'amostras'); fs.mkdirSync(dir, { recursive: true });
    const p = await pagina(b, +b2);
    for (const t of c.split(',')) fs.writeFileSync(path.join(dir, `v${b2}-${t}.jpg`), await quadro(p, +t));
    await b.close(); return;
  }
  const [de, ate] = a.split('-').map(Number);
  const fila = []; for (let v = de; v <= (ate || de); v++) fila.push(v);
  await b.close();
  // um navegador por trabalhador: abas do mesmo navegador param de desenhar em segundo plano
  await Promise.all(Array.from({ length: PAR }, async () => { const nb = await chromium.launch(); while (fila.length) { const v = fila.shift(); try { await video(nb, v); } catch (e) { console.error('erro v' + v, e.message); } } await nb.close(); }));
})();
