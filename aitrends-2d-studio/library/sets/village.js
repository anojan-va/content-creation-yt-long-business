// library/sets/village.js — village yard: a small house with a tiled roof, dirt yard, fence, trees, hills, sky.
// const { GY, CX } = village(g, t, cam, { sky });
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
export const villageGround = () => E.H * V(0.8, 0.74);
export function village(g, t, cam, o = {}) {
  const GY = villageGround(), CX = E.W / 2;
  layer(g, cam, 0.2, g => K.skyBg(g, o.sky || 'day', t));
  layer(g, cam, 0.5, g => { K.tree(g, CX - V(700, 520), GY - 40, 1.2, '#4fa04a'); K.tree(g, CX + V(700, 520), GY - 40, 1.1, '#5fb35a'); });
  layer(g, cam, 0.75, g => {
    K.house(g, CX, GY - V(60, 90), V(900, 760), '#d9c7a8', { roof: '#b8533a', door: '#5a8fd0', h: V(420, 480) });
    for (let x = -E.W; x < E.W * 2; x += 60) { K.box(g, x, GY - V(140, 190), 16, 110, '#a8693e', 3, 3); } K.ln(g, [[-E.W, GY - V(120, 170)], [E.W * 2, GY - V(120, 170)]], 6, '#7a5236');
  });
  layer(g, cam, 1, g => { K.ground(g, GY - 40, '#c9a46a'); g.fillStyle = '#7cc56b'; g.fillRect(-E.W, GY + V(220, 300), E.W * 3, E.H); K.ln(g, [[-E.W, GY + V(220, 300)], [E.W * 2, GY + V(220, 300)]], 5); for (let i = 0; i < 9; i++) { const fx = CX - 900 + i * 230, fy = GY + V(260, 360) + (i % 3) * 30; for (let k = 0; k < 5; k++) K.el(g, fx + Math.cos(k * 1.26) * 12, fy + Math.sin(k * 1.26) * 12, 8, 8, '#ffffff', 2); K.el(g, fx, fy, 6, 6, '#ffd23f', 2); } });
  return { GY, CX };
}
