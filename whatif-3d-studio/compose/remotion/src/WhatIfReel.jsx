// The What If reel finisher in Remotion: the 3D render (OffthreadVideo) + mix (Audio) with React motion graphics on top.
// Same look and timing rules as compose/hyperframes/build.mjs, driven by the same reel spec.
import { AbsoluteFill, Audio, OffthreadVideo, Sequence, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';

const fontHandle = delayRender('fonts');
Promise.all([['Anton', 'anton.woff2', '400'], ['Nunito', 'nunito-900.woff2', '900']].map(([fam, file, weight]) =>
  new FontFace(fam, `url(${staticFile(file)})`, { weight }).load().then(f => document.fonts.add(f)))).then(() => continueRender(fontHandle), () => continueRender(fontHandle));

const clean = (w) => w.replace(/[^\w'’-]/g, '').toLowerCase();
const stroke = (w, c) => ({ WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill' });

const Hook = ({ hook, theme, k }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), t = f / fps;
  const pop = (at, d = 12) => spring({ frame: f - Math.round(at * fps), fps, config: { damping: d, mass: 0.6 } });
  const outK = interpolate(t, [hook.end - 0.22, hook.end], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const shake = t - hook.start < 0.4 ? Math.sin(t * 120) * 16 * k : 0;
  const top = pop(hook.start, 9), line = pop(hook.start + 0.22, 10), hi = pop(hook.start + 0.48, 8);
  return (
    <AbsoluteFill style={{ top: '27%', alignItems: 'center', transform: `translateX(${shake}px) scale(${(1 + 0.06 * Math.min(1, Math.max(0, (t - 0.9) / 1.2))) * (1 + outK * 0.6)})`, opacity: 1 - outK }}>
      <div style={{ font: `400 ${96 * k}px/1 Anton`, color: theme.hot, letterSpacing: 6 * k, ...stroke(10 * k, theme.ink), transform: `scale(${2.6 - 1.6 * top})`, opacity: Math.min(1, top * 2) }}>{hook.top || 'WHAT IF'}</div>
      {hook.line ? <div style={{ margin: `${14 * k}px ${50 * k}px 0`, textAlign: 'center', font: `400 ${150 * k}px/0.98 Anton`, color: theme.white, ...stroke(16 * k, theme.ink), transform: `translateY(${(1 - line) * 40 * k}px) scale(${line})` }}>{hook.line}</div> : null}
      {hook.hi ? <div style={{ marginTop: 26 * k, padding: `${6 * k}px ${36 * k}px ${10 * k}px`, background: theme.red, borderRadius: 18 * k, font: `400 ${150 * k}px/1.05 Anton`, color: theme.white, transform: `rotate(${-12 + 9 * hi}deg) scale(${hi})`, boxShadow: `0 ${16 * k}px ${40 * k}px rgba(0,0,0,.45)` }}>{hook.hi}</div> : null}
    </AbsoluteFill>
  );
};

const Caption = ({ page, theme, k, highlight }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), t = page.start + f / fps;
  const s = spring({ frame: f, fps, config: { damping: 11, mass: 0.5 } });
  const fadeOut = interpolate(t, [page.end - 0.08, page.end], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <div style={{ position: 'absolute', left: 40 * k, right: 40 * k, top: `${page.y * 100}%`, transform: `translateY(-50%) translateY(${(1 - s) * 24 * k}px) scale(${0.7 + 0.3 * s})`, opacity: Math.min(1, s * 1.5) * fadeOut, textAlign: 'center', font: `400 ${96 * k}px/1.04 Anton`, textTransform: 'uppercase', color: theme.white, ...stroke(14 * k, theme.ink), textShadow: `0 ${8 * k}px ${24 * k}px rgba(0,0,0,.5)` }}>
      {page.words.map((w, i) => { const on = t >= w.start && t < Math.max(w.start + 0.09, w.end); const hl = highlight.includes(clean(w.text)) || /\d/.test(w.text);
        return <span key={i} style={{ display: 'inline-block', margin: '0 0.24em', color: on || hl ? theme.hot : theme.white, transform: `scale(${on ? 1.12 : 1})` }}>{w.text}</span>; })}
    </div>
  );
};

const Cta = ({ cta, theme, k }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 8, mass: 0.7 } }), sub = interpolate(f, [9, 18], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const bob = f > 18 ? Math.sin((f - 18) / fps * Math.PI * 2 / 0.9) * 20 * k : 0;
  return (
    <AbsoluteFill style={{ top: '56%', alignItems: 'center' }}>
      <div style={{ padding: `${18 * k}px ${70 * k}px ${22 * k}px`, background: theme.hot, color: theme.ink, borderRadius: 40 * k, font: `400 ${130 * k}px/1 Anton`, transform: `rotate(${8 - 10 * s}deg) scale(${s})`, boxShadow: `0 ${20 * k}px ${60 * k}px rgba(0,0,0,.5)` }}>{cta.line}</div>
      {cta.sub ? <div style={{ marginTop: 26 * k, font: `900 ${54 * k}px/1.1 Nunito`, color: theme.white, ...stroke(8 * k, theme.ink), opacity: sub, transform: `translateY(${(1 - sub) * 30 * k}px)` }}>{cta.sub}</div> : null}
      <div style={{ marginTop: 18 * k, font: `900 ${70 * k}px/1 Nunito`, color: theme.hot, ...stroke(6 * k, theme.ink), opacity: sub, transform: `translateY(${bob}px)` }}>▼</div>
    </AbsoluteFill>
  );
};

export const WhatIfReel = (p) => {
  const f = useCurrentFrame(), { fps, durationInFrames, width } = useVideoConfig(), k = width / 1080, sec = (t) => Math.max(0, Math.round(t * fps));
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {p.videoFile ? <OffthreadVideo src={staticFile(p.videoFile)} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : null}
      {p.audioFile ? <Audio src={staticFile(p.audioFile)} /> : null}
      {p.hook ? <Sequence durationInFrames={sec(p.hook.end + 0.05)} layout="none"><Hook hook={p.hook} theme={p.theme} k={k} /></Sequence> : null}
      {p.captions.map((c, i) => <Sequence key={i} from={sec(c.start)} durationInFrames={Math.max(1, sec(c.end) - sec(c.start))} layout="none"><Caption page={c} theme={p.theme} k={k} highlight={p.highlight} /></Sequence>)}
      {p.cta ? <Sequence from={sec(p.cta.at)} layout="none"><Cta cta={p.cta} theme={p.theme} k={k} /></Sequence> : null}
      {p.progress ? <div style={{ position: 'absolute', left: 40 * k, right: 40 * k, top: 36 * k, height: 10 * k, borderRadius: 5 * k, background: 'rgba(255,255,255,.22)', overflow: 'hidden' }}><div style={{ width: '100%', height: '100%', background: p.theme.hot, transformOrigin: '0 50%', transform: `scaleX(${f / durationInFrames})` }} /></div> : null}
    </AbsoluteFill>
  );
};
