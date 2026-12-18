// library/sets/restaurant.js — restaurant / date night (cartoon): warm wall, framed pictures, window at night, table with cloth.
// const { GY, CX, table } = restaurant(g, t, cam, { sky: 'night' });
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
export const restaurantGround = () => E.H * V(0.86, 0.8);
export function restaurant(g, t, cam, o = {}) {
  const GY = restaurantGround(), CX = E.W / 2;
  let tableInfo;
  layer(g, cam, 0.85, g => {
    K.room(g, { fy: GY, wall: o.wall || '#b8433a', floor: '#6a4030', planks: true, stripe: '#8a2f2a', trim: '#3a2018' });
    K.window_(g, CX - V(260, 200), GY - V(900, 1240), V(520, 400), V(360, 400), { sky: o.sky || 'night', view: 'city', curtains: '#ffd27a' });
    K.frame(g, CX + V(480, 320), GY - V(860, 1220), 180, 220, '#ffe9b8', 'hills');
    K.lamp(g, CX - V(640, 420), GY, 460, true);
  });
  if (o.behind) layer(g, cam, 1, o.behind);
  layer(g, cam, 1.05, g => { tableInfo = K.table(g, o.tableX ?? CX, GY + V(60, 80), V(480, 440), '#5a3a26', { cloth: '#ffffff' }); });
  return { GY, CX, table: tableInfo };
}
