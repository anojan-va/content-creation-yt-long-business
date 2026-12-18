// library/sets/heavenGate.js — heaven: pastel sky with slowly turning god-rays, fluffy cloud floor, closed golden gate (glowing) centre-back,
// two hanging signs (left / right) and a LONG queue of small men under the RIGHT sign stretching back into the clouds. Left queue stays empty.
// const { GY, CX, leftX, rightX, signs } = heavenGate(g, t, cam, { signL, signR, lineReact: 'stand' | 'facepalm', lineCount: 14, lineExpr, cherubs: true });
// leftX = where the lone man stands (at GY), rightX = front of the long line; signs = [{x, y, w, h}, {…}] boards (left, right).
import { E, V, layer, shade } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL, drawToon, SKINS } from '/engine/toon2d.js';
import { POSES } from '/engine/rig2d.js';
const FACEPALM = { ...POSES.facepalm, eF: [38, -176], hF: [24, -234] };   // arm up to the face; the palm is drawn over the face after the figure
export const heavenGround = () => E.H * V(0.86, 0.8);
const GOLD = '#f5c542', GOLD2 = '#d99a1e';
// puffy cloud band: bumps along y, outer outline only (stroke first, fill over)
function puffRow(g, y, r, col, line, seed = 0, step = 0.9) { g.beginPath(); for (let x = -E.W, i = 0; x < E.W * 2 + r; x += r * step, i++) { const rr_ = r * (0.75 + 0.35 * ((i * 7 + seed) % 5) / 4), yy = y - ((i * 3 + seed) % 4) * r * 0.08; g.moveTo(x + rr_, yy); g.arc(x, yy, rr_, 0, Math.PI * 2); } g.rect(-E.W, y, E.W * 3, E.H * 2); g.strokeStyle = line; g.lineWidth = 8; g.stroke(); g.fillStyle = col; g.fill(); }
function wrapText(g, text, maxW, size, lines = 3) { for (let s = size; s > 14; s -= 2) { g.font = `900 ${s}px Nunito`; const out = []; let cur = ''; for (const w of String(text).split(/\s+/)) { const n = cur ? cur + ' ' + w : w; if (g.measureText(n).width <= maxW || !cur) cur = n; else { out.push(cur); cur = w; } } if (cur) out.push(cur); if (out.length <= lines && out.every(l => g.measureText(l).width <= maxW)) return { out, s }; } return { out: [String(text)], s: 14 }; }
function sign(g, px, side, y, w, h, text, t) { // post at px, arm reaching toward the centre (side = +1 board to the right of post)
  const bx = px + side * (w / 2 + 30); K.box(g, px - 14, y - 70, 28, E.H, GOLD, 8, OL * 0.8); K.el(g, px, y - 80, 22, 22, GOLD, OL * 0.8);
  K.box(g, Math.min(px, bx + side * w / 2) - 10, y - 66, Math.abs(bx + side * w / 2 - px) + 20, 22, GOLD, 8, OL * 0.8);
  g.save(); g.translate(bx, y - 44); g.rotate(Math.sin(t * 1.3 + side) * 0.018);
  for (const s of [-1, 1]) K.ln(g, [[s * (w / 2 - 40), 0], [s * (w / 2 - 40), 26]], 5);
  K.box(g, -w / 2, 26, w, h, GOLD, 18, OL); K.box(g, -w / 2 + 12, 38, w - 24, h - 24, '#fffaf0', 12, OL * 0.6);
  const { out, s } = wrapText(g, text, w - 60, 46); g.fillStyle = '#16141a'; g.textAlign = 'center'; g.textBaseline = 'middle'; const lh = s * 1.12; out.forEach((l, i) => g.fillText(l, 0, 26 + h / 2 + (i - (out.length - 1) / 2) * lh + 2));
  g.restore(); return { x: bx - w / 2, y: y - 18, w, h };
}
function gate(g, cx, by, w, h, t) {
  const pw = 46, dw = (w - pw * 2) / 2, top = by - h;
  g.save(); const gl = g.createRadialGradient(cx, by - h * 0.55, 20, cx, by - h * 0.55, w * 1.3); const pu = 0.85 + Math.sin(t * 2) * 0.15; gl.addColorStop(0, `rgba(255,244,190,${0.9 * pu})`); gl.addColorStop(0.5, `rgba(255,236,170,${0.35 * pu})`); gl.addColorStop(1, 'rgba(255,236,170,0)'); g.fillStyle = gl; g.fillRect(cx - w * 1.4, by - h * 1.6, w * 2.8, h * 1.9); g.restore();
  for (const s of [-1, 1]) { const dx = cx + (s < 0 ? -dw : 0); // two closed doors
    g.save(); g.beginPath(); g.rect(dx, top - 60, dw, h + 60); g.clip();
    for (let k = 0; k <= 6; k++) { const x = dx + 10 + k * (dw - 20) / 6, arc = top + 40 + Math.pow(Math.abs((x - cx) / dw), 1.6) * -50 + 60; K.ln(g, [[x, by], [x, arc]], 13); K.ln(g, [[x, by], [x, arc]], 6, GOLD); g.beginPath(); g.moveTo(x - 9, arc + 4); g.lineTo(x, arc - 18); g.lineTo(x + 9, arc + 4); g.closePath(); K.inkFill(g, GOLD, 3.5); }
    g.restore();
    for (const yy of [by - 40, by - h * 0.45, top + 130]) K.box(g, dx, yy - 9, dw, 18, GOLD, 6, OL * 0.6);
    for (const k of [0.3, 0.7]) { g.beginPath(); g.arc(dx + dw * k, by - h * 0.45 - 60, 26, 0, Math.PI * 2); g.strokeStyle = '#16141a'; g.lineWidth = 12; g.stroke(); g.strokeStyle = GOLD; g.lineWidth = 6; g.stroke(); }
  }
  K.ln(g, [[cx, by], [cx, top + 110]], 9); // seam where the doors meet (closed)
  g.beginPath(); g.moveTo(cx - w / 2 + pw, top + 120); g.quadraticCurveTo(cx, top - 70, cx + w / 2 - pw, top + 120); g.lineTo(cx + w / 2 - pw, top + 150); g.quadraticCurveTo(cx, top - 30, cx - w / 2 + pw, top + 150); g.closePath(); K.inkFill(g, GOLD, OL * 0.8);
  K.el(g, cx, top + 30, 34, 34, GOLD, OL * 0.8); K.el(g, cx, top + 30, 15, 15, '#fff1a8', OL * 0.5); K.el(g, cx, by - h * 0.45, 30, 30, GOLD, OL * 0.7); // medallions (top, lock)
  for (const s of [-1, 1]) { const px = cx + s * (w / 2 - pw / 2); K.box(g, px - pw / 2, top + 40, pw, h - 40, GOLD, 8, OL); K.ln(g, [[px - 8, top + 70], [px - 8, by - 30]], 6, '#fff1a8'); K.box(g, px - pw / 2 - 10, top + 26, pw + 20, 26, GOLD2, 8, OL * 0.7); K.box(g, px - pw / 2 - 10, by - 24, pw + 20, 24, GOLD2, 6, OL * 0.7); K.el(g, px, top + 2, 26, 26, GOLD, OL * 0.8); K.el(g, px - 7, top - 6, 7, 7, '#fff1a8', 0); }
}
function cherub(g, x, y, t, s = 1, f = 1) { const b = Math.sin(t * 2.2 + x) * 10, fl = Math.sin(t * 14 + x) * 0.35; g.save(); g.translate(x, y + b); g.scale(s * f, s);
  for (const k of [-1, 1]) { g.save(); g.translate(k * 14, -6); g.rotate(k * (0.5 + fl)); g.beginPath(); g.ellipse(k * 26, -10, 28, 16, k * -0.4, 0, Math.PI * 2); K.inkFill(g, '#ffffff', OL * 0.6); g.restore(); }
  K.el(g, 0, 12, 22, 24, '#f6c9a8', OL * 0.7); K.el(g, 4, -26, 24, 24, '#f6c9a8', OL * 0.7); K.ln(g, [[-4, -28], [-4, -24]], 4); K.ln(g, [[10, -28], [10, -24]], 4); g.beginPath(); g.arc(4, -20, 7, 0.2, Math.PI - 0.2); g.strokeStyle = '#16141a'; g.lineWidth = 3; g.stroke();
  g.beginPath(); g.ellipse(4, -58, 20, 6, 0, 0, Math.PI * 2); g.strokeStyle = '#16141a'; g.lineWidth = 9; g.stroke(); g.strokeStyle = GOLD; g.lineWidth = 5; g.stroke(); g.restore(); }
