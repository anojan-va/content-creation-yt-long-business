// Hospital confession: wide → closer two-shot → boy medium → girl scream close-up.
import { E, V, registerShot, ease, key, shake, speakerTalk, blurLayer, layer } from '/engine/core.js';
import { drawToon, toonFace, sitBed, withArms } from '/engine/toon2d.js';
import { POSES, posesAt, breathe } from '/engine/rig2d.js';
import { hospital } from '/library/sets/hospital.js';
import { GIRL, BOY } from '../cast.js';

// the girl sits up in bed at the pillow; the boy stands beside the bed
function scene(g, t, info, cam, o = {}) {
  const r = hospital(g, t, cam);
  const gx = r.bed.headX + 40, gy = r.bed.top + 150, T = info.globalT;
  layer(g, cam, 1, g => {
    drawToon(g, { x: r.bed.x + V(230, 250), y: r.GY, s: 1.5, facing: -1, ch: BOY, t: T, expr: o.boyExpr || 'deadpan',
      pose: breathe(POSES.stand, t, 0.6, 2), talk: speakerTalk('BOY', T), blink: (T % 3.4) > 3.28, look: [-0.6, 0.45] });
    drawToon(g, { x: gx, y: gy, s: 1.5, shadow: false, ch: GIRL, t: T, expr: 'cry', pose: breathe(withArms(sitBed, posesAt(t, o.girlPoses || [[0, 'talk']])), t, 1, 0),
      talk: speakerTalk('GIRL', T), blink: (T % 2.9) > 2.8, look: [0.5, -0.1] });
  });
  r.front(g);
  return r;
}

registerShot('s001', { draw(g, t, info) {
  const k = ease.inOut(t / info.dur);
  scene(g, t, info, { z: 1.32 + 0.08 * k, x: V(-40, -40), y: V(-60, 70) });
}});
registerShot('s002', { draw(g, t, info) {
  const k = ease.inOut(t / info.dur);
  scene(g, t, info, { z: 1.62 + 0.1 * k, x: V(-60, -70), y: V(-80, 40) }, { girlPoses: [[0, 'talk'], [1.6, 'explain'], [2.6, 'talk']] });
}});
registerShot('s003', { draw(g, t, info) {
  const k = ease.inOut(t / info.dur);
  scene(g, t, info, { z: 2.0 + 0.12 * k, x: V(300, 250), y: V(-40, 170) });
}});
registerShot('s004', { draw(g, t, info) {
  const T = info.globalT, punch = key(t, [[0, 0.9], [0.18, 1.05], [2.2, 1.1]], ease.out), [sx, sy] = shake(t, t < 0.6 ? 10 : 3, 2.2);
  blurLayer(g, 10, g => hospital(g, t, { z: 2.6, x: -200, y: 100 }), null);
  g.save(); g.translate(E.W / 2 + sx, E.H * 0.5 + sy); g.scale(punch, punch); g.translate(-E.W / 2, -E.H * 0.5);
  toonFace(g, E.W / 2, E.H * 0.44, V(300, 400), { ch: GIRL, expr: 'shocked', t: T, talk: 0.75 + 0.25 * Math.abs(Math.sin(T * 13)) });
  g.restore();
}});
