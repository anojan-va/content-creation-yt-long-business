// library/sets/mars.js — red MARS surface: dark-pink sky with stars + a tiny blue-green EARTH, distant mesas, orange-red ground with craters
// and rocks, drifting dust; a landed white ROCKET on the left (character plane) with a side DOOR + ramp, optional planted flag (waving).
// const { GY, CX, door, front } = mars(g, t, cam, { doorOpen: 0..1, flag: false | true | { x, colors: ['#e8453c', '#fff', '#3a6ea5'] }, dust: 1, rocket: true });
// door = { x, y }: the threshold at the top of the ramp — drawToon an astronaut there (s ≈ 0.85, inside layer(cam, 1)) so they appear in the doorway;
// the ramp runs down to the right to GY (walk them down it). Characters on the ground: y = GY + 40. front(g) = foreground rocks + dust (depth 1.25).
import { E, V, layer, alpha, shade, glow } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export const marsGround = () => E.H * V(0.86, 0.8);
const h_ = (i, s = 0) => { const v = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return v - Math.floor(v); };
function crater(g, x, y, rx, c) { const ry = rx * 0.28; K.el(g, x, y, rx, ry, shade(c, -0.12), OL * 0.6); g.beginPath(); g.ellipse(x, y + ry * 0.18, rx * 0.78, ry * 0.68, 0, 0, Math.PI * 2); g.fillStyle = shade(c, -0.3); g.fill(); g.beginPath(); g.ellipse(x, y - ry * 0.55, rx * 0.9, ry * 0.4, 0, Math.PI * 1.1, Math.PI * 1.9); g.strokeStyle = shade(c, 0.25); g.lineWidth = 5; g.stroke(); }
function rock(g, x, fy, w, h, c = '#8a3a26') { g.beginPath(); g.moveTo(x - w / 2, fy); g.lineTo(x - w * 0.42, fy - h * 0.7); g.lineTo(x - w * 0.1, fy - h); g.lineTo(x + w * 0.3, fy - h * 0.85); g.lineTo(x + w / 2, fy - h * 0.2); g.lineTo(x + w / 2, fy); g.closePath(); K.inkFill(g, c, OL * 0.8); K.ln(g, [[x - w * 0.3, fy - h * 0.62], [x - w * 0.08, fy - h * 0.86], [x + w * 0.22, fy - h * 0.74]], 5, shade(c, 0.3)); }
function flag(g, x, fy, t, cols) { const ph = 520, fw = 190, fh = 120, top = fy - ph;
  K.ln(g, [[x, fy + 4], [x, top - 10]], 16); K.ln(g, [[x, fy + 4], [x, top - 10]], 7, '#d9dee6'); K.el(g, x, top - 14, 11, 11, '#d9dee6', OL * 0.6); K.ln(g, [[x, top + 2], [x + fw, top + 2]], 10); K.ln(g, [[x, top + 2], [x + fw, top + 2]], 4, '#d9dee6');
  const w = (u) => Math.sin(u * 5 - t * 4) * 10 * u, n = 16; // stripes as warped quads (stiff top bar, rippling cloth)
  cols.forEach((c, k) => { g.beginPath(); for (let i = 0; i <= n; i++) { const u = i / n; g.lineTo(x + u * fw, top + 8 + k * fh / cols.length + w(u)); } for (let i = n; i >= 0; i--) { const u = i / n; g.lineTo(x + u * fw, top + 8 + (k + 1) * fh / cols.length + w(u)); } g.closePath(); g.fillStyle = c; g.fill(); });
  g.beginPath(); for (let i = 0; i <= n; i++) { const u = i / n; g.lineTo(x + u * fw, top + 8 + w(u)); } for (let i = n; i >= 0; i--) { const u = i / n; g.lineTo(x + u * fw, top + 8 + fh + w(u)); } g.closePath(); K.inkFill(g, null, OL * 0.7);
  K.el(g, x, fy + 4, 40, 10, alpha('#16141a', 0.25), 0); }
