// library/sets/airportSecurity.js — airport security checkpoint: big windows with a plane outside, departure board, X-ray machine with a
// moving conveyor belt (bags + grey trays), walk-through METAL DETECTOR arch, tiled floor.
// const { GY, CX, archX, arch, beltTop } = airportSecurity(g, t, cam, { alarm, archX }); draw the person walking through, then arch(g) (front posts).
// alarm: true → arch light flashes red (else green). beltTop = y of the belt surface (tray/bag sits there).
import { E, V, layer, glow, alpha } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export const airportGround = () => E.H * V(0.86, 0.8);
const ROWS = [['PARIS', '10:40', 'ON TIME'], ['LONDON', '11:05', 'BOARDING'], ['DUBAI', '11:30', 'DELAYED'], ['NEW YORK', '12:15', 'ON TIME'], ];
function plane(g, x, y, s = 1) { g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(-60, -40); g.lineTo(-120, -150); g.lineTo(-70, -150); g.lineTo(10, -40); g.closePath(); K.inkFill(g, '#e8453c', OL * 0.8);   // tail
  K.box(g, -150, -60, 420, 70, '#f6f7fb', 35, OL * 0.9); g.beginPath(); g.moveTo(40, -10); g.lineTo(150, 90); g.lineTo(190, 90); g.lineTo(130, -10); g.closePath(); K.inkFill(g, '#dfe4ec', OL * 0.8);
  for (let k = 0; k < 7; k++) K.el(g, -60 + k * 38, -32, 8, 9, '#3a6ea5', 0); K.box(g, 228, -46, 26, 18, '#3a6ea5', 6, 0); K.ln(g, [[-150, -16], [262, -16]], 5, '#3a6ea5'); g.restore(); }
function bag(g, x, y, kind) { if (kind === 0) { K.box(g, x - 70, y - 22, 140, 22, '#9aa3ad', 6, OL * 0.6); K.box(g, x - 40, y - 52, 80, 32, '#3a6ea5', 8, OL * 0.6); }
  else if (kind === 1) { K.box(g, x - 60, y - 80, 120, 80, '#e8453c', 12, OL * 0.7); K.box(g, x - 20, y - 96, 40, 18, '#2a2e38', 6, OL * 0.5); }
  else { K.box(g, x - 70, y - 22, 140, 22, '#9aa3ad', 6, OL * 0.6); K.el(g, x - 20, y - 30, 24, 10, '#2a2833', OL * 0.5); K.box(g, x + 10, y - 40, 34, 18, '#ffd23f', 4, OL * 0.5); } }
