// library/templates/skit.js — a reusable dialogue-skit director. One scene function + per-shot params in shots.json
// gives every shot: camera, acting (expressions/poses from the dialogue), lip sync, FX and the reaction close-up.
//
//   import { skit } from '/library/templates/skit.js';
//   skit({
//     cast: { A: LAWYER, B: HEIR },                                   // keys used in shot params; ch.name = speaker name
//     stage: { A: { x, y, s, facing, pose }, B: { … } },              // where each stands/sits (functions of E allowed)
//     scene(g, t, cam, P, info) { const r = office(g, t, cam, { behind: g => P.draw(g, 'A') }); P.draw(g, 'B'); return r; },
//   });
// shots.json  "params": { "view": "wide" | "A" | "B" | "faceA" | "faceB",  "punch": true,
//                         "A": { "expr": "smirk" | [[0,"neutral"],[1.2,"shocked"]], "pose": "talk" | [[0,"stand"],[1,"point"]],
//                                "look": [x,y], "prop": "phone" | null, "x": 500, "walk": {"to": -400, "from": 0.5, "speed": 260} },
//                         "fx": [{ "type": "thought", "who": "B", "text": "?", "at": 0.2 }, { "type": "notes", "who": "A" }],
//                         "zoom": 1.9, "dx": 0, "dy": 0 }
// Speakers get an expression from their line's (emotion) tag unless one is given; listeners stay neutral and blink.
import { E, V, registerShot, ease, key, shake, speakerTalk, lineAt, blurLayer, layer } from '/engine/core.js';
import { drawToon, toonFace, toonHeadPos, TPROPS, withArms, sitBed, flame } from '/engine/toon2d.js';
import { POSES, posesAt, breathe, walkPose } from '/engine/rig2d.js';
import * as K from '/engine/toonkit.js';
const ANI = await import('/library/cast/animals.js').catch(() => ({}));            // lion, parrots (ch.animal = 'lion' | 'parrot')
const aniDraw = (g, a) => (a.ch.animal === 'lion' ? ANI.drawLion : ANI.drawParrot)(g, { ...a.ch, x: a.x, y: a.y, s: a.s, facing: a.facing, t: a.t, expr: a.expr, talk: a.talk, blink: a.blink, pose: a.aniPose ?? a.ch.pose, prop: a.aniProp ?? a.ch.prop });

const EMO = { crying: 'cry', sad: 'sad', shocked: 'shocked', scared: 'scared', terrified: 'scared', trembling: 'scared', angry: 'angry', furious: 'furious',
  happy: 'happy', excited: 'happy', excitedly: 'happy', laughing: 'laugh', smiling: 'smile', confident: 'smirk', confidently: 'smirk', smug: 'smirk', calm: 'smirk',
  calmly: 'smirk', flat: 'deadpan', deadpan: 'deadpan', bored: 'bored', confused: 'confused', worried: 'worried', nervous: 'nervous', relieved: 'happy',
  thinking: 'thinking', surprised: 'surprised', gasps: 'surprised', 'gasps excitedly': 'happy', eager: 'happy', nodding: 'happy', 'nodding eagerly': 'happy',
  'eyes widening': 'surprised', 'slamming hands on the table': 'furious', 'calmly sipping water': 'smirk', smiles: 'smile', 'smiles happily': 'happy', facepalms: 'angry',
  exhausted: 'worried', pale: 'scared', 'pauses, looking relieved': 'happy' };
const TALKPOSE = { happy: 'explain', smile: 'talk', smirk: 'talk', angry: 'point', furious: 'point', worried: 'talk', scared: 'handsOnHead', confused: 'shrug', surprised: 'talk' };
const val = (v, t) => Array.isArray(v) && Array.isArray(v[0]) ? posesAt(t, v.map(([k, x]) => [k, x])) : v;
const pick = (v, t) => { if (!Array.isArray(v) || !Array.isArray(v[0])) return v; let cur = v[0][1]; for (const [k, x] of v) if (t >= k) cur = x; return cur; };
const resolve = (v) => (typeof v === 'function' ? v() : v);