const LINE_CH = [ // varied men for the queue (deterministic)
  { skin: 'light', hair: 'short', hairColor: 'brown', top: 'shirt', color: '#3a6ea5', legs: '#2a2e3a' }, { skin: 'tan', hair: 'buzz', top: 'tshirt', color: '#e8453c', legs: '#3a3e4a', facial: 'stubble' },
  { skin: 'brown', hair: 'none', top: 'suit', color: '#4a4f5c', color2: '#ffffff', legs: '#4a4f5c' }, { skin: 'white', hair: 'side', hairColor: 'black', top: 'sweater', color: '#3fb950', legs: '#5a3a26' },
  { skin: 'light', hair: 'messy', hairColor: 'grey', top: 'shirt', color: '#ffd23f', legs: '#3a6ea5', age: 'old' }, { skin: 'dark', hair: 'buzz', top: 'hoodie', color: '#8a5ad6', legs: '#26252b' },
  { skin: 'tan', hair: 'spiky', hairColor: 'black', top: 'jacket', color: '#a8693e', color2: '#ffffff', legs: '#2a3a6a', facial: 'mustache' }, { skin: 'light', hair: 'none', top: 'tshirt', color: '#ffffff', legs: '#3a3e4a', facial: 'beard', build: 'big' },
];
export function heavenGate(g, t, cam, o = {}) {
  const GY = heavenGround(), CX = E.W / 2, HY = GY - V(420, 700), sw = V(440, 380), sh = V(230, 240), sy = GY - V(860, 900);
  const leftX = CX - V(470, 280), rightX = CX + V(420, 250);
  layer(g, cam, 0.1, g => { const gr = g.createLinearGradient(0, -E.H * 0.3, 0, GY); gr.addColorStop(0, '#b9c8ff'); gr.addColorStop(0.45, '#f6d2f0'); gr.addColorStop(1, '#fff2d6'); g.fillStyle = gr; g.fillRect(-E.W, -E.H, E.W * 3, E.H * 3);
    g.save(); g.translate(CX, HY - V(420, 560)); g.rotate(t * 0.06); g.fillStyle = 'rgba(255,252,225,.33)'; for (let k = 0; k < 14; k++) { const a = k * Math.PI * 2 / 14, d = 0.07 + (k % 3) * 0.025; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - d) * 3200, Math.sin(a - d) * 3200); g.lineTo(Math.cos(a + d) * 3200, Math.sin(a + d) * 3200); g.closePath(); g.fill(); } g.restore();
    for (let i = 0; i < 4; i++) K.cloud(g, -E.W * 0.4 + i * E.W * 0.6 + ((t * 8) % 60), HY - V(560, 760) + (i % 2) * 140, 1.1 + (i % 2) * 0.4, 'rgba(255,255,255,.75)');
    for (let i = 0; i < 16; i++) { const x = -E.W * 0.5 + ((i * 263) % (E.W * 2)), y = HY - 120 - ((i * 149) % V(700, 1100)), k = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7), r = 7 + k * 7; g.fillStyle = `rgba(255,255,255,${0.5 + 0.5 * k})`; g.beginPath(); g.moveTo(x, y - r * 2); g.quadraticCurveTo(x, y, x + r * 2, y); g.quadraticCurveTo(x, y, x, y + r * 2); g.quadraticCurveTo(x, y, x - r * 2, y); g.quadraticCurveTo(x, y, x, y - r * 2); g.fill(); }
    puffRow(g, HY - 40, 90, '#f3e9fb', 'rgba(190,170,225,.55)', 1); });
  layer(g, cam, 0.5, g => { gate(g, CX, HY + 30, V(380, 320), V(640, 600), t); puffRow(g, HY + 10, 60, '#f8f2fd', 'rgba(190,170,225,.6)', 3, 0.85);
    if (o.cherubs !== false) { cherub(g, CX - V(300, 215), HY - V(520, 470), t, 0.9, 1); cherub(g, CX + V(300, 215), HY - V(480, 440), t + 1.3, 0.8, -1); } });
  layer(g, cam, 0.75, g => { puffRow(g, HY + 90, 85, '#fbf8ff', 'rgba(185,165,220,.55)', 2); puffRow(g, HY + V(200, 230), 110, '#ffffff', 'rgba(185,165,220,.5)', 4); });
  let signs; layer(g, cam, 0.9, g => { signs = [sign(g, CX - V(760, 495), 1, sy, sw, sh, o.signL || 'MEN WHO WERE BOSS AT HOME', t), sign(g, CX + V(760, 495), -1, sy, sw, sh, o.signR || 'MEN CONTROLLED BY THEIR WIVES', t)];
    puffRow(g, HY + V(300, 340), 120, '#ffffff', 'rgba(185,165,220,.45)', 6); });
  layer(g, cam, 1, g => { // the long queue under the right sign, back to front
    const n = o.lineCount ?? 14, fp = o.lineReact === 'facepalm', vx = CX + V(700, 440), qy = HY + V(60, 70), s0 = V(1, 0.95), zs = 0.32; // perspective: z grows backwards
    const P = (i, w) => { const z = 1 + i * zs; return { x: vx + (rightX - vx) / z + w / z, y: qy + (GY - qy) / z, s: s0 / z }; };
    for (let k = 6; k >= 0; k--) { const p = P(n + k, k % 2 ? 40 : -40); drawToon(g, { ...p, ch: { skin: '#e9e2f4', hair: 'none', top: 'none' }, pose: 'stand', alpha: 0.6 * (1 - k / 7), shadow: false, facing: -1, t }); }
    { const p = P(n + 5, 0); g.save(); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(p.x + 30, p.y - 10, 150, 46, 0, 0, Math.PI * 2); g.ellipse(p.x - 40, p.y + 14, 90, 30, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
    for (let i = n - 1; i >= 0; i--) { const p = P(i, i % 2 ? 40 : -30), ch = LINE_CH[(i * 5 + 3) % LINE_CH.length];
      const ex = o.lineExpr || (fp ? (i % 3 === 1 ? 'angry' : 'bored') : ['bored', 'sad', 'neutral', 'deadpan'][i % 4]);
      const palm = fp && i % 4 !== 2, h = drawToon(g, { ...p, ch, pose: fp ? (palm ? FACEPALM : 'sad') : (i % 3 === 1 ? 'crossArms' : 'stand'), expr: ex, facing: -1, blink: ((t * 0.7 + i * 0.37) % 1) < 0.06, t: t + i }).head;
      if (palm) { const [hx, hy, r] = h, c = SKINS[ch.skin] || ch.skin; g.save(); g.translate(hx - r * 0.18, hy - r * 0.12); g.rotate(0.25); K.el(g, 0, 0, r * 0.5, r * 0.36, c, OL * p.s * 0.8); for (const k of [-1, 0, 1]) K.ln(g, [[k * r * 0.16, -r * 0.34], [k * r * 0.14, -r * 0.08]], 3 * p.s, '#16141a'); g.restore(); } }
  });
  return { GY, CX, leftX, rightX, signs };
}
