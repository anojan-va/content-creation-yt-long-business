// library/sets/carFront.js — inside a car, front view: windshield with the street outside, two front seats side by side,
// steering wheel (left seat = driver), dashboard. People sit FACING the camera: drawToon({ front: true, pose: 'sit', y: r.seat + 104*s }).
// const { GY, CX, seat, driverX, passengerX, front } = carFront(g, t, cam, { sky, speed, driverSide: 'left' }); front(g) after people.
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export function carFront(g, t, cam, o = {}) {
  const CX = E.W / 2, GY = E.H * V(0.92, 0.88), seat = GY - V(300, 380), sp = o.speed ?? 0, dx = V(300, 250);
  const driverX = CX + (o.driverSide === 'right' ? dx : -dx), passengerX = CX + (o.driverSide === 'right' ? -dx : dx);
  layer(g, cam, 0.3, g => { K.skyBg(g, o.sky || 'day', t); const off = -((t * sp) % 900);
    for (let i = -2; i < 6; i++) { const x = off + i * 450; K.building(g, x, GY - V(560, 760), 360, V(520, 700) + (i % 3) * 90, ['#c9d3e0', '#e8c9a8', '#b8c8e8', '#e8d0e0'][(i + 4) % 4]); K.tree(g, x + 300, GY - V(520, 720), 0.55); }
    g.fillStyle = '#6a6a74'; g.fillRect(-E.W, GY - V(560, 760), E.W * 3, E.H); });
  layer(g, cam, 0.9, g => {                                   // car body: roof, pillars, mirror, seats
    const top = seat - V(760, 1040);
    g.fillStyle = '#3a3e4c'; g.beginPath(); g.rect(-E.W, -E.H, E.W * 3, E.H * 3); g.roundRect(CX - V(760, 500), top, V(1520, 1000), V(520, 660), 70); g.fill('evenodd');
    K.box(g, CX - V(760, 500), top, V(1520, 1000), V(520, 660), null, 70, OL * 1.4);
    K.box(g, CX - 90, top + 10, 180, 46, '#2a2e3a', 12, OL * 0.8); K.box(g, CX - 80, top + 16, 160, 34, '#9fc0d8', 10, OL * 0.4);
    for (const x of [driverX, passengerX]) { K.box(g, x - V(150, 130), seat - V(440, 520), V(300, 260), V(500, 580), '#4a4e60', 60); K.box(g, x - 80, seat - V(520, 610), 160, 100, '#4a4e60', 40); }
  });
  const front = (g2 = g) => layer(g2, cam, 1.05, g => {
    K.box(g, -E.W, seat + V(60, 80), E.W * 3, E.H, '#2f3240', 30);        // dashboard
    K.box(g, CX - 140, seat + V(110, 130), 280, 90, '#1f2230', 12, OL * 0.6); K.box(g, CX - 110, seat + V(125, 145), 220, 50, '#5fd3a0', 6, OL * 0.4);
    g.lineWidth = 24 + OL * 2; g.strokeStyle = '#16141a'; g.beginPath(); g.ellipse(driverX, seat + V(20, 30), V(150, 135), V(58, 52), 0, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 24; g.strokeStyle = '#2a2a33'; g.stroke(); K.ln(g, [[driverX, seat + V(50, 60)], [driverX, seat + V(140, 160)]], 30, '#16141a'); K.ln(g, [[driverX, seat + V(50, 60)], [driverX, seat + V(140, 160)]], 18, '#2a2a33');
  });
  return { GY, CX, seat, driverX, passengerX, front };
}
