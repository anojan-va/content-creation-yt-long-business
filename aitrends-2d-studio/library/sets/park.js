// library/sets/park.js — park (cartoon): sky, hills, trees, path, bench.
// const { GY, CX, bench } = park(g, t, cam, { sky, benchX });
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
export const parkGround = () => E.H * V(0.8, 0.74);
export function park(g, t, cam, o = {}) {
  const GY = parkGround(), CX = E.W / 2;
  let benchInfo;
  layer(g, cam, 0.2, g => K.skyBg(g, o.sky || 'day', t));
  layer(g, cam, 0.45, g => { g.fillStyle = '#9fd68a'; g.beginPath(); g.ellipse(CX - 500, GY, 900, 260, 0, Math.PI, 0); g.ellipse(CX + 700, GY, 1000, 320, 0, Math.PI, 0); g.fill(); g.strokeStyle = '#16141a'; g.lineWidth = 6; g.stroke(); });
  layer(g, cam, 0.75, g => { K.tree(g, CX - V(620, 400), GY, 1.1); K.tree(g, CX + V(560, 380), GY, 1.0, '#4fa04a'); K.streetLamp(g, CX + V(260, 200), GY, o.sky === 'night'); });
  layer(g, cam, 1, g => { K.ground(g, GY, 'grass'); g.fillStyle = '#e8d6a8'; g.beginPath(); g.moveTo(CX - 200, GY); g.lineTo(CX + 200, GY); g.lineTo(CX + 700, E.H * 2); g.lineTo(CX - 700, E.H * 2); g.closePath(); g.fill();
    if (o.bench !== false) benchInfo = K.bench(g, o.benchX ?? CX, GY - 2); });
  return { GY, CX, bench: benchInfo };
}
