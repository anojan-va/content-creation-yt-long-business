// A/B thumbnails from thumb/thumbs.html (real frames from rec/ only).
//   node thumb/make_thumbs.cjs   (from the project folder) -> thumb/thumb_a.png, thumb_b.png + _small previews
const path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const P = path.resolve(__dirname, '..');
const ff = (t, src, crop, out) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(t), '-i', path.join(P, 'rec', src), '-frames:v', '1', '-vf', 'crop=' + crop, path.join(__dirname, out)]);
ff(24.5, 'email1.mp4', '1500:960:210:60', 'f_email1.png');
ff(11.5, 'inbox_empty.mp4', '1500:600:210:60', 'f_empty.png');
ff(8.5, 'inbox_reply.mp4', '1500:600:210:60', 'f_reply.png');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  for (const v of ['a', 'b']) {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    await p.goto('file://' + path.join(__dirname, 'thumbs.html') + '?v=' + v);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(__dirname, `thumb_${v}.png`) });
    const s = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 0.25 });
    await s.goto('file://' + path.join(__dirname, 'thumbs.html') + '?v=' + v);
    await s.evaluate(() => document.fonts.ready); await s.waitForTimeout(300);
    await s.screenshot({ path: path.join(__dirname, `thumb_${v}_small.png`) });
  }
  await b.close();
})();
