#!/usr/bin/env node
// Render one video-shotcraft demo shot (a tuned Remotion component) to a clip for compose.py / motion.py.
//
//   node tools/shot_render.mjs --demo typography/flying-words/FlyingWords.tsx --out assets/anim/flying.mov
//        [--export FlyingWords] [--frames 180] [--props '{"...":...}'] [--size 1920x1080] [--fps 30] [--gl angle]
//
// --demo is relative to .claude/skills/video-shotcraft/demos (read the shot card first: it names the exact file),
// or custom/<Name>.tsx = an adapted copy in tutorial-studio/shotlab/src/custom/ (import shared parts from '../demos/_fixtures/...').
// .mov -> ProRes 4444 with alpha (transparent where the demo has no background), .webm -> VP9 alpha, .mp4 -> H.264.
// The shotlab project (tutorial-studio/shotlab) holds a pinned Remotion install; demos are copied into it.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TS = path.resolve(HERE, '..');
const LAB = path.join(TS, 'shotlab');
const SKILL = path.resolve(TS, '..', '.claude', 'skills', 'video-shotcraft');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith('--') ? [...a, [x.slice(2), all[i + 1]]] : a), []));
if (!args.demo || !args.out) { console.error('usage: --demo <path under demos/> --out <file.mov|.webm|.mp4>'); process.exit(1); }

// 1. sync demos + shared libs into the lab (copy, so webpack resolves react from the lab's node_modules)
const src = path.join(LAB, 'src');
const stamp = path.join(src, '.synced');
// Vendored copy: UPSTREAM_COMMIT file. Git submodule (this repo: vendor/video-shotcraft): its HEAD.
const upstream = fs.existsSync(path.join(SKILL, 'UPSTREAM_COMMIT'))
  ? fs.readFileSync(path.join(SKILL, 'UPSTREAM_COMMIT'), 'utf8').trim()
  : execFileSync('git', ['-C', fs.realpathSync(SKILL), 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
if (!fs.existsSync(stamp) || fs.readFileSync(stamp, 'utf8') !== upstream) {
  fs.rmSync(path.join(src, 'demos'), { recursive: true, force: true });
  fs.rmSync(path.join(src, 'lib'), { recursive: true, force: true });
  fs.mkdirSync(src, { recursive: true });
  fs.cpSync(path.join(SKILL, 'demos'), path.join(src, 'demos'), { recursive: true });
  fs.cpSync(path.join(SKILL, 'assets', 'lib'), path.join(src, 'lib'), { recursive: true });
  fs.mkdirSync(path.join(LAB, 'public', 'textures', 'live'), { recursive: true });
  for (const f of fs.readdirSync(path.join(SKILL, 'demos', '_textures'))) {
    fs.copyFileSync(path.join(SKILL, 'demos', '_textures', f), path.join(LAB, 'public', 'textures', 'live', f));
  }
  fs.writeFileSync(stamp, upstream);
}

// 2. find the component + its default duration
const demoFile = fs.existsSync(path.join(src, args.demo)) ? path.join(src, args.demo) : path.join(src, 'demos', args.demo);
if (!fs.existsSync(demoFile)) { console.error(`demo not found: ${args.demo}`); process.exit(1); }
const code = fs.readFileSync(demoFile, 'utf8');
const exp = args.export || (code.match(/export const (\w+)\s*:\s*React\.FC/) || code.match(/export const ([A-Z]\w+)\s*=/) || [])[1];
if (!exp) { console.error('could not find the exported component; pass --export'); process.exit(1); }
const durName = (code.match(/export const (\w+_DURATION)\b/) || [])[1];
const fps = +(args.fps || 30);
const [W, H] = (args.size || '1920x1080').split('x').map(Number);
const props = args.props ? JSON.parse(args.props) : {};
const rel = './' + path.relative(src, demoFile).replace(/\\/g, '/').replace(/\.tsx?$/, '');
fs.writeFileSync(path.join(src, 'entry.tsx'), `import React from 'react';
import { registerRoot, Composition } from 'remotion';
import * as M from '${rel}';
const C = (M as any)['${exp}'];
const D = ${args.frames ? +args.frames : durName ? `(M as any)['${durName}']` : 150};
registerRoot(() => <Composition id="Shot" component={C} durationInFrames={D} fps={${fps}} width={${W}} height={${H}} defaultProps={${JSON.stringify(props)}} />);
`);

// 3. render
const out = path.resolve(args.out);
fs.mkdirSync(path.dirname(out), { recursive: true });
const ext = path.extname(out).toLowerCase();
const codec = ext === '.mov' ? ['--codec', 'prores', '--prores-profile', '4444', '--pixel-format', 'yuva444p10le', '--image-format', 'png']
  : ext === '.webm' ? ['--codec', 'vp9', '--pixel-format', 'yuva420p', '--image-format', 'png']
  : ['--codec', 'h264', '--crf', '16'];
const chrome = process.env.CHROME_PATH || '/opt/pw-browsers/chromium';
execFileSync(path.join(LAB, 'node_modules', '.bin', 'remotion'),
  ['render', 'src/entry.tsx', 'Shot', out, ...codec, '--browser-executable', chrome, '--chrome-mode', 'chrome-for-testing',
   // concurrency > 1 in software GL (cloud containers) randomly captures frames as a tiled mosaic of the top-left
   // corner (3D-transformed / filtered layers). Keep 1 unless the machine has a GPU.
   '--gl', args.gl || 'angle', '--concurrency', String(args.concurrency || 1), '--log', 'error'],
  { cwd: LAB, stdio: 'inherit' });
console.log(`${exp} (${args.demo}) -> ${out}`);
