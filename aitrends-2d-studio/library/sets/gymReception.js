// library/sets/gymReception.js — busy gym: reception counter (front piece) with the gym floor behind: treadmills, dumbbell rack, mirror wall, logo.
// const { GY, CX, counterTop, front } = gymReception(g, t, cam, { sign }); receptionist behind, then front(g), customer after.
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export const gymGround = () => E.H * V(0.86, 0.8);
function treadmill(g, x, fy, t) { K.box(g, x - 110, fy - 40, 220, 40, '#3a3e4a', 10, OL * 0.7); g.save(); g.beginPath(); g.rect(x - 100, fy - 36, 200, 30); g.clip(); g.fillStyle = '#23262e'; g.fillRect(x - 100, fy - 36, 200, 30); g.strokeStyle = '#555a66'; g.lineWidth = 4; for (let k = -2; k < 8; k++) { const xx = x - 100 + ((k * 30 - t * 120) % 240 + 240) % 240; g.beginPath(); g.moveTo(xx, fy - 36); g.lineTo(xx, fy - 6); g.stroke(); } g.restore(); K.ln(g, [[x + 90, fy - 40], [x + 120, fy - 230]], OL * 1.6, '#3a3e4a'); K.box(g, x + 70, fy - 260, 90, 50, '#2a2e38', 8, OL * 0.7); K.box(g, x + 82, fy - 252, 66, 30, '#5ff28a', 4, OL * 0.4); }
export function gymReception(g, t, cam, o = {}) {
  const GY = gymGround(), CX = E.W / 2, top = GY + V(130, 150) - 320;
  layer(g, cam, 0.8, g => {
    K.room(g, { fy: GY, wall: '#e8453c', floor: '#3a3e4a', floorTiles: true, stripe: '#ffffff', trim: '#23262e' });
    K.box(g, CX - V(700, 520), GY - V(900, 1250), V(1400, 1040), V(260, 300), 'rgba(200,225,240,.85)', 6); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 8; for (const k of [0.2, 0.55]) { g.beginPath(); g.moveTo(CX - V(700, 520) + k * V(1400, 1040), GY - V(900, 1250)); g.lineTo(CX - V(700, 520) + (k + 0.12) * V(1400, 1040), GY - V(640, 950)); g.stroke(); }
    K.box(g, CX - 200, GY - V(1000, 1400), 400, 80, '#16141a', 10); g.fillStyle = '#ffd23f'; g.font = '900 46px Nunito'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.sign || 'POWER GYM', CX, GY - V(960, 1360));
    for (const x of [-560, -250, 250, 560]) treadmill(g, CX + V(x, x * 0.7), GY - 10, t);
    const rx = CX + V(700, 420); K.box(g, rx - 30, GY - 300, 24, 300, '#5a5e6a', 4, OL * 0.6); for (let k = 0; k < 4; k++) { const y = GY - 270 + k * 70; K.ln(g, [[rx - 120, y], [rx + 60, y]], 8); for (const sx of [rx - 110, rx + 50]) K.box(g, sx - 12, y - 22, 24, 44, '#16141a', 6, OL * 0.4); }
  });
  const front = (g2 = g) => layer(g2, cam, 1.05, g => {
    K.counterBar(g, CX, GY + V(130, 150), V(1100, 900), '#23262e');
    K.box(g, CX - V(380, 300), top - 70, 120, 70, '#3a6ea5', 8, OL * 0.6); K.box(g, CX + V(220, 180), top - 30, 70, 30, '#ffffff', 4, OL * 0.5);
    for (let k = 0; k < 3; k++) K.el(g, CX + V(80, 50) + k * 40, top - 14, 14, 14, ['#e8453c', '#3fb950', '#ffd23f'][k], OL * 0.4);
  });
  return { GY, CX, counterTop: top, front };
}
