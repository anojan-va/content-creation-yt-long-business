// Render the paper scenes (scenes.json from build_edit.py) frame by frame -> assets/scenes/<id>.mp4.
//   CHROME_PATH=/opt/pw-browsers/chromium node render_scenes.cjs [id ...] [--jobs 3]
// Unchanged scenes (same spec hash) are skipped. Deterministic: each frame calls window.renderAt(t).
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { spawn } = require('child_process');
const req = m => { for (const b of ['../../node_modules/', '../../../aitrends-2d-studio/node_modules/', '']) { try { return require(path.resolve(__dirname, b) + '/' + m); } catch (e) {} } return require(m); };
const { chromium } = req('playwright');
const FPS = 30, OUT = path.join(__dirname, 'assets', 'scenes');
const argv = process.argv.slice(2), jobs = +(argv.includes('--jobs') ? argv[argv.indexOf('--jobs') + 1] : 3);
const only = argv.filter((a, i) => !a.startsWith('--') && argv[i - 1] !== '--jobs');
const all = JSON.parse(fs.readFileSync(path.join(__dirname, 'build', 'scenes.json'), 'utf8'));
fs.mkdirSync(OUT, { recursive: true });
const html = fs.readFileSync(path.join(__dirname, 'rec', 'pages', 'scenes.html'), 'utf8');
const todo = all.filter(s => (!only.length || only.includes(s.id))).filter(s => {
  const h = crypto.createHash('md5').update(JSON.stringify(s.spec) + html).digest('hex');
  s.hash = h;
  const hf = path.join(OUT, s.id + '.hash');
  return only.length || !(fs.existsSync(hf) && fs.readFileSync(hf, 'utf8') === h && fs.existsSync(path.join(OUT, s.id + (s.spec.transparent ? '.mov' : '.mp4'))));
});
console.log(`${todo.length}/${all.length} scenes to render`);
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--disable-gpu'] });
  const url = 'file://' + path.join(__dirname, 'rec', 'pages', 'scenes.html');
  async function one(s) {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    await page.goto(url);
    await page.evaluate(spec => window.build(spec), s.spec);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(150);
    const tr = !!s.spec.transparent, n = Math.ceil(s.spec.dur * FPS), out = path.join(OUT, s.id + (tr ? '.mov' : '.mp4'));
    const enc = tr ? ['-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le'] : ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-pix_fmt', 'yuv420p'];
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', tr ? 'png' : 'mjpeg', '-i', '-', ...enc, out]);
    for (let i = 0; i < n; i++) {
      await page.evaluate(t => window.renderAt(t), i / FPS);
      const buf = tr ? await page.screenshot({ type: 'png', omitBackground: true }) : await page.screenshot({ type: 'jpeg', quality: 92 });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    }
    ff.stdin.end();
    await new Promise(r => ff.on('close', r));
    fs.writeFileSync(path.join(OUT, s.id + '.hash'), s.hash);
    await page.close();
    console.log(`  ${s.id} ${s.spec.dur.toFixed(1)}s`);
  }
  const q = [...todo];
  await Promise.all(Array.from({ length: jobs }, async () => { while (q.length) await one(q.shift()); }));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
