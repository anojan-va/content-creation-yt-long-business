import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
p.on('pageerror', e => { console.error(e); process.exit(1); });
await p.goto('file://' + process.cwd() + '/index.html');
await p.waitForFunction(() => window.READY === true);
for (let i = 0; i < 420; i++) { await p.evaluate(() => window.step()); if (i % 30 === 0) console.log((i/30)+'s', await p.evaluate(() => window.fallen())); }
await b.close();
