// library/sets/garage.js — car repair garage: tool wall, tyre stack, car on the lift / with open bonnet, oil-stained floor.
// const { GY, CX } = garage(g, t, cam, { carColor, carX });
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export const garageGround = () => E.H * V(0.86, 0.8);
export function garage(g, t, cam, o = {}) {
  const GY = garageGround(), CX = E.W / 2;
  layer(g, cam, 0.85, g => {
    K.room(g, { fy: GY, wall: '#c9ccd2', floor: '#8a8e96', trim: '#5a5e66', stripe: '#e8c52a' });
    K.box(g, CX - V(700, 470), GY - V(820, 1120), V(560, 420), 300, '#a8693e', 6); for (let i = 0; i < 6; i++) { const x = CX - V(670, 445) + i * V(90, 68); K.ln(g, [[x, GY - V(790, 1090)], [x, GY - V(640, 940)]], 8, ['#e8453c', '#3a6ea5', '#b9c2cc', '#3fb950', '#b9c2cc', '#ffd23f'][i]); }
    for (let k = 0; k < 3; k++) { K.el(g, CX + V(620, 420), GY - 60 - k * 95, 90, 48, '#23202a'); K.el(g, CX + V(620, 420), GY - 60 - k * 95, 40, 20, '#5a5a64', OL * 0.5); }
    K.box(g, CX - 200, GY - V(980, 1380), 400, 70, '#3a5a9a', 8); g.fillStyle = '#fff'; g.font = '900 40px Nunito'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.sign || 'AUTO REPAIR', CX, GY - V(945, 1345));
  });
  layer(g, cam, 1, g => { for (let i = 0; i < 3; i++) K.el(g, CX - 500 + i * 420, GY + 110, 90, 16, 'rgba(0,0,0,.18)', 0); if (o.car !== false) { K.car(g, o.carX ?? CX + V(120, 60), GY + 10, o.carColor || '#e8453c', -1); } });
  return { GY: GY + V(60, 80), CX };
}
