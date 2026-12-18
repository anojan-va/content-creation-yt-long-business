import { chromium } from 'playwright-core';
const [,, n, out] = process.argv;
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto('file://' + process.cwd() + '/index.html');
await p.waitForFunction(() => window.READY === true);
await p.evaluate(n => { window.TOP = true; for (let i = 0; i < n; i++) window.step(); }, +n);
await p.screenshot({ path: out, type: 'jpeg', quality: 80, timeout: 0 }); await b.close();
