// library/sets/beach.js — sandy beach: sky with sun, sea with moving waves, wet-sand line, umbrella, towel, shells, palm tree.
// const { GY, CX } = beach(g, t, cam, { sky: 'day' | 'sunset' });
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export const beachGround = () => E.H * V(0.72, 0.66);
export function beach(g, t, cam, o = {}) {
  const GY = beachGround(), CX = E.W / 2, sea = GY - V(150, 200);
  layer(g, cam, 0.15, g => K.skyBg(g, o.sky || 'day', t));
  layer(g, cam, 0.4, g => { g.fillStyle = '#2f8cc9'; g.fillRect(-E.W, sea - V(220, 300), E.W * 3, V(400, 520)); K.ln(g, [[-E.W, sea - V(220, 300)], [E.W * 2, sea - V(220, 300)]], OL);
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 5; for (let r = 0; r < 4; r++) { const y = sea - V(180, 250) + r * 55; g.beginPath(); for (let x = -E.W; x < E.W * 2; x += 20) { const yy = y + Math.sin(x * 0.02 + t * 1.5 + r) * 6; x === -E.W ? g.moveTo(x, yy) : g.lineTo(x, yy); } g.stroke(); }
    K.box(g, CX + V(500, 300), sea - V(270, 360), 90, 40, '#ffffff', 10, OL * 0.6); K.ln(g, [[CX + V(545, 345), sea - V(270, 360)], [CX + V(545, 345), sea - V(360, 470)]], 4); g.beginPath(); g.moveTo(CX + V(545, 345), sea - V(360, 470)); g.lineTo(CX + V(600, 400), sea - V(300, 390)); g.lineTo(CX + V(545, 345), sea - V(300, 390)); g.closePath(); K.inkFill(g, '#ffffff', OL * 0.5); });
  layer(g, cam, 0.7, g => { const wash = Math.sin(t * 1.2) * 18; g.fillStyle = '#d8c79a'; g.fillRect(-E.W, sea + 100 + wash, E.W * 3, 60); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); for (let x = -E.W; x < E.W * 2; x += 30) { const yy = sea + 100 + wash + Math.sin(x * 0.03 + t * 2) * 8; x === -E.W ? g.moveTo(x, yy) : g.lineTo(x, yy); } g.lineTo(E.W * 2, sea + 90); g.lineTo(-E.W, sea + 90); g.closePath(); g.fill();
    const px = CX - V(700, 470); K.ln(g, [[px, GY + 40], [px + 40, GY - 520]], 30, '#16141a'); K.ln(g, [[px, GY + 40], [px + 40, GY - 520]], 22, '#a8693e'); for (let k = 0; k < 6; k++) { g.save(); g.translate(px + 40, GY - 520); g.rotate(-Math.PI / 2 + (k - 2.5) * 0.55); g.beginPath(); g.ellipse(0, -110, 34, 120, 0, 0, Math.PI * 2); K.inkFill(g, '#4fa04a', OL * 0.7); g.restore(); } });
  layer(g, cam, 1, g => { g.fillStyle = '#f2d9a0'; g.fillRect(-E.W, sea + 150, E.W * 3, E.H * 2); K.ln(g, [[-E.W, sea + 150], [E.W * 2, sea + 150]], OL * 0.6, 'rgba(0,0,0,.25)');
    const ux = CX + V(560, 380); K.ln(g, [[ux, GY + 60], [ux - 30, GY - 360]], 10); g.beginPath(); g.moveTo(ux - 260, GY - 300); g.quadraticCurveTo(ux - 30, GY - 520, ux + 200, GY - 300); g.closePath(); K.inkFill(g, '#e8453c'); for (const k of [-0.5, 0, 0.5]) K.ln(g, [[ux - 30, GY - 410], [ux - 30 + k * 400, GY - 300]], 3);
    K.box(g, CX - V(380, 300), GY + V(120, 180), 260, 110, '#3fb9c9', 8, OL * 0.7); for (const [x, y] of [[-200, 220], [120, 300], [320, 200], [-60, 380]]) K.el(g, CX + x, GY + y, 16, 11, '#f29ac0', 3); });
  return { GY: GY + V(140, 200), CX };
}
