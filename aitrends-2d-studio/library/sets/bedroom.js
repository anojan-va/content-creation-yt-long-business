// library/sets/bedroom.js — bedroom (cartoon): bed, nightstand + lamp, window (often night), posters.
// const { GY, CX, bed, front } = bedroom(g, t, cam, { sky:'night', blanket, wall }); people; front(g) for the duvet.
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
export const bedroomGround = () => E.H * V(0.86, 0.8);
export function bedroom(g, t, cam, o = {}) {
  const GY = bedroomGround(), CX = E.W / 2, bx = o.bedX ?? CX + V(60, 40), bw = V(680, 620);
  let bedInfo;
  layer(g, cam, 0.85, g => {
    K.room(g, { fy: GY, wall: o.wall || '#c9c2ec', floor: '#b98a62', planks: true, trim: '#ffffff' });
    K.window_(g, CX - V(470, 330), GY - V(860, 1200), V(300, 260), V(340, 380), { sky: o.sky || 'night', curtains: '#7a6ad0' });
    K.frame(g, CX + V(260, 150), GY - V(900, 1250), V(200, 180), V(260, 230), '#f29ac0', 'heart');
    K.cabinet(g, bx + bw / 2 + 120, GY, 170, 200, '#a8693e', 1);
    K.lamp(g, bx + bw / 2 + 120, GY - 216, 80, o.sky !== 'day');
  });
  layer(g, cam, 1, g => { bedInfo = K.bed(g, bx, GY, bw, { wood: '#a8693e', sheet: '#ffffff', pillow: '#ffffff' }); });
  const front = (g2 = g) => layer(g2, cam, 1, g => K.bedFront(g, bx, GY, bw, { blanket: o.blanket || '#f2a65a', from: 0.33 }));
  return { GY, CX, bed: { ...bedInfo, x: bx, w: bw }, front };
}
