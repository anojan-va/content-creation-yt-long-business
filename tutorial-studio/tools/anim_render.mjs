// Render an animated SVG (CSS keyframes or SMIL) or a Lottie JSON to a transparent video, frame-exact.
//
//   node tools/anim_render.mjs --in assets/anim/badge.svg  --dur 3  [--fps 30] [--size 800x400] [--out assets/anim/badge.mov]
//   node tools/anim_render.mjs --in assets/anim/check.json             # Lottie: duration/size/fps from the file
//
// Writes <out>.mov (ProRes 4444 with alpha — use in compose.py, Premiere, DaVinci, CapCut)
//    and <out>.webm (VP9 with alpha — for the web) and <out>_preview.mp4 (over a dark background, to look at).
// Each frame is seeked exactly (lottie goToAndStop / Web Animations currentTime / SVG setCurrentTime),
// so renders are deterministic and never drop frames, however slow the machine is.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const require = createRequire(import.meta.url);
const HERE = path.dirname(new URL(import.meta.url).pathname);
let chromium;
for (const c of [
  'playwright',
  path.join(HERE, '../node_modules/playwright'),
  path.join(HERE, '../../whatif-3d-studio/node_modules/playwright'),
  path.join(HERE, '../../aitrends-2d-studio/node_modules/playwright'),
]) {
  try { ({ chromium } = require(c)); break; } catch {}
}
if (!chromium) throw new Error('Playwright not found. Run ./setup.sh.');

const argv = process.argv.slice(2); const arg = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const input = path.resolve(arg('in'));
const isLottie = input.endsWith('.json');
const outBase = path.resolve(arg('out', input.replace(/\.(svg|json)$/, ''))).replace(/\.(mov|webm|mp4)$/, '');
let fps = Number(arg('fps', 30)), dur = Number(arg('dur', 3)), W, H;

let html;
if (isLottie) {
  const data = JSON.parse(fs.readFileSync(input, 'utf8'));
  fps = Number(arg('fps', data.fr)); W = data.w; H = data.h; dur = (data.op - data.ip) / data.fr;
  const lib = fs.readFileSync(path.join(HERE, '../node_modules/lottie-web/build/player/lottie.min.js'), 'utf8');
  html = `<!doctype html><html><head><style>html,body{margin:0;background:transparent}#a{width:${W}px;height:${H}px}</style></head>
<body><div id=a></div><script>${lib}</script><script>
window.anim = lottie.loadAnimation({container: document.getElementById('a'), renderer: 'svg', loop: false, autoplay: false,
  animationData: ${JSON.stringify(data)}});
window.seek = (t) => anim.goToAndStop(Math.min(t * ${data.fr}, ${data.op - data.ip - 0.001}), true);
</script></body></html>`;
} else {
  const svg = fs.readFileSync(input, 'utf8');
  const m = svg.match(/viewBox="[\d.\-]+ [\d.\-]+ ([\d.]+) ([\d.]+)"/);
  const size = arg('size'); [W, H] = size ? size.split('x').map(Number) : m ? [Number(m[1]), Number(m[2])] : [800, 600];
  html = `<!doctype html><html><head><style>html,body{margin:0;background:transparent}svg{width:${W}px;height:${H}px;display:block}</style></head>
<body>${svg}<script>
window.seek = (t) => {
  for (const a of document.getAnimations()) { a.pause(); a.currentTime = t * 1000; }   // CSS animations/transitions
  for (const s of document.querySelectorAll('svg')) { if (s.pauseAnimations) { s.pauseAnimations(); s.setCurrentTime(t); } }  // SMIL
};
</script></body></html>`;
}

const tmp = fs.mkdtempSync(outBase + '.frames-');
const launch = { args: ['--disable-dev-shm-usage'] };
if (process.env.CHROME_PATH) launch.executablePath = process.env.CHROME_PATH;
const browser = await chromium.launch(launch);
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
await page.setContent(html, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
const N = Math.round(dur * fps);
for (let i = 0; i < N; i++) {
  await page.evaluate(t => window.seek(t), i / fps);
  await page.screenshot({ path: path.join(tmp, `f_${String(i).padStart(5, '0')}.png`), omitBackground: true });
}
await browser.close();

const seq = ['-framerate', String(fps), '-i', path.join(tmp, 'f_%05d.png')];
execFileSync('ffmpeg', ['-y', '-v', 'error', ...seq, '-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le', outBase + '.mov']);
execFileSync('ffmpeg', ['-y', '-v', 'error', ...seq, '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '30', outBase + '.webm']);
execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', `color=c=0x1b1530:s=${W}x${H}:r=${fps}`, ...seq,
  '-filter_complex', '[0][1]overlay=shortest=1,format=yuv420p', '-c:v', 'libx264', '-crf', '18', outBase + '_preview.mp4']);
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`${N} frames, ${W}x${H} @ ${fps}fps -> ${outBase}.mov (alpha), ${outBase}.webm (alpha), ${outBase}_preview.mp4`);
