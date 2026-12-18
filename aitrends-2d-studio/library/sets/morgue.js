// library/sets/morgue.js — morgue / autopsy room: steel wall drawers, fluorescent ceiling lights, a covered body on a table.
// const { GY, CX, table } = morgue(g, t, cam, { bodyX });
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export const morgueGround = () => E.H * V(0.86, 0.8);
export function morgue(g, t, cam, o = {}) {
  const GY = morgueGround(), CX = E.W / 2, bx = o.bodyX ?? CX;
  layer(g, cam, 0.85, g => {
    K.room(g, { fy: GY, wall: '#c9d2d6', floor: '#9aa8ae', floorTiles: true, ceiling: '#dfe5e8', ceilingY: GY - V(980, 1500), trim: '#7a8a92' });
    for (const lx of [-700, -260, 180, 620]) { K.box(g, CX + lx, GY - V(970, 1490), 260, 26, '#ffffff', 6, OL * 0.6); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(CX + lx - 40, GY - V(944, 1464), 340, 70); g.restore(); }
    for (let i = -4; i < 4; i++) for (let j = 0; j < 3; j++) { const x = CX + i * 230, y = GY - V(820, 1100) + j * 180; K.box(g, x, y, 216, 166, '#b9c3c9', 6, OL * 0.6); K.box(g, x + 78, y + 70, 60, 14, '#7a8a92', 5, OL * 0.4); }
  });
  layer(g, cam, 1, g => {
    const top = GY - 230; for (const lx of [bx - 300, bx + 280]) K.box(g, lx, top + 30, 22, 200, '#9aa3ad', 4);
    K.box(g, bx - 380, top, 760, 40, '#d9dee3', 8);
    g.beginPath(); g.moveTo(bx - 380, top + 6); g.bezierCurveTo(bx - 330, top - 120, bx - 200, top - 110, bx - 120, top - 70); g.bezierCurveTo(bx + 20, top - 110, bx + 240, top - 90, bx + 330, top - 50); g.quadraticCurveTo(bx + 380, top - 30, bx + 380, top + 6); g.closePath(); K.inkFill(g, '#f4f6f7');
    K.ln(g, [[bx - 140, top - 60], [bx - 60, top - 10]], 3, 'rgba(0,0,0,.25)'); K.ln(g, [[bx + 80, top - 70], [bx + 160, top - 20]], 3, 'rgba(0,0,0,.25)');
    K.el(g, bx + 370, top + 4, 18, 14, '#e4e5eb', OL * 0.6); K.box(g, bx + 382, top - 6, 40, 22, '#f5e7a8', 3, OL * 0.4);   // toe tag
  });
  return { GY, CX, table: { x: bx, top: GY - 230 } };
}
