// compose/reel-spec.mjs — turns a rendered project (3D video + mix + word timings + shots.json) into one
// compositor-neutral "reel spec" that both finishers read: HyperFrames (compose/hyperframes) and Remotion (compose/remotion).
// Everything the finisher adds on top of the 3D video is described here: the WHAT IF hook title, word-by-word
// caption pages with a per-shot height, the progress bar and the end card.
import fs from 'node:fs';
import path from 'node:path';

const RES = { '720p': 720, '1080p': 1080, '1440p': 1440, '2160p': 2160, '4k': 2160 };
const readJSON = (p, d = null) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return d; } };
const clean = (w) => w.replace(/[^\w'’-]/g, '');

export function buildSpec(project, opts = {}) {
  const P = path.resolve(project);
  const cfg = readJSON(path.join(P, 'config.json'));
  if (!cfg) throw new Error(`no config.json in ${P}`);
  const story = readJSON(path.join(P, 'story', 'shots.json'));
  if (!story) throw new Error('no story/shots.json');
  let words = readJSON(path.join(P, 'timeline', 'words.json'), []); words = (words.words || words).filter(w => w.cap !== false);
  const shots = story.shots, duration = story.duration || shots[shots.length - 1].end;
  const vertical = (cfg.aspect || '9:16') === '9:16', short = RES[cfg.resolution || '1080p'] || 1080, long = Math.round(short * 16 / 9 / 2) * 2;
  const width = vertical ? short : long, height = vertical ? long : short;
  const C = cfg.compose || {};

  // hook title: config.compose.hook {top, line, hi} | false, else derived from the first line ("What if the Moon disappeared?")
  let hook = C.hook ?? cfg.hook ?? null;
  if (hook === null && /^what if/i.test(shots[0].line || '')) {
    const rest = shots[0].line.replace(/^what if\s*/i, '').trim().split(/\s+/);
    hook = { top: 'WHAT IF', line: rest.slice(0, -1).join(' ').toUpperCase(), hi: rest[rest.length - 1].toUpperCase() };
  }
  const hookEnd = hook ? (hook.end ?? shots[0].end) : 0;
  if (hook) Object.assign(hook, { start: hook.start ?? 0.15, end: hookEnd });

  // end card on the last shot when it asks to follow/subscribe (or config.compose.cta)
  const last = shots[shots.length - 1];
  let cta = C.cta ?? (/follow|subscribe|part 2/i.test(last.line || '') ? { line: 'FOLLOW', sub: 'for more What Ifs' } : null);
  if (cta) cta = { at: cta.at ?? last.start + 0.2, line: cta.line, sub: cta.sub || '' };

  // caption pages: up to N words, break after punctuation; skipped under the hook, the end card and shots with captions:false
  const maxWords = C.wordsPerPage || cfg.captionStyle?.max || 3, pages = [];
  const shotAt = (t) => shots.find(s => t >= s.start && t < s.end) || last;
  let cur = null;
  for (const w of words) {
    const s = shotAt(w.start);
    if (w.start < hookEnd - 0.05 || (cta && w.start >= cta.at - 0.25) || s.captions === false) { cur = null; continue; }
    if (!cur || cur.words.length >= maxWords || cur.shot !== s.id) { cur = { shot: s.id, y: s.capY ?? C.captionY ?? cfg.captionStyle?.y ?? 0.7, words: [] }; pages.push(cur); }
    cur.words.push({ text: w.word.trim(), start: +w.start.toFixed(3), end: +w.end.toFixed(3) });
    if (/[.,!?;:…]$/.test(w.word.trim())) cur = null;
  }
  pages.forEach((p) => { p.start = p.words[0].start - 0.04; });
  pages.forEach((p, i) => { const next = pages[i + 1]; p.end = Math.min(next ? next.start : duration, p.words[p.words.length - 1].end + 0.35); });

  const video = opts.video || path.join(P, 'build', 'video_silent.mp4');
  const audio = opts.audio || [path.join(P, 'build', 'mix.wav'), cfg.voiceover && path.join(P, cfg.voiceover)].find(f => f && fs.existsSync(f));
  return {
    title: cfg.title || path.basename(P), slug: path.basename(P), width, height, fps: cfg.fps || 30, duration,
    video, audio, hook, cta, captions: pages, progress: C.progress !== false,
    theme: { hot: '#ffd23f', red: '#ff3b3b', cyan: '#3fe0ff', ink: '#0a0b10', white: '#ffffff', ...(C.theme || {}) },
    highlight: (C.highlight || []).map(w => clean(w).toLowerCase()),
  };
}
export const isHighlight = (spec, w) => spec.highlight.includes(clean(w).toLowerCase()) || /\d/.test(w);
