// library/sets/interrogation.js — police interrogation room: dim concrete walls, one hanging lamp with a light cone,
// a dark one-way mirror, a metal table (front piece) and two chairs.
// const { GY, CX, tableTop, front } = interrogation(g, t, cam, { sway }); people (seated at the table), then front(g) for the table.
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export const interroGround = () => E.H * V(0.86, 0.8);
export function interrogation(g, t, cam, o = {}) {
  const GY = interroGround(), CX = E.W / 2, sway = (o.sway ?? 1) * Math.sin(t * 1.3) * 0.05;
  layer(g, cam, 0.85, g => {
    K.room(g, { fy: GY, wall: '#5a6170', floor: '#3e434e', floorTiles: true, trim: '#2e323c' });
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 4; for (let y = GY - 60; y > -E.H; y -= 120) { g.beginPath(); g.moveTo(-E.W, y); g.lineTo(E.W * 2, y); g.stroke(); }
    K.box(g, CX - V(650, 470), GY - V(860, 1200), V(420, 340), V(300, 360), '#1c2028', 6, OL); g.fillStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.moveTo(CX - V(640, 460), GY - V(850, 1190)); g.lineTo(CX - V(520, 360), GY - V(850, 1190)); g.lineTo(CX - V(620, 440), GY - V(570, 850)); g.fill();
    K.door(g, CX + V(520, 330), GY, 190, 420, '#4a5060', { frame: '#3a3e4a' });
    K.ln(g, [[CX, -E.H], [CX + sway * 600, GY - V(900, 1280)]], 5);       // lamp cord + shade + light cone
    const lx = CX + sway * 600, ly = GY - V(900, 1280);
    g.save(); g.translate(lx, ly); g.rotate(sway); g.beginPath(); g.moveTo(-80, 60); g.lineTo(80, 60); g.lineTo(40, 0); g.lineTo(-40, 0); g.closePath(); K.inkFill(g, '#2a2e38'); K.el(g, 0, 62, 34, 10, '#fff3c0', 2); g.restore();
    g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createLinearGradient(0, ly, 0, GY); gr.addColorStop(0, 'rgba(255,240,180,.32)'); gr.addColorStop(1, 'rgba(255,240,180,.06)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(lx - 60, ly + 60); g.lineTo(lx + 60, ly + 60); g.lineTo(CX + 620, GY + 40); g.lineTo(CX - 620, GY + 40); g.closePath(); g.fill(); g.restore();
  });
  const top = GY - V(150, 170);
  const front = (g2 = g) => layer(g2, cam, 1.05, g => {
    for (const lx of [CX - V(380, 330), CX + V(360, 310)]) K.box(g, lx, top + 20, 22, GY + V(80, 100) - top - 20, '#6a707c', 4, OL * 0.6);
    K.box(g, CX - V(460, 400), top, V(920, 800), 34, '#8a909c', 6); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(CX - V(450, 390), top + 6, V(900, 780), 6);
    if (o.cup !== false) { K.box(g, CX - V(150, 120), top - 46, 40, 46, 'rgba(210,235,255,.9)', 6, OL * 0.5); }
    if (o.folder !== false) { K.box(g, CX + V(60, 40), top - 12, 160, 14, '#c9a46a', 3, OL * 0.5); }
  });
  return { GY, CX, tableTop: top, front };
}
