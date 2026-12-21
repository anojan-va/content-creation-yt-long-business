// A/B thumbnails from thumb/thumbs.html (our own maths + the real Baremetrics headline crop; no press photos).
//   node thumb/make_thumbs.cjs   (from the project folder) -> thumb/thumb_a.png, thumb_b.png + _small previews
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const P = path.resolve(__dirname, '..');
fs.copyFileSync(path.join(P, 'assets', 'crops', 'bm_title.png'), path.join(__dirname, 'f_bm.png'));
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
