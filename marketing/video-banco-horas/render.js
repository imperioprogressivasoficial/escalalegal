// Renderiza uma página HTML animada em quadros 1920x1080 (30 fps) e junta com a narração.
// Uso: node render.js b-motion.html 48 audio/b-motion.mp3 b-motion.mp4   (ou: node render.js arquivo.html amostra 3000,9000,...)
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const [html, durArg, audio, saida] = process.argv.slice(2);
const FPS = 30;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto('file://' + path.resolve(__dirname, html));
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(1500);
  const quadro = async (t, arq) => {
    await p.evaluate(t => new Promise(ok => {
      document.getAnimations().forEach(a => { a.pause(); a.currentTime = t; });
      document.querySelectorAll('video').forEach(v => { v.pause(); v.currentTime = Math.max(0, (t - (+v.dataset.s || 0)) / 1000); });
      document.querySelectorAll('.cena').forEach(c => {
        const s = +c.style.getPropertyValue('--s'), l = +c.style.getPropertyValue('--l');
        c.style.visibility = t >= s && t <= s + l ? 'visible' : 'hidden';
      });
      const vs = [...document.querySelectorAll('video')].filter(v => v.seeking);
      if (!vs.length) return requestAnimationFrame(() => requestAnimationFrame(ok));
      let n = vs.length; vs.forEach(v => v.addEventListener('seeked', () => { if (--n === 0) requestAnimationFrame(() => requestAnimationFrame(ok)); }, { once: true }));
    }), t);
    await p.screenshot({ path: arq, type: 'jpeg', quality: 90 });
  };
  if (durArg === 'amostra') {
    for (const t of audio.split(',')) await quadro(+t, path.join(__dirname, `amostra-${path.basename(html, '.html')}-${t}.jpg`));
  } else {
    const dir = path.join(__dirname, 'quadros-' + path.basename(html, '.html'));
    fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
    const n = Math.round(+durArg * FPS);
    for (let f = 0; f < n; f++) await quadro(f * 1000 / FPS, path.join(dir, String(f).padStart(5, '0') + '.jpg'));
    await b.close();
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-framerate', String(FPS), '-i', path.join(dir, '%05d.jpg'), '-i', path.resolve(__dirname, audio),
      '-c:v', 'libx264', '-preset', 'medium', '-crf', process.env.CRF || '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', process.env.AB || '192k', '-af', 'apad', '-shortest',
      '-movflags', '+faststart', path.resolve(__dirname, saida)]);
    fs.rmSync(dir, { recursive: true, force: true });
    return;
  }
  await b.close();
})();
