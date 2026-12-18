// library/sets/hospitalWard.js — hospital ward: two or three beds with curtain dividers, monitors, big window.
// const { GY, CX, beds, front } = hospitalWard(g, t, cam, { beds: 2, sky }); beds[i] = {x, w, top, headX}; front(g) draws the blankets.
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export const wardGround = () => E.H * V(0.86, 0.8);
export function hospitalWard(g, t, cam, o = {}) {
  const GY = wardGround(), CX = E.W / 2, n = o.beds ?? 2, bw = V(520, 430), gap = V(700, 560), xs = [...Array(n)].map((_, i) => CX + (i - (n - 1) / 2) * gap);
  const beds = [];
  layer(g, cam, 0.85, g => {
    K.room(g, { fy: GY, wall: '#e3efe6', floor: '#b8d4cc', floorTiles: true, ceiling: '#f2f6f2', ceilingY: GY - V(1000, 1560), stripe: '#c7e2d4', trim: '#7aaa98' });
    K.window_(g, CX - V(150, 120), GY - V(900, 1300), V(300, 240), V(300, 340), { sky: o.sky || 'day', view: 'trees', blinds: 0.25 });
    for (const x of xs) K.heartMonitor(g, x + bw / 2 - 40, GY - V(560, 760), t + x * 0.01);
    for (let i = 0; i < n - 1; i++) { const cx = (xs[i] + xs[i + 1]) / 2; K.ln(g, [[cx - 80, GY - V(940, 1300)], [cx + 80, GY - V(940, 1300)]], OL); for (let k = 0; k < 5; k++) { const fx = cx - 70 + k * 35; K.box(g, fx, GY - V(930, 1290), 40, V(760, 1080), k % 2 ? '#9ad0d8' : '#86c2cc', 14, OL * 0.6); } }
  });
  layer(g, cam, 1, g => { for (const x of xs) beds.push({ ...K.bed(g, x, GY, bw, { hospital: true }), x, w: bw }); });
  const front = (g2 = g) => layer(g2, cam, 1, g => { for (const b of beds) K.bedFront(g, b.x, GY, bw, { hospital: true, blanket: o.blanket || '#9fd0e8', from: 0.33 }); });
  return { GY, CX, beds, bed: beds[0], front };
}
