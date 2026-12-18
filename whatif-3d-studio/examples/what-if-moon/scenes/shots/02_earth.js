// shots on Earth: darker night, falling tides, dying coast, scorching and frozen worlds
import { registerShot, E, V, clamp, ease, prog, lerp, wordTime } from '/engine/core.js';
import * as W from '/engine/world3d.js';
import * as MG from '/engine/mograph.js';
import { beach, sandY } from '../sets/beach.js';
const local = (info, word) => { const g = wordTime(word, info.shot.start - 0.2); return g == null ? null : g - info.shot.start; };

registerShot('s02', { kind: '3d',
  init(T) {
    const b = beach(T, { time: 'night', sun: [-120, 70, -400], water: '#1b4a78', sand: '#8a7c64' });
    const moon = W.moon({ r: 16 }); moon.position.set(-110, 80, -420); b.st.add(moon); moon.material = new W.THREE.MeshBasicMaterial({ map: moon.material.map, color: '#e8eeff', transparent: true, fog: false });
    const halo = b.st.add(W.glow('#bcd0ff', 70, 0.45)); halo.position.copy(moon.position);
    return { stage: b.st, ...b, moon, halo };
  },
  draw(s, t, info, T) {
    const gone = ease.inOut(prog(t, 0.2, 1.3)), dark = ease.inOut(prog(t, 0.4, 2.4));
    s.sea.update(t + 3); s.moon.material.opacity = 1 - gone; s.moon.visible = gone < 1;
    s.halo.material.opacity = 0.45 * (1 - gone);
    s.stage.sun.intensity = lerp(0.3, 0.04, dark); s.stage.hemi.intensity = lerp(0.5, 0.12, dark); s.stage.scene.environmentIntensity = lerp(0.6, 0.12, dark);
    T.dolly(s.stage.camera, t, [[0, { pos: [0, 4.5, 34], look: [-30, 12, -200] }], [info.dur, { pos: [3, 3.6, 28], look: [-24, 10, -200] }]]);
  },
  overlay(g, t, info) { MG.chip(g, t, 'NIGHT 1', { at: 0.3, icon: true }); MG.kinetic(g, t, ['DARKER.'], { y: E.H * V(0.7, 0.66), at: local(info, 'darker') ?? 1.9, size: V(120, 150) }); } });

registerShot('s03', { kind: '3d',
  init(T) { const b = beach(T, { time: 'day', sun: [-60, 40, -100] }); return { stage: b.st, ...b }; },
  draw(s, t, info, T) {
    const drop = ease.inOut(prog(t, 0.6, info.dur)); s.sea.update(t, { tide: lerp(0.4, -3.2, drop) });
    T.dolly(s.stage.camera, t, [[0, { pos: [-6, 6, 30], look: [0, -2, -60] }], [info.dur, { pos: [-2, 9, 34], look: [4, -3, -60] }]]);
  },
  overlay(g, t, info) {
    MG.counter(g, t, { from: 0, to: -66, suffix: '%', label: 'tide height', at: local(info, 'shrink') ?? 1.1, dur: 1.4, y: E.H * V(0.3, 0.28) });
    MG.meterBar(g, t, { label: 'Pull on the oceans', value: 0.34, at: 1.6, y: E.H * V(0.78, 0.74), color: MG.MG.cyan, valueText: 'SUN ONLY' });
  } });

registerShot('s04', { kind: '3d',
  init(T) {
    const b = beach(T, { time: 'golden', sun: [-60, 22, 220], sand: '#b8a07a', sunSize: 0 });
    const r = (k) => { const x = Math.sin(k * 12.9898) * 43758.5453; return x - Math.floor(x); };
    const coral = [], hues = ['#ff6a8a', '#ff9a4a', '#c86aff', '#ffd23f', '#4ae0c8'];
    for (let i = 0; i < 70; i++) { const x = (r(i) - 0.5) * 50, z = -20 - r(i + 50) * 45, h = 0.6 + r(i + 9) * 1.6;
      const m = T.cone(0.35 + r(i + 3) * 0.5, h, T.mat(hues[i % 5], { flat: true }), x, sandY(z) + h / 2 - 0.2, z, 6); b.st.add(m); coral.push({ m, base: new W.THREE.Color(hues[i % 5]) }); }
    return { stage: b.st, ...b, coral };
  },
  draw(s, t, info, T) {
    s.sea.update(t, { tide: -5.2 }); const k = ease.inOut(prog(t, 0.8, info.dur - 0.3)); const grey = new W.THREE.Color('#77706a');
    s.coral.forEach(c => c.m.material.color.copy(c.base).lerp(grey, k));
    T.dolly(s.stage.camera, t, [[0, { pos: [-12, 4.5, 2], look: [4, -3, -45] }], [info.dur, { pos: [10, 4, -4], look: [-6, -3.5, -45] }]]);
  },
  overlay(g, t, info) { MG.banner(g, t, 'COASTAL LIFE COLLAPSING  •  ', { at: 0.9 }); MG.chip(g, t, 'LOW TIDE, EVERY DAY', { at: 0.3, bg: MG.MG.ink }); } });

registerShot('s06', { kind: '3d',
  init(T) {
    const st = W.groundStage({ time: 'apocalypse', sun: [-40, 26, -200], fog: [40, 360], sunSize: 0.09 });
    const land = st.add(W.terrain({ size: 700, segs: 110, height: 34, seed: 9, palette: 'desert', flatCenter: 20 })); land.position.y = -1;
    const embers = st.add(W.precip({ type: 'embers', count: 2500, area: 80, height: 30, center: [0, 0, -20] }));
    const smoke = st.add(W.smoke({ origin: [60, 6, -160], area: 30, size: 30, rise: 3, count: 40, opacity: 0.5 }));
    return { stage: st, embers, smoke };
  },
  draw(s, t, info, T) { s.embers.update(t); s.smoke.update(t + 4); T.dolly(s.stage.camera, t, [[0, { pos: [0, 5, 40], look: [-10, 8, -200] }], [info.dur, { pos: [6, 7, 20], look: [-14, 10, -200] }]]); W.shake3D(s.stage.camera, t, 0.06, 4); },
  overlay(g, t, info) { MG.stamp(g, t, 'MILLIONS OF YEARS LATER', { at: 0.15, out: 2.6 }); MG.kinetic(g, t, ['SCORCHING'], { y: E.H * V(0.62, 0.58), at: local(info, 'scorching') ?? 2.9, size: V(150, 170), hi: [0], hiColor: '#ff7a2a' }); } });

registerShot('s07', { kind: '3d',
  init(T) {
    const st = W.groundStage({ time: 'frozen', sun: [-40, 30, -200], fog: [30, 300] });
    st.add(W.terrain({ size: 700, segs: 110, height: 40, seed: 3, palette: 'snow', flatCenter: 20 })).position.y = -1;
    const snow = st.add(W.precip({ type: 'snow', count: 5000, area: 70, height: 30, wind: 6, center: [0, 0, 10] }));
    return { stage: st, snow };
  },
  draw(s, t, info, T) { s.snow.update(t + 3); T.dolly(s.stage.camera, t, [[0, { pos: [0, 6, 40], look: [0, 10, -200] }], [info.dur, { pos: [-3, 5, 32], look: [6, 10, -200] }]]); },
  overlay(g, t, info) { MG.kinetic(g, t, ['FROZEN.'], { y: E.H * V(0.62, 0.58), at: local(info, 'frozen') ?? 0.2, size: V(150, 170), hi: [0], hiColor: MG.MG.cyan }); } });
