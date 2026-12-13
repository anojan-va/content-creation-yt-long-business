// marker-title: adapted from video-shotcraft card `marker-underline-title`
// (demos/typography/marker-underline-title/MarkerUnderlineTitle.tsx, Apache-2.0).
// Kept from the card (its "known pitfalls" values): stroke drawn in 10f (f32-42) after the title lands,
// hugging the baseline, rising left-low/right-high with the italic; dry-brush filter; 33f hold.
// Changed: dark channel backdrop, marker in the channel accent with screen blend, text from props,
// shotcraft logo removed (second line is plain text).
import React, { useId } from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { Backdrop, EASE, ramp } from '../../fixtures/Polish';
import { CHANNEL } from '../../brand/channel';

export const MARKER_TITLE_DURATION = 75;

export type MarkerTitleProps = {
  before: string;   // text before the keyword on line 1
  keyword: string;  // underlined, italic word
  after: string;    // text after the keyword on line 1
  line2: string;    // second line (smaller)
  eyebrow?: string; // small label above (e.g. "FULL SETUP")
  markerWidth?: number; // px, roughly the keyword width (default from length)
};
export const markerTitleDefaults: MarkerTitleProps = {
  before: 'Build a Lead List for', keyword: '$0', after: '', line2: 'with Claude Code', eyebrow: 'FULL SETUP VIDEO',
};

const mulberry32 = (a: number) => () => {
  let t = (a += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const buildStroke = (len: number, seed: number) => {
  const rand = mulberry32(seed);
  const N = 40;
  const top: string[] = [];
  const bot: string[] = [];
  const wob = Array.from({ length: N + 1 }, () => rand() - 0.5);
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const x = t * len;
    const mid = 19 - t * 9 + Math.sin(t * Math.PI * 1.6 + 0.4) * 2.6 + wob[i] * 1.6;
    const wBase = 14 + Math.sin(t * Math.PI) * 6 - Math.max(0, t - 0.86) * 46 - Math.max(0, 0.06 - t) * 70;
    const w = Math.max(2.2, wBase + wob[i] * 3);
    top.push(`${x.toFixed(1)},${(mid - w / 2).toFixed(1)}`);
    bot.push(`${x.toFixed(1)},${(mid + w / 2).toFixed(1)}`);
  }
  return `M${top.join('L')}L${bot.reverse().join('L')}Z`;
};

export const MarkerTitle: React.FC<Partial<MarkerTitleProps>> = (p) => {
  const props = { ...markerTitleDefaults, ...p };
  const frame = useCurrentFrame();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const revealId = `reveal-${uid}`;
  const dryId = `dry-${uid}`;
  const LEN = props.markerWidth ?? Math.max(120, props.keyword.length * 66 + 40);
  const PATH = buildStroke(LEN, 77);

  const line = (delay: number): React.CSSProperties => {
    const e = ramp(frame, delay, 22, EASE.snappy);
    return {
      opacity: Math.min(1, e * 1.4),
      transform: `translateY(${(1 - e) * 36}px)`,
      filter: e < 0.999 ? `blur(${((1 - e) * 8).toFixed(2)}px)` : undefined,
    };
  };
  const draw = interpolate(frame, [32, 42], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const drawE = 1 - Math.pow(1 - draw, 2.2);
  const push = 1 + 0.015 * ramp(frame, 0, 74, EASE.smooth);

  return (
    <AbsoluteFill>
      <Backdrop tone="dark" light={{ x: 0.42, y: 0.3 }} vignette={0.3} grain={0.05} accent={CHANNEL.accent} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', transform: `scale(${push})` }}>
        <div style={{ fontFamily: CHANNEL.font, fontWeight: 800, fontSize: 118, color: CHANNEL.ink, textAlign: 'center', lineHeight: 1.12, letterSpacing: '-0.028em' }}>
          {props.eyebrow && (
            <div style={{ ...line(0), fontSize: 34, fontWeight: 700, letterSpacing: '0.16em', color: CHANNEL.accent, marginBottom: 26 }}>
              {props.eyebrow}
            </div>
          )}
          <div style={line(2)}>
            {props.before}{props.before ? ' ' : ''}
            <span style={{ fontStyle: 'italic', position: 'relative', display: 'inline-block' }}>
              {props.keyword}
              <svg width={LEN} height={44} viewBox={`0 0 ${LEN} 44`}
                style={{ position: 'absolute', left: -12, bottom: -20, overflow: 'visible', mixBlendMode: 'screen' }}>
                <defs>
                  <clipPath id={revealId}><rect x={0} y={-20} width={drawE * (LEN + 6)} height={60} /></clipPath>
                  <filter id={dryId} x="-5%" y="-40%" width="110%" height="180%" colorInterpolationFilters="sRGB">
                    <feTurbulence type="fractalNoise" baseFrequency="0.09 0.5" numOctaves={2} seed={7} result="warp" />
                    <feDisplacementMap in="SourceGraphic" in2="warp" scale={1.8} xChannelSelector="R" yChannelSelector="G" result="rough" />
                    <feTurbulence type="fractalNoise" baseFrequency="0.035 0.9" numOctaves={2} seed={19} result="grain" />
                    <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -16 11.4" result="holes" />
                    <feComposite in="rough" in2="holes" operator="in" />
                  </filter>
                </defs>
                {draw > 0 && (
                  <g clipPath={`url(#${revealId})`}>
                    <path d={PATH} fill={CHANNEL.accent2} fillOpacity={0.94} filter={`url(#${dryId})`} />
                  </g>
                )}
              </svg>
            </span>
            {props.after ? ' ' + props.after : ''}
          </div>
          <div style={{ ...line(6), fontSize: 64, fontWeight: 600, color: CHANNEL.muted, marginTop: 18, letterSpacing: '-0.01em' }}>
            {props.line2}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