// white rocket standing on legs; door on the right side of the hull, ramp to the right. Returns the door threshold.
function rocket(g, x, fy, t, open) {
  const bw = V(250, 230), bb = fy - 120, bt = fy - V(980, 960), dw = 140, dh = 250, dx = x + bw / 2 - 22 - dw, dy = bb - 40;
  for (const s of [-1, 1]) { K.ln(g, [[x + s * bw * 0.3, bb - 60], [x + s * bw * 0.72, fy]], 22); K.ln(g, [[x + s * bw * 0.3, bb - 60], [x + s * bw * 0.72, fy]], 10, '#b9c2cc'); K.box(g, x + s * bw * 0.72 - 36, fy - 14, 72, 18, '#8a929e', 6, OL * 0.6); }
  glow(g, x, fy - 30, 160, '#ff9a4a', 0.15 + 0.05 * Math.sin(t * 6));
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * bw / 2, bb - 260); g.quadraticCurveTo(x + s * (bw / 2 + 110), bb - 120, x + s * (bw / 2 + 100), bb + 30); g.lineTo(x + s * bw / 2, bb - 30); g.closePath(); K.inkFill(g, '#e8453c'); }
  K.box(g, x - bw * 0.28, bb - 10, bw * 0.56, 60, '#5a5e6a', 8, OL * 0.8);                                                       // nozzle
  g.beginPath(); g.moveTo(x - bw / 2, bb); g.lineTo(x - bw / 2, bt + 260); g.bezierCurveTo(x - bw / 2, bt + 90, x - 30, bt + 10, x, bt); g.bezierCurveTo(x + 30, bt + 10, x + bw / 2, bt + 90, x + bw / 2, bt + 260); g.lineTo(x + bw / 2, bb); g.closePath(); K.inkFill(g, '#f4f5f8');
  g.save(); g.clip(); g.fillStyle = alpha('#16141a', 0.08); g.fillRect(x + bw * 0.22, bt, bw, bb - bt); g.fillStyle = '#e8453c'; g.fillRect(x - bw, bt, bw * 2, 120); g.fillRect(x - bw, bb - 420, bw * 2, 34); g.restore();
  K.ln(g, [[x - bw / 2, bt + 120], [x + bw / 2, bt + 120]], OL * 0.7); K.ln(g, [[x - bw / 2, bb - 420], [x + bw / 2, bb - 420]], OL * 0.6); K.ln(g, [[x - bw / 2, bb - 386], [x + bw / 2, bb - 386]], OL * 0.6);
  K.el(g, x, bt + 250, 52, 52, '#b9c2cc'); K.el(g, x, bt + 250, 36, 36, '#4ab0d9', OL * 0.6); K.el(g, x - 10, bt + 240, 12, 9, 'rgba(255,255,255,.8)', 0);
  g.fillStyle = '#16141a'; g.font = `900 ${V(40, 38)}px Nunito`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(x - 12, bt + 420); g.rotate(-Math.PI / 2); g.fillText('ARES-1', 0, 0); g.restore();
  // door: dark interior + warm light, panel swings out (hinge on the left edge)
  const k = Math.max(0, Math.min(1, open)); K.box(g, dx - 10, dy - dh - 10, dw + 20, dh + 20, '#c9ced6', 14, OL * 0.8); K.box(g, dx, dy - dh, dw, dh, '#2a2833', 10, OL * 0.6);
  if (k > 0) { g.save(); g.globalAlpha = k; const lg = g.createLinearGradient(0, dy - dh, 0, dy); lg.addColorStop(0, '#fff6c8'); lg.addColorStop(1, '#ffd36a'); K.box(g, dx + 6, dy - dh + 6, dw - 12, dh - 12, lg, 8, 0); g.restore();
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,236,170,${0.22 * k})`; g.beginPath(); g.moveTo(dx, dy); g.lineTo(dx + dw, dy); g.lineTo(dx + dw + 320, fy + 40); g.lineTo(dx + 60, fy + 40); g.closePath(); g.fill(); g.restore(); glow(g, dx + dw / 2, dy - dh / 2, 220, '#ffe08a', 0.35 * k); }
  const pw = dw * Math.cos(k * 1.4); if (pw > 4) { K.box(g, dx, dy - dh + k * 6, pw, dh - k * 12, '#e6e9ee', 10, OL * 0.7); if (pw > 40) { K.el(g, dx + pw / 2, dy - dh * 0.66, pw * 0.22, 22, '#4ab0d9', OL * 0.5); K.box(g, dx + pw - 22, dy - dh * 0.42, 10, 40, '#8a929e', 4, OL * 0.4); } }
  else K.box(g, dx - 18, dy - dh + 6, 18, dh - 12, '#e6e9ee', 4, OL * 0.6);                                                     // edge-on panel
  return { x: dx + dw / 2, y: dy, dx, dw };
}
export function mars(g, t, cam, o = {}) {
  const GY = marsGround(), CX = E.W / 2, HY = GY - V(320, 360), D = o.dust ?? 1, G1 = '#d0643c', G2 = '#c05434', G3 = '#b84a2e';
  layer(g, cam, 0.1, g => { const gr = g.createLinearGradient(0, -E.H * 0.3, 0, HY); gr.addColorStop(0, '#2a1030'); gr.addColorStop(0.55, '#7a2a52'); gr.addColorStop(1, '#e0806a'); g.fillStyle = gr; g.fillRect(-E.W, -E.H, E.W * 3, E.H * 3);
    for (let i = 0; i < 70; i++) { const tw = 0.5 + 0.5 * Math.sin(t * 2.5 + i * 1.3); g.fillStyle = `rgba(255,240,230,${0.25 + 0.6 * tw * (1 - ((i * 97) % 500) / 700)})`; const r = 2 + (i % 3); g.fillRect(-E.W + ((i * 173) % (E.W * 3)), E.H * 0.06 + ((i * 97) % (E.H * 0.42)), r, r); }
    const ex = CX - V(560, 260), ey = E.H * V(0.22, 0.2); glow(g, ex, ey, 90, '#6ad0ff', 0.4); K.el(g, ex, ey, 30, 30, '#3a8ad6', OL * 0.6); g.save(); g.beginPath(); g.arc(ex, ey, 27, 0, Math.PI * 2); g.clip(); g.fillStyle = '#4fbf6a'; for (const [a, b, r] of [[-10, -8, 12], [10, 6, 10], [-4, 14, 7]]) { g.beginPath(); g.arc(ex + a, ey + b, r, 0, Math.PI * 2); g.fill(); } g.fillStyle = 'rgba(0,0,30,.35)'; g.beginPath(); g.arc(ex + 16, ey + 6, 30, 0, Math.PI * 2); g.fill(); g.restore(); K.el(g, ex, ey, 30, 30, null, OL * 0.6);
    K.el(g, CX + V(600, 330), E.H * V(0.3, 0.3), 16, 14, '#d9b49a', OL * 0.5); });
  layer(g, cam, 0.3, g => { // distant mesas
    g.beginPath(); g.moveTo(-E.W, E.H * 2); g.lineTo(-E.W, HY - 40); const M = [[-E.W, 40], [-500, 40], [-430, 200], [-160, 210], [-110, 60], [CX - V(200, 100), 40], [CX + V(120, 40), 120], [CX + V(160, 80), 260], [CX + V(520, 330), 270], [CX + V(580, 380), 60], [E.W * 1.4, 50], [E.W * 1.5, 180], [E.W * 1.8, 190], [E.W * 1.85, 40], [E.W * 2, 40]];
    for (const [x, hh] of M) g.lineTo(x, HY - hh); g.lineTo(E.W * 2, E.H * 2); g.closePath(); K.inkFill(g, '#a8506a', OL * 0.6);
    g.fillStyle = alpha('#ffb0a0', 0.25); g.fillRect(-E.W, HY - 60, E.W * 3, 20);
    g.fillStyle = '#c86a4a'; g.fillRect(-E.W, HY, E.W * 3, E.H * 2); K.ln(g, [[-E.W, HY], [E.W * 2, HY]], OL * 0.6); });
  layer(g, cam, 0.55, g => { const my = HY + V(80, 90); g.fillStyle = G1; g.fillRect(-E.W, my, E.W * 3, E.H * 2); K.ln(g, [[-E.W, my], [E.W * 2, my]], OL * 0.6);
    for (const [x, y, r] of [[CX + V(80, 60), my + 60, 120], [CX + V(560, 380), my + 110, 80], [CX - V(700, 380), my + 80, 90], [E.W * 1.5, my + 70, 110], [-E.W * 0.4, my + 90, 100]]) crater(g, x, y, r, G1);
    for (const [x, w] of [[CX - V(300, 120), 70], [CX + V(330, 230), 50], [E.W * 1.3, 80]]) rock(g, x, my + 50, w, w * 0.6, '#9a4028'); });
  layer(g, cam, 0.8, g => { const ny = GY - V(150, 170); g.fillStyle = G2; g.fillRect(-E.W, ny, E.W * 3, E.H * 2); K.ln(g, [[-E.W, ny], [E.W * 2, ny]], OL * 0.7);
    for (const [x, y, r] of [[CX + V(300, 240), ny + 70, 170], [CX - V(900, 520), ny + 80, 150]]) crater(g, x, y, r, G2);
    rock(g, CX + V(700, 470), ny + 30, 160, 110); rock(g, CX - V(120, 80), ny + 16, 60, 36, '#9a4028');
    if (D > 0) for (let i = 0; i < 7; i++) { const u = ((t * 0.08 + i / 7) % 1), x = -E.W * 0.2 + u * E.W * 1.6, y = ny - 60 - (i % 3) * V(160, 220) + Math.sin(t + i) * 20; g.fillStyle = `rgba(240,150,110,${0.2 * D * Math.sin(u * Math.PI)})`; g.beginPath(); g.ellipse(x, y, 260, 34, 0, 0, Math.PI * 2); g.fill(); } });
  let door = { x: CX - V(500, 230), y: GY - 160 };
  layer(g, cam, 1, g => { g.fillStyle = G3; g.fillRect(-E.W, GY - 60, E.W * 3, E.H * 2); K.ln(g, [[-E.W, GY - 60], [E.W * 2, GY - 60]], OL * 0.8);
    g.fillStyle = alpha('#16141a', 0.12); for (let i = 0; i < 46; i++) { const x = -E.W + ((i * 211) % (E.W * 3)), y = GY - 30 + ((i * 97) % 420); g.beginPath(); g.ellipse(x, y, 10 + (i % 4) * 6, 4 + (i % 3) * 2, 0, 0, Math.PI * 2); g.fill(); }
    crater(g, CX + V(160, 120), GY + V(220, 260), 150, G3);
    if (o.rocket !== false) { const r = rocket(g, CX - V(560, 330), GY + 10, t, o.doorOpen ?? 0); door = { x: r.x, y: r.y };
      const rx0 = r.dx + r.dw - 6, ry0 = r.y + 4, rx1 = rx0 + V(300, 260), ry1 = GY + 20;   // ramp down to the right
      for (const lx of [rx0 + 60, rx0 + 150]) K.ln(g, [[lx, ry0 + (lx - rx0) / (rx1 - rx0) * (ry1 - ry0) + 10], [lx, GY + 10]], 10, '#8a929e');
      g.beginPath(); g.moveTo(rx0 - 20, ry0 - 6); g.lineTo(rx1, ry1 - 14); g.lineTo(rx1, ry1 + 6); g.lineTo(rx0 - 20, ry0 + 18); g.closePath(); K.inkFill(g, '#c9ced6', OL * 0.8);
      g.strokeStyle = alpha('#16141a', 0.4); g.lineWidth = 3; for (let k = 1; k < 8; k++) { const u = k / 8, x = rx0 - 20 + u * (rx1 - rx0 + 20), y = ry0 - 6 + u * (ry1 - 14 - ry0 + 6); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6, y + 20); g.stroke(); }
      K.ln(g, [[rx0 + 10, ry0 - 90], [rx1 - 10, ry1 - 100]], 8); K.ln(g, [[rx0 + 10, ry0 - 90], [rx1 - 10, ry1 - 100]], 3, '#d9dee6'); for (const u of [0.05, 0.5, 0.95]) K.ln(g, [[rx0 + 10 + u * (rx1 - rx0 - 20), ry0 - 90 + u * (ry1 - ry0 - 10)], [rx0 + 10 + u * (rx1 - rx0 - 20), ry0 - 6 + u * (ry1 - ry0 - 8)]], 5); }
    if (o.flag) { const f = o.flag === true ? {} : o.flag; flag(g, f.x ?? CX + V(420, 260), GY + 10, t, f.colors || ['#e8453c', '#ffffff', '#3a6ea5']); }
 });
  const front = (g2 = g) => layer(g2, cam, 1.25, g => { rock(g, CX - V(800, 470), GY + V(300, 330), 260, 120, '#7a3020'); rock(g, CX + V(820, 500), GY + V(320, 360), 220, 140, '#7a3020'); rock(g, CX + V(620, 360), GY + V(330, 370), 90, 50, '#8a3a26');
    if (D > 0) for (let i = 0; i < 12; i++) { const u = ((t * 0.35 + i / 12) % 1), x = -E.W * 0.3 + u * E.W * 1.8 + i * 37 % 200, y = GY - 200 + ((i * 131) % 500) + Math.sin(t * 2 + i) * 30; g.fillStyle = `rgba(255,190,150,${0.5 * D * Math.sin(u * Math.PI)})`; g.beginPath(); g.arc(x, y, 3 + (i % 3) * 2, 0, Math.PI * 2); g.fill(); } });
  return { GY, CX, door, front };
}
