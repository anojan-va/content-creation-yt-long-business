// library/sets/clinic.js — doctor's consulting room: desk with computer, anatomy posters, shelves, plant; patient chair in front.
// const { GY, CX, desk, deskX } = clinic(g, t, cam, { deskX, behind: g => drawToon(...) }); behind = the doctor behind the desk;
// draw the patient after the call (e.g. on K.chair, pose 'sit').
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
export const clinicGround = () => E.H * V(0.86, 0.8);
function poster(g, x, y, w, h) { K.box(g, x, y, w, h, '#ffffff', 4, 6); g.fillStyle = '#7cb6e8'; g.beginPath(); g.arc(x + w / 2, y + h * 0.2, w * 0.12, 0, 7); g.fill(); g.fillRect(x + w * 0.38, y + h * 0.32, w * 0.24, h * 0.36); g.fillRect(x + w * 0.4, y + h * 0.66, w * 0.08, h * 0.26); g.fillRect(x + w * 0.52, y + h * 0.66, w * 0.08, h * 0.26); g.fillStyle = '#e8453c'; g.beginPath(); g.arc(x + w * 0.54, y + h * 0.42, w * 0.05, 0, 7); g.fill(); }
export function clinic(g, t, cam, o = {}) {
  const GY = clinicGround(), CX = E.W / 2, dx = o.deskX ?? CX + V(160, 130);
  let deskInfo;
  layer(g, cam, 0.85, g => {
    K.room(g, { fy: GY, wall: '#f3e6d4', floor: '#d9dbe0', floorTiles: true, trim: '#9aa3ad' });
    poster(g, CX - V(380, 330), GY - V(900, 1300), 200, 280); poster(g, CX - V(140, 90), GY - V(900, 1300), 200, 280);
    K.shelf(g, CX + V(260, 200), GY - V(760, 1080), 300, '#a8693e', 5); K.plant(g, CX - V(620, 430), GY, 0.9);
    K.box(g, CX + V(300, 230), GY - V(940, 1340), 160, 110, '#ffffff', 4); g.strokeStyle = '#e8453c'; g.lineWidth = 6; g.beginPath(); g.moveTo(CX + V(310, 240), GY - V(885, 1285)); for (const [a, b] of [[40, 0], [55, -30], [70, 30], [85, 0], [150, 0]]) g.lineTo(CX + V(300, 230) + a, GY - V(885, 1285) + b); g.stroke();
  });
  if (o.behind) layer(g, cam, 1, o.behind);          // people standing/sitting BEHIND the desk (drawn before it)
  layer(g, cam, 1.05, g => { deskInfo = K.desk(g, dx, GY + V(40, 60), V(560, 500), '#b5834e'); K.computer(g, dx + V(170, 150), deskInfo.top + 4, { screen: '#d8ecf8' }); K.box(g, dx - 200, deskInfo.top - 10, 120, 12, '#ffffff', 3, 3); });
  return { GY, CX, desk: deskInfo, deskX: dx };
}