export function airportSecurity(g, t, cam, o = {}) {
  const GY = airportGround(), CX = E.W / 2, ax = o.archX ?? CX - V(260, 230), aw = 230, ah = V(700, 680), WT = GY - V(940, 1100), WB = GY - V(380, 470);
  const mx = CX + V(480, 330), beltTop = GY - 240;
  layer(g, cam, 0.25, g => { const gr = g.createLinearGradient(0, WT, 0, WB); gr.addColorStop(0, '#6fc1f2'); gr.addColorStop(1, '#d8f0fb'); g.fillStyle = gr; g.fillRect(-E.W, -E.H, E.W * 3, E.H * 2.2);
    for (let i = 0; i < 4; i++) K.cloud(g, -E.W * 0.3 + i * 520 + ((t * 8) % 60), WT + 90 + (i % 2) * 70, 0.9, '#ffffff');
    g.fillStyle = '#9aa8b4'; g.fillRect(-E.W, WB - 110, E.W * 3, E.H); g.fillStyle = '#7d8a96'; g.fillRect(-E.W, WB - 40, E.W * 3, E.H);   // tarmac + far hangars
    for (let i = -3; i < 6; i++) K.box(g, CX + i * 420 - 140, WB - 190, 280, 80, '#c9d3e0', 4, OL * 0.5);
    g.save(); g.translate(CX - V(300, 380) + t * 30, WT + V(180, 190) - t * 6); g.rotate(-0.14); plane(g, 0, 0, V(0.8, 0.6)); g.restore(); plane(g, CX + V(420, 300), WB - 60, 0.9); });
  layer(g, cam, 0.85, g => {
    g.save(); g.beginPath(); g.rect(-E.W, -E.H, E.W * 3, E.H * 3); g.rect(-E.W, WT, E.W * 3, WB - WT); g.clip('evenodd');   // wall with a glass band cut out
    K.room(g, { fy: GY, wall: '#e9eef3', floor: '#cfd6de', floorTiles: true, trim: '#7d8a96', ceiling: '#f6f8fa', ceilingY: WT - 150, tiles: true }); g.restore();
    K.ln(g, [[-E.W, WT], [E.W * 2, WT]], OL * 1.4); K.ln(g, [[-E.W, WB], [E.W * 2, WB]], OL * 1.4); g.fillStyle = '#7d8a96'; g.fillRect(-E.W, WB, E.W * 3, 22); K.ln(g, [[-E.W, WB + 22], [E.W * 2, WB + 22]], OL * 0.7);
    for (let x = -E.W; x < E.W * 2; x += 300) { K.box(g, x - 10, WT, 20, WB - WT, '#7d8a96', 2, OL * 0.6); }
    g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 10; for (let x = -E.W + 60; x < E.W * 2; x += 300) { g.beginPath(); g.moveTo(x, WT + 40); g.lineTo(x + 90, WT + 200); g.stroke(); }
    const bw = V(560, 460), bx = CX + V(140, 20), by = WT + V(40, 160);                                                    // departure board (hangs in front of the glass)
    K.ln(g, [[bx + 60, WT - 150], [bx + 60, by]], 5); K.ln(g, [[bx + bw - 60, WT - 150], [bx + bw - 60, by]], 5);
    K.box(g, bx, by, bw, 255, '#1d1b22', 10, OL); K.box(g, bx + 14, by + 12, bw - 28, 44, '#2f2c38', 4, 0);
    g.fillStyle = '#ffffff'; g.font = '900 30px Nunito'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText('✈ DEPARTURES', bx + 28, by + 35);
    g.font = '800 24px Nunito'; ROWS.forEach(([c, tm, st], i) => { const y = by + 80 + i * 44; g.fillStyle = '#ffd23f'; g.textAlign = 'left'; g.fillText(c, bx + 28, y); g.fillText(tm, bx + bw * 0.46, y); g.textAlign = 'right';
      g.fillStyle = st === 'DELAYED' ? (Math.floor(t * 2) % 2 ? '#ff5a4a' : '#ffd23f') : st === 'BOARDING' ? '#5ff28a' : '#ffd23f'; g.fillText(st, bx + bw - 28, y); });
    K.box(g, CX - V(800, 560), WB + 90, 120, 120, '#3a6ea5', 10, OL * 0.8); g.fillStyle = '#ffffff'; g.font = '900 64px Nunito'; g.textAlign = 'center'; g.fillText('✈', CX - V(740, 500), WB + 152);   // gates sign
    for (const px of [CX - V(560, 470), CX + V(160, 60)]) { K.box(g, px - 8, GY - 150, 16, 150, '#9aa3ad', 4, OL * 0.6); K.el(g, px, GY - 150, 16, 10, '#9aa3ad', OL * 0.6); }   // queue posts + strap
    K.ln(g, [[CX - V(560, 470), GY - 130], [CX + V(160, 60), GY - 130]], 10, '#16141a'); K.ln(g, [[CX - V(560, 470), GY - 130], [CX + V(160, 60), GY - 130]], 5, '#3a6ea5');
  });
  layer(g, cam, 0.95, g => {                                                                                   // X-ray machine + conveyor
    const L = mx - V(560, 420), R = mx + V(380, 320);
    K.box(g, L, beltTop, R - L, 40, '#5a5e6a', 8, OL * 0.8); g.save(); g.beginPath(); g.rect(L + 8, beltTop + 4, R - L - 16, 14); g.clip(); g.fillStyle = '#23262e'; g.fillRect(L, beltTop, R - L, 20);
    g.strokeStyle = '#555a66'; g.lineWidth = 4; for (let x = L - 40; x < R + 40; x += 36) { const xx = L + (((x - L) + t * 90) % (R - L + 36)); g.beginPath(); g.moveTo(xx, beltTop + 4); g.lineTo(xx - 10, beltTop + 18); g.stroke(); } g.restore();
    for (const lx of [L + 40, R - 60]) K.box(g, lx, beltTop + 40, 24, GY - beltTop - 40, '#7d8a96', 4, OL * 0.6);
    const span = R - L + 260; [0, 1, 2, 0, 1].forEach((kd, k) => { const bxx = L - 100 + ((k * span / 5 + t * 90) % span); g.save(); g.beginPath(); g.rect(L - 60, beltTop - 200, mx - 160 - (L - 60), 200); g.rect(mx + 160, beltTop - 200, R + 60 - (mx + 160), 200); g.clip(); bag(g, bxx, beltTop, kd); g.restore(); });
    K.box(g, mx - 170, beltTop - 260, 340, 300, '#dfe4ec', 14); K.box(g, mx - 150, beltTop - 180, 300, 180, '#2a2e38', 8, OL * 0.7);   // tunnel
    for (let k = 0; k < 6; k++) K.box(g, mx - 145 + k * 50, beltTop - 178, 44, 120, '#3a3e4a', 3, 0); K.ln(g, [[mx - 150, beltTop - 70], [mx + 150, beltTop - 70]], 3, alpha('#16141a', 0.4));
    K.box(g, mx - 170, beltTop - 260, 340, 60, '#3a6ea5', 14, OL * 0.8); g.fillStyle = '#ffffff'; g.font = '900 30px Nunito'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('X-RAY', mx, beltTop - 230);
    K.box(g, mx - 170, beltTop + 40, 340, GY - beltTop - 40, '#c9d0d8', 8); K.el(g, mx + 120, beltTop - 225, 10, 10, Math.floor(t * 3) % 2 ? '#ffd23f' : '#8a6a20', OL * 0.4);
    K.box(g, mx - V(310, 250), beltTop - 330, 150, 100, '#2a2833', 8, OL * 0.8); K.box(g, mx - V(300, 240), beltTop - 320, 130, 74, '#1f3a2e', 4, OL * 0.4);   // monitor showing bag scan
    g.strokeStyle = '#5ff28a'; g.lineWidth = 3; g.strokeRect(mx - V(275, 215), beltTop - 305, 60, 40); g.fillStyle = '#ff8a3a'; g.fillRect(mx - V(245, 185), beltTop - 296, 16, 10); K.box(g, mx - V(243, 183), beltTop - 230, 16, 40, '#2a2833', 3, OL * 0.5);
  });
  const archDraw = (g0, front) => layer(g0, cam, 1, g => {
    const c = front ? '#dfe4ec' : '#b9c2cc', on = o.alarm ? Math.floor(t * 6) % 2 === 0 : true;
    if (!front) { K.box(g, ax - aw / 2 + 10, GY - ah + 20, aw - 20, 40, '#9aa3ad', 6, OL * 0.6); return; }
    for (const s of [-1, 1]) { K.box(g, ax + s * aw / 2 - 30, GY - ah, 60, ah + 6, c, 10); for (let k = 0; k < 5; k++) K.ln(g, [[ax + s * aw / 2 - 16, GY - ah + 120 + k * 100], [ax + s * aw / 2 + 16, GY - ah + 120 + k * 100]], 3, alpha('#16141a', 0.3)); K.box(g, ax + s * aw / 2 - 44, GY - 16, 88, 22, '#7d8a96', 6, OL * 0.7); }
    K.box(g, ax - aw / 2 - 40, GY - ah - 70, aw + 80, 90, c, 12);
    K.box(g, ax - 40, GY - ah - 52, 80, 30, o.alarm ? (on ? '#ff3030' : '#5a1a1a') : '#5ff28a', 8, OL * 0.6);
    if (o.alarm && on) { glow(g, ax, GY - ah - 37, 240, '#ff2020', 0.7); K.ln(g, [[ax - 70, GY - ah - 70], [ax - 110, GY - ah - 110]], 6); K.ln(g, [[ax + 70, GY - ah - 70], [ax + 110, GY - ah - 110]], 6); K.ln(g, [[ax, GY - ah - 80], [ax, GY - ah - 130]], 6); }
  });
  archDraw(g, false);
  return { GY, CX, archX: ax, arch: (g2 = g) => archDraw(g2, true), beltTop };
}
