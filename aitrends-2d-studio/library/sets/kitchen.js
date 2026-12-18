// library/sets/kitchen.js — kitchen (cartoon): counter run with tiles, stove + pot, fridge, window, table in front.
// const { GY, CX, table } = kitchen(g, t, cam, { steam: true, tableX });
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
export const kitchenGround = () => E.H * V(0.86, 0.8);
export function kitchen(g, t, cam, o = {}) {
  const GY = kitchenGround(), CX = E.W / 2;
  let tableInfo = null;
  layer(g, cam, 0.85, g => {
    K.room(g, { fy: GY, wall: o.wall || '#fff2c8', floor: '#e8e2d6', floorTiles: true, trim: '#7cc0e8' });
    g.fillStyle = '#ffffff'; g.fillRect(-E.W, GY - V(560, 700), E.W * 3, V(260, 320));
    g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 3; for (let x = -E.W; x < E.W * 2; x += 70) { g.beginPath(); g.moveTo(x, GY - V(560, 700)); g.lineTo(x, GY - V(300, 380)); g.stroke(); }
    K.window_(g, CX - V(140, 120), GY - V(980, 1300), V(300, 260), V(260, 300), { sky: o.sky || 'day', view: 'trees' });
    K.counter(g, CX - V(200, 160), GY - V(0, 0), V(900, 700), '#7cc0e8');
    K.stove(g, CX + V(380, 250), GY); K.pot(g, CX + V(320, 200), GY - 300, '#e8453c', o.steam ? t : 0);
    K.fridge(g, CX - V(760, 480), GY);
  });
  if (o.table !== false) layer(g, cam, 1.05, g => { tableInfo = K.table(g, o.tableX ?? CX, GY + V(60, 80), V(520, 460), '#c98a5a', { cloth: '#ffffff' }); });
  return { GY, CX, table: tableInfo };
}
