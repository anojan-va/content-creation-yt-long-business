// space shots: hook (Moon shatters), tilt wobble, Moon restored, outro
import { registerShot, E, V, clamp, ease, prog, text, FONTS, wordTime as wordAt } from '/engine/core.js';
import * as W from '/engine/world3d.js';
import * as MG from '/engine/mograph.js';

const BREAK = 1.55;           // s01: the Moon shatters on "disappeared"
registerShot('s01', { kind: '3d',
  init(T) {
    const st = W.spaceStage({ sunDir: [-1, 0.25, 0.55] });
    const earth = st.add(W.earth({ r: 2, sunDir: st.sunDir, phase: 2.2 }));
    const moon = st.add(W.moon({ r: 0.6 })); moon.position.set(-1.1, 2.1, 3.6);
    const sun = st.add(W.sun({ r: 7 })); sun.position.copy(st.sunDir.clone().multiplyScalar(320));
    const rocks = st.add(W.debris({ count: 600, radius: 0.55, speed: 1.3, size: 0.04, color: '#9a948c', seed: 4, dir: [-0.4, 0.3, -1] })); rocks.position.copy(moon.position);
    const wave = st.add(W.shockwave({ r1: 2.6, dur: 0.9, color: '#ffc27a' })); wave.position.copy(moon.position); wave.rotation.x = 1.15;
    const dust = st.add(W.plume({ count: 40, origin: [0, 0, 0], area: 0.6, rise: 0.15, size: 0.6, life: 3, color: ['#c8beb4', '#8a8076'], opacity: 0.3, grow: 1.6 })); dust.position.copy(moon.position);
    return { stage: st, earth, moon, sun, rocks, wave, dust };
  },
  draw(s, t, info, T) {
    const cam = s.stage.camera, b = t - BREAK;
    s.earth.update(t); s.moon.update(t); s.sun.update(t);
    const heat = clamp((t - 0.9) / (BREAK - 0.9)); s.moon.material.emissive.set('#ff3a10'); s.moon.material.emissiveIntensity = heat ** 2 * 1.4;
    s.moon.visible = b < 0; s.rocks.update(b); s.wave.update(b); s.dust.visible = b > 0; s.dust.update(Math.max(0, b));
    W.push(cam, t, { from: [2.2, 1.4, 12.5], to: [0.8, 1.1, 9.8], target: [-0.6, 1.0, 1.4], dur: info.dur });
    if (b > 0) W.shake3D(cam, t, 0.12 * clamp(1 - b / 0.8), 14);
  },
  overlay(g, t, info, s) {
    // the finisher's hook title owns the top of the frame; label the Moon only when there is no finisher
    if ((E.cfg.compositor || 'none') === 'none') { MG.whatIf(g, t, { line: 'THE MOON', hi: 'VANISHED?', at: 0.15 }); MG.callout(g, t, W.toScreen(s.moon, s.stage.camera), 'THE MOON', { at: 0.25, out: BREAK - 0.1, dx: V(240, 160), dy: V(-200, -200), sub: '384,400 KM AWAY' }); }
    MG.flash(g, t, BREAK, 0.45, '#ffe2b0');
  } });

// tilt wobble: the axis swings further each cycle; live readout of the angle
const tiltAt = (t) => 23.4 + Math.sin(t * 2.6) * 22 * ease.inOut(prog(t, 0.6, 3.6));
registerShot('s05', { kind: '3d',
  init(T) {
    const st = W.spaceStage({ sunDir: [-1, 0.15, 0.7] });
    const rig = new W.THREE.Group(); st.add(rig);
    const earth = W.earth({ r: 2.1, sunDir: st.sunDir, tilt: 0, phase: 1 }); rig.add(earth);
    const axis = T.cyl(0.025, 0.025, 6.6, T.basic('#3fe0ff')); axis.castShadow = false; rig.add(axis);
    const tip = W.glow('#3fe0ff', 0.6, 1); tip.position.y = 3.3; rig.add(tip);
    const ref = T.cyl(0.012, 0.012, 6.6, T.basic('#ffffff', { transparent: true, opacity: 0.35 })); st.add(ref);
    const orbit = st.add(W.orbitLine(9, { dashed: true, color: '#ffd23f', opacity: 0.35 })); orbit.position.set(-9, 0, 0);
    return { stage: st, rig, earth, tip };
  },
  draw(s, t, info, T) {
    s.earth.update(t, 0.35); s.rig.rotation.z = -tiltAt(t) * Math.PI / 180;
    T.orbit(s.stage.camera, t, { target: [0, 0.2, 0], radius: [V(9, 11.5), V(8, 10.5)], height: [0.8, 1.6], from: 0.25, to: -0.15, dur: info.dur });
  },
  overlay(g, t, info, s) {
    MG.scrim(g, { top: 0, bottom: 0.5 });
    const a = clamp(t / 0.3); g.save(); g.globalAlpha = a;
    text(g, 'AXIS TILT', E.W / 2, V(130, E.H * 0.79), { size: V(44, 52), font: FONTS.ui, weight: 900, color: MG.MG.cyan, spacing: 6, stroke: 8, strokeColor: '#000' });
    text(g, `${tiltAt(t).toFixed(1)}°`, E.W / 2, V(230, E.H * 0.79 + 120), { size: V(130, 150), font: FONTS.impact, weight: 400, color: Math.abs(tiltAt(t) - 23.4) > 10 ? MG.MG.red : '#ffffff', stroke: 14, strokeColor: '#000' });
    g.restore();
    MG.callout(g, t, W.toScreen(s.tip, s.stage.camera), 'NO MOON = NO ANCHOR', { at: 1.0, out: 3.1, dx: V(220, -160), dy: V(-80, -150), size: V(40, 46) });
    MG.kinetic(g, t, ['WOBBLE'], { y: E.H * V(0.82, 0.16), at: 3.4, size: V(130, 160), hi: [0], hiColor: MG.MG.hot });
  } });

