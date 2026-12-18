// Scripted browser screen recording (for web-tool demos) with a visible cursor + click ripples.
//
//   node tools/record_browser.mjs --steps projects/<slug>/rec/demo.steps.json --out projects/<slug>/rec/demo.mp4
//
// steps.json: { "viewport": [1920,1080], "steps": [
//   {"goto": "https://example.com"}, {"wait": 1500},
//   {"click": "text=Get started"},            // Playwright selector; cursor glides there first
//   {"type": ["input[name=q]", "viral faceless niches"]},   // types visibly (delay per key)
//   {"press": "Enter"}, {"scroll": 600}, {"hover": "#pricing"}, {"move": [960, 540]},
//   {"highlight": "h1", "ms": 1500}            // yellow box around an element
// ]}
// Writes <out> (H.264 mp4) and <out>.events.json with click/highlight times + boxes,
// which compose.py can use for automatic zooms ("auto_zoom": true on the clip).
// Needs no login. For logged-in apps (claude.ai, Antigravity, ChatGPT) record your own screen with OBS.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { dismissPopups } from './screenshot_browser.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const require = createRequire(import.meta.url);

let chromium;
for (const c of [
  'playwright',
  path.join(REPO_ROOT, 'tutorial-studio/node_modules/playwright'),
  path.join(REPO_ROOT, 'aitrends-2d-studio/node_modules/playwright'),
  path.join(REPO_ROOT, 'whatif-3d-studio/node_modules/playwright'),
]) {
  try { ({ chromium } = require(c)); break; } catch {}
}
if (!chromium) throw new Error('Playwright not found. Run ./setup.sh or npm install playwright in tutorial-studio/.');

function detectChromePath() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
  for (const p of ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/opt/pw-browsers/chromium']) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

const argv = process.argv.slice(2); const arg = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const spec = JSON.parse(fs.readFileSync(arg('steps'), 'utf8'));
const out = path.resolve(arg('out', 'recording.mp4'));
const [VW, VH] = spec.viewport || [1920, 1080];
const FPS = Number(spec.fps || 30);
const defaultDismiss = spec.dismissPopups !== false;
fs.mkdirSync(path.dirname(out), { recursive: true });
const tmpDir = fs.mkdtempSync(path.join(path.dirname(out), '.rec-'));

const CURSOR_JS = `
(() => {
  if (window.__tsCursor) return; window.__tsCursor = 1;
  const add = () => {
    const c = document.createElement('div');
    c.id='__ts_cursor';
    c.style.cssText='position:fixed;left:0;top:0;width:26px;height:26px;z-index:2147483647;pointer-events:none;transform:translate(-3px,-2px);transition:none';
    c.innerHTML='<svg width="26" height="26" viewBox="0 0 24 24"><path d="M3 2l7 19 2.6-7.4L20 11z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    document.documentElement.appendChild(c);
    document.addEventListener('mousemove', e => { c.style.left=e.clientX+'px'; c.style.top=e.clientY+'px'; }, true);
    document.addEventListener('mousedown', e => {
      const r=document.createElement('div');
      r.style.cssText='position:fixed;z-index:2147483646;pointer-events:none;border-radius:50%;border:4px solid #FFD400;width:10px;height:10px;left:'+(e.clientX-5)+'px;top:'+(e.clientY-5)+'px;transition:all .45s ease-out;opacity:1';
      document.documentElement.appendChild(r);
      requestAnimationFrame(()=>{r.style.width=r.style.height='60px';r.style.left=(e.clientX-30)+'px';r.style.top=(e.clientY-30)+'px';r.style.opacity='0';});
      setTimeout(()=>r.remove(),600);
    }, true);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
})();`;

const launch = { args: ['--disable-dev-shm-usage', '--no-sandbox'] };
const chromePath = detectChromePath();
if (chromePath) launch.executablePath = chromePath;
const browser = await chromium.launch(launch);
const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1, recordVideo: { dir: tmpDir, size: { width: VW, height: VH } } });
const t0 = Date.now();
await ctx.addInitScript(CURSOR_JS);
const page = await ctx.newPage();
let mx = VW / 2, my = VH / 2;
const events = [];
const now = () => (Date.now() - t0) / 1000;
const glide = async (x, y, ms = 700) => {
  const steps = Math.max(8, Math.round(ms / 16));
  const sx = mx, sy = my;
  for (let i = 1; i <= steps; i++) {
    const k = i / steps, e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    await page.mouse.move(sx + (x - sx) * e, sy + (y - sy) * e);
    await page.waitForTimeout(16);
  }
  mx = x; my = y;
};
const boxOf = async sel => { const el = page.locator(sel).first(); await el.scrollIntoViewIfNeeded({ timeout: 10000 }).catch(() => {}); return el.boundingBox(); };

