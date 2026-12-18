// library/sets/fortuneTent.js — carnival fortune-teller tent at night: purple/maroon striped curtains, a tied-back opening onto a night sky
// with a lit, slowly turning FERRIS WHEEL, hanging stars + moon, flickering candles, round table with fringed cloth and a glowing CRYSTAL BALL.
// const { GY, CX, tableTop, ball } = fortuneTent(g, t, cam, { behind: g => …, crack: 0..1, glow: 1 }); ball = {x, y, r} of the crystal ball.
// behind: drawn after the back wall but before the table (the fortune teller / customer seated behind it). crack 1 = shattered + shards.
import { E, V, layer, glow as glowAt, alpha, noise } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL, flame } from '/engine/toon2d.js';
export const tentGround = () => E.H * V(0.86, 0.8);
const BULBS = ['#ff4a6a', '#ffd23f', '#5ff2ff', '#7cff6a', '#ff9a2a'];
function ferris(g, x, y, r, t) { const a0 = t * 0.18;
  for (const s of [-1, 1]) K.ln(g, [[x, y], [x + s * r * 0.55, y + r * 1.25]], 12, '#3a3060');
  g.strokeStyle = '#6a5aa0'; g.lineWidth = 6; for (let k = 0; k < 12; k++) { const a = a0 + k * Math.PI / 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.stroke(); }
  g.lineWidth = 9; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); g.lineWidth = 5; g.beginPath(); g.arc(x, y, r * 0.6, 0, Math.PI * 2); g.stroke();
  for (let k = 0; k < 8; k++) { const a = a0 + k * Math.PI / 4, cx = x + Math.cos(a) * r, cy = y + Math.sin(a) * r; K.ln(g, [[cx, cy], [cx, cy + 22]], 3, '#3a3060'); K.box(g, cx - 20, cy + 18, 40, 28, BULBS[k % 5], 8, 3); }
  for (let k = 0; k < 24; k++) { const a = a0 + k * Math.PI / 12, on = (k + Math.floor(t * 3)) % 3; g.fillStyle = on ? BULBS[k % 5] : alpha(BULBS[k % 5], 0.3); g.beginPath(); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 7, 0, Math.PI * 2); g.fill(); }
  K.el(g, x, y, 18, 18, '#ffd23f', 3); glowAt(g, x, y, r * 1.4, '#ff7ad0', 0.18); }
