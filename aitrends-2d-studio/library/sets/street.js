// library/sets/street.js — city street (cartoon): sky, buildings, houses, sidewalk + road, trees, street lamp, parked car.
// const { GY, CX } = street(g, t, cam, { sky: 'day'|'sunset'|'night', car: true });
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
export const streetGround = () => E.H * V(0.78, 0.72);
export function street(g, t, cam, o = {}) {
  const GY = streetGround(), CX = E.W / 2, night = o.sky === 'night';
  layer(g, cam, 0.2, g => K.skyBg(g, o.sky || 'day', t));
  layer(g, cam, 0.5, g => { for (const [dx, w, h, c] of [[-900, 360, 900, '#c9d3e0'], [-480, 300, 1150, '#e8c9a8'], [600, 380, 1000, '#b8c8e8'], [1000, 300, 800, '#e8d0e0']]) K.building(g, CX + dx, GY - V(40, 60), w, h, c, { night }); });
  layer(g, cam, 0.8, g => { K.house(g, CX - V(140, 60), GY, V(560, 520), '#f2c27a', { night }); K.tree(g, CX + V(380, 300), GY, 0.9); K.streetLamp(g, CX - V(560, 400), GY, night); });
  layer(g, cam, 1, g => { K.ground(g, GY, 'sidewalk'); if (o.car !== false) K.car(g, CX + V(620, 360), GY + 240, o.carColor || '#e8453c', -1); });
  return { GY, CX };
}