export function skit(cfg) {
  const ids = Object.keys(cfg.cast);
  for (const shot of E.shots) {
    const par = shot.params || {};
    registerShot(shot.id, { draw(g, t, info) {
      const T = info.globalT, line = lineAt(T);
      const act = {};
      for (const k of ids) {
        const pa = { ...(cfg.acting?.[k] || {}), ...(par[k] || {}) }, ch = { ...cfg.cast[k], ...(pa.ch || {}) }; for (const [ck, cv] of Object.entries(pa.chAnim || {})) ch[ck] = typeof cv[0][1] === 'number' ? key(t, cv, ease.inOut) : pick(cv, t);
        const st = { ...resolve(cfg.stage[k]), ...(pa.stage || {}) };
        const speaking = line && line.speaker === (ch.name || '').toUpperCase();
        let expr = pick(pa.expr, t) ?? (speaking ? EMO[line.emotion] || 'neutral' : pa.listen ?? 'neutral');
        let pose = pa.pose !== undefined ? val(pa.pose, t) : st.pose || 'stand';
        if (pa.pose === undefined && speaking && !st.seated && TALKPOSE[expr] && !st.fixedPose) pose = TALKPOSE[expr];
        if (typeof pose === 'string') pose = st.seated && POSES[pose] && !['sit', 'sitBack'].includes(pose) ? withArms(st.seatPose === 'sitBed' ? sitBed : st.seatPose || 'sit', pose) : POSES[pose] || POSES.stand;
        let x = pa.x ?? st.x, y = pa.y ?? st.y, facing = pick(pa.facing, t) ?? st.facing ?? 1;
        if (pa.walk && t > (pa.walk.from ?? 0)) { const wt = t - (pa.walk.from ?? 0), sp = pa.walk.speed ?? 260, dir = Math.sign(pa.walk.to - x) || 1; x = x + dir * Math.min(Math.abs(pa.walk.to - x), wt * sp); facing = dir; pose = walkPose(wt * Math.PI * 2 * 0.9); }
        else pose = breathe(pose, t, 0.8, ids.indexOf(k) * 2);
        if (Array.isArray(pa.x)) x = key(t, pa.x, ease.inOut);
        if (Array.isArray(pa.y)) y = key(t, pa.y, ease.inOut);
        if (pa.dy) y += typeof pa.dy === 'number' ? pa.dy : key(t, pa.dy, ease.inOut);
        if (pa.float) y += Math.sin(T * 2.2) * pa.float;
        if (pa.shake) x += Math.sin(T * 47) * pick(pa.shake, t);
        act[k] = { ch, x, y, s: (Array.isArray(pa.s) ? key(t, pa.s, ease.inOut) : pa.s) ?? st.s ?? 1.3, facing, pose, expr, t: T, shadow: !st.seated && !st.noShadow, look: pick(pa.look, t) || st.look,
          hide: pa.hide, alpha: pa.alpha, rot: pa.rot, aniPose: pick(pa.pose, t), aniProp: pick(pa.prop, t), prop: pa.prop === undefined ? undefined : pick(pa.prop, t) ? TPROPS[pick(pa.prop, t)] : null, talk: speakerTalk(ch.name, T), blink: (T % (3.1 + ids.indexOf(k) * 0.6)) > (3.0 + ids.indexOf(k) * 0.6), front: st.front };
      }
      const P = { act, draw: (g, k, extra = {}) => { const a = { ...act[k], ...extra }; if (pick(a.hide, t)) return; if (a.ch.animal) { g.save(); g.globalAlpha *= pick(a.alpha, t) ?? 1; aniDraw(g, a); g.restore(); return; } drawToon(g, { ...a, alpha: pick(a.alpha, t) ?? 1 }); },
        head: (k) => act[k].ch.animal ? aniDraw(new OffscreenCanvas(4, 4).getContext('2d'), act[k]).head : toonHeadPos(act[k]) };
      const view = par.view || 'wide';
      let cam; const kv = (v, d) => v === undefined ? d : Array.isArray(v) ? key(t, v, ease.inOut) : v;
      if (ids.includes(view)) {
        const [hx, hy] = P.head(view), z = kv(par.zoom, 1.95) + 0.05 * ease.inOut(t / info.dur);
        cam = { z, x: hx - E.W / 2 + kv(par.dx, 0), y: hy - E.H / 2 + E.H * 0.1 / z + kv(par.dy, 0) };
      } else if (view.startsWith('face') && ids.includes(view.slice(4))) {
        const k = view.slice(4), [hx, hy] = P.head(k), punch = par.punch === false ? 1 : key(t, [[0, 0.92], [0.2, 1.06], [info.dur, 1.1]], ease.out), [sx, sy] = par.punch === false ? [0, 0] : shake(t, t < 0.5 ? 9 : 2, 2.2);
        blurLayer(g, 10, g => cfg.scene(g, t, { z: 2.4, x: hx - E.W / 2, y: hy - E.H / 2 }, { ...P, draw: () => {} }, info), null);
        g.save(); g.translate(E.W / 2 + sx, E.H / 2 + sy); g.scale(punch, punch); g.translate(-E.W / 2, -E.H / 2);
        if (act[k].ch.animal) ANI.animalFace(g, act[k].ch.animal, E.W / 2, E.H * 0.4, V(200, 250), { ...act[k].ch, t: act[k].t, expr: act[k].expr, talk: act[k].talk, blink: act[k].blink, prop: act[k].aniProp ?? act[k].ch.prop, pose: act[k].aniPose ?? act[k].ch.pose });
        else toonFace(g, E.W / 2, E.H * 0.4, V(300, 380), { ...act[k], front: true });
        g.restore(); fx(g, t, par, P, null, info); return;
      } else {
        const w = cfg.wide || {}; cam = { z: kv(par.zoom, w.z ?? 1.1) + 0.04 * ease.inOut(t / info.dur), x: (w.x ?? 0) + kv(par.dx, 0), y: (w.y ?? V(0, 140)) + kv(par.dy, 0) };
      }
      cfg.scene(g, t, cam, P, info);
      fx(g, t, par, P, cam, info);
    } });
  }
}

