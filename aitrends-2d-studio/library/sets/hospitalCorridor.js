// library/sets/hospitalCorridor.js — hospital corridor: doors with signs, bench, exit sign, ceiling lights, shiny floor.
// const { GY, CX } = hospitalCorridor(g, t, cam, { signs: ['ICU', 'X-RAY'] });
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export const corridorGround = () => E.H * V(0.84, 0.78);
export function hospitalCorridor(g, t, cam, o = {}) {
  const GY = corridorGround(), CX = E.W / 2, signs = o.signs || ['ICU', 'X-RAY', 'LAB'];
  layer(g, cam, 0.85, g => {
    K.room(g, { fy: GY, wall: '#e8f0f2', floor: '#c9d8de', floorTiles: true, ceiling: '#f6f8f8', ceilingY: GY - V(980, 1500), stripe: '#bfe0e6', trim: '#8fbcc8' });
    for (const lx of [-600, -150, 300, 750]) K.box(g, CX + lx - 120, GY - V(970, 1490), 240, 22, '#ffffff', 6, OL * 0.5);
    [-1, 0, 1].forEach((k, i) => K.door(g, CX + k * V(560, 400) - 95, GY, 190, 420, '#7cc0e8', { sign: signs[i % signs.length] }));
    K.box(g, CX + V(250, 180) - 70, GY - V(900, 1260), 140, 50, '#3fb950', 6, OL * 0.6); g.fillStyle = '#fff'; g.font = '900 30px Nunito'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('EXIT', CX + V(250, 180), GY - V(875, 1235));
  });
  layer(g, cam, 0.95, g => { K.bench(g, CX - V(280, 200), GY + 4, '#7aaa98'); K.plant(g, CX + V(760, 470), GY, 0.9); });
  return { GY, CX };
}
