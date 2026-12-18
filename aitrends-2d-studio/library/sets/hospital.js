// library/sets/hospital.js — hospital room (cartoon). Bed with the head at the left, IV drip, heart monitor, window.
// const { GY, CX, bed, front } = hospital(g, t, cam, { bedX, sky:'day'|'night' }); draw people; then front(g) for the blanket.
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
export const hospitalGround = () => E.H * V(0.86, 0.8);
export function hospital(g, t, cam, o = {}) {
  const GY = hospitalGround(), CX = E.W / 2, bx = o.bedX ?? CX - V(80, 60), bw = V(700, 640);
  layer(g, cam, 0.85, g => {
    K.room(g, { fy: GY, wall: '#f1edd5', floor: '#a9cfd8', stripe: '#bfe0e6', ceiling: '#f6f4ea', ceilingY: GY - V(1000, 1560), tiles: true, floorTiles: true, trim: '#8fbcc8' });
    K.window_(g, CX + V(380, 250), GY - V(820, 1160), V(330, 280), V(330, 380), { sky: o.sky || 'day', view: 'trees', blinds: 0.35 });
    K.heartMonitor(g, bx + V(430, 330), GY - V(560, 780), t, { flat: o.flatline });
    K.clock(g, CX - V(420, 300), GY - V(860, 1280), 46, t);
    K.cabinet(g, bx + V(470, 380), GY, 200, 220, '#c98a5a');
  });
  layer(g, cam, 0.95, g => { K.ivStand(g, bx - bw / 2 - V(80, 40), GY, V(900, 1000), t); });
  let bedInfo; layer(g, cam, 1, g => { bedInfo = K.bed(g, bx, GY, bw, { hospital: true, sheet: '#ffffff' }); });
  const front = (g2 = g) => layer(g2, cam, 1, g => K.bedFront(g, bx, GY, bw, { hospital: true, blanket: o.blanket || '#7cc0e8', from: 0.33 }));
  return { GY, CX, M: null, bed: { ...bedInfo, x: bx, w: bw }, front };
}
