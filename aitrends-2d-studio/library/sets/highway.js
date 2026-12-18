// library/sets/highway.js — open road: wide sky, hills, a highway with lane marks moving, guard rail, a car.
// const { GY, CX } = highway(g, t, cam, { sky: 'day'|'sunset'|'night', speed, car: true, carColor });
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export const highwayGround = () => E.H * V(0.74, 0.68);
export function highway(g, t, cam, o = {}) {
  const GY = highwayGround(), CX = E.W / 2, sp = o.speed ?? 0;
  layer(g, cam, 0.15, g => K.skyBg(g, o.sky || 'day', t));
  layer(g, cam, 0.4, g => { g.fillStyle = o.sky === 'night' ? '#2a3a5a' : '#8fcf7a'; g.beginPath(); g.ellipse(CX - 600, GY, 1000, 220, 0, Math.PI, 0); g.ellipse(CX + 800, GY, 1100, 300, 0, Math.PI, 0); g.fill(); g.strokeStyle = '#16141a'; g.lineWidth = OL; g.stroke(); for (const x of [-700, -300, 500, 900]) K.tree(g, CX + x, GY, 0.5); });
  layer(g, cam, 1, g => {
    g.fillStyle = '#7cc56b'; g.fillRect(-E.W, GY, E.W * 3, 60); K.ln(g, [[-E.W, GY], [E.W * 2, GY]], OL);
    g.fillStyle = '#5a5a64'; g.fillRect(-E.W, GY + 60, E.W * 3, E.H * 2); K.ln(g, [[-E.W, GY + 60], [E.W * 2, GY + 60]], OL);
    g.fillStyle = '#ffffff'; for (let x = -E.W - ((t * sp) % 300); x < E.W * 2; x += 300) g.fillRect(x, GY + V(240, 300), 160, 14);
    g.fillStyle = '#ffd23f'; g.fillRect(-E.W, GY + 80, E.W * 3, 8);
    for (let x = -E.W; x < E.W * 2; x += 160) K.box(g, x, GY + 6, 14, 54, '#b9c2cc', 3, OL * 0.5); K.box(g, -E.W, GY + 10, E.W * 3, 16, '#d9dee3', 4, OL * 0.6);
    if (o.car !== false) K.car(g, CX + V(380, 220), GY + V(420, 520), o.carColor || '#3a6ea5', 1);
  });
  return { GY: GY + V(300, 360), CX, road: GY + 60 };
}
