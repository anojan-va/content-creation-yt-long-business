// compose/hyperframes/build.mjs — writes a HyperFrames composition (index.html + assets/) for a reel spec.
// The 3D render is the bottom video clip, the mix is the audio clip, and the motion graphics on top are HTML/CSS
// animated by one paused GSAP timeline registered on window.__timelines.root (the HyperFrames contract), so
// `npx hyperframes preview` can scrub it and `npx hyperframes render` captures it frame by frame.
import fs from 'node:fs';
import path from 'node:path';
import { isHighlight } from '../reel-spec.mjs';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const n = (x) => +(+x).toFixed(3);

export function writeHyperframes(spec, outDir, kitRoot) {
  const A = path.join(outDir, 'assets'); fs.mkdirSync(A, { recursive: true });
  const cp = (src, name) => { fs.copyFileSync(src, path.join(A, name)); return `assets/${name}`; };
  const video = cp(spec.video, 'video.mp4');
  const audio = spec.audio ? cp(spec.audio, 'mix' + path.extname(spec.audio)) : null;
  const nm = (p) => path.join(kitRoot, 'node_modules', p);
  cp(nm('gsap/dist/gsap.min.js'), 'gsap.min.js');
  cp(nm('@fontsource/anton/files/anton-latin-400-normal.woff2'), 'anton.woff2');
  cp(nm('@fontsource/nunito/files/nunito-latin-900-normal.woff2'), 'nunito-900.woff2');

  const { width: W, height: H, duration: D, theme: T } = spec, k = W / 1080;
  const px = (v) => `${Math.round(v * k)}px`;
    const caps = spec.captions.map((p, i) => `    <div id="cap${i}" class="cap" style="top:${(p.y * 100).toFixed(1)}%">${p.words.map((w, j) => `<span id="cap${i}w${j}" class="w${isHighlight(spec, w.text) ? ' hl' : ''}">${esc(w.text)}</span>`).join(' ')}</div>`).join('\n');
  const hook = spec.hook ? `
  <div id="hook" class="layer">
    <div class="hook-wrap"><div id="hookTop" class="hook-top">${esc(spec.hook.top || 'WHAT IF')}</div>
    ${spec.hook.line ? `<div id="hookLine" class="hook-line">${esc(spec.hook.line)}</div>` : ''}
    ${spec.hook.hi ? `<div id="hookHi" class="hook-hi"><span>${esc(spec.hook.hi)}</span></div>` : ''}</div>
  </div>` : '';
  const capStart = spec.captions.length ? spec.captions[0].start : 0, capEnd = spec.captions.length ? spec.captions[spec.captions.length - 1].end : 0;
  const capLayer = spec.captions.length ? `
  <div id="captions" class="layer">
${caps}
  </div>` : '';
  const cta = spec.cta ? `
  <div id="cta" class="layer">
    <div class="cta-wrap"><div id="ctaPill" class="cta-pill">${esc(spec.cta.line)}</div>${spec.cta.sub ? `<div id="ctaSub" class="cta-sub">${esc(spec.cta.sub)}</div>` : ''}<div id="ctaArrow" class="cta-arrow">▼</div></div>
  </div>` : '';
  const prog = spec.progress ? `
  <div id="progress" class="layer"><div class="bar-bg"><div id="bar" class="bar"></div></div></div>` : '';

  // timeline: all positions are absolute seconds on the root timeline
  const js = [];
  if (spec.hook) {
    const h = spec.hook, t0 = h.start;
    js.push(`tl.fromTo('#hookTop', { scale: 2.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(2)' }, ${n(t0)});`);
    js.push(`tl.fromTo('#hook .hook-wrap', { x: -16 }, { x: 16, duration: 0.05, repeat: 7, yoyo: true, ease: 'none' }, ${n(t0)}); tl.set('#hook .hook-wrap', { x: 0 }, ${n(t0 + 0.4)});`);
    if (h.line) js.push(`tl.fromTo('#hookLine', { scale: 0.2, opacity: 0, y: 40 }, { scale: 1, opacity: 1, y: 0, duration: 0.32, ease: 'back.out(2.2)' }, ${n(t0 + 0.22)});`);
    if (h.hi) js.push(`tl.fromTo('#hookHi', { scale: 0, rotation: -12 }, { scale: 1, rotation: -3, duration: 0.38, ease: 'back.out(2.5)' }, ${n(t0 + 0.48)});`);
    js.push(`tl.to('#hook .hook-wrap', { scale: 1.06, duration: ${n(Math.max(0.3, h.end - t0 - 1.2))}, ease: 'none' }, ${n(t0 + 0.9)});`);
    js.push(`tl.to('#hook .hook-wrap', { scale: 1.6, opacity: 0, duration: 0.22, ease: 'power2.in' }, ${n(h.end - 0.22)});`);
  }
  spec.captions.forEach((p, i) => {
    js.push(`tl.fromTo('#cap${i}', { opacity: 0, scale: 0.7, y: 24 }, { opacity: 1, scale: 1, y: 0, duration: 0.14, ease: 'back.out(2)' }, ${n(p.start)});`);
    p.words.forEach((w, j) => js.push(`tl.fromTo('#cap${i}w${j}', { color: '${T.white}', scale: 1 }, { color: '${T.hot}', scale: 1.12, duration: 0.08 }, ${n(w.start)}); tl.to('#cap${i}w${j}', { color: '${T.white}', scale: 1, duration: 0.1 }, ${n(Math.max(w.start + 0.09, w.end))});`));
    js.push(`tl.to('#cap${i}', { opacity: 0, duration: 0.08 }, ${n(p.end - 0.08)});`);
  });
  if (spec.cta) {
    const a = spec.cta.at;
    js.push(`tl.fromTo('#ctaPill', { scale: 0, rotation: 8 }, { scale: 1, rotation: -2, duration: 0.45, ease: 'back.out(2.4)' }, ${n(a)});`);
    js.push(`tl.fromTo('#ctaSub', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.3 }, ${n(a + 0.3)});`);
    js.push(`tl.fromTo('#ctaArrow', { opacity: 0, y: -20 }, { opacity: 1, y: 20, duration: 0.45, ease: 'sine.inOut', repeat: ${Math.max(1, Math.floor((D - a - 0.6) / 0.45))}, yoyo: true }, ${n(a + 0.6)});`);
  }
  if (spec.progress) js.push(`tl.fromTo('#bar', { scaleX: 0 }, { scaleX: 1, duration: ${n(D)}, ease: 'none' }, 0);`);

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${esc(spec.title)}</title>
<style>
@font-face { font-family: 'Anton'; src: url(assets/anton.woff2) format('woff2'); }
@font-face { font-family: 'Nunito'; font-weight: 900; src: url(assets/nunito-900.woff2) format('woff2'); }
html, body { margin: 0; background: #000; }
#root { position: relative; width: ${W}px; height: ${H}px; overflow: hidden; background: #000; }
.clip { position: absolute; inset: 0; }
#bg { width: 100%; height: 100%; object-fit: cover; }
.layer { position: absolute; inset: 0; pointer-events: none; }
.hook-wrap { position: absolute; left: 0; right: 0; top: ${(H * 0.27 | 0)}px; text-align: center; transform-origin: 50% 40%; }
.hook-top { font: 400 ${px(96)}/1 Anton, Impact, sans-serif; color: ${T.hot}; letter-spacing: ${px(6)}; -webkit-text-stroke: ${px(10)} ${T.ink}; paint-order: stroke fill; }
.hook-line { margin: ${px(14)} ${px(50)} 0; font: 400 ${px(150)}/0.98 Anton, Impact, sans-serif; color: ${T.white}; -webkit-text-stroke: ${px(16)} ${T.ink}; paint-order: stroke fill; text-shadow: 0 ${px(10)} ${px(30)} rgba(0,0,0,.45); }
.hook-hi { margin-top: ${px(26)}; display: inline-block; }
.hook-hi span { display: inline-block; padding: ${px(6)} ${px(36)} ${px(10)}; background: ${T.red}; border-radius: ${px(18)}; font: 400 ${px(150)}/1.05 Anton, Impact, sans-serif; color: ${T.white}; box-shadow: 0 ${px(16)} ${px(40)} rgba(0,0,0,.45); }
.cap { position: absolute; left: ${px(40)}; right: ${px(40)}; transform: translateY(-50%); text-align: center; font: 400 ${px(96)}/1.04 Anton, Impact, sans-serif; text-transform: uppercase; color: ${T.white}; -webkit-text-stroke: ${px(14)} ${T.ink}; paint-order: stroke fill; text-shadow: 0 ${px(8)} ${px(24)} rgba(0,0,0,.5); opacity: 0; }
.cap .w { display: inline-block; margin: 0 0.1em; }
.cap .w.hl { color: ${T.hot}; }
.cta-wrap { position: absolute; left: 0; right: 0; top: ${(H * 0.56 | 0)}px; text-align: center; }
.cta-pill { display: inline-block; padding: ${px(18)} ${px(70)} ${px(22)}; background: ${T.hot}; color: ${T.ink}; border-radius: ${px(40)}; font: 400 ${px(130)}/1 Anton, Impact, sans-serif; box-shadow: 0 ${px(20)} ${px(60)} rgba(0,0,0,.5); }
.cta-sub { margin-top: ${px(26)}; font: 900 ${px(54)}/1.1 Nunito, sans-serif; color: ${T.white}; -webkit-text-stroke: ${px(8)} ${T.ink}; paint-order: stroke fill; }
.cta-arrow { margin-top: ${px(18)}; font: 900 ${px(70)}/1 Nunito, sans-serif; color: ${T.hot}; -webkit-text-stroke: ${px(6)} ${T.ink}; paint-order: stroke fill; }
.bar-bg { position: absolute; left: ${px(40)}; right: ${px(40)}; top: ${px(36)}; height: ${px(10)}; border-radius: ${px(5)}; background: rgba(255,255,255,.22); overflow: hidden; }
.bar { width: 100%; height: 100%; background: ${T.hot}; transform-origin: 0 50%; }
</style></head>
<body>
<div id="root" data-composition-id="root" data-width="${W}" data-height="${H}" data-start="0" data-duration="${n(D)}">
  <video id="bg" class="clip" src="${video}" data-start="0" data-duration="${n(D)}" data-track-index="0" muted playsinline></video>
  ${audio ? `<audio id="mix" src="${audio}" data-start="0" data-duration="${n(D)}" data-track-index="1" data-volume="1"></audio>` : ''}${hook}${capLayer}${cta}${prog}
  <script src="assets/gsap.min.js"></script>
  <script>
    const tl = gsap.timeline({ paused: true });
    ${js.join('\n    ')}
    window.__timelines = window.__timelines || {};
    window.__timelines['root'] = tl;
  </script>
</div>
</body></html>
`;
  fs.writeFileSync(path.join(outDir, 'index.html'), html);
  fs.writeFileSync(path.join(outDir, 'reel.json'), JSON.stringify(spec, null, 2));
  return path.join(outDir, 'index.html');
}