function fx(g, t, par, P, cam, info) {
  for (const f of par.fx || []) {
    if (t < (f.at ?? 0) || t > (f.until ?? 1e9)) continue;
    const lt = t - (f.at ?? 0), draw = (g) => {
      const [hx, hy, r] = f.who ? P.head(f.who) : [E.W / 2, E.H * 0.3, 60];
      if (f.type === 'thought') K.thought(g, hx, hy - r * 0.9, t, { text: f.text, size: f.size || 60, w: f.w || 160, h: f.h || 104, dx: f.dx ?? 110, dy: f.dy ?? 60, appear: Math.min(1, lt / 0.2) });
      if (f.type === 'notes') K.notes(g, hx + 30, hy - r, t);
      if (f.type === 'ringing') K.ringing(g, hx + r, hy, t, 1.2);
      if (f.type === 'sweat') { g.fillStyle = '#7cc8ff'; for (let i = 0; i < 3; i++) { const yy = hy - r * 0.6 + ((lt * 120 + i * 40) % 120); g.beginPath(); g.ellipse(hx - r * 1.1, yy, 7, 11, 0, 0, 7); g.fill(); } }
      if (f.type === 'poof') { const [px, py] = f.who ? [hx, hy + (f.dy ?? 60)] : [f.x ?? E.W / 2, f.y ?? E.H / 2], u = Math.min(1, lt / (f.dur ?? 0.9)), S = (f.size ?? 1) * (0.5 + u * 0.9); g.save(); g.globalAlpha = u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, d = 110 * S, rr2 = (70 + (i % 3) * 22) * S; g.beginPath(); g.arc(px + Math.cos(a) * d, py + Math.sin(a) * d * 0.8, rr2, 0, 7); g.fillStyle = i % 2 ? '#f2f2f6' : '#d9dbe6'; g.fill(); g.strokeStyle = '#16141a'; g.lineWidth = 5; g.stroke(); } g.beginPath(); g.arc(px, py, 130 * S, 0, 7); g.fillStyle = '#ffffff'; g.fill(); if (u < 0.35) { g.fillStyle = '#ffd23f'; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3, d = 260 * S; g.beginPath(); g.arc(px + Math.cos(a) * d, py + Math.sin(a) * d, 12, 0, 7); g.fill(); } } g.restore(); }
      if (f.type === 'anger') { const s2 = 1 + 0.12 * Math.sin(lt * 14), ax = hx + r * 0.75, ay = hy - r * 0.75; g.save(); g.translate(ax, ay); g.scale(s2, s2); g.strokeStyle = '#e8453c'; g.lineWidth = 9; g.lineCap = 'round'; for (const [a, b] of [[[-22, -6], [-6, -6]], [[-6, -6], [-6, -22]], [[6, -22], [6, -6]], [[6, -6], [22, -6]], [[22, 6], [6, 6]], [[6, 6], [6, 22]], [[-6, 22], [-6, 6]], [[-6, 6], [-22, 6]]]) { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); } g.restore(); }
      if (f.type === 'fireEyes') { for (const sd of [-1, 1]) flame(g, hx + sd * r * 0.36, hy - r * 0.05, r / 60, t); }
      if (f.type === 'zzz') { g.fillStyle = '#16141a'; g.font = '900 46px Nunito'; for (let i = 0; i < 3; i++) { const u = (lt * 0.5 + i / 3) % 1; g.globalAlpha = 1 - u; g.fillText('z', hx + r + u * 80, hy - r - u * 140); } g.globalAlpha = 1; }
    };
    cam ? layer(g, cam, 1, draw) : draw(g);
  }
}
