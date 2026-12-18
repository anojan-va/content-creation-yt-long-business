// library/sets/villageRoad.js — dirt road through fields: sky, distant huts, fence, trees, dusty road.
// const { GY, CX } = villageRoad(g, t, cam, { sky });
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export const villageRoadGround = () => E.H * V(0.8, 0.74);
export function villageRoad(g, t, cam, o = {}) {
  const GY = villageRoadGround(), CX = E.W / 2;
  layer(g, cam, 0.15, g => K.skyBg(g, o.sky || 'day', t));
  layer(g, cam, 0.45, g => { for (const [x, c] of [[-650, '#e8c9a8'], [-200, '#d9b88a'], [600, '#e8d0b0']]) { K.box(g, CX + x - 120, GY - 300, 240, 200, c, 4, OL * 0.8); g.beginPath(); g.moveTo(CX + x - 150, GY - 296); g.lineTo(CX + x, GY - 420); g.lineTo(CX + x + 150, GY - 296); g.closePath(); K.inkFill(g, '#b8853a', OL * 0.8); K.box(g, CX + x - 25, GY - 180, 50, 80, '#5a3a26', 3, OL * 0.6); } });
  layer(g, cam, 0.8, g => { K.tree(g, CX - V(760, 520), GY, 1.1); K.tree(g, CX + V(780, 540), GY, 1.0, '#4fa04a'); for (let x = -E.W; x < E.W * 2; x += 90) K.box(g, x, GY - 120, 14, 120, '#a8693e', 3, OL * 0.5); K.ln(g, [[-E.W, GY - 90], [E.W * 2, GY - 90]], 6, '#7a5236'); });
  layer(g, cam, 1, g => { K.ground(g, GY, 'grass'); g.fillStyle = '#d9b37a'; g.beginPath(); g.moveTo(CX - 260, GY); g.lineTo(CX + 260, GY); g.lineTo(CX + 900, E.H * 2); g.lineTo(CX - 900, E.H * 2); g.closePath(); g.fill(); g.strokeStyle = '#16141a'; g.lineWidth = OL * 0.8; g.stroke(); for (let i = 0; i < 12; i++) K.el(g, CX - 500 + (i * 137) % 1000, GY + 60 + (i * 71) % 400, 10 + (i % 3) * 4, 6, '#b8945a', 2); });
  return { GY: GY + V(60, 90), CX };
}