for (const s of spec.steps) {
  if (s.goto) {
    await page.goto(s.goto, { waitUntil: 'domcontentloaded', timeout: 60000 });
    if (s.dismissPopups ?? defaultDismiss) await dismissPopups(page);
    await page.mouse.move(mx, my);
    await page.waitForTimeout(s.ms ?? 800);
  }
  else if (s.wait) await page.waitForTimeout(s.wait);
  else if (s.move) await glide(s.move[0], s.move[1], s.ms);
  else if (s.click || s.hover) {
    const b = await boxOf(s.click || s.hover);
    if (!b) { console.warn('not found:', s.click || s.hover); continue; }
    const x = b.x + b.width / 2, y = b.y + b.height / 2;
    await glide(x, y, s.ms ?? 700);
    if (s.click) { events.push({ t: now(), kind: 'click', x, y, box: [b.x, b.y, b.width, b.height] }); await page.mouse.down(); await page.waitForTimeout(60); await page.mouse.up(); }
    else events.push({ t: now(), kind: 'hover', x, y, box: [b.x, b.y, b.width, b.height] });
    await page.waitForTimeout(s.after ?? 600);
  } else if (s.type) {
    const [sel, text] = s.type; const b = await boxOf(sel);
    if (b) { await glide(b.x + Math.min(b.width / 2, 120), b.y + b.height / 2); await page.mouse.down(); await page.mouse.up(); events.push({ t: now(), kind: 'type', x: b.x + b.width / 2, y: b.y + b.height / 2, box: [b.x, b.y, b.width, b.height] }); }
    await page.keyboard.type(text, { delay: s.delay ?? 55 }); await page.waitForTimeout(s.after ?? 500);
  } else if (s.press) { await page.keyboard.press(s.press); await page.waitForTimeout(s.after ?? 800); }
  else if (s.scroll) { const n = Math.ceil(Math.abs(s.scroll) / 60); for (let i = 0; i < n; i++) { await page.mouse.wheel(0, Math.sign(s.scroll) * 60); await page.waitForTimeout(18); } await page.waitForTimeout(s.after ?? 500); }
  else if (s.highlight) {
    const b = await boxOf(s.highlight);
    if (b) {
      events.push({ t: now(), kind: 'highlight', x: b.x + b.width / 2, y: b.y + b.height / 2, box: [b.x, b.y, b.width, b.height] });
      await page.evaluate(([x, y, w, h, ms]) => { const d = document.createElement('div'); d.style.cssText = `position:fixed;left:${x - 8}px;top:${y - 8}px;width:${w + 16}px;height:${h + 16}px;border:5px solid #FFD400;border-radius:12px;box-shadow:0 0 0 9999px rgba(0,0,0,.35);z-index:2147483645;pointer-events:none`; document.documentElement.appendChild(d); setTimeout(() => d.remove(), ms); }, [b.x, b.y, b.width, b.height, s.ms ?? 1500]);
      await page.waitForTimeout(s.ms ?? 1500);
    }
  }
}
await page.waitForTimeout(600);
const video = page.video();
await ctx.close(); await browser.close();
const webm = await video.path();
execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', webm, '-r', String(FPS), '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p', out]);
fs.rmSync(tmpDir, { recursive: true, force: true });
fs.writeFileSync(out + '.events.json', JSON.stringify({ viewport: [VW, VH], fps: FPS, events }, null, 2));
console.log(`Recorded ${out} (${events.length} events, ${FPS}fps) -> ${out}.events.json`);
