// Forgetful Patient — house twist-skit grammar: two-shot → speaker mediums → twist (deadpan) → reaction close-up.
import { E, V, registerShot, ease, key, shake, speakerTalk, blurLayer, layer } from '/engine/core.js';
import { drawToon, toonFace, withArms, TPROPS } from '/engine/toon2d.js';
import { POSES, posesAt, breathe, walkPose } from '/engine/rig2d.js';
import * as K from '/engine/toonkit.js';
import { clinic } from '/library/sets/clinic.js';
import { PATIENT, DOCTOR } from '../cast.js';

const PX = () => E.W / 2 - V(420, 300);            // patient chair x
// the whole room; doc/pat = per-shot acting overrides
function room(g, t, info, cam, o = {}) {
  const T = info.globalT;
  const doc = { ch: DOCTOR, s: 1.3, facing: -1, t: T, expr: 'neutral', pose: breathe(POSES.stand, t, 0.6, 3), talk: speakerTalk('DOCTOR', T), blink: (T % 3.6) > 3.47, look: [-0.3, 0.2], ...o.doc };
  const r = clinic(g, t, cam, { behind: g => drawToon(g, { x: E.W / 2 + V(40, 30), y: E.GYc, ...doc }) });
  layer(g, cam, 1, g => {
    const c = K.chair(g, PX() - 40, r.GY + V(40, 60), '#3a6ea5', -1);
    if (o.pat !== false) drawToon(g, { ch: PATIENT, s: 1.3, x: PX(), y: c.seat + 135, shadow: false, t: T, expr: 'nervous', pose: breathe(withArms('sit', 'talk'), t, 1, 1),
      talk: speakerTalk('PATIENT', T), blink: (T % 2.9) > 2.8, look: [0.4, -0.1], ...o.pat });
  });
  return r;
}
// ground line of the clinic, needed before the set is drawn
const gy = () => (E.GYc = E.H * V(0.86, 0.8) + V(40, 60));

registerShot('s001', { draw(g, t, info) { gy(); room(g, t, info, { z: 1.12 + 0.04 * ease.inOut(t / info.dur), x: -20, y: V(0, 140) }); } });
registerShot('s002', { draw(g, t, info) { gy();
  room(g, t, info, { z: 2.0 + 0.05 * ease.inOut(t / info.dur), x: V(40, 30), y: V(130, 250) }, { doc: { expr: 'thinking', pose: breathe(POSES.think, t, 0.6, 3) } }); } });
registerShot('s003', { draw(g, t, info) { gy();
  const cam = { z: 2.0 + 0.05 * ease.inOut(t / info.dur), x: V(-420, -300), y: V(150, 300) };
  room(g, t, info, cam, { pat: { expr: 'confused', pose: breathe(withArms('sit', 'shrug'), t, 1, 1) } });
  layer(g, cam, 1, g => K.thought(g, PX() + 60, E.GYc - 600, t, { text: '?', size: 64, w: 150, h: 100, dx: 130, dy: 40, appear: Math.min(1, t / 0.2) })); } });
registerShot('s004', { draw(g, t, info) { gy();
  room(g, t, info, { z: 2.05 + 0.04 * ease.inOut(t / info.dur), x: V(40, 30), y: V(130, 250) }, { doc: { expr: 'deadpan', look: [-0.5, 0.3], pose: breathe(POSES.holdFront, t, 0.5, 3), prop: TPROPS.clipboard } }); } });
registerShot('s005', { draw(g, t, info) { gy();
  // patient jumps up, waves, then walks out to the left
  const up = t < 0.5, walking = t > 1.1, wx = PX() - (walking ? (t - 1.1) * 260 : 0);
  room(g, t, info, { z: 1.12, x: -20, y: V(0, 140) }, { doc: { expr: 'deadpan', look: [-0.8, 0.1] }, pat: up ? { expr: 'happy' } : {
    x: wx, y: E.GYc, expr: 'happy', facing: walking ? -1 : 1, shadow: true,
    pose: walking ? walkPose((t - 1.1) * Math.PI * 2 * 0.9) : breathe(posesAt(t - 0.5, [[0, 'cheer'], [0.3, 'wave']]), t, 1, 1) } }); } });
registerShot('s006', { draw(g, t, info) { gy();
  const T = info.globalT, punch = key(t, [[0, 0.92], [0.2, 1.06], [2.3, 1.1]], ease.out), [sx, sy] = shake(t, t < 0.5 ? 9 : 2, 2.2);
  blurLayer(g, 10, g => clinic(g, t, { z: 2.4, x: 300, y: -80 }), null);
  g.save(); g.translate(E.W / 2 + sx, E.H * 0.5 + sy); g.scale(punch, punch); g.translate(-E.W / 2, -E.H * 0.5);
  toonFace(g, E.W / 2, E.H * 0.4, V(300, 380), { ch: DOCTOR, expr: 'shocked', t: T, talk: speakerTalk('DOCTOR', T) });
  g.restore(); } });
