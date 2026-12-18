// tools/compose.mjs — finish a rendered project into the final Reel with HyperFrames or Remotion.
//   node tools/compose.mjs --project projects/<slug>                          finisher from config.compositor (default hyperframes)
//   node tools/compose.mjs --project P --with remotion                        use Remotion instead
//   node tools/compose.mjs --project P --snapshot 1.2,9,26                    stills of the finished frames only (fast QC)
//   node tools/compose.mjs --project P --build-only                           write the composition, don't render
// Options: --quality draft|looks|delivery (hyperframes)  --workers N  --out FILE  --browser PATH (Chrome for Remotion)
// Needs build/video_silent.mp4 (node render.mjs) and preferably build/mix.wav (python audio/mix.py).
// Output: out/<title>.mp4 (the finished reel). The finisher's own project lives in build/hyperframes or build/remotion-public.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildSpec } from '../compose/reel-spec.mjs';
import { writeHyperframes } from '../compose/hyperframes/build.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const args = {}; { const a = process.argv.slice(2); for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) { const k = a[i].slice(2); args[k] = a[i + 1] && !a[i + 1].startsWith('--') ? a[++i] : true; } }
if (!args.project) { console.error('usage: node tools/compose.mjs --project projects/<slug> [--with hyperframes|remotion] [--snapshot t1,t2] [--build-only]'); process.exit(1); }
const P = path.resolve(args.project), cfg = JSON.parse(fs.readFileSync(path.join(P, 'config.json'), 'utf8'));
const engine = args.with || cfg.compositor || 'hyperframes';
const spec = buildSpec(P, { video: args.video && path.resolve(args.video) });  // --video: finish another render (e.g. a preview)
if (!fs.existsSync(spec.video)) { console.error(`missing ${path.relative(P, spec.video)}: run  node render.mjs --project ${args.project}  first`); process.exit(1); }
if (!spec.audio) console.log('note: no build/mix.wav or voiceover found: the reel will be silent (run python audio/mix.py first)');
else if (!spec.audio.endsWith('mix.wav')) console.log('note: build/mix.wav not found, using the bare voiceover (run python audio/mix.py for music + SFX)');
const safe = (s) => s.replace(/[\\/:*?"<>|]+/g, '').trim() || 'reel';
const out = path.resolve(args.out || path.join(P, 'out', `${safe(spec.title)}.mp4`)); fs.mkdirSync(path.dirname(out), { recursive: true });
const run = (cmd, a, cwd, env = {}) => { console.log(`> ${cmd} ${a.join(' ')}`); const r = spawnSync(cmd, a, { cwd, stdio: 'inherit', shell: process.platform === 'win32', env: { ...process.env, ...env } }); if (r.status) { console.error(`${cmd} failed (exit ${r.status})`); process.exit(r.status || 1); } };
console.log(`reel: ${spec.width}x${spec.height} @ ${spec.fps} fps, ${spec.duration.toFixed(1)} s, ${spec.captions.length} caption pages, hook ${spec.hook ? 'on' : 'off'}, end card ${spec.cta ? 'on' : 'off'}  ->  ${engine}`);

if (engine === 'hyperframes') {
  const dir = path.join(P, 'build', 'hyperframes'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  writeHyperframes(spec, dir, ROOT); console.log(`composition: ${path.relative(process.cwd(), path.join(dir, 'index.html'))}`);
  const hf = ['--no-install', 'hyperframes'], env = { HYPERFRAMES_NO_TELEMETRY: '1', DO_NOT_TRACK: '1' };
  if (args['build-only']) process.exit(0);
  run('npx', [...hf, 'lint', dir], ROOT, env);
  if (args.snapshot) { run('npx', [...hf, 'snapshot', dir, '--at', String(args.snapshot)], ROOT, env); console.log(`snapshots: ${path.relative(process.cwd(), path.join(dir, 'snapshots'))} (see the paths printed above)`); process.exit(0); }
  run('npx', [...hf, 'render', dir, '-o', out, '-f', String(spec.fps), '-q', args.quality || 'delivery', ...(args.workers ? ['-w', String(args.workers)] : [])], ROOT, env);
} else if (engine === 'remotion') {
  const R = path.join(ROOT, 'compose', 'remotion');
  if (!fs.existsSync(path.join(R, 'node_modules', '@remotion', 'cli'))) run('npm', ['install'], R);
  const pub = path.join(P, 'build', 'remotion-public'); fs.rmSync(pub, { recursive: true, force: true }); fs.mkdirSync(pub, { recursive: true });
  const nm = (p) => path.join(ROOT, 'node_modules', p);
  fs.copyFileSync(spec.video, path.join(pub, 'video.mp4')); if (spec.audio) fs.copyFileSync(spec.audio, path.join(pub, 'mix' + path.extname(spec.audio)));
  fs.copyFileSync(nm('@fontsource/anton/files/anton-latin-400-normal.woff2'), path.join(pub, 'anton.woff2'));
  fs.copyFileSync(nm('@fontsource/nunito/files/nunito-latin-900-normal.woff2'), path.join(pub, 'nunito-900.woff2'));
  const props = { ...spec, videoFile: 'video.mp4', audioFile: spec.audio ? 'mix' + path.extname(spec.audio) : null }; delete props.video; delete props.audio;
  const propsFile = path.join(P, 'build', 'reel-props.json'); fs.writeFileSync(propsFile, JSON.stringify(props, null, 2));
  if (args['build-only']) { console.log(`props: ${propsFile}\nstudio: cd ${R} && npx remotion studio src/index.jsx --public-dir "${pub}" --props "${propsFile}"`); process.exit(0); }
  // Chrome: --browser PATH, else $REMOTION_BROWSER, else the headless shell HyperFrames already downloaded (no second download)
  let browser = args.browser || process.env.REMOTION_BROWSER || null;
  if (!browser) { const r = spawnSync('npx', ['--no-install', 'hyperframes', 'browser', 'path'], { cwd: ROOT, encoding: 'utf8', shell: process.platform === 'win32', env: { ...process.env, HYPERFRAMES_NO_TELEMETRY: '1' } }); const p = (r.stdout || '').trim().split('\n').pop(); if (p && fs.existsSync(p)) browser = p; }
  const common = ['src/index.jsx', 'WhatIfReel', '--public-dir', pub, '--props', propsFile, ...(browser ? ['--browser-executable', browser] : []), ...(args.workers ? ['--concurrency', String(args.workers)] : [])];
  if (args.snapshot) { for (const t of String(args.snapshot).split(',')) run('npx', ['--no-install', 'remotion', 'still', ...common.slice(0, 2), path.join(P, 'build', 'remotion-stills', `still_${t}.png`), ...common.slice(2), '--frame', String(Math.round(+t * spec.fps))], R); console.log(`stills: ${path.join(P, 'build', 'remotion-stills')}`); process.exit(0); }
  run('npx', ['--no-install', 'remotion', 'render', common[0], common[1], out, ...common.slice(2), '--codec', 'h264', '--crf', '18'], R);
} else { console.error(`unknown compositor "${engine}" (hyperframes | remotion)`); process.exit(1); }
console.log(`\nDone: ${out}`);