// the Moon flies back together, then orbits
const RE = 1.2;
registerShot('s08', { kind: '3d',
  init(T) {
    const st = W.spaceStage({ sunDir: [-1, 0.3, 0.6] });
    const earth = st.add(W.earth({ r: 2, sunDir: st.sunDir, phase: 3 }));
    const pivot = new W.THREE.Group(); st.add(pivot);
    const moon = W.moon({ r: 0.55 }); moon.position.set(4.4, 0, 0); pivot.add(moon);
    const rocks = W.debris({ count: 500, radius: 0.5, speed: 2.4, size: 0.07, color: '#9a948c', seed: 4 }); rocks.position.copy(moon.position); pivot.add(rocks);
    const halo = W.glow('#fff1d0', 1.6, 0); halo.position.copy(moon.position); pivot.add(halo);
    st.add(W.orbitLine(4.4, { color: '#ffffff', opacity: 0.25 }));
    const sun = st.add(W.sun({ r: 7 })); sun.position.copy(st.sunDir.clone().multiplyScalar(320));
    return { stage: st, earth, moon, rocks, halo, pivot, sun };
  },
  draw(s, t, info, T) {
    s.earth.update(t); s.moon.update(t); s.sun.update(t);
    s.pivot.rotation.y = -0.9 + t * 0.12;
    const back = RE - t; s.rocks.visible = back > 0; s.rocks.update(back > 0 ? back : -1); s.rocks.material.emissiveIntensity = 0.2;
    s.moon.visible = t >= RE; s.halo.material.opacity = clamp(1 - Math.abs(t - RE) / 0.5) * 0.9;
    T.orbit(s.stage.camera, t, { target: [0.8, 0, 0], radius: [V(13, 16), V(11, 14)], height: [3.2, 2.2], from: -0.35, to: -0.05, dur: info.dur });
  },
  overlay(g, t, info) {
    const base = info.shot.start, at = (word) => { const g0 = wordAt(word, base); return g0 == null ? null : g0 - base; };
    // the payoff word lands big; the finisher's captions carry the rest of the sentence
    MG.kinetic(g, t, ['STABLE.'], { y: E.H * V(0.3, 0.28), size: V(150, 180), wordTimes: [at('stable')], hi: [0] });
  } });
registerShot('s09', { kind: '3d',
  init(T) {
    const st = W.spaceStage({ sunDir: [-1, 0.3, 0.6] });
    const earth = st.add(W.earth({ r: 2, sunDir: st.sunDir, phase: 3.4 }));
    const pivot = new W.THREE.Group(); st.add(pivot); const moon = W.moon({ r: 0.55 }); moon.position.set(4.4, 0, 0); pivot.add(moon);
    st.add(W.orbitLine(4.4, { color: '#ffffff', opacity: 0.2 }));
    return { stage: st, earth, moon, pivot };
  },
  draw(s, t, info, T) {
    s.earth.update(t + 4); s.moon.update(t); s.pivot.rotation.y = -0.4 + t * 0.12;
    W.push(s.stage.camera, t, { from: [2, 3, V(15, 18)], to: [6, 9, V(30, 38)], target: [0, 0, 0], dur: info.dur, e: ease.out });
  },
  overlay(g, t) { if ((E.cfg.compositor || 'none') === 'none') MG.cta(g, t, { at: 0.3, line: 'FOLLOW FOR MORE', sub: 'What if… you hit follow?' }); } });
