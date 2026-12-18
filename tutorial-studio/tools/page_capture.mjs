// Capture a web page for motion.py's "browser" layout: a full-page PNG plus the line boxes of quoted text.
//
//   node tools/page_capture.mjs --url <url> --out projects/<slug>/assets/pages/<name>.png \
//        [--find "exact sentence"]... [--width 1440] [--scale 2] [--max-height 9000] [--around 1400] [--expand 1] [--css "..."] [--no-popups 1] [--ua "..."]
//
// Writes <name>.png (device pixels = CSS px * scale) and <name>.json:
//   {"url", "width", "height", "scale", "finds": {"<text>": [[x, y, w, h], ...one box per rendered line]}}
// Boxes are CSS px in full-page coordinates. A --find that is not on the page is reported and skipped.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dismissPopups } from './screenshot_browser.mjs';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pw;
for (const c of ['playwright', path.join(__dirname, '..', 'node_modules', 'playwright')]) {
  try { pw = require(c); break; } catch {}
}

const args = process.argv.slice(2);
const opt = { find: [] };
for (let i = 0; i < args.length; i++) {
  const k = args[i].replace(/^--/, '');
  if (k === 'find') opt.find.push(args[++i]);
  else opt[k] = args[++i];
}
if (!opt.url || !opt.out) { console.error('need --url and --out'); process.exit(2); }
const width = +(opt.width || 1440), scale = +(opt.scale || 2), maxH = +(opt['max-height'] || 9000);

const browser = await pw.chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: scale,
  // headless Chrome's default UA ("HeadlessChrome") gets blocked by some sites (e.g. Microsoft Tech Community)
  userAgent: opt.ua || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36' });
await page.goto(opt.url, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
await page.waitForTimeout(1500);
if (!("no-popups" in opt)) { try { await dismissPopups(page); } catch {} }   // --no-popups 1: some sites send the dismiss click to another page
if (opt.css) await page.addStyleTag({ content: opt.css });   // --css "selector{display:none!important}": hide embeds/ads
if (opt.expand) {   // --expand 1: open accordions / <details> so collapsed text can be found and captured
  await page.evaluate(() => { document.querySelectorAll('details').forEach((d) => { d.open = true; }); });
  for (let pass = 0; pass < 2; pass++) {
    await page.evaluate(() => {
      document.querySelectorAll('.goog-zippy-collapsed, main [aria-expanded="false"], article [aria-expanded="false"]').forEach((el) => {
        try { el.click(); } catch {} });
    });
    await page.waitForTimeout(600);
  }
  // anything still collapsed inside the article: force it open
  await page.evaluate(() => {
    for (const el of document.querySelectorAll('.goog-zippy-collapsed')) {
      const c = el.nextElementSibling; if (c) { c.style.display = 'block'; c.style.height = 'auto'; c.removeAttribute('aria-hidden'); }
    }
  });
}
await page.addStyleTag({ content: '*{scroll-behavior:auto!important} [role=dialog],.cookie,#cookie-banner{display:none!important}' });

const finds = {};
for (const f of opt.find) {
  const boxes = await page.evaluate((needle) => {
    const norm = (s) => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ');
    const want = norm(needle);
    const walker = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_TEXT);
    const nodes = []; let full = '';
    while (walker.nextNode()) {
      const n = walker.currentNode;
      const el = n.parentElement;
      if (!el || ['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(el.tagName)) continue;
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden') continue;
      nodes.push({ n, start: full.length }); full += norm(n.textContent);
    }
    const at = full.indexOf(want);
    if (at < 0) return null;
    const end = at + want.length;
    const loc = (pos) => {
      for (let k = nodes.length - 1; k >= 0; k--) if (nodes[k].start <= pos) {
        return [nodes[k].n, Math.min(pos - nodes[k].start, nodes[k].n.textContent.length)];
      }
    };
    const r = document.createRange();
    const [sn, so] = loc(at); const [en, eo] = loc(end);
    r.setStart(sn, so); r.setEnd(en, eo);
    const lines = [];
    for (const b of r.getClientRects()) {
      if (b.width < 2 || b.height < 2) continue;
      const y = b.top + scrollY;
      const same = lines.find((l) => Math.abs(l[1] - y) < b.height * 0.5);
      if (same) { const x2 = Math.max(same[0] + same[2], b.left + b.width); same[0] = Math.min(same[0], b.left); same[2] = x2 - same[0]; same[3] = Math.max(same[3], b.height); }
      else lines.push([b.left + scrollX, y, b.width, b.height]);
    }
    return lines.map((l) => l.map((v) => Math.round(v)));
  }, f);
  if (!boxes || !boxes.length) console.error(`  ! not found: ${f}`);
  else finds[f] = boxes;
}
const fullH = await page.evaluate(() => document.documentElement.scrollHeight);
// --around N: keep only N CSS px above the first quote and below the last (smaller PNG at high --scale)
let y0 = 0, y1 = Math.min(fullH, maxH);
const ys = Object.values(finds).flat();
if (opt.around && ys.length) {
  y0 = Math.max(0, Math.min(...ys.map((b) => b[1])) - +opt.around);
  y1 = Math.min(fullH, Math.max(...ys.map((b) => b[1] + b[3])) + +opt.around);
  for (const k of Object.keys(finds)) finds[k] = finds[k].map((b) => [b[0], b[1] - y0, b[2], b[3]]);
}
const h = y1 - y0;
fs.mkdirSync(path.dirname(opt.out), { recursive: true });
await page.screenshot({ path: opt.out, clip: { x: 0, y: y0, width, height: h }, fullPage: true });
fs.writeFileSync(opt.out.replace(/\.png$/, '.json'), JSON.stringify({ url: opt.url, width, height: h, scale, y0, finds }, null, 1));
console.log(`${opt.out}: ${width}x${h} @${scale}x, ${Object.keys(finds).length}/${opt.find.length} quotes found`);
await browser.close();