function star(g, x, y, r, c = '#ffd23f') { g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); K.inkFill(g, c, OL * 0.6); }
function candle(g, x, y, h, t, seed) { K.box(g, x - 14, y - h, 28, h, '#f6eed8', 5, OL * 0.6); K.ln(g, [[x, y - h], [x, y - h - 10]], 3); g.save(); g.translate(x, y - h - 6); g.scale(1.6, 1.6); flame(g, 0, 0, 1 + 0.12 * noise(t * 6, seed), t + seed); g.restore(); glowAt(g, x, y - h - 30, 110, '#ffb040', 0.32 + 0.08 * noise(t * 8, seed)); }
function stripes(g, x0, x1, y0, y1, w) { for (let x = x0, i = 0; x < x1; x += w, i++) { g.fillStyle = i % 2 ? '#7a1f4a' : '#5a2a8a'; g.fillRect(x, y0, w + 1, y1 - y0); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(x + w * 0.7, y0, w * 0.3, y1 - y0); } }
export function fortuneTent(g, t, cam, o = {}) {
  const GY = tentGround(), CX = E.W / 2, ox = CX + V(380, 270), ow = V(300, 250), oT = GY - V(860, 1020), oB = GY - V(90, 110), G = o.glow ?? 1, C = o.crack ?? 0;
  const tY = GY - V(150, 160), br = V(78, 84), ball = { x: o.tableX ?? CX, y: tY - br - 30, r: br };
  layer(g, cam, 0.3, g => { const gr = g.createLinearGradient(0, oT - 300, 0, oB); gr.addColorStop(0, '#0d1236'); gr.addColorStop(1, '#3a2a6a'); g.fillStyle = gr; g.fillRect(-E.W, -E.H, E.W * 3, E.H * 3);
    g.fillStyle = '#fff6c8'; for (let i = 0; i < 70; i++) g.fillRect(-E.W + ((i * 173) % (E.W * 3)), (i * 97) % (E.H * 0.7), 3, 3);
    ferris(g, ox + 10, oT + V(300, 360), V(220, 230), t); g.fillStyle = '#1a1438'; g.fillRect(-E.W, oB - 140, E.W * 3, E.H); for (let i = -4; i < 8; i++) { g.beginPath(); g.moveTo(CX + i * 200 - 90, oB - 138); g.lineTo(CX + i * 200, oB - 220 - (i % 3) * 30); g.lineTo(CX + i * 200 + 90, oB - 138); g.fill(); } });
  layer(g, cam, 0.85, g => {
    const hole = () => { g.moveTo(ox - ow / 2, oB); g.lineTo(ox - ow / 2, oT + 120); g.quadraticCurveTo(ox, oT - 40, ox + ow / 2, oT + 120); g.lineTo(ox + ow / 2, oB); g.closePath(); };
    g.save(); g.beginPath(); g.rect(-E.W, -E.H, E.W * 3, E.H * 3); hole(); g.clip('evenodd'); stripes(g, -E.W, E.W * 2, -E.H, GY, 90);
    g.strokeStyle = alpha('#16141a', 0.25); g.lineWidth = 4; for (let x = -E.W + 45; x < E.W * 2; x += 90) { g.beginPath(); g.moveTo(x, -E.H); g.bezierCurveTo(x - 12, GY * 0.4, x + 12, GY * 0.7, x, GY); g.stroke(); } g.restore();
    g.beginPath(); hole(); K.inkFill(g, null, OL);
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(ox + s * ow / 2, oT + 110); g.quadraticCurveTo(ox + s * (ow / 2 + 10), oB - 300, ox + s * (ow / 2 - 40), oB - 280); g.quadraticCurveTo(ox + s * (ow / 2 + 30), oB - 160, ox + s * ow / 2, oB); g.lineTo(ox + s * (ow / 2 + 80), oB); g.lineTo(ox + s * (ow / 2 + 80), oT + 110); g.closePath(); K.inkFill(g, '#8a2a5a', OL * 0.7); K.el(g, ox + s * (ow / 2 - 20), oB - 285, 18, 12, '#ffd23f', OL * 0.5); }   // tied-back flaps
    g.fillStyle = '#3a1a3a'; g.fillRect(-E.W, GY, E.W * 3, E.H * 2); K.ln(g, [[-E.W, GY], [E.W * 2, GY]], OL);   // floor + rug
    K.el(g, CX, GY + V(140, 170), V(620, 520), 120, '#8a2a3a', OL * 0.8); K.el(g, CX, GY + V(140, 170), V(560, 470), 96, null, 4);
    const sy = oT - V(260, 300); g.beginPath(); g.moveTo(-E.W, sy - 60); for (let x = -E.W; x < E.W * 2; x += 240) g.quadraticCurveTo(x + 120, sy + 90, x + 240, sy - 60); g.lineTo(E.W * 2, -E.H); g.lineTo(-E.W, -E.H); g.closePath(); K.inkFill(g, '#c02a5a', OL * 0.8);   // valance swags
    for (let x = -E.W; x < E.W * 2; x += 240) { K.el(g, x, sy - 50, 14, 14, '#ffd23f', OL * 0.5); g.beginPath(); for (let k = 0; k < 9; k++) g.lineTo(x + 30 + k * 23, sy - 30 + Math.sin(k / 8 * Math.PI) * 80); g.strokeStyle = '#ffd23f'; g.lineWidth = 5; g.stroke(); }
    for (const [x, y, r, s] of [[CX - V(400, 380), sy + 220, 40, 1], [CX - V(120, 150), sy + 140, 28, 0], [CX + V(140, 70), sy + 250, 34, 1]]) { const sw = Math.sin(t * 1.4 + x) * 0.05; g.save(); g.translate(x, sy); g.rotate(sw); K.ln(g, [[0, 0], [0, y - sy - r]], 3, '#e8c165'); if (s) star(g, 0, y - sy, r); else { g.beginPath(); g.arc(0, y - sy, r * 1.3, Math.PI * 0.3, Math.PI * 1.7); g.arc(r * 0.6, y - sy, r, Math.PI * 1.5, Math.PI * 0.5, true); g.closePath(); K.inkFill(g, '#fff0b0', OL * 0.6); } g.restore(); }
    for (const [x, h] of [[CX - V(460, 400), 90], [CX - V(380, 340), 60]]) { K.box(g, x - 70, GY - 330, 140, 330, '#4a2050', 8, OL * 0.8); }   // side stand + candles
    candle(g, CX - V(460, 410), GY - 330, 90, t, 1); candle(g, CX - V(370, 340), GY - 330, 60, t, 2);
    for (let k = 0; k < 6; k++) K.el(g, CX - V(300, 260) + Math.sin(k * 7) * 300 + k * 90, GY - 640 - (k % 3) * 130, 4, 4, alpha('#fff6c8', 0.5 + 0.5 * Math.sin(t * 3 + k)), 0);   // sparkles
  });
  if (o.behind) layer(g, cam, 1, o.behind);
  layer(g, cam, 1.05, g => {
    const tx = ball.x, tw = V(560, 520);
    g.beginPath(); g.moveTo(tx - tw / 2, tY); g.lineTo(tx + tw / 2, tY); g.lineTo(tx + tw / 2 + 50, GY + V(90, 110)); g.lineTo(tx - tw / 2 - 50, GY + V(90, 110)); g.closePath(); K.inkFill(g, '#16606a');   // cloth skirt
    for (let k = 1; k < 6; k++) K.ln(g, [[tx - tw / 2 + k * tw / 6, tY + 30], [tx - tw / 2 - 50 + k * (tw + 100) / 6, GY + V(70, 90)]], 3, alpha('#16141a', 0.3));
    for (let x = tx - tw / 2 - 40; x <= tx + tw / 2 + 40; x += 28) { K.ln(g, [[x, GY + V(88, 108)], [x + Math.sin(t * 2 + x) * 3, GY + V(118, 138)]], 7, '#ffd23f'); }   // gold fringe
    K.el(g, tx, tY, tw / 2 + 20, 46, '#1f8a8a', OL); K.el(g, tx, tY, tw / 2 - 30, 30, null, 3);
    for (const s of [-1, 1]) star(g, tx + s * 160, tY + 6, 16, '#ffd23f');
    candle(g, tx + V(220, 200), tY + 6, 70, t, 3);
    g.beginPath(); g.moveTo(tx - 64, tY + 4); g.lineTo(tx - 44, tY - 36); g.lineTo(tx + 44, tY - 36); g.lineTo(tx + 64, tY + 4); g.closePath(); K.inkFill(g, '#c9a24a', OL * 0.8);   // ball stand
    const pul = 0.75 + 0.25 * Math.sin(t * 2.6), { x: bx, y: by, r } = ball;
    if (G > 0) glowAt(g, bx, by, r * 3.4, '#9a7aff', 0.55 * G * pul * (1 - C * 0.5));
    const gr = g.createRadialGradient(bx - r * 0.3, by - r * 0.35, r * 0.1, bx, by, r); gr.addColorStop(0, '#f2eaff'); gr.addColorStop(0.45, '#b9a2ff'); gr.addColorStop(1, '#5a3ab0');
    K.el(g, bx, by, r, r, gr, OL); g.save(); g.beginPath(); g.arc(bx, by, r - 4, 0, Math.PI * 2); g.clip();
    g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 3; k++) { const a = t * 0.9 + k * 2.1; g.fillStyle = alpha('#ff9af0', 0.22 * G * pul); g.beginPath(); g.ellipse(bx + Math.cos(a) * r * 0.3, by + Math.sin(a * 1.3) * r * 0.25, r * 0.45, r * 0.22, a, 0, Math.PI * 2); g.fill(); }
    g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(bx - r * 0.38, by - r * 0.4, r * 0.22, r * 0.12, -0.6, 0, Math.PI * 2); g.fill();
    if (C > 0) { const cr = [[[0.1, -0.1], [-0.25, -0.5], [-0.15, -0.95]], [[0.1, -0.1], [0.55, -0.35], [0.95, -0.2]], [[0.1, -0.1], [-0.2, 0.3], [-0.7, 0.55]], [[0.1, -0.1], [0.4, 0.45], [0.35, 0.95]], [[-0.25, -0.5], [-0.65, -0.55]], [[0.55, -0.35], [0.6, 0.1]], [[-0.2, 0.3], [-0.6, 0.05]]];
      const n = Math.ceil(C * cr.length); g.strokeStyle = '#ffffff'; g.lineWidth = 5; for (let i = 0; i < n; i++) { const seg = cr[i], f = i === n - 1 ? (C * cr.length - i) : 1; g.beginPath(); seg.forEach(([u, v], j) => { const px = bx + u * r, py = by + v * r; if (!j) g.moveTo(px, py); else { const [pu, pv] = seg[j - 1]; const k = j === seg.length - 1 ? Math.min(1, f) : 1; g.lineTo(bx + (pu + (u - pu) * k) * r, by + (pv + (v - pv) * k) * r); } }); g.stroke(); g.strokeStyle = '#16141a'; g.lineWidth = 2.5; g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 5; }
      if (C >= 1) { g.beginPath(); g.moveTo(bx + 0.55 * r, by - 0.35 * r); g.lineTo(bx + 0.95 * r, by - 0.2 * r); g.lineTo(bx + 0.98 * r, by - 0.7 * r); g.lineTo(bx + 0.6 * r, by - 0.85 * r); g.closePath(); g.fillStyle = '#2a1a4a'; g.fill(); } }
    g.restore(); if (C > 0) K.el(g, bx, by, r, r, null, OL);
    if (C >= 1) for (const [dx, dy, a, s] of [[r * 1.4, 0, 0.5, 1], [-r * 1.3, 8, -0.8, 0.8], [r * 1.9, 14, 2.2, 0.6]]) { g.save(); g.translate(bx + dx, tY + dy); g.rotate(a); g.beginPath(); g.moveTo(-18 * s, 6); g.lineTo(0, -16 * s); g.lineTo(20 * s, 4); g.closePath(); K.inkFill(g, '#b9a2ff', OL * 0.5); g.restore(); }
  });
  return { GY, CX, tableTop: tY, ball };
}
