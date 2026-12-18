// library/sets/carNight.js — back seat of a car at night: dark seats, side window with city lights streaming past.
// const { GY, CX, seat } = carNight(g, t, cam, { speed }); seat = y of the seat cushion (sit people with pose 'sit' at y = seat + 104*s)
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export function carNight(g, t, cam, o = {}) {
  const CX = E.W / 2, GY = E.H * V(0.9, 0.84), seat = GY - V(260, 330), sp = o.speed ?? 260;
  layer(g, cam, 0.3, g => {
    const gr = g.createLinearGradient(0, -E.H, 0, E.H); gr.addColorStop(0, '#141a3a'); gr.addColorStop(1, '#3a3a6a'); g.fillStyle = gr; g.fillRect(-E.W, -E.H, E.W * 3, E.H * 3);
    for (let i = 0; i < 14; i++) { const w = 120 + (i * 53) % 90, h = 300 + (i * 97) % 500, x = ((i * 190 - t * sp) % (E.W * 2.4) + E.W * 2.4) % (E.W * 2.4) - E.W * 0.7, y = seat - V(120, 220);
      K.box(g, x, y - h, w, h, i % 2 ? '#2a3260' : '#232a52', 3, 3); g.fillStyle = '#ffd77a'; for (let a = 0; a < 3; a++) for (let b = 0; b < h / 70 - 1; b++) if ((a + b + i) % 3) g.fillRect(x + 14 + a * (w - 28) / 3, y - h + 20 + b * 70, 18, 26); }
    g.strokeStyle = 'rgba(255,200,120,.5)'; g.lineWidth = 6; for (let i = 0; i < 4; i++) { const x = ((i * 520 - t * sp * 3) % 2200 + 2200) % 2200 - 600; g.beginPath(); g.moveTo(x, seat - V(160, 260) + i * 18); g.lineTo(x + 260, seat - V(160, 260) + i * 18); g.stroke(); }
  });
  layer(g, cam, 0.9, g => {
    const wx = CX - V(520, 420), wy = seat - V(720, 1000), ww = V(1040, 900), wh = V(520, 640); g.fillStyle = '#1f2230'; g.beginPath(); g.rect(-E.W, -E.H, E.W * 3, E.H * 3); g.roundRect(wx, wy, ww, wh, 60); g.fill('evenodd');
    K.box(g, wx, wy, ww, wh, null, 60, OL * 1.4); K.ln(g, [[wx + ww * 0.62, wy], [wx + ww * 0.58, wy + wh]], OL * 3, '#2a2e3e'); K.ln(g, [[wx + ww * 0.62, wy], [wx + ww * 0.58, wy + wh]], OL);
    K.box(g, -E.W, seat - 40, E.W * 3, V(330, 420), '#2b2f40', 30); K.box(g, CX - V(560, 470), seat - V(420, 560), V(1120, 940), V(400, 540), '#33384c', 50);
    for (const dx of [-0.25, 0.25]) K.ln(g, [[CX + dx * V(1120, 940), seat - V(400, 540)], [CX + dx * V(1120, 940), seat - 30]], 4, 'rgba(0,0,0,.35)');
  });
  return { GY, CX, seat };
}
