// engine/mograph.js — bold motion graphics for "What if…?" reels, drawn on the 2D canvas over 2D or 3D shots
// (use them in a shot's draw() or a 3D shot's overlay()). Logical units, t = seconds into the shot.
// Every element animates IN on its own (pop / slide / type-on) and can animate OUT with `out` (seconds into the shot).
import { E, V, clamp, lerp, prog, ease, alpha, shade, rr, seg, circle, ring, text, measure, glow, linGrad, FONTS } from './core.js';

export const MG = { hot: '#ffd23f', red: '#ff3b3b', cyan: '#3fe0ff', white: '#ffffff', ink: '#0a0b10', panel: 'rgba(8,10,20,.78)' };
const inOut = (t, at, out, d = 0.35) => (t < at ? 0 : out != null && t > out ? clamp(1 - (t - out) / d) : 1) * ease.outBack(prog(t, at, at + d));
const appear = (t, at, out, d = 0.3) => clamp(prog(t, at, at + d)) * (out != null ? clamp(1 - (t - out) / d) : 1);

// "WHAT IF" hook slam: two lines punch in with a shake, the key word in a highlight box.
// whatIf(g, t, { top:'WHAT IF', line:'THE MOON', hi:'DISAPPEARED?', at:0, y })
export function whatIf(g, t, o = {}) {
  const { top = 'WHAT IF', line = '', hi = '', at = 0, out = null, y = V(E.H * 0.42, E.H * 0.36), color = MG.white, hiColor = MG.hot, size = V(150, 150) } = o;
  const k1 = inOut(t, at, out, 0.3), k2 = inOut(t, at + 0.25, out, 0.3), k3 = inOut(t, at + 0.5, out, 0.35); if (k1 <= 0) return;
  const sh = t - at < 0.6 ? Math.sin((t - at) * 70) * 10 * (1 - (t - at) / 0.6) : 0;
  g.save(); g.translate(E.W / 2 + sh, y);
  g.save(); g.scale(lerp(2.4, 1, clamp(k1)), lerp(2.4, 1, clamp(k1))); g.globalAlpha = clamp(k1); text(g, top, 0, 0, { size: size * 0.62, font: FONTS.impact, weight: 400, color: hiColor, stroke: 14, strokeColor: MG.ink, spacing: 6 }); g.restore();
  if (line) { g.save(); g.globalAlpha = clamp(k2); g.translate(0, size * 0.78); g.scale(k2, k2); text(g, line, 0, 0, { size, font: FONTS.impact, weight: 400, color, stroke: 16, strokeColor: MG.ink }); g.restore(); }
  if (hi) { g.save(); g.translate(0, size * (line ? 1.72 : 0.9)); const w = measure(g, hi, size, FONTS.impact, 400) + 60; g.scale(clamp(k3), clamp(k3)); g.rotate(-0.03); g.fillStyle = MG.red; rr(g, -w / 2, -size * 0.58, w * clamp(k3 * 1.2), size * 1.12, 16); g.fill(); text(g, hi, 0, 4, { size, font: FONTS.impact, weight: 400, color: MG.white }); g.restore(); }
  g.restore();
}
// big kinetic line: words pop in one after another (optionally timed to the voice with wordTimes = [t0, t1, …] in shot seconds)
export function kinetic(g, t, words, o = {}) {
  const { x = E.W / 2, y = E.H / 2, size = V(110, 120), at = 0, stagger = 0.12, wordTimes = null, out = null, color = MG.white, hi = [], hiColor = MG.hot, maxW = E.W * 0.86, lineH = 1.08 } = o;
  const ws = typeof words === 'string' ? words.split(' ') : words; const sp = size * 0.28; const lines = [[]]; let lw = 0;
  ws.forEach(w => { const ww = measure(g, w, size, FONTS.impact, 400); if (lw + ww > maxW && lines[lines.length - 1].length) { lines.push([]); lw = 0; } lines[lines.length - 1].push({ w, ww }); lw += ww + sp; });
  let idx = 0; lines.forEach((L, li) => { const tot = L.reduce((a, b) => a + b.ww, 0) + sp * (L.length - 1); let cx = x - tot / 2; const cy = y + (li - (lines.length - 1) / 2) * size * lineH;
    L.forEach(({ w, ww }) => { const t0 = wordTimes ? wordTimes[idx] ?? at : at + idx * stagger; const k = inOut(t, t0, out, 0.28); if (k > 0) { g.save(); g.translate(cx + ww / 2, cy + (1 - clamp(k)) * size * 0.4); g.scale(k, k); g.globalAlpha = clamp(k * 1.5); const isHi = hi.includes(idx) || hi.includes(w.replace(/[^\w]/g, '').toUpperCase()); text(g, w, 0, 0, { size, font: FONTS.impact, weight: 400, color: isHi ? hiColor : color, stroke: size * 0.13, strokeColor: MG.ink }); g.restore(); } cx += ww + sp; idx++; }); });
}
// rolling number: counter(g, t, { from:0, to:384400, at, dur, x, y, prefix, suffix, label, decimals, size })
export function counter(g, t, o = {}) {
  const { from = 0, to = 100, at = 0, dur = 1.4, x = E.W / 2, y = E.H / 2, prefix = '', suffix = '', label = '', decimals = 0, size = V(150, 160), color = MG.hot, out = null } = o;
  const a = appear(t, at, out); if (a <= 0) return; const v = lerp(from, to, ease.out(prog(t, at, at + dur)));
  const s = v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  g.save(); g.globalAlpha = a; const pop = 1 + 0.08 * Math.sin(clamp(prog(t, at + dur - 0.1, at + dur + 0.25)) * Math.PI);
  g.translate(x, y); g.scale(pop, pop); text(g, prefix + s + suffix, 0, 0, { size, font: FONTS.impact, weight: 400, color, stroke: size * 0.12, strokeColor: MG.ink });
  if (label) text(g, label.toUpperCase(), 0, size * 0.78, { size: size * 0.3, font: FONTS.ui, weight: 900, color: MG.white, spacing: 4, stroke: 8, strokeColor: MG.ink }); g.restore();
}
// rounded info chip (top-left "DAY 1", "+12 HOURS", "YEAR 1,000")
export function chip(g, t, str, o = {}) {
  const { x = V(80, 60), y = V(80, 260), at = 0, out = null, bg = MG.red, color = MG.white, size = V(46, 52), align = 'left', icon = null } = o; const a = appear(t, at, out, 0.25); if (a <= 0) return;
  const w = measure(g, str, size, FONTS.ui, 900) + size * (icon ? 2.1 : 1.1), h = size * 1.6; const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  g.save(); g.globalAlpha = a; g.translate(lerp(-40, 0, ease.out(a)), 0); g.fillStyle = bg; rr(g, x0, y - h / 2, w, h, h / 2); g.fill();
  if (icon) { circle(g, x0 + h * 0.5, y, h * 0.2, color); }
  text(g, str, x0 + (icon ? size * 1.55 : size * 0.55), y + 2, { size, font: FONTS.ui, weight: 900, color, align: 'left' }); g.restore();
}
// callout line from a point (e.g. W.toScreen of a 3D object) to a label: callout(g, t, [px, py], 'TIDES SHRINK 70%', { dx, dy })
export function callout(g, t, pt, str, o = {}) {
  const { at = 0, out = null, dx = V(260, 200), dy = V(-180, -220), color = MG.hot, size = V(46, 54), sub = '' } = o; const a = appear(t, at, out, 0.2); if (a <= 0 || !pt) return;
  const [px, py] = pt, ex = px + dx, ey = py + dy, draw = ease.out(prog(t, at, at + 0.45)), tx = clamp(prog(t, at + 0.35, at + 0.7));
  g.save(); g.globalAlpha = a; ring(g, px, py, 16 + 10 * Math.sin(t * 5), 4, color); circle(g, px, py, 7, color);
  const mx = px + dx * 0.55, my = ey; const pts = [[px, py], [mx, my], [ex, ey]]; const L1 = Math.hypot(mx - px, my - py), L2 = Math.abs(ex - mx), d = draw * (L1 + L2);
  const path = d < L1 ? [[px, py], [lerp(px, mx, d / L1), lerp(py, my, d / L1)]] : [[px, py], [mx, my], [lerp(mx, ex, (d - L1) / L2), ey]]; seg(g, path, 5, color);
  if (tx > 0) { g.globalAlpha = a * tx; const al = dx >= 0 ? 'left' : 'right', off = dx >= 0 ? 18 : -18; text(g, str, ex + off, ey - 4, { size, font: FONTS.impact, weight: 400, color: MG.white, align: al, stroke: 10, strokeColor: MG.ink }); if (sub) text(g, sub, ex + off, ey + size * 0.8, { size: size * 0.55, font: FONTS.ui, weight: 900, color, align: al, stroke: 7, strokeColor: MG.ink }); }
  g.restore();
}
// consequence timeline rail: steps([{label:'1 HOUR', text:'Tides stop'}, …], { at, every, active })
export function steps(g, t, items, o = {}) {
  const { at = 0, every = 0.5, x = V(E.W * 0.1, 110), y = V(E.H * 0.25, E.H * 0.3), gap = V(150, 190), size = V(46, 52), color = MG.hot, out = null } = o;
  items.forEach((it, i) => { const t0 = at + i * every, a = appear(t, t0, out, 0.3); if (a <= 0) return; const yy = y + i * gap; g.save(); g.globalAlpha = a; g.translate(lerp(-60, 0, ease.out(a)), 0);
    if (i < items.length - 1) { const k = ease.inOut(prog(t, t0 + 0.2, t0 + every)); seg(g, [[x, yy + 26], [x, yy + 26 + (gap - 52) * k]], 6, alpha(color, 0.6)); }
    circle(g, x, yy, 22, color); circle(g, x, yy, 10, MG.ink); text(g, it.label, x + 50, yy - size * 0.35, { size: size * 0.62, font: FONTS.ui, weight: 900, color, align: 'left', spacing: 3, stroke: 6, strokeColor: MG.ink });
    text(g, it.text, x + 50, yy + size * 0.42, { size, font: FONTS.impact, weight: 400, color: MG.white, align: 'left', stroke: 9, strokeColor: MG.ink }); g.restore(); });
}
// horizontal "how much" bar: meterBar(g, t, { label, value 0..1, at, x, y, w, color, text })
export function meterBar(g, t, o = {}) {
  const { label = '', value = 0.5, at = 0, out = null, x = E.W * 0.12, y = E.H * 0.7, w = E.W * 0.76, h = V(34, 40), color = MG.hot, valueText = null } = o; const a = appear(t, at, out); if (a <= 0) return; const k = ease.out(prog(t, at + 0.15, at + 1.1)) * value;
  g.save(); g.globalAlpha = a; text(g, label.toUpperCase(), x, y - h * 1.1, { size: h * 1.1, font: FONTS.ui, weight: 900, color: MG.white, align: 'left', stroke: 7, strokeColor: MG.ink });
  g.fillStyle = 'rgba(255,255,255,.18)'; rr(g, x, y, w, h, h / 2); g.fill(); g.fillStyle = linGrad(g, x, 0, x + w, 0, [shade(color, -0.25), color]); rr(g, x, y, Math.max(h, w * k), h, h / 2); g.fill();
  text(g, valueText ?? `${Math.round(k * 100)}%`, x + w, y - h * 1.1, { size: h * 1.1, font: FONTS.impact, weight: 400, color, align: 'right', stroke: 7, strokeColor: MG.ink }); g.restore();
}
// targeting reticle around a point (pulse + rotating ticks)
export function reticle(g, t, pt, o = {}) {
  const { r = 90, at = 0, out = null, color = MG.cyan, label = '' } = o; const a = appear(t, at, out, 0.25); if (a <= 0 || !pt) return; const [x, y] = pt; const rr2 = r * lerp(1.8, 1, ease.out(a));
  g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(t * 0.6); g.strokeStyle = color; g.lineWidth = 5; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(0, 0, rr2, i * Math.PI / 2 + 0.2, i * Math.PI / 2 + 1.2); g.stroke(); } g.rotate(-t * 0.6);
  for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2; seg(g, [[Math.cos(an) * rr2 * 1.15, Math.sin(an) * rr2 * 1.15], [Math.cos(an) * rr2 * 1.35, Math.sin(an) * rr2 * 1.35]], 5, color); }
  if (label) text(g, label, 0, rr2 * 1.6, { size: V(38, 44), font: FONTS.ui, weight: 900, color, stroke: 7, strokeColor: MG.ink, spacing: 3 }); g.restore();
}
// full-frame punctuation: flash(g, t, at) white pop; glitch(g, t, at, dur) RGB-split slices of what is already drawn
export function flash(g, t, at = 0, dur = 0.35, color = '#ffffff') { const k = prog(t, at, at + dur); if (t < at || k >= 1) return; g.save(); g.globalAlpha = (1 - k) ** 2; g.fillStyle = color; g.fillRect(-E.W, -E.H, E.W * 3, E.H * 3); g.restore(); }
export function glitch(g, t, at = 0, dur = 0.4, amount = 1) {
  if (t < at || t > at + dur) return; const cv = g.canvas; const PX = E.PX; const n = 7; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < n; i++) { const s = Math.sin((t * 60 + i) * 12.9898) * 43758.5453, r = s - Math.floor(s); const y = Math.floor(r * cv.height), h = Math.max(4, Math.floor(cv.height * 0.03 * (1 + r * 2))); const dx = (r - 0.5) * 80 * PX * amount; g.drawImage(cv, 0, y, cv.width, h, dx, y, cv.width, h); }
  g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.25 * amount; g.fillStyle = '#ff0040'; g.fillRect(6 * PX, 0, cv.width, cv.height); g.restore();
}
// cinematic letter "scan" title, e.g. year stamps: stamp(g, t, 'YEAR 3000', { at, x, y })
export function stamp(g, t, str, o = {}) {
  const { at = 0, out = null, x = E.W / 2, y = V(E.H * 0.18, E.H * 0.2), size = V(64, 72), color = MG.white } = o; if (t < at) return; const n = Math.floor(clamp(prog(t, at, at + str.length * 0.04)) * str.length); const a = out != null ? clamp(1 - (t - out) / 0.3) : 1; if (a <= 0) return;
  const fit = Math.min(size, size * E.W * 0.88 / (measure(g, str, size, FONTS.ui, 900) + str.length * 8)); // shrink long stamps to the frame
  g.save(); g.globalAlpha = a; const s = str.slice(0, n) + (n < str.length && Math.floor(t * 12) % 2 ? '▌' : ''); text(g, s, x, y, { size: fit, font: FONTS.ui, weight: 900, color, spacing: 8 * fit / size, stroke: 8, strokeColor: MG.ink }); g.restore();
}
// warning banner across the frame ("WARNING: TIDES COLLAPSING")
export function banner(g, t, str, o = {}) {
  const { at = 0, out = null, y = V(E.H * 0.82, E.H * 0.62), color = MG.red, size = V(52, 58) } = o; const a = appear(t, at, out, 0.25); if (a <= 0) return; const h = size * 1.9;
  g.save(); g.globalAlpha = a; g.translate(0, y); g.rotate(-0.04); g.fillStyle = color; g.fillRect(-E.W * 0.2, -h / 2, E.W * 1.4 * ease.out(a), h);
  g.save(); g.beginPath(); g.rect(-E.W * 0.2, -h / 2, E.W * 1.4, h); g.clip(); const w = measure(g, str, size, FONTS.impact, 400) + 120; for (let x = -w + ((t * 220) % w); x < E.W + w; x += w) text(g, str, x, 3, { size, font: FONTS.impact, weight: 400, color: MG.white, align: 'left' }); g.restore(); g.restore();
}
// end card: cta(g, t, { at, line:'PART 2?', sub:'Follow for more What Ifs' })
export function cta(g, t, o = {}) {
  const { at = 0, line = 'FOLLOW FOR PART 2', sub = '', y = V(E.H * 0.5, E.H * 0.45) } = o; const k = inOut(t, at, null, 0.4); if (k <= 0) return;
  g.save(); g.translate(E.W / 2, y); g.scale(k, k); const w = measure(g, line, V(90, 96), FONTS.impact, 400) + 100, h = V(150, 160); g.fillStyle = MG.hot; rr(g, -w / 2, -h / 2, w, h, 30); g.fill();
  text(g, line, 0, 4, { size: V(90, 96), font: FONTS.impact, weight: 400, color: MG.ink }); if (sub) text(g, sub, 0, h * 0.85, { size: V(44, 50), font: FONTS.ui, weight: 900, color: MG.white, stroke: 8, strokeColor: MG.ink }); g.restore();
}
// darken edges so overlays read on busy 3D frames
export function scrim(g, o = {}) { const { top = 0.35, bottom = 0.45 } = o; g.save(); if (top) { g.fillStyle = linGrad(g, 0, 0, 0, E.H * 0.35, [`rgba(0,0,0,${top})`, 'rgba(0,0,0,0)']); g.fillRect(0, 0, E.W, E.H * 0.35); } if (bottom) { g.fillStyle = linGrad(g, 0, E.H * 0.6, 0, E.H, ['rgba(0,0,0,0)', `rgba(0,0,0,${bottom})`]); g.fillRect(0, E.H * 0.6, E.W, E.H * 0.4); } g.restore(); }
