import React from 'react';
import {
  AbsoluteFill,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { alpha, type as typ } from '../demos/_fixtures/Look';
import { EASE, FONT, Vignette, hairline, mix, ramp, softShadow } from '../demos/_fixtures/Polish';

import specData from './part1_v5_spec.json';
import wordsData from './part1_words_v4.json';
import boxesData from './v4_boxes.json';

// ───────────────────────── COHESIVE DOCUMENTARY PALETTE ─────────────────────────
// Warm Obsidian charcoal + Crisp Editorial Paper (#F5F3EE) + YouTube Red (#FF0033) + Editorial Amber (#F59E0B) + Verified Emerald (#10B981)
const C = {
  dark: '#0B0D12',
  dark2: '#141720',
  studio: '#0F0F0F',
  studio2: '#1E1E1E',
  paper: '#F5F3EE',
  paperInk: '#12141A',
  paperInk2: '#4B5263',
  ytRed: '#FF0033',
  crimson: '#DC2626',
  amber: '#F59E0B',
  gold: '#F5B700',
  emerald: '#10B981',
  ink: '#F6F7FA',
  ink2: '#9CA6BA',
};

type Shot = (typeof specData.shots)[number] & {
  asset?: string;
  boxId?: string;
  sourceName?: string;
  url?: string;
  kicker?: string;
  sub?: string;
  pullout?: string;
  pulloutAt?: number;
  avatar?: string;
  avatarLabel?: string;
  hlOverride?: { x: number; y: number; w: number; h: number };
  elemOverride?: { x: number; y: number; w: number; h: number };
};

type WordTok = { w: string; s: number; e: number };
const ALL_WORDS: WordTok[] = (wordsData as { words: WordTok[] }).words;

// ───────────────────────── TRANSITION WRAPPER (FAST & CLEAN) ─────────────────────────
const ShotWrap: React.FC<{ tr?: string; durFrames: number; children: React.ReactNode }> = ({
  tr = 'cut',
  durFrames,
  children,
}) => {
  const f = useCurrentFrame();
  const p = ramp(f, 0, 8, EASE.snappy);
  let transform = '';
  let clipPath: string | undefined;
  let opacity = 1;

  if (tr === 'zoom') {
    transform = `scale(${mix(1.06, 1, p).toFixed(4)})`;
    opacity = mix(0.35, 1, p);
  } else if (tr === 'whip') {
    transform = `translate3d(${mix(90, 0, p).toFixed(1)}px, 0, 0)`;
    opacity = mix(0.35, 1, p);
  } else if (tr === 'wipe') {
    clipPath = `inset(0 ${((1 - p) * 100).toFixed(1)}% 0 0)`;
  } else {
    opacity = mix(0.8, 1, ramp(f, 0, 3, EASE.out));
  }

  const endDip = mix(1, 0.92, ramp(f, durFrames - 3, 3, EASE.exit));
  return (
    <AbsoluteFill style={{ transform, clipPath, opacity: opacity * endDip, background: C.dark }}>
      {children}
    </AbsoluteFill>
  );
};

// ───────────────────────── TACTILE PAPER SPIRAL DESK CALENDAR ─────────────────────────
// Used ONLY where dates/durations are narrated WITHOUT an on-screen dated document (S01, S09)
const PaperDeskCalendar: React.FC<{
  month: string;
  dayOrBig: string;
  year: string;
  accent?: string;
  flipProgress: number; // 0..1 triggers subtle physical leaf flip feel
  width?: number;
}> = ({ month, dayOrBig, year, accent = C.ytRed, flipProgress, width = 340 }) => {
  const tilt = Math.sin(flipProgress * Math.PI) * -14;
  return (
    <div
      style={{
        width,
        borderRadius: 18,
        background: C.paper,
        boxShadow: softShadow(36, { color: '#000', strength: 2.6 }),
        overflow: 'hidden',
        border: '1px solid rgba(0,0,0,0.12)',
        transform: `perspective(900px) rotateX(${tilt.toFixed(2)}deg)`,
      }}
    >
      {/* Spiral header bar */}
      <div
        style={{
          height: 66,
          background: accent,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 26px',
          position: 'relative',
        }}
      >
        <div style={{ display: 'flex', gap: 14, position: 'absolute', top: 8, left: 26, right: 26, justifyContent: 'space-between' }}>
          {[0, 1, 2, 3, 4].map((k) => (
            <span
              key={k}
              style={{
                width: 12,
                height: 12,
                borderRadius: '50%',
                background: '#1E2028',
                border: '2px solid rgba(255,255,255,0.6)',
              }}
            />
          ))}
        </div>
        <span style={{ ...typ(24, 900, { caps: true }), color: '#FFFFFF', marginTop: 14 }}>{month}</span>
        <span style={{ ...typ(20, 700, { mono: true }), color: 'rgba(255,255,255,0.9)', marginTop: 14 }}>{year}</span>
      </div>
      {/* Calendar page body */}
      <div
        style={{
          padding: '22px 24px 26px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          background: 'linear-gradient(180deg, #FFFFFF 0%, #EFECE4 100%)',
        }}
      >
        <div style={{ ...typ(92, 900, { mono: true }), color: C.paperInk, lineHeight: 1 }}>{dayOrBig}</div>
        <div style={{ width: '100%', height: 2, background: 'rgba(0,0,0,0.08)', margin: '14px 0 10px' }} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, width: '100%' }}>
          {Array.from({ length: 14 }, (_, i) => (
            <div
              key={i}
              style={{
                height: 9,
                borderRadius: 3,
                background: i === 6 ? accent : 'rgba(18,20,26,0.12)',
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

// ───────────────────────── S01: REAL YOUTUBE HQ + PAPER CALENDAR (DEC 2025 -> JAN 2026) ─────────────────────────
const OpenerHqCalendar: React.FC<{ shot: Shot; durFrames: number }> = ({ shot, durFrames }) => {
  const f = useCurrentFrame();
  const prog = f / Math.max(1, durFrames);
  const sc = mix(1.03, 1.13, prog);
  const tx = mix(-20, 18, prog);
  const flipped = f >= 34;
  const flipP = ramp(f, 28, 14, EASE.snappy);

  return (
    <AbsoluteFill style={{ background: C.dark, overflow: 'hidden' }}>
      <Img
        src={staticFile(shot.asset!)}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${sc.toFixed(4)}) translate3d(${tx.toFixed(1)}px, 0, 0)`,
          filter: 'contrast(1.08) saturate(0.88) brightness(0.76)',
        }}
      />
      {/* Editorial gradient scrim */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(90deg, rgba(10,12,18,0.88) 0%, rgba(10,12,18,0.42) 56%, rgba(10,12,18,0.18) 100%), linear-gradient(180deg, rgba(10,12,18,0.35) 0%, transparent 35%, rgba(10,12,18,0.92) 100%)',
        }}
      />

      {/* Top-left Official YouTube White Logo + Location Tag */}
      <div style={{ position: 'absolute', top: 54, left: 78, display: 'flex', alignItems: 'center', gap: 22 }}>
        <Img src={staticFile('v5/logo_youtube_white.svg')} style={{ height: 38 }} />
        <div style={{ width: 2, height: 28, background: 'rgba(255,255,255,0.28)' }} />
        <span style={{ ...typ(20, 700, { caps: true, mono: true }), color: C.ink2, letterSpacing: '0.16em' }}>
          SAN BRUNO, CA • HQ
        </span>
      </div>

      {/* Bottom-left Documentary Editorial Headline */}
      <div style={{ position: 'absolute', left: 78, bottom: 168, maxWidth: 960 }}>
        <div style={{ ...typ(22, 800, { caps: true, mono: true }), color: C.ytRed, letterSpacing: '0.18em', marginBottom: 12 }}>
          ENFORCEMENT WAVE
        </div>
        <div style={{ ...typ(78, 900, { caps: true }), color: C.ink, lineHeight: 0.98, textShadow: '0 6px 26px rgba(0,0,0,0.85)' }}>
          JANUARY 2026
          <br />
          <span style={{ color: C.gold }}>AI CHANNEL PURGE</span>
        </div>
      </div>

      {/* Right: Tactile White-Paper Spiral Calendar flipping DEC 2025 -> JAN 2026 */}
      <div
        style={{
          position: 'absolute',
          right: 92,
          top: 175,
          opacity: ramp(f, 4, 12, EASE.out),
          transform: `translateY(${mix(30, 0, ramp(f, 4, 14, EASE.snappy))}px) rotate(${mix(-2, 1.5, prog).toFixed(2)}deg)`,
        }}
      >
        <PaperDeskCalendar
          month={flipped ? 'JANUARY' : 'DECEMBER'}
          dayOrBig={flipped ? '2026' : '2025'}
          year={flipped ? 'WAVE 01' : 'PRE-PURGE'}
          accent={flipped ? C.ytRed : '#334155'}
          flipProgress={flipP}
          width={360}
        />
      </div>
      <Vignette strength={0.38} color="#000" inner={0.5} />
    </AbsoluteFill>
  );
};

// ───────────────────────── S02: INVESTIGATIVE PRESS + 4 REAL CHANNEL CARDS WIPED ─────────────────────────
const PressChannelPurge: React.FC<{ shot: Shot; durFrames: number }> = ({ shot, durFrames }) => {
  const f = useCurrentFrame();
  const prog = f / Math.max(1, durFrames);
  const thumbs = [
    { file: 'v5/yt_grid_6.jpg', label: 'AI HISTORY DOCS' },
    { file: 'v5/yt_grid_10.jpg', label: 'AUTOMATION CLONES' },
    { file: 'v5/yt_grid_12.jpg', label: 'COPY-PASTE CHANNELS' },
    { file: 'v5/yt_hit_5.jpg', label: 'AI CAT SLOP' },
  ];

  return (
    <AbsoluteFill style={{ background: '#111318', overflow: 'hidden' }}>
      {/* Left 54%: Real OutlierKit Press Article Clipping */}
      <div
        style={{
          position: 'absolute',
          left: 64,
          top: 90,
          width: 960,
          height: 810,
          borderRadius: 16,
          background: '#FFFFFF',
          overflow: 'hidden',
          boxShadow: softShadow(36, { color: '#000', strength: 2.6 }),
          transform: `translateY(${mix(18, -14, prog).toFixed(1)}px) rotate(-0.8deg)`,
        }}
      >
        <div style={{ height: 42, background: '#1A1E28', display: 'flex', alignItems: 'center', padding: '0 18px', justifyContent: 'space-between' }}>
          <span style={{ ...typ(15, 700, { mono: true }), color: C.ink2 }}>outlierkit.com • Industry Report</span>
          <span style={{ ...typ(14, 800, { mono: true }), color: C.gold }}>JAN 2026</span>
        </div>
        <div style={{ position: 'relative', width: 960, height: 768, overflow: 'hidden' }}>
          <Img
            src={staticFile(shot.asset!)}
            style={{
              width: 1120,
              position: 'absolute',
              left: -80,
              top: mix(-210, -250, prog),
            }}
          />
          {/* Crisp highlight across "16 removed channels" */}
          <div
            style={{
              position: 'absolute',
              left: 345,
              top: mix(304, 264, prog),
              width: 530 * ramp(f, 10, 22, EASE.swift),
              height: 36,
              background: alpha(C.gold, 0.36),
              borderBottom: `3px solid ${C.amber}`,
            }}
          />
        </div>
      </div>

      {/* Right 42%: 16 Channels Counter + 4 Real YouTube Channel Cards getting wiped */}
      <div style={{ position: 'absolute', right: 64, top: 88, width: 780, bottom: 150, display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', borderBottom: hairline(0.14, 'dark'), paddingBottom: 14 }}>
          <span style={{ ...typ(52, 900, { caps: true }), color: C.ink }}>
            <span style={{ color: C.ytRed }}>16</span> MAJOR CHANNELS
          </span>
          <span style={{ ...typ(22, 800, { mono: true }), color: C.ytRed }}>WIPED</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18, flex: 1 }}>
          {thumbs.map((t, i) => {
            const wiped = f >= 20 + i * 16;
            const slam = ramp(f, 20 + i * 16, 10, EASE.overshoot);
            return (
              <div
                key={i}
                style={{
                  borderRadius: 12,
                  overflow: 'hidden',
                  position: 'relative',
                  background: '#1B1F2A',
                  border: `2px solid ${wiped ? C.ytRed : 'rgba(255,255,255,0.12)'}`,
                  boxShadow: softShadow(18, { color: '#000', strength: 2 }),
                }}
              >
                <Img
                  src={staticFile(t.file)}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    filter: wiped ? 'grayscale(0.85) brightness(0.45)' : 'brightness(0.95)',
                    transform: `scale(${mix(1.02, 1.09, prog).toFixed(4)})`,
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    left: 12,
                    bottom: 12,
                    padding: '4px 10px',
                    borderRadius: 6,
                    background: 'rgba(10,12,18,0.86)',
                    ...typ(15, 700, { mono: true }),
                    color: C.ink,
                  }}
                >
                  {t.label}
                </div>
                {wiped && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <div
                      style={{
                        padding: '8px 18px',
                        borderRadius: 8,
                        background: C.ytRed,
                        color: '#FFF',
                        ...typ(24, 900, { caps: true, mono: true }),
                        transform: `scale(${mix(1.3, 1, slam)}) rotate(-5deg)`,
                        boxShadow: '0 8px 24px rgba(0,0,0,0.75)',
                      }}
                    >
                      REMOVED
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ───────────────────────── S03: FULL-BLEED 3-COLUMN PROGRESSIVE SPLIT-SCREEN (35M | 4.7B | $10M) ─────────────────────────
const Split3PurgeStats: React.FC<{ shot: Shot; durFrames: number }> = ({ shot, durFrames }) => {
  const f = useCurrentFrame();
  const t = f / 30;
  const prog = f / Math.max(1, durFrames);

  // Synced to exact spoken words inside S03 (starts @ 8.48s):
  // "35 million subscribers" ~ t=1.1s | "4.7 billion lifetime views" ~ t=4.4s | "$10 million a year" ~ t=7.6s | "Gone" ~ t=11.0s
  const p1 = ramp(f, 8, 16, EASE.snappy);
  const p2 = ramp(f, 130, 16, EASE.snappy);
  const p3 = ramp(f, 224, 16, EASE.snappy);
  const goneP = ramp(f, 326, 12, EASE.snappy);

  const nSubs = Math.round(mix(0, 35, ramp(f, 12, 32, EASE.out)));
  const nViews = mix(0, 4.7, ramp(f, 134, 34, EASE.out));
  const nRev = Math.round(mix(0, 10, ramp(f, 228, 30, EASE.out)));

  return (
    <AbsoluteFill style={{ background: C.dark, overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
        }}
      >
        {/* COL 1: 35M SUBSCRIBERS + Real Gold YouTube Play Button */}
        <div
          style={{
            position: 'relative',
            overflow: 'hidden',
            borderRight: '2px solid rgba(255,255,255,0.14)',
            opacity: p1,
            transform: `translateY(${mix(40, 0, p1)}px)`,
          }}
        >
          <Img
            src={staticFile(shot.asset!)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${mix(1.06, 1.18, prog).toFixed(4)})`,
              filter: `brightness(${mix(0.55, 0.25, goneP).toFixed(2)}) saturate(${mix(1.0, 0.2, goneP).toFixed(2)})`,
            }}
          />
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(10,12,18,0.5) 0%, rgba(10,12,18,0.2) 45%, rgba(10,12,18,0.92) 100%)' }} />
          <div style={{ position: 'absolute', left: 42, right: 42, bottom: 200 }}>
            <div style={{ ...typ(20, 800, { caps: true, mono: true }), color: C.gold, letterSpacing: '0.16em' }}>01 • AUDIENCE</div>
            <div style={{ ...typ(116, 900, { mono: true }), color: '#FFF', lineHeight: 0.95, marginTop: 10 }}>
              {nSubs}M
            </div>
            <div style={{ ...typ(32, 800, { caps: true }), color: C.ink, marginTop: 8 }}>SUBSCRIBERS</div>
          </div>
        </div>

        {/* COL 2: 4.7B LIFETIME VIEWS + Real YouTube Viral Thumbnails Scrolling */}
        <div
          style={{
            position: 'relative',
            overflow: 'hidden',
            borderRight: '2px solid rgba(255,255,255,0.14)',
            opacity: p2,
            transform: `translateY(${mix(40, 0, p2)}px)`,
            background: '#12151E',
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: -20,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              transform: `translateY(${mix(0, -180, prog).toFixed(1)}px)`,
              opacity: mix(0.55, 0.22, goneP),
            }}
          >
            {['v5/yt_grid_4.jpg', 'v5/yt_grid_8.jpg', 'v5/yt_grid_2.jpg', 'v5/yt_grid_7.jpg'].map((im, k) => (
              <Img key={k} src={staticFile(im)} style={{ width: '100%', height: 320, objectFit: 'cover' }} />
            ))}
          </div>
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(10,12,18,0.5) 0%, rgba(10,12,18,0.3) 45%, rgba(10,12,18,0.95) 100%)' }} />
          <div style={{ position: 'absolute', left: 42, right: 42, bottom: 200 }}>
            <div style={{ ...typ(20, 800, { caps: true, mono: true }), color: C.ytRed, letterSpacing: '0.16em' }}>02 • REACH</div>
            <div style={{ ...typ(116, 900, { mono: true }), color: '#FFF', lineHeight: 0.95, marginTop: 10 }}>
              {nViews.toFixed(1)}B
            </div>
            <div style={{ ...typ(32, 800, { caps: true }), color: C.ink, marginTop: 8 }}>LIFETIME VIEWS</div>
          </div>
        </div>

        {/* COL 3: $10M / YEAR AD REVENUE + Real Editorial Ledger Texture */}
        <div
          style={{
            position: 'relative',
            overflow: 'hidden',
            opacity: p3,
            transform: `translateY(${mix(40, 0, p3)}px)`,
            background: 'linear-gradient(180deg, #161B26 0%, #0B0D12 100%)',
          }}
        >
          {/* Animated subtle revenue bar columns in background */}
          <div style={{ position: 'absolute', left: 36, right: 36, top: 120, height: 360, display: 'flex', alignItems: 'flex-end', gap: 14, opacity: mix(0.32, 0.12, goneP) }}>
            {[35, 52, 48, 68, 76, 88, 96, 100].map((h, k) => (
              <div
                key={k}
                style={{
                  flex: 1,
                  height: `${(h * ramp(f, 224 + k * 3, 20, EASE.out)).toFixed(1)}%`,
                  background: k >= 6 ? C.gold : 'rgba(255,255,255,0.22)',
                  borderRadius: '6px 6px 0 0',
                }}
              />
            ))}
          </div>
          <div style={{ position: 'absolute', left: 42, right: 42, bottom: 200 }}>
            <div style={{ ...typ(20, 800, { caps: true, mono: true }), color: C.gold, letterSpacing: '0.16em' }}>03 • EST. AD REVENUE</div>
            <div style={{ ...typ(116, 900, { mono: true }), color: C.gold, lineHeight: 0.95, marginTop: 10 }}>
              ${nRev}M
            </div>
            <div style={{ ...typ(32, 800, { caps: true }), color: C.ink, marginTop: 8 }}>PER YEAR LOST</div>
          </div>
        </div>
      </div>

      {/* Top Documentary Context Strip */}
      <div
        style={{
          position: 'absolute',
          top: 34,
          left: 52,
          padding: '10px 22px',
          borderRadius: 8,
          background: 'rgba(11,13,18,0.86)',
          border: hairline(0.14, 'dark'),
          display: 'flex',
          alignItems: 'center',
          gap: 14,
        }}
      >
        <Img src={staticFile('v5/logo_youtube_icon.svg')} style={{ height: 22 }} />
        <span style={{ ...typ(18, 800, { caps: true, mono: true }), color: C.ink, letterSpacing: '0.14em' }}>
          COMBINED FOOTPRINT OF 16 REMOVED CHANNELS
        </span>
      </div>

      {/* Crisp "GONE." Banner right at t=11.0s */}
      {goneP > 0.01 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            bottom: 100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: goneP,
          }}
        >
          <div
            style={{
              padding: '22px 68px',
              background: C.ytRed,
              color: '#FFF',
              ...typ(88, 900, { caps: true }),
              letterSpacing: '0.12em',
              transform: `scale(${mix(1.25, 1, goneP)}) rotate(-2deg)`,
              boxShadow: '0 24px 60px rgba(0,0,0,0.8)',
            }}
          >
            GONE OVERNIGHT.
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

// ───────────────────────── S04: 2-PANEL SPLIT (NOT COPYRIGHT | NOT GUIDELINES) -> CURTAIN REVEAL TO REAL SHORTS ─────────────────────────
const SplitNotCopyrightReveal: React.FC<{ shot: Shot; durFrames: number }> = ({ durFrames }) => {
  const f = useCurrentFrame();
  // 0..152: Left = Copyright Strike X (at f=28), Right = Community Guidelines X (at f=88)
  // 152..219: Both halves slide apart smoothly to reveal 4 vertical real AI Slop Shorts!
  const strike1 = ramp(f, 28, 14, EASE.snappy);
  const strike2 = ramp(f, 88, 14, EASE.snappy);
  const openP = ramp(f, 152, 22, EASE.swift);
  const prog = f / Math.max(1, durFrames);

  const slop4 = ['v5/yt_slop_short_2.jpg', 'v5/yt_slop_short_3.jpg', 'v5/yt_slop_short_6.jpg', 'v5/yt_slop_short_8.jpg'];

  return (
    <AbsoluteFill style={{ background: C.dark, overflow: 'hidden' }}>
      {/* Underneath Reveal: 4 Vertical Real AI Slop Shorts + "WIPED FOR HOW THEY WERE MADE" */}
      <div style={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, background: '#050609' }}>
        {slop4.map((src, i) => (
          <div key={i} style={{ position: 'relative', overflow: 'hidden' }}>
            <Img
              src={staticFile(src)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: `scale(${mix(1.04, 1.14, prog).toFixed(4)})`,
                filter: 'brightness(0.68)',
              }}
            />
          </div>
        ))}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            bottom: 100,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(8,10,16,0.42)',
            opacity: ramp(f, 158, 14, EASE.out),
          }}
        >
          <div style={{ padding: '20px 52px', background: '#0B0D12', border: `2px solid ${C.ytRed}`, borderRadius: 12, boxShadow: '0 24px 60px rgba(0,0,0,0.85)' }}>
            <div style={{ ...typ(20, 800, { caps: true, mono: true }), color: C.gold, textAlign: 'center', letterSpacing: '0.18em' }}>
              THE REAL REASON
            </div>
            <div style={{ ...typ(68, 900, { caps: true }), color: '#FFF', marginTop: 8, textAlign: 'center' }}>
              HOW THEY WERE MADE
            </div>
          </div>
        </div>
      </div>

      {/* Left Curtain Half: Copyright Strikes */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: '50%',
          background: C.paper,
          borderRight: '2px solid rgba(0,0,0,0.12)',
          transform: `translate3d(${(-openP * 1020).toFixed(1)}px, 0, 0)`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          paddingBottom: 90,
        }}
      >
        <div style={{ ...typ(22, 800, { caps: true, mono: true }), color: C.paperInk2, letterSpacing: '0.18em' }}>REASON 01</div>
        <div style={{ ...typ(64, 900, { caps: true }), color: C.paperInk, marginTop: 14, textAlign: 'center', lineHeight: 1.04 }}>
          COPYRIGHT
          <br />
          STRIKES
        </div>
        <div
          style={{
            marginTop: 32,
            padding: '12px 32px',
            borderRadius: 8,
            background: C.ytRed,
            color: '#FFF',
            ...typ(28, 900, { caps: true, mono: true }),
            opacity: strike1,
            transform: `scale(${mix(1.3, 1, strike1)}) rotate(-3deg)`,
          }}
        >
          ✕ NOT THE CAUSE
        </div>
      </div>

      {/* Right Curtain Half: Community Guidelines */}
      <div
        style={{
          position: 'absolute',
          right: 0,
          top: 0,
          bottom: 0,
          width: '50%',
          background: '#161922',
          transform: `translate3d(${(openP * 1020).toFixed(1)}px, 0, 0)`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          paddingBottom: 90,
        }}
      >
        <div style={{ ...typ(22, 800, { caps: true, mono: true }), color: C.ink2, letterSpacing: '0.18em' }}>REASON 02</div>
        <div style={{ ...typ(64, 900, { caps: true }), color: C.ink, marginTop: 14, textAlign: 'center', lineHeight: 1.04 }}>
          COMMUNITY
          <br />
          GUIDELINES
        </div>
        <div
          style={{
            marginTop: 32,
            padding: '12px 32px',
            borderRadius: 8,
            background: C.ytRed,
            color: '#FFF',
            ...typ(28, 900, { caps: true, mono: true }),
            opacity: strike2,
            transform: `scale(${mix(1.3, 1, strike2)}) rotate(3deg)`,
          }}
        >
          ✕ NOT THE CAUSE
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ───────────────────────── S05: REAL PHOTO + EDITORIAL NEWS TICKER ─────────────────────────
const RealPhotoTicker: React.FC<{ shot: Shot; durFrames: number }> = ({ shot, durFrames }) => {
  const f = useCurrentFrame();
  const prog = f / Math.max(1, durFrames);
  const sc = mix(1.03, 1.15, prog);
  const tx = mix(22, -22, prog);

  return (
    <AbsoluteFill style={{ background: C.dark, overflow: 'hidden' }}>
      <Img
        src={staticFile(shot.asset!)}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${sc.toFixed(4)}) translate3d(${tx.toFixed(1)}px, 0, 0)`,
          filter: 'brightness(0.68) contrast(1.08)',
        }}
      />
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(10,12,18,0.4) 0%, rgba(10,12,18,0.18) 45%, rgba(10,12,18,0.92) 100%)' }} />

      {/* Documentary Lower-Third News Plate (well above captions) */}
      <div
        style={{
          position: 'absolute',
          left: 78,
          right: 78,
          bottom: 160,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '28px 36px',
          background: 'rgba(12, 14, 20, 0.92)',
          borderLeft: `6px solid ${C.ytRed}`,
          borderRadius: 12,
          boxShadow: softShadow(30, { color: '#000', strength: 2.5 }),
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Img src={staticFile('v5/logo_youtube_icon.svg')} style={{ height: 22 }} />
            <span style={{ ...typ(20, 800, { caps: true, mono: true }), color: C.gold, letterSpacing: '0.16em' }}>
              {shot.kicker}
            </span>
          </div>
          <div style={{ ...typ(56, 900, { caps: true }), color: '#FFF', marginTop: 8 }}>{shot.headline}</div>
          {shot.sub && <div style={{ ...typ(26, 600), color: C.ink2, marginTop: 6 }}>{shot.sub}</div>}
        </div>
        <div
          style={{
            padding: '14px 26px',
            borderRadius: 10,
            background: alpha(C.ytRed, 0.18),
            border: `2px solid ${C.ytRed}`,
            ...typ(26, 900, { mono: true }),
            color: '#FFF',
          }}
        >
          YPP 2027 UPDATE
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ───────────────────────── BRIGHT EDITORIAL PAPER DOC ZOOM (S06, S12, S17, S23, S27) ─────────────────────────
type BoxRec = {
  viewport: { width: number; height: number };
  box?: {
    elementBox?: { x: number; y: number; w: number; h: number };
    rangeBox?: { x: number; y: number; w: number; h: number };
  };
};

const PaperDocZoom: React.FC<{ shot: Shot; durFrames: number }> = ({ shot, durFrames }) => {
  const f = useCurrentFrame();
  const prog = f / Math.max(1, durFrames);
  const meta = (boxesData as Record<string, BoxRec>)[shot.boxId || ''];
  const vw = meta?.viewport?.width || 1440;
  const vh = meta?.viewport?.height || 1000;
  const targetBox = shot.hlOverride || meta?.box?.rangeBox || meta?.box?.elementBox || { x: 240, y: 460, w: 540, h: 46 };
  const elemBox = shot.elemOverride || meta?.box?.elementBox || targetBox;

  const SHEET_W = 1600;
  const SHEET_H = 780;
  const BAR_H = 44;
  const VIEW_H = SHEET_H - BAR_H;

  const isRightCol = elemBox.x + elemBox.w > 1220;
  const targetZoom = isRightCol ? 1.42 : 1.62;
  const zoomP = ramp(f, 4, 34, EASE.swift);
  const scale = mix(1.04, targetZoom, zoomP) + prog * 0.07;

  const imgBaseW = SHEET_W;
  const imgBaseH = (vh / vw) * SHEET_W;
  const k = SHEET_W / vw;

  const focusCx = (targetBox.x + targetBox.w * 0.5) * k;
  const focusCy = (targetBox.y + targetBox.h * 0.5) * k;
  const minTx = SHEET_W - imgBaseW * scale;
  const minTy = VIEW_H - imgBaseH * scale;
  const clampTx = Math.max(minTx, Math.min(0, SHEET_W * 0.5 - focusCx * scale));
  const clampTy = Math.max(minTy, Math.min(0, VIEW_H * 0.5 - focusCy * scale));

  const startTy = Math.max(minTy, Math.min(0, clampTy + 95));
  const tx = mix(clampTx * 0.25, clampTx, zoomP);
  const ty = mix(startTy, clampTy, zoomP) - prog * 18;

  const hlWipe = ramp(f, 24, 26, EASE.swift);
  const hlX = targetBox.x * k - 10;
  const hlY = targetBox.y * k - 6;
  const hlW = Math.max(targetBox.w * k + 20, 150);
  const hlH = Math.max(targetBox.h * k + 12, 28);

  const spX = elemBox.x * k - 16;
  const spY = elemBox.y * k - 12;
  const spW = Math.min(SHEET_W - 40, Math.max(elemBox.w * k + 32, hlW + 40));
  const spH = Math.max(elemBox.h * k + 24, hlH + 24);

  const curApproach = ramp(f, 8, 18, EASE.swift);
  const curX = hlWipe > 0 ? mix(hlX, hlX + hlW, hlWipe) : mix(hlX + hlW + 220, hlX, curApproach);
  const curY = hlWipe > 0 ? hlY + hlH * 0.65 : mix(hlY + 150, hlY + hlH * 0.65, curApproach);

  const pullAtF = shot.pulloutAt ? Math.round(shot.pulloutAt * 30) : 99999;
  const pullP = ramp(f, pullAtF, 14, EASE.snappy);

  return (
    <AbsoluteFill style={{ background: '#E9E5DC', overflow: 'hidden' }}>
      {/* Warm light-desk editorial backdrop — breaks dark-video monotony! */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse 80% 70% at 50% 35%, #F8F6F1 0%, #DFD9CC 100%)',
        }}
      />

      {/* Crisp Editorial Top Header (Dark Ink on Warm Paper) */}
      <div style={{ position: 'absolute', top: 30, left: 160, right: 160, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Img src={staticFile('v5/logo_youtube_icon.svg')} style={{ height: 26 }} />
          <span style={{ ...typ(34, 900, { caps: true }), color: C.paperInk }}>{shot.headline}</span>
        </div>
        <span
          style={{
            padding: '6px 14px',
            borderRadius: 6,
            background: '#141720',
            color: C.gold,
            ...typ(16, 700, { caps: true, mono: true }),
          }}
        >
          {shot.sourceName || 'OFFICIAL DOCUMENT'}
        </span>
      </div>

      {/* Crisp White Paper Sheet Frame */}
      <div
        style={{
          position: 'absolute',
          left: (1920 - SHEET_W) / 2,
          top: 94,
          width: SHEET_W,
          height: SHEET_H,
          borderRadius: 14,
          overflow: 'hidden',
          background: '#FFFFFF',
          border: '1px solid rgba(18,20,26,0.14)',
          boxShadow: '0 24px 70px rgba(25,20,10,0.22)',
          transform: `rotate(${mix(-0.6, 0.3, prog).toFixed(2)}deg)`,
        }}
      >
        {/* Minimalist URL Strip */}
        <div
          style={{
            height: BAR_H,
            background: '#F1EFEA',
            borderBottom: '1px solid rgba(18,20,26,0.10)',
            display: 'flex',
            alignItems: 'center',
            padding: '0 20px',
            justifyContent: 'space-between',
          }}
        >
          <span style={{ ...typ(16, 600, { mono: true }), color: C.paperInk2 }}>
            🔒 {shot.url || 'support.google.com/youtube'}
          </span>
          {shot.avatar && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Img
                src={staticFile(shot.avatar)}
                style={{ width: 30, height: 30, borderRadius: '50%', objectFit: 'cover', border: `2px solid ${C.ytRed}` }}
              />
              <span style={{ ...typ(14, 800, { caps: true, mono: true }), color: C.paperInk }}>{shot.avatarLabel}</span>
            </div>
          )}
        </div>

        {/* 2x Retina Document Viewport */}
        <div style={{ position: 'relative', width: SHEET_W, height: VIEW_H, overflow: 'hidden', background: '#FFFFFF' }}>
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: imgBaseW,
              height: imgBaseH,
              transformOrigin: '0 0',
              transform: `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`,
            }}
          >
            <Img src={staticFile(shot.asset!)} style={{ width: imgBaseW, height: imgBaseH, display: 'block' }} />

            {/* Soft editorial spotlight around target paragraph */}
            <div
              style={{
                position: 'absolute',
                left: spX,
                top: spY,
                width: spW,
                height: spH,
                borderRadius: 6,
                boxShadow: `0 0 0 1100px rgba(18, 20, 26, ${(0.20 * hlWipe).toFixed(3)})`,
                border: `2px solid ${alpha(C.amber, 0.75 * hlWipe)}`,
                pointerEvents: 'none',
              }}
            />

            {/* Marker-Pen Highlighter Wipe */}
            <div
              style={{
                position: 'absolute',
                left: hlX,
                top: hlY,
                width: hlW * hlWipe,
                height: hlH,
                borderRadius: 4,
                background: 'rgba(251, 191, 36, 0.34)',
                borderBottom: `3px solid ${C.amber}`,
                pointerEvents: 'none',
              }}
            />

            {/* Crisp Cursor */}
            <svg width={24} height={28} viewBox="0 0 26 30" style={{ position: 'absolute', left: curX - 3, top: curY - 3 }}>
              <path d="M2 2 L2 24 L8 18.5 L13.5 28 L17 26 L11.5 16.5 L20 16.5 Z" fill="#12141A" stroke="#FFFFFF" strokeWidth="2" />
            </svg>
          </div>

          {/* Optional Editorial Pullout Strip near bottom of document */}
          {shot.pullout && pullP > 0.01 && (
            <div
              style={{
                position: 'absolute',
                left: 36,
                right: 36,
                bottom: 24,
                padding: '16px 28px',
                borderRadius: 10,
                background: '#12141A',
                borderLeft: `5px solid ${C.gold}`,
                color: '#FFFFFF',
                ...typ(28, 900, { caps: true }),
                opacity: pullP,
                transform: `translateY(${mix(20, 0, pullP)}px)`,
                boxShadow: '0 14px 36px rgba(0,0,0,0.35)',
              }}
            >
              {shot.pullout}
            </div>
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ───────────────────────── S07: YOUTUBE STUDIO DUAL-ELIGIBILITY SPLIT-SCREEN (4K->8K | 10M->20M) ─────────────────────────
const YtStudioSplit2x: React.FC<{ shot: Shot; durFrames: number }> = ({ durFrames }) => {
  const f = useCurrentFrame();
  const prog = f / Math.max(1, durFrames);
  // Left animates 0..128 ("Instead of 4,000 watch hours, you will need 8,000")
  // Right animates 131..257 ("Instead of 10 million Shorts views, you will need 20 million")
  const pLeft = ramp(f, 8, 72, EASE.swift);
  const pRight = ramp(f, 134, 72, EASE.swift);
  const hrs = Math.round(mix(4000, 8000, pLeft));
  const shortsM = mix(10.0, 20.0, pRight);
  const rightActive = f >= 128;

  return (
    <AbsoluteFill style={{ background: C.studio, overflow: 'hidden' }}>
      {/* Authentic YouTube Studio Top Bar */}
      <div
        style={{
          height: 76,
          background: '#181818',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 64px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Img src={staticFile('v5/logo_youtube_white.svg')} style={{ height: 26 }} />
          <span style={{ ...typ(22, 700), color: '#AAA' }}>Partner Program • Eligibility Comparison</span>
        </div>
        <span style={{ padding: '6px 16px', borderRadius: 6, background: C.ytRed, color: '#FFF', ...typ(17, 800, { mono: true }) }}>
          EFFECTIVE FEB 1, 2027
        </span>
      </div>

      {/* Edge-to-Edge 2-Panel Divided Split-Screen */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 76,
          bottom: 120,
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          transform: `scale(${mix(0.99, 1.03, prog).toFixed(4)})`,
        }}
      >
        {/* LEFT PANEL: LONG-FORM WATCH HOURS */}
        <div
          style={{
            padding: '56px 72px',
            borderRight: '2px solid rgba(255,255,255,0.10)',
            background: '#121212',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <Img src={staticFile('v5/logo_youtube_icon.svg')} style={{ height: 38 }} />
            <div>
              <div style={{ ...typ(18, 700, { caps: true, mono: true }), color: '#AAA' }}>PATH 01 • LONG-FORM</div>
              <div style={{ ...typ(32, 800), color: '#FFF' }}>Public Watch Hours</div>
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 22 }}>
              <span style={{ ...typ(128, 900, { mono: true }), color: hrs > 5500 ? C.ytRed : C.gold }}>
                {hrs.toLocaleString()}
              </span>
              <span style={{ ...typ(34, 700), color: '#888' }}>HRS</span>
            </div>
            <div style={{ display: 'flex', gap: 14, marginTop: 12 }}>
              <span style={{ ...typ(22, 700, { mono: true }), color: '#888', textDecoration: 'line-through' }}>OLD: 4,000</span>
              <span style={{ ...typ(22, 800, { mono: true }), color: C.ytRed }}>→ 2X HIGHER</span>
            </div>
          </div>

          {/* Studio Horizontal Bar */}
          <div>
            <div style={{ height: 34, borderRadius: 99, background: '#272727', overflow: 'hidden', position: 'relative' }}>
              <div
                style={{
                  width: `${((hrs / 8000) * 100).toFixed(1)}%`,
                  height: '100%',
                  background: `linear-gradient(90deg, ${C.gold} 0%, ${C.ytRed} 100%)`,
                  borderRadius: 99,
                }}
              />
              <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 3, background: '#FFF' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, ...typ(18, 600, { mono: true }), color: '#AAA' }}>
              <span>0</span>
              <span>OLD BAR: 4,000</span>
              <span style={{ color: C.ytRed }}>2027: 8,000</span>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: SHORTS VIEWS */}
        <div
          style={{
            padding: '56px 72px',
            background: '#161616',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: mix(0.28, 1, ramp(f, 126, 16, EASE.out)),
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <Img src={staticFile('v5/logo_yt_shorts.svg')} style={{ height: 42 }} />
            <div>
              <div style={{ ...typ(18, 700, { caps: true, mono: true }), color: '#AAA' }}>PATH 02 • YOUTUBE SHORTS</div>
              <div style={{ ...typ(32, 800), color: '#FFF' }}>90-Day Shorts Views</div>
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 18 }}>
              <span style={{ ...typ(128, 900, { mono: true }), color: shortsM > 14 ? C.ytRed : C.gold }}>
                {shortsM.toFixed(1)}M
              </span>
              <span style={{ ...typ(34, 700), color: '#888' }}>VIEWS</span>
            </div>
            <div style={{ display: 'flex', gap: 14, marginTop: 12 }}>
              <span style={{ ...typ(22, 700, { mono: true }), color: '#888', textDecoration: 'line-through' }}>OLD: 10M</span>
              {rightActive && <span style={{ ...typ(22, 800, { mono: true }), color: C.ytRed }}>→ 2X HIGHER</span>}
            </div>
          </div>

          {/* Studio Horizontal Bar */}
          <div>
            <div style={{ height: 34, borderRadius: 99, background: '#272727', overflow: 'hidden', position: 'relative' }}>
              <div
                style={{
                  width: `${((shortsM / 20) * 100).toFixed(1)}%`,
                  height: '100%',
                  background: `linear-gradient(90deg, ${C.gold} 0%, ${C.ytRed} 100%)`,
                  borderRadius: 99,
                }}
              />
              <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 3, background: '#FFF' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, ...typ(18, 600, { mono: true }), color: '#AAA' }}>
              <span>0</span>
              <span>OLD BAR: 10M</span>
              <span style={{ color: C.ytRed }}>2027: 20M</span>
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ───────────────────────── S08: LIVE YOUTUBE BROWSER PAN (FACELESS AI CHANNELS) ─────────────────────────
const LiveYtBrowserPan: React.FC<{ shot: Shot; durFrames: number }> = ({ shot, durFrames }) => {
  const f = useCurrentFrame();
  const prog = f / Math.max(1, durFrames);
  const sc = mix(1.06, 1.24, prog);
  const ty = mix(20, -90, prog);

  return (
    <AbsoluteFill style={{ background: '#0F0F0F', overflow: 'hidden' }}>
      <Img
        src={staticFile(shot.asset!)}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: '100%',
          height: 'auto',
          transform: `scale(${sc.toFixed(4)}) translate3d(0, ${ty.toFixed(1)}px, 0)`,
          transformOrigin: '45% 25%',
        }}
      />
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(11,13,18,0.88) 0%, rgba(11,13,18,0.2) 45%, rgba(11,13,18,0.15) 100%)' }} />
      <div
        style={{
          position: 'absolute',
          left: 68,
          bottom: 164,
          padding: '24px 34px',
          background: 'rgba(11,13,18,0.94)',
          borderLeft: `5px solid ${C.ytRed}`,
          borderRadius: 12,
          boxShadow: softShadow(28, { color: '#000', strength: 2.4 }),
        }}
      >
        <div style={{ ...typ(19, 800, { caps: true, mono: true }), color: C.gold, letterSpacing: '0.16em' }}>{shot.kicker}</div>
        <div style={{ ...typ(48, 900, { caps: true }), color: '#FFF', marginTop: 6 }}>{shot.headline}</div>
      </div>
    </AbsoluteFill>
  );
};

// ───────────────────────── S09: SPLIT — REAL DAVINCI TIMELINE + 6-MONTH FLIPPING CALENDAR ─────────────────────────
const SplitEditorCalendar6m: React.FC<{ shot: Shot; durFrames: number }> = ({ shot, durFrames }) => {
  const f = useCurrentFrame();
  const prog = f / Math.max(1, durFrames);
  const months = ['MONTH 1', 'MONTH 2', 'MONTH 3', 'MONTH 4', 'MONTH 5', 'MONTH 6'];
  const mIdx = Math.min(5, Math.floor(prog * 6));
  const subP = (prog * 6) % 1;
  const hrs = Math.round(mix(1200, 8000, prog));

  return (
    <AbsoluteFill style={{ background: C.dark, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, bottom: 110, display: 'grid', gridTemplateColumns: '60% 40%' }}>
        {/* Left: Real DaVinci Resolve Video Editing Timeline + Sweeping Playhead */}
        <div style={{ position: 'relative', overflow: 'hidden', borderRight: '2px solid rgba(255,255,255,0.12)' }}>
          <Img
            src={staticFile(shot.asset!)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${mix(1.06, 1.18, prog).toFixed(4)}) translate3d(${mix(0, -36, prog).toFixed(1)}px, 0, 0)`,
              filter: 'brightness(0.82) contrast(1.08)',
            }}
          />
          {/* Live Red Playhead scrubbing across real timeline */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: `${mix(14, 88, prog).toFixed(1)}%`,
              width: 3,
              background: C.ytRed,
            }}
          />
          <div style={{ position: 'absolute', left: 48, bottom: 48, padding: '18px 26px', borderRadius: 10, background: 'rgba(11,13,18,0.92)', borderLeft: `4px solid ${C.gold}` }}>
            <div style={{ ...typ(17, 700, { mono: true }), color: C.gold }}>WATCH TIME GRIND</div>
            <div style={{ ...typ(46, 900, { mono: true }), color: '#FFF', marginTop: 4 }}>{hrs.toLocaleString()} / 8,000 HRS</div>
          </div>
        </div>

        {/* Right: Warm Paper Desk with Tactile 6-Month Flipping Calendar */}
        <div
          style={{
            background: '#E8E4DB',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 28,
            padding: 40,
          }}
        >
          <div style={{ ...typ(22, 800, { caps: true, mono: true }), color: C.paperInk2, letterSpacing: '0.18em' }}>
            SIX MONTHS OF UPLOADS
          </div>
          <PaperDeskCalendar
            month={months[mIdx]}
            dayOrBig={`0${mIdx + 1}`}
            year="GRINDING..."
            accent={mIdx >= 4 ? C.ytRed : '#1E293B'}
            flipProgress={subP}
            width={390}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ───────────────────────── S10: 60/40 ASYMMETRIC REVIEWER AUDIT SPLIT + 60s RING ─────────────────────────
const SplitReviewer60s: React.FC<{ shot: Shot; durFrames: number }> = ({ shot, durFrames }) => {
  const f = useCurrentFrame();
  const prog = f / Math.max(1, durFrames);
  const sweep = ramp(f, 8, 120, EASE.swift);
  const secs = Math.min(60, sweep * 60);
  const rejected = f >= 132;
  const stampP = ramp(f, 132, 10, EASE.overshoot);

  return (
    <AbsoluteFill style={{ background: C.dark, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, bottom: 110, display: 'grid', gridTemplateColumns: '56% 44%' }}>
        {/* Left: Real Editing Workspace + Human Reviewer Channel Queue Overlay */}
        <div style={{ position: 'relative', overflow: 'hidden', borderRight: '2px solid rgba(255,255,255,0.12)' }}>
          <Img
            src={staticFile(shot.asset!)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${mix(1.04, 1.14, prog).toFixed(4)})`,
              filter: 'brightness(0.45)',
            }}
          />
          <div style={{ position: 'absolute', inset: 56, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 22 }}>
            <div style={{ ...typ(20, 800, { caps: true, mono: true }), color: C.gold, letterSpacing: '0.16em' }}>
              HUMAN REVIEWER CHECKLIST
            </div>
            <div style={{ ...typ(46, 900), color: '#FFF' }}>Channel Format Audit</div>
            {['Repetitive visual template detected', 'Low human editorial transformation', 'Inauthentic content flag triggered'].map((row, i) => {
              const rp = ramp(f, 18 + i * 32, 14, EASE.snappy);
              return (
                <div
                  key={i}
                  style={{
                    padding: '18px 24px',
                    borderRadius: 10,
                    background: 'rgba(18, 22, 32, 0.94)',
                    borderLeft: `4px solid ${C.ytRed}`,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 16,
                    opacity: rp,
                    transform: `translateX(${mix(-28, 0, rp)}px)`,
                  }}
                >
                  <span style={{ ...typ(24, 900), color: C.ytRed }}>✕</span>
                  <span style={{ ...typ(25, 700), color: C.ink }}>{row}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Crisp Minimalist 60-Second Dial + Stamp */}
        <div
          style={{
            background: '#12141B',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 32,
          }}
        >
          <svg width={380} height={380} viewBox="0 0 380 380">
            <circle cx={190} cy={190} r={166} fill="#181C26" stroke="rgba(255,255,255,0.12)" strokeWidth={3} />
            <circle
              cx={190}
              cy={190}
              r={150}
              fill="none"
              stroke={C.ytRed}
              strokeWidth={12}
              strokeDasharray={2 * Math.PI * 150}
              strokeDashoffset={2 * Math.PI * 150 * (1 - sweep)}
              transform="rotate(-90 190 190)"
              strokeLinecap="round"
            />
            <text x={190} y={208} textAnchor="middle" fill="#FFF" fontFamily={FONT.mono} fontSize={78} fontWeight={900}>
              {Math.round(secs)}s
            </text>
          </svg>
          <div
            style={{
              padding: '18px 42px',
              borderRadius: 10,
              background: rejected ? C.ytRed : '#1E2433',
              color: '#FFF',
              ...typ(34, 900, { caps: true, mono: true }),
              transform: rejected ? `scale(${mix(1.3, 1, stampP)}) rotate(-2deg)` : 'none',
            }}
          >
            {rejected ? '✕ YPP REJECTED' : 'AUDITING CHANNEL...'}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ───────────────────────── S11: BRIGHT DAYLIGHT EDITORIAL 2-PANEL SPLIT (AI ALLOWED | FACELESS ALLOWED) ─────────────────────────
const DaylightAllowedSplit: React.FC<{ shot: Shot; durFrames: number }> = ({ durFrames }) => {
  const f = useCurrentFrame();
  const prog = f / Math.max(1, durFrames);
  // 0..56: "Here is the good news." | 58..126: "YouTube did not ban AI" | 126..215: "and did not ban faceless channels"
  const pLeft = ramp(f, 54, 18, EASE.snappy);
  const pRight = ramp(f, 122, 18, EASE.snappy);

  return (
    <AbsoluteFill style={{ background: C.paper, overflow: 'hidden' }}>
      {/* Top Banner */}
      <div style={{ position: 'absolute', top: 38, left: 0, right: 0, textAlign: 'center' }}>
        <div style={{ ...typ(22, 800, { caps: true, mono: true }), color: C.emerald, letterSpacing: '0.2em' }}>
          THE GOOD NEWS
        </div>
        <div style={{ ...typ(56, 900, { caps: true }), color: C.paperInk, marginTop: 6 }}>
          YOUTUBE DID <span style={{ color: C.emerald }}>NOT</span> BAN THESE
        </div>
      </div>

      {/* 2-Panel Divided Daylight Split */}
      <div
        style={{
          position: 'absolute',
          left: 80,
          right: 80,
          top: 185,
          bottom: 145,
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 36,
          transform: `scale(${mix(0.99, 1.025, prog).toFixed(4)})`,
        }}
      >
        {/* Left: AI TOOLS ALLOWED */}
        <div
          style={{
            borderRadius: 20,
            background: '#FFFFFF',
            border: `2px solid ${alpha(C.emerald, 0.55)}`,
            boxShadow: '0 20px 50px rgba(15,25,20,0.10)',
            padding: 36,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: pLeft,
            transform: `translateY(${mix(32, 0, pLeft)}px)`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ ...typ(36, 900, { caps: true }), color: C.paperInk }}>AI TOOLS</span>
            <span style={{ padding: '8px 18px', borderRadius: 99, background: C.emerald, color: '#FFF', ...typ(20, 800, { mono: true }) }}>
              ✓ ALLOWED
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <Img src={staticFile('v5/yt_safe_2.jpg')} style={{ width: '100%', height: 220, objectFit: 'cover', borderRadius: 12 }} />
            <Img src={staticFile('v5/yt_safe_4.jpg')} style={{ width: '100%', height: 220, objectFit: 'cover', borderRadius: 12 }} />
          </div>
          <div style={{ ...typ(24, 600), color: C.paperInk2 }}>
            YouTube welcomes AI used to enhance human storytelling &amp; tutorials.
          </div>
        </div>

        {/* Right: FACELESS CHANNELS ALLOWED */}
        <div
          style={{
            borderRadius: 20,
            background: '#FFFFFF',
            border: `2px solid ${alpha(C.emerald, 0.55)}`,
            boxShadow: '0 20px 50px rgba(15,25,20,0.10)',
            padding: 36,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: pRight,
            transform: `translateY(${mix(32, 0, pRight)}px)`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ ...typ(36, 900, { caps: true }), color: C.paperInk }}>FACELESS CHANNELS</span>
            <span style={{ padding: '8px 18px', borderRadius: 99, background: C.emerald, color: '#FFF', ...typ(20, 800, { mono: true }) }}>
              ✓ ALLOWED
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <Img src={staticFile('v5/yt_grid_1.jpg')} style={{ width: '100%', height: 220, objectFit: 'cover', borderRadius: 12 }} />
            <Img src={staticFile('v5/yt_grid_5.jpg')} style={{ width: '100%', height: 220, objectFit: 'cover', borderRadius: 12 }} />
          </div>
          <div style={{ ...typ(24, 600), color: C.paperInk2 }}>
            No camera required when original scripts, visuals &amp; editing lead.
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ───────────────────────── S13: DIVIDED REAL-THUMBNAIL SHOWDOWN (5 HIT STYLES vs 4 SAFE FORMATS) ─────────────────────────
const Split5HitVs4Safe: React.FC<{ shot: Shot; durFrames: number }> = ({ durFrames }) => {
  const f = useCurrentFrame();
  const prog = f / Math.max(1, durFrames);
  // 0..134: Left 5 real failing styles | 134..351: Right 4 real safe AI-assisted formats
  const pRightSide = ramp(f, 134, 18, EASE.snappy);

  const hit5 = [
    { file: 'v5/yt_hit_1.jpg', tag: '1. AI Reddit Parkour' },
    { file: 'v5/yt_hit_2.jpg', tag: '2. Stoic Quote Slides' },
    { file: 'v5/yt_grid_11.jpg', tag: '3. Sleep History Clones' },
    { file: 'v5/yt_hit_4.jpg', tag: '4. Fake AI Trailers' },
    { file: 'v5/yt_hit_5.jpg', tag: '5. Mass AI Cat Slop' },
  ];
  const safe4 = [
    { file: 'v5/yt_safe_1.jpg', tag: '1. 3D AI Explainers' },
    { file: 'v5/yt_safe_2.jpg', tag: '2. AI Workflow Demos' },
    { file: 'v5/yt_safe_3.jpg', tag: '3. Original Video Essays' },
    { file: 'v5/yt_safe_4.jpg', tag: '4. Coding Walkthroughs' },
  ];

  return (
    <AbsoluteFill style={{ background: C.dark, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, bottom: 112, display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
        {/* LEFT HALF: 5 REAL FAILING STYLES */}
        <div style={{ padding: '42px 46px', background: '#140E11', borderRight: '2px solid rgba(255,255,255,0.12)', display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ ...typ(36, 900, { caps: true }), color: '#FFF' }}>
              <span style={{ color: C.ytRed }}>5</span> STYLES GETTING HIT
            </span>
            <span style={{ padding: '5px 14px', borderRadius: 6, background: C.ytRed, color: '#FFF', ...typ(16, 800, { mono: true }) }}>
              HIGH RISK
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
            {hit5.map((h, i) => {
              const rp = ramp(f, 4 + i * 14, 12, EASE.snappy);
              return (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 18,
                    background: 'rgba(255,255,255,0.04)',
                    borderLeft: `4px solid ${C.ytRed}`,
                    borderRadius: 10,
                    padding: '8px 14px',
                    opacity: rp,
                    transform: `translateX(${mix(-30, 0, rp)}px)`,
                  }}
                >
                  <Img src={staticFile(h.file)} style={{ width: 175, height: 98, objectFit: 'cover', borderRadius: 7 }} />
                  <div>
                    <div style={{ ...typ(26, 800), color: '#FFF' }}>{h.tag}</div>
                    <div style={{ ...typ(17, 600, { mono: true }), color: '#F87171', marginTop: 4 }}>Real YouTube Example</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT HALF: 4 REAL PASSING FORMATS */}
        <div
          style={{
            padding: '42px 46px',
            background: '#0D1513',
            display: 'flex',
            flexDirection: 'column',
            gap: 18,
            opacity: mix(0.18, 1, pRightSide),
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ ...typ(36, 900, { caps: true }), color: '#FFF' }}>
              <span style={{ color: C.emerald }}>4</span> FORMATS STILL PAID
            </span>
            <span style={{ padding: '5px 14px', borderRadius: 6, background: C.emerald, color: '#090B10', ...typ(16, 900, { mono: true }) }}>
              2027 SAFE
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr 1fr', gap: 18, flex: 1, minHeight: 0 }}>
            {safe4.map((s, i) => {
              const rp = ramp(f, 138 + i * 16, 14, EASE.snappy);
              return (
                <div
                  key={i}
                  style={{
                    borderRadius: 12,
                    overflow: 'hidden',
                    background: '#121E1B',
                    border: `2px solid ${alpha(C.emerald, 0.55)}`,
                    display: 'flex',
                    flexDirection: 'column',
                    minHeight: 0,
                    opacity: rp,
                    transform: `scale(${mix(0.94, 1, rp).toFixed(3)})`,
                  }}
                >
                  <div style={{ flex: 1, minHeight: 0, overflow: 'hidden', background: '#090D0B' }}>
                    <Img
                      src={staticFile(s.file)}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        background: '#090D0B',
                        transform: `scale(${mix(1.01, 1.07, prog).toFixed(4)})`,
                      }}
                    />
                  </div>
                  <div style={{ padding: '10px 16px', ...typ(21, 800), color: '#FFF', background: '#0F1916', flexShrink: 0 }}>{s.tag}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ───────────────────────── S14: VERTICAL WIPE SPLIT (REAL DATA vs YOUTUBE PANIC) ─────────────────────────
const SplitDataVsPanic: React.FC<{ shot: Shot; durFrames: number }> = ({ durFrames }) => {
  const f = useCurrentFrame();
  const prog = f / Math.max(1, durFrames);
  const splitX = mix(36, 52, ramp(f, 4, 34, EASE.swift)) + prog * 3;

  return (
    <AbsoluteFill style={{ background: C.dark, overflow: 'hidden' }}>
      {/* Right Background: Real YouTube Panic Thumbnails */}
      <div style={{ position: 'absolute', inset: 0, background: '#140B0D', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-end', paddingRight: 84, gap: 22 }}>
        <div style={{ ...typ(22, 800, { caps: true, mono: true }), color: C.ytRed, letterSpacing: '0.18em' }}>CLICKBAIT FEAR</div>
        <div style={{ ...typ(66, 900, { caps: true }), color: '#FFF', textAlign: 'right' }}>YOUTUBE PANIC</div>
        <div style={{ display: 'flex', gap: 18 }}>
          <Img src={staticFile('v5/yt_panic_6.jpg')} style={{ width: 340, height: 192, objectFit: 'cover', borderRadius: 10, border: `2px solid ${C.ytRed}` }} />
          <Img src={staticFile('v5/yt_panic_7.jpg')} style={{ width: 340, height: 192, objectFit: 'cover', borderRadius: 10, border: `2px solid ${C.ytRed}` }} />
        </div>
      </div>

      {/* Left Foreground clipped at splitX%: Real Official Data */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          clipPath: `inset(0 ${(100 - splitX).toFixed(1)}% 0 0)`,
          background: C.paper,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          paddingLeft: 84,
          gap: 20,
        }}
      >
        <div style={{ ...typ(22, 800, { caps: true, mono: true }), color: '#0F766E', letterSpacing: '0.18em' }}>CHAPTER 02 • PRIMARY SOURCES</div>
        <div style={{ ...typ(68, 900, { caps: true }), color: C.paperInk }}>REAL DATA</div>
        <div style={{ ...typ(28, 600), color: C.paperInk2, maxWidth: 680 }}>
          Official YouTube Help Center policies, CEO letters, and third-party audits.
        </div>
      </div>

      {/* Crisp Divider Line */}
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${splitX.toFixed(1)}%`, width: 4, background: C.gold }} />
    </AbsoluteFill>
  );
};

// ───────────────────────── S15: REAL YOUTUBE PANIC THUMBNAIL WALL (6 REAL THUMBNAILS PARALLAX) ─────────────────────────
const YtPanicMasonryWall: React.FC<{ shot: Shot; durFrames: number }> = ({ durFrames }) => {
  const f = useCurrentFrame();
  const prog = f / Math.max(1, durFrames);
  const row1 = ['v5/yt_panic_1.jpg', 'v5/yt_panic_3.jpg', 'v5/yt_panic_4.jpg', 'v5/yt_panic_5.jpg'];
  const row2 = ['v5/yt_panic_2.jpg', 'v5/yt_panic_8.jpg', 'v5/yt_panic_6.jpg', 'v5/yt_panic_7.jpg'];

  return (
    <AbsoluteFill style={{ background: '#0E0F14', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: 38, left: 72, display: 'flex', alignItems: 'center', gap: 16, zIndex: 10 }}>
        <Img src={staticFile('v5/logo_youtube_white.svg')} style={{ height: 28 }} />
        <span style={{ ...typ(20, 800, { caps: true, mono: true }), color: C.ytRed, letterSpacing: '0.16em' }}>
          REAL YOUTUBE SEARCH THUMBNAILS
        </span>
      </div>

      {/* Row 1 gliding left */}
      <div
        style={{
          position: 'absolute',
          top: 106,
          left: 0,
          display: 'flex',
          gap: 24,
          transform: `translate3d(${mix(-40, -380, prog).toFixed(1)}px, 0, 0)`,
        }}
      >
        {row1.map((src, i) => (
          <div key={i} style={{ width: 620, height: 350, borderRadius: 14, overflow: 'hidden', border: '2px solid rgba(255,255,255,0.14)', flexShrink: 0 }}>
            <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
        ))}
      </div>

      {/* Row 2 gliding right */}
      <div
        style={{
          position: 'absolute',
          top: 484,
          left: -340,
          display: 'flex',
          gap: 24,
          transform: `translate3d(${mix(0, 340, prog).toFixed(1)}px, 0, 0)`,
        }}
      >
        {row2.map((src, i) => (
          <div key={i} style={{ width: 620, height: 350, borderRadius: 14, overflow: 'hidden', border: '2px solid rgba(255,255,255,0.14)', flexShrink: 0 }}>
            <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
        ))}
      </div>
      <Vignette strength={0.35} color="#000" inner={0.58} />
    </AbsoluteFill>
  );
};

// ───────────────────────── S16: WARM-PAPER EDITORIAL TIMELINE RIBBON ─────────────────────────
const EditorialTimelineRibbon: React.FC<{ shot: Shot; durFrames: number }> = ({ durFrames }) => {
  const f = useCurrentFrame();
  const prog = f / Math.max(1, durFrames);
  const stops = [
    { date: 'JUL 2025', src: 'Google Help', title: 'Policy Renamed', desc: '"Inauthentic content"', thumb: 'v5/src_policy_rename.png' },
    { date: 'NOV 2025', src: 'Kapwing', title: '15,000 Channels', desc: '21% AI Slop Shorts', thumb: 'v5/src_kapwing_report.png' },
    { date: 'DEC 2025', src: 'CNET / Deadline', title: 'Trailers Banned', desc: 'Screen Culture & KH', thumb: 'v5/src_cnet_trailers.png' },
    { date: 'JAN 2026', src: 'YouTube CEO', title: 'Annual Letter', desc: '16 Mega Channels Wiped', thumb: 'v5/src_neal_mohan.png' },
  ];

  return (
    <AbsoluteFill style={{ background: C.paper, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: 44, left: 78, right: 78, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <div>
          <div style={{ ...typ(19, 800, { caps: true, mono: true }), color: C.ytRed, letterSpacing: '0.18em' }}>PRIMARY SOURCES IN ORDER</div>
          <div style={{ ...typ(52, 900, { caps: true }), color: C.paperInk, marginTop: 4 }}>WHAT ACTUALLY HAPPENED</div>
        </div>
        <span style={{ ...typ(22, 700, { mono: true }), color: C.paperInk2 }}>2025 — 2026</span>
      </div>

      {/* Horizontal Progress Ribbon */}
      <div style={{ position: 'absolute', left: 78, right: 78, top: 206, height: 5, background: 'rgba(18,20,26,0.12)', borderRadius: 4 }}>
        <div style={{ width: `${(ramp(f, 6, durFrames - 24, EASE.swift) * 100).toFixed(1)}%`, height: '100%', background: C.ytRed, borderRadius: 4 }} />
      </div>

      {/* 4 Editorial Magazine Cards */}
      <div
        style={{
          position: 'absolute',
          left: 78,
          right: 78,
          top: 248,
          bottom: 145,
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 26,
          transform: `scale(${mix(0.99, 1.025, prog).toFixed(4)})`,
        }}
      >
        {stops.map((st, i) => {
          const p = ramp(f, 10 + i * 24, 16, EASE.snappy);
          return (
            <div
              key={i}
              style={{
                borderRadius: 16,
                background: '#FFFFFF',
                border: '1px solid rgba(18,20,26,0.12)',
                boxShadow: '0 16px 38px rgba(20,16,10,0.09)',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                opacity: p,
                transform: `translateY(${mix(28, 0, p)}px)`,
              }}
            >
              <div style={{ padding: '16px 20px', background: i === 3 ? C.ytRed : '#141720', color: '#FFF', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ ...typ(20, 900, { mono: true }) }}>{st.date}</span>
                <span style={{ ...typ(14, 700, { caps: true }) }}>{st.src}</span>
              </div>
              <div style={{ height: 270, overflow: 'hidden', borderBottom: '1px solid rgba(18,20,26,0.08)' }}>
                <Img src={staticFile(st.thumb)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }} />
              </div>
              <div style={{ padding: '22px 22px', flex: 1 }}>
                <div style={{ ...typ(30, 900), color: C.paperInk }}>{st.title}</div>
                <div style={{ ...typ(21, 600), color: C.paperInk2, marginTop: 8 }}>{st.desc}</div>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ───────────────────────── S18: KAPWING STUDY SPLIT (REAL REPORT + 15,000 COUNTER RAIL) ─────────────────────────
const KapwingStudySplit: React.FC<{ shot: Shot; durFrames: number }> = ({ shot, durFrames }) => {
  const f = useCurrentFrame();
  const prog = f / Math.max(1, durFrames);
  const cnt = Math.round(mix(0, 15000, ramp(f, 16, 68, EASE.out)));

  return (
    <AbsoluteFill style={{ background: '#14161D', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, bottom: 112, display: 'grid', gridTemplateColumns: '66% 34%' }}>
        {/* Left: Real Kapwing Report 2x Zoom showing 500-Shorts grid */}
        <div style={{ position: 'relative', overflow: 'hidden', background: '#FFFFFF', borderRight: '3px solid #262A38' }}>
          <Img
            src={staticFile(shot.asset!)}
            style={{
              width: '100%',
              height: 'auto',
              transform: `scale(${mix(1.06, 1.24, prog).toFixed(4)}) translate3d(0, ${mix(-40, -240, prog).toFixed(1)}px, 0)`,
              transformOrigin: '50% 45%',
            }}
          />
          <div style={{ position: 'absolute', top: 24, left: 28, padding: '8px 16px', borderRadius: 6, background: '#12141A', color: '#FFF', ...typ(16, 800, { mono: true }) }}>
            kapwing.com • AI Slop Report (Nov 2025)
          </div>
        </div>

        {/* Right: Clean Vertical Data Rail */}
        <div style={{ padding: '56px 46px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 28, background: '#11141C' }}>
          <div style={{ ...typ(20, 800, { caps: true, mono: true }), color: C.gold, letterSpacing: '0.16em' }}>
            NOVEMBER 2025 STUDY
          </div>
          <div>
            <div style={{ ...typ(92, 900, { mono: true }), color: '#FFF', lineHeight: 0.95 }}>
              {cnt.toLocaleString()}
            </div>
            <div style={{ ...typ(28, 800, { caps: true }), color: C.ink2, marginTop: 10 }}>
              TRENDING CHANNELS ANALYZED
            </div>
          </div>
          <div style={{ height: 4, width: '100%', background: 'rgba(255,255,255,0.1)', borderRadius: 2 }}>
            <div style={{ width: `${(ramp(f, 16, 68, EASE.out) * 100).toFixed(1)}%`, height: '100%', background: C.gold }} />
          </div>
          <div style={{ ...typ(23, 600), color: C.ink2, lineHeight: 1.4 }}>
            Kapwing simulated fresh YouTube Shorts feeds to measure how much low-effort AI slop new users actually see.
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ───────────────────────── S19: 4-PHONE VERTICAL SPLIT-SCREEN OF REAL AI SLOP SHORTS!! ─────────────────────────
const Shorts4PhoneSplitWall: React.FC<{ shot: Shot; durFrames: number }> = ({ durFrames }) => {
  const f = useCurrentFrame();
  const prog = f / Math.max(1, durFrames);

  // Synced to exact spoken words inside S19 (starts @ 125.50s):
  // "21% of Shorts" @ t=1.7s (f=51) | "278 dedicated slop channels" @ t=7.7s (f=231) | "63 billion views" @ t=10.5s (f=315)
  const b1 = ramp(f, 48, 14, EASE.snappy);
  const b2 = ramp(f, 228, 14, EASE.snappy);
  const b3 = ramp(f, 312, 14, EASE.snappy);

  const phones = [
    { file: 'v5/yt_slop_short_1.jpg', likes: '1.4M', title: 'AI Cat Story Short', tag: 'AI SLOP' },
    { file: 'v5/yt_slop_short_4.jpg', likes: '892K', title: 'AI Brainrot Gym Short', tag: 'AI SLOP' },
    { file: 'v5/yt_slop_short_5.jpg', likes: '2.1M', title: 'AI Baby Podcast Short', tag: 'AI SLOP' },
    { file: 'v5/yt_slop_short_7.jpg', likes: '3.8M', title: 'AI Viral Creature Short', tag: 'AI SLOP' },
  ];

  return (
    <AbsoluteFill style={{ background: '#0E1016', overflow: 'hidden' }}>
      {/* Top 3-Part Progressive Telemetry Strip */}
      <div
        style={{
          position: 'absolute',
          top: 32,
          left: 68,
          right: 68,
          height: 112,
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: 20,
          zIndex: 10,
        }}
      >
        {[
          { p: b1, num: '21%', label: 'NEW-USER SHORTS = AI SLOP', col: C.ytRed },
          { p: b2, num: '278', label: 'DEDICATED SLOP CHANNELS', col: C.gold },
          { p: b3, num: '63B', label: 'COMBINED SLOP VIEWS', col: C.ytRed },
        ].map((st, idx) => (
          <div
            key={idx}
            style={{
              borderRadius: 12,
              background: st.p > 0.1 ? '#181C27' : '#12151D',
              border: `2px solid ${st.p > 0.1 ? st.col : 'rgba(255,255,255,0.08)'}`,
              padding: '14px 24px',
              display: 'flex',
              alignItems: 'center',
              gap: 20,
              opacity: mix(0.32, 1, st.p),
              transform: `scale(${mix(0.96, 1, st.p).toFixed(3)})`,
            }}
          >
            <span style={{ ...typ(54, 900, { mono: true }), color: st.col }}>{st.num}</span>
            <span style={{ ...typ(18, 800, { caps: true }), color: '#FFF', lineHeight: 1.2 }}>{st.label}</span>
          </div>
        ))}
      </div>

      {/* 4 Sleek Vertical Phone Frames Showing 4 REAL YouTube AI Slop Shorts */}
      <div
        style={{
          position: 'absolute',
          left: 68,
          right: 68,
          top: 168,
          bottom: 122,
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 28,
        }}
      >
        {phones.map((ph, i) => {
          const enter = ramp(f, i * 8, 16, EASE.snappy);
          const sc = mix(1.03, 1.15, prog);
          const driftY = Math.sin(prog * Math.PI * 2 + i * 1.4) * 12;
          return (
            <div
              key={i}
              style={{
                borderRadius: 28,
                background: '#050608',
                border: '4px solid #2A3040',
                boxShadow: softShadow(32, { color: '#000', strength: 2.5 }),
                overflow: 'hidden',
                position: 'relative',
                opacity: enter,
                transform: `translateY(${mix(42, 0, enter)}px)`,
              }}
            >
              <Img
                src={staticFile(ph.file)}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  transform: `scale(${sc.toFixed(4)}) translate3d(0, ${driftY.toFixed(1)}px, 0)`,
                }}
              />
              {/* Subtle top Shorts Pill */}
              <div
                style={{
                  position: 'absolute',
                  top: 16,
                  left: 16,
                  padding: '5px 12px',
                  borderRadius: 99,
                  background: 'rgba(0,0,0,0.72)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <Img src={staticFile('v5/logo_yt_shorts.svg')} style={{ height: 18 }} />
                <span style={{ ...typ(14, 800, { mono: true }), color: '#FFF' }}>SHORTS</span>
              </div>

              {/* Authentic Right-Edge Shorts Action Column */}
              <div style={{ position: 'absolute', right: 14, bottom: 92, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
                <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFF', fontSize: 18 }}>
                  ♥
                </div>
                <span style={{ ...typ(13, 800, { mono: true }), color: '#FFF', textShadow: '0 2px 6px #000' }}>{ph.likes}</span>
                <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFF', fontSize: 16 }}>
                  💬
                </div>
              </div>

              {/* Bottom Gradient Caption inside Phone */}
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  padding: '32px 16px 16px',
                  background: 'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.88) 100%)',
                }}
              >
                <span style={{ padding: '3px 8px', borderRadius: 4, background: C.ytRed, color: '#FFF', ...typ(12, 800, { mono: true }) }}>
                  {ph.tag}
                </span>
                <div style={{ ...typ(18, 800), color: '#FFF', marginTop: 6 }}>{ph.title}</div>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ───────────────────────── S20: REAL CNET ARTICLE + 3 REAL FAKE AI TRAILER THUMBNAILS SPLIT ─────────────────────────
const PressPlusTrailersSplit: React.FC<{ shot: Shot; durFrames: number }> = ({ shot, durFrames }) => {
  const f = useCurrentFrame();
  const prog = f / Math.max(1, durFrames);
  const hlWipe = ramp(f, 18, 24, EASE.swift);
  const trailers = ['v5/yt_trailer_1.jpg', 'v5/yt_trailer_2.jpg', 'v5/yt_trailer_4.jpg'];

  return (
    <AbsoluteFill style={{ background: '#14151B', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, bottom: 118, display: 'grid', gridTemplateColumns: '56% 44%', gap: 28, padding: '36px 56px 12px' }}>
        {/* Left: Real CNET Report zoomed cleanly onto the confirmed shutdown quote */}
        <div style={{ borderRadius: 14, background: '#FFF', overflow: 'hidden', position: 'relative', boxShadow: softShadow(32, { color: '#000', strength: 2.4 }), minHeight: 0 }}>
          <div style={{ height: 42, background: '#191C24', display: 'flex', alignItems: 'center', padding: '0 18px', justifyContent: 'space-between' }}>
            <span style={{ ...typ(15, 700, { mono: true }), color: C.ink2 }}>cnet.com • December 2025</span>
            <span style={{ ...typ(14, 800, { mono: true }), color: C.ytRed }}>CONFIRMED</span>
          </div>
          <div style={{ position: 'relative', height: 'calc(100% - 42px)', overflow: 'hidden', background: '#FFF' }}>
            <Img
              src={staticFile(shot.asset!)}
              style={{
                width: 1520,
                position: 'absolute',
                left: -265,
                top: mix(-405, -455, prog),
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: 42,
                top: mix(174, 124, prog),
                width: 610 * hlWipe,
                height: 40,
                background: alpha(C.ytRed, 0.28),
                borderBottom: `3px solid ${C.ytRed}`,
              }}
            />
          </div>
        </div>

        {/* Right: 3 REAL Fake AI Movie Trailer Thumbnails cleanly fitted above caption */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minHeight: 0 }}>
          <div style={{ ...typ(22, 800, { caps: true, mono: true }), color: C.ytRed, letterSpacing: '0.16em', flexShrink: 0 }}>
            REAL FAKE AI TRAILER EXAMPLES
          </div>
          {trailers.map((src, i) => {
            const p = ramp(f, 8 + i * 16, 14, EASE.snappy);
            return (
              <div
                key={i}
                style={{
                  flex: 1,
                  minHeight: 0,
                  borderRadius: 12,
                  overflow: 'hidden',
                  position: 'relative',
                  border: `2px solid ${alpha(C.ytRed, 0.55)}`,
                  opacity: p,
                  transform: `translateX(${mix(40, 0, p)}px)`,
                }}
              >
                <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${mix(1.02, 1.09, prog).toFixed(4)})` }} />
                <div style={{ position: 'absolute', right: 12, top: 10, padding: '4px 10px', borderRadius: 5, background: C.ytRed, color: '#FFF', ...typ(13, 900, { mono: true }) }}>
                  FAKE AI TRAILER
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ───────────────────────── S21: 2-PANEL DIVIDED SPLIT (2M+ SUBSCRIBERS | 1B+ COMBINED VIEWS) ─────────────────────────
const Split2mSubs1bViews: React.FC<{ shot: Shot; durFrames: number }> = ({ shot, durFrames }) => {
  const f = useCurrentFrame();
  const prog = f / Math.max(1, durFrames);
  // "over 2 million subscribers" ~ f=80 | "and a billion combined views" ~ f=122
  const pLeft = ramp(f, 18, 26, EASE.snappy);
  const pRight = ramp(f, 92, 26, EASE.snappy);
  const stampP = ramp(f, 128, 12, EASE.overshoot);

  return (
    <AbsoluteFill style={{ background: C.dark, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, bottom: 112, display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
        {/* Left: Real Mashable Press Backdrop + 2M+ SUBSCRIBERS */}
        <div style={{ position: 'relative', overflow: 'hidden', borderRight: '2px solid rgba(255,255,255,0.14)' }}>
          <Img
            src={staticFile(shot.asset!)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${mix(1.06, 1.18, prog).toFixed(4)})`,
              filter: 'brightness(0.28) contrast(1.1)',
            }}
          />
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 72px', opacity: pLeft }}>
            <div style={{ ...typ(22, 800, { caps: true, mono: true }), color: C.gold, letterSpacing: '0.16em' }}>SCREEN CULTURE &amp; KH STUDIO</div>
            <div style={{ ...typ(140, 900, { mono: true }), color: '#FFF', lineHeight: 0.95, marginTop: 14 }}>
              {mix(0.2, 2.0, pLeft).toFixed(1)}M+
            </div>
            <div style={{ ...typ(36, 800, { caps: true }), color: C.ink2, marginTop: 10 }}>COMBINED SUBSCRIBERS</div>
          </div>
        </div>

        {/* Right: Real Avengers Concept Trailer Backdrop + 1B+ VIEWS */}
        <div style={{ position: 'relative', overflow: 'hidden' }}>
          <Img
            src={staticFile('v5/yt_trailer_3.jpg')}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${mix(1.04, 1.16, prog).toFixed(4)})`,
              filter: 'brightness(0.30)',
            }}
          />
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 72px', opacity: mix(0.22, 1, pRight) }}>
            <div style={{ ...typ(22, 800, { caps: true, mono: true }), color: C.ytRed, letterSpacing: '0.16em' }}>SHUT DOWN DECEMBER 2025</div>
            <div style={{ ...typ(140, 900, { mono: true }), color: C.ytRed, lineHeight: 0.95, marginTop: 14 }}>
              {mix(0.1, 1.0, pRight).toFixed(1)}B+
            </div>
            <div style={{ ...typ(36, 800, { caps: true }), color: '#FFF', marginTop: 10 }}>COMBINED VIEWS</div>
          </div>
        </div>
      </div>

      {/* Center Red Stamp */}
      {stampP > 0.01 && (
        <div style={{ position: 'absolute', top: 44, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
          <div style={{ padding: '12px 34px', borderRadius: 8, background: C.ytRed, color: '#FFF', ...typ(26, 900, { caps: true, mono: true }), transform: `scale(${mix(1.25, 1, stampP)})` }}>
            CHANNELS TERMINATED BY YOUTUBE
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

// ───────────────────────── S22: REAL YOUTUBE CEO NEAL MOHAN PORTRAIT + OFFICIAL BLOG SPLIT ─────────────────────────
const CeoPortraitLetterSplit: React.FC<{ shot: Shot; durFrames: number }> = ({ shot, durFrames }) => {
  const f = useCurrentFrame();
  const prog = f / Math.max(1, durFrames);

  return (
    <AbsoluteFill style={{ background: C.dark, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, bottom: 112, display: 'grid', gridTemplateColumns: '46% 54%' }}>
        {/* Left: REAL High-Res Portrait of YouTube CEO Neal Mohan */}
        <div style={{ position: 'relative', overflow: 'hidden', borderRight: '3px solid #262A38' }}>
          <Img
            src={staticFile(shot.asset!)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: '50% 18%',
              transform: `scale(${mix(1.03, 1.13, prog).toFixed(4)})`,
            }}
          />
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, transparent 52%, rgba(10,12,18,0.92) 100%)' }} />
          <div style={{ position: 'absolute', left: 48, right: 48, bottom: 42 }}>
            <Img src={staticFile('v5/logo_youtube_white.svg')} style={{ height: 28, marginBottom: 14 }} />
            <div style={{ ...typ(52, 900, { caps: true }), color: '#FFF', lineHeight: 1 }}>NEAL MOHAN</div>
            <div style={{ ...typ(22, 700, { caps: true, mono: true }), color: C.gold, marginTop: 6, letterSpacing: '0.14em' }}>
              CHIEF EXECUTIVE OFFICER • YOUTUBE
            </div>
          </div>
        </div>

        {/* Right: Official YouTube Blog Jan 21, 2026 Annual Letter */}
        <div style={{ position: 'relative', background: '#E2F7FF', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Img
            src={staticFile('v5/src_neal_mohan.png')}
            style={{
              width: '104%',
              height: 'auto',
              transform: `scale(${mix(1.04, 1.14, prog).toFixed(4)})`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: 28,
              right: 28,
              padding: '8px 16px',
              borderRadius: 6,
              background: '#12141A',
              color: '#FFF',
              ...typ(16, 800, { mono: true }),
            }}
          >
            blog.youtube • ANNUAL LETTER
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ───────────────────────── S24: REAL CRACKDOWN REPORT -> CLEAN DOCUMENTARY PAUSE ─────────────────────────
const CrackdownThenPause: React.FC<{ shot: Shot; durFrames: number }> = ({ shot, durFrames }) => {
  const f = useCurrentFrame();
  const pauseP = ramp(f, 146, 14, EASE.snappy);
  const prog = f / Math.max(1, durFrames);

  return (
    <AbsoluteFill style={{ background: C.dark, overflow: 'hidden' }}>
      {/* Phase 1 (0..146): Real OutlierKit Blog AI Crackdown Report */}
      <div style={{ position: 'absolute', inset: 0, background: C.paper, opacity: 1 - pauseP }}>
        <div style={{ position: 'absolute', top: 36, left: 140, right: 140, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ ...typ(36, 900, { caps: true }), color: C.paperInk }}>16 MEGA CHANNELS VANISHED</span>
          <span style={{ padding: '6px 14px', borderRadius: 6, background: C.ytRed, color: '#FFF', ...typ(16, 800, { mono: true }) }}>4.7B VIEWS GONE</span>
        </div>
        <div
          style={{
            position: 'absolute',
            left: 140,
            right: 140,
            top: 96,
            bottom: 132,
            borderRadius: 14,
            overflow: 'hidden',
            background: '#FFF',
            boxShadow: '0 22px 60px rgba(0,0,0,0.2)',
          }}
        >
          <Img
            src={staticFile(shot.asset!)}
            style={{
              width: '100%',
              height: 'auto',
              transform: `scale(${mix(1.04, 1.18, Math.min(1, f / 146)).toFixed(4)}) translate3d(0, ${mix(-120, -260, Math.min(1, f / 146)).toFixed(1)}px, 0)`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 112,
              top: mix(448, 360, Math.min(1, f / 146)),
              width: 840 * ramp(f, 22, 28, EASE.swift),
              height: 44,
              background: alpha(C.gold, 0.34),
              borderBottom: `3px solid ${C.amber}`,
            }}
          />
        </div>
      </div>

      {/* Phase 2 (146..238): Quiet Minimalist Documentary Breath ("Now pause and notice why that matters") */}
      {pauseP > 0.01 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            bottom: 100,
            background: C.dark,
            opacity: pauseP,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 20,
          }}
        >
          <div style={{ ...typ(22, 800, { caps: true, mono: true }), color: C.gold, letterSpacing: '0.26em' }}>
            STOP &amp; NOTICE THE PATTERN
          </div>
          <div
            style={{
              ...typ(96, 900, { caps: true }),
              color: '#FFF',
              transform: `scale(${mix(0.96, 1.04, (f - 146) / 92).toFixed(4)})`,
            }}
          >
            WHY THIS MATTERS
          </div>
          <div style={{ width: mix(140, 560, prog), height: 3, background: C.gold }} />
        </div>
      )}
    </AbsoluteFill>
  );
};

// ───────────────────────── S25: FULL-BLEED 2-PANEL SPLIT-SCREEN (MILLIONS OF SUBS | BILLIONS OF VIEWS) ─────────────────────────
// Directly fulfills the user's exact example!
const SplitSubsVsViewsShield: React.FC<{ shot: Shot; durFrames: number }> = ({ shot, durFrames }) => {
  const f = useCurrentFrame();
  const prog = f / Math.max(1, durFrames);
  // 170.21s start -> "millions of subscribers" @ +3.1s (f=93) | "billions of views" @ +4.7s (f=141)
  // "Scale did not protect them" @ +5.8s (f=174) | "High views did not protect them" @ +7.2s (f=216)
  const pLeftNum = ramp(f, 82, 16, EASE.snappy);
  const pRightNum = ramp(f, 134, 16, EASE.snappy);
  const stampLeft = ramp(f, 174, 12, EASE.overshoot);
  const stampRight = ramp(f, 210, 12, EASE.overshoot);

  return (
    <AbsoluteFill style={{ background: C.dark, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, bottom: 112, display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
        {/* LEFT HALF: MILLIONS OF SUBSCRIBERS + Real YouTube Creator Award Macro Photo */}
        <div style={{ position: 'relative', overflow: 'hidden', borderRight: '3px solid rgba(255,255,255,0.16)' }}>
          <Img
            src={staticFile(shot.asset!)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${mix(1.05, 1.18, prog).toFixed(4)})`,
              filter: `brightness(${mix(0.62, 0.32, stampLeft).toFixed(2)})`,
            }}
          />
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(10,12,18,0.45) 0%, rgba(10,12,18,0.88) 100%)' }} />
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: 54, textAlign: 'center' }}>
            <div style={{ ...typ(22, 800, { caps: true, mono: true }), color: C.gold, letterSpacing: '0.18em' }}>CHANNEL SCALE</div>
            <div style={{ ...typ(78, 900, { caps: true }), color: '#FFF', marginTop: 14, lineHeight: 1.0, opacity: mix(0.4, 1, pLeftNum) }}>
              MILLIONS OF
              <br />
              SUBSCRIBERS
            </div>
            {stampLeft > 0.01 && (
              <div
                style={{
                  marginTop: 34,
                  padding: '14px 34px',
                  borderRadius: 8,
                  background: C.ytRed,
                  color: '#FFF',
                  ...typ(30, 900, { caps: true, mono: true }),
                  transform: `scale(${mix(1.3, 1, stampLeft)}) rotate(-3deg)`,
                }}
              >
                ✕ SCALE DID NOT PROTECT
              </div>
            )}
          </div>
        </div>

        {/* RIGHT HALF: BILLIONS OF VIEWS + Real Viral YouTube Thumbnails Scrolling */}
        <div style={{ position: 'relative', overflow: 'hidden' }}>
          <div
            style={{
              position: 'absolute',
              inset: -20,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              transform: `translateY(${mix(0, -160, prog).toFixed(1)}px)`,
              filter: `brightness(${mix(0.55, 0.25, stampRight).toFixed(2)})`,
            }}
          >
            {['v5/yt_grid_3.jpg', 'v5/yt_grid_7.jpg', 'v5/yt_grid_2.jpg', 'v5/yt_grid_8.jpg'].map((im, k) => (
              <Img key={k} src={staticFile(im)} style={{ width: '100%', height: 320, objectFit: 'cover' }} />
            ))}
          </div>
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(10,12,18,0.45) 0%, rgba(10,12,18,0.88) 100%)' }} />
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: 54, textAlign: 'center' }}>
            <div style={{ ...typ(22, 800, { caps: true, mono: true }), color: C.ytRed, letterSpacing: '0.18em' }}>VIRAL TRAFFIC</div>
            <div style={{ ...typ(78, 900, { caps: true }), color: '#FFF', marginTop: 14, lineHeight: 1.0, opacity: mix(0.25, 1, pRightNum) }}>
              BILLIONS OF
              <br />
              VIEWS
            </div>
            {stampRight > 0.01 && (
              <div
                style={{
                  marginTop: 34,
                  padding: '14px 34px',
                  borderRadius: 8,
                  background: C.ytRed,
                  color: '#FFF',
                  ...typ(30, 900, { caps: true, mono: true }),
                  transform: `scale(${mix(1.3, 1, stampRight)}) rotate(3deg)`,
                }}
              >
                ✕ VIEWS DID NOT PROTECT
              </div>
            )}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ───────────────────────── S26: ZOOM-OUT REVEAL (1 VIRAL VIDEO -> FULL 9-VIDEO CHANNEL GRID) ─────────────────────────
const ViralZoomoutGrid: React.FC<{ shot: Shot; durFrames: number }> = ({ durFrames }) => {
  const f = useCurrentFrame();
  const prog = f / Math.max(1, durFrames);
  // Start zoomed tightly on center video (scale 2.35), smoothly pull camera back to reveal the whole 3x3 channel grid!
  const pull = ramp(f, 44, 96, EASE.swift);
  const sc = mix(2.35, 0.94, pull) - prog * 0.03;
  const grid9 = [
    'v5/yt_grid_1.jpg', 'v5/yt_grid_2.jpg', 'v5/yt_grid_3.jpg',
    'v5/yt_grid_4.jpg', 'v5/yt_grid_6.jpg', 'v5/yt_grid_5.jpg',
    'v5/yt_grid_7.jpg', 'v5/yt_grid_8.jpg', 'v5/yt_grid_12.jpg',
  ];

  return (
    <AbsoluteFill style={{ background: '#0E1016', overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          left: 140,
          right: 140,
          top: 90,
          bottom: 136,
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gridTemplateRows: 'repeat(3, 1fr)',
          gap: 20,
          transform: `scale(${sc.toFixed(4)})`,
          transformOrigin: '50% 50%',
        }}
      >
        {grid9.map((src, i) => {
          const isCenter = i === 4;
          return (
            <div
              key={i}
              style={{
                borderRadius: 12,
                overflow: 'hidden',
                position: 'relative',
                border: isCenter ? `4px solid ${C.gold}` : '2px solid rgba(255,255,255,0.16)',
                opacity: isCenter ? 1 : mix(0.25, 0.92, pull),
              }}
            >
              <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              {isCenter && (
                <div style={{ position: 'absolute', top: 12, left: 12, padding: '5px 12px', borderRadius: 6, background: C.gold, color: '#090B10', ...typ(16, 900, { mono: true }) }}>
                  1 VIRAL VIDEO
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Scanning whole-channel frame appearing once zoomed out */}
      {pull > 0.5 && (
        <div
          style={{
            position: 'absolute',
            left: 112,
            right: 112,
            top: 66,
            bottom: 122,
            border: `3px dashed ${C.gold}`,
            borderRadius: 18,
            opacity: ramp(f, 118, 18, EASE.out),
            pointerEvents: 'none',
          }}
        >
          <div style={{ position: 'absolute', top: -18, left: 32, padding: '6px 18px', borderRadius: 6, background: C.gold, color: '#090B10', ...typ(20, 900, { mono: true }) }}>
            WHOLE-CHANNEL AUDIT
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

// ───────────────────────── SHOT ROUTER ─────────────────────────
const RenderShot: React.FC<{ shot: Shot; durFrames: number }> = ({ shot, durFrames }) => {
  switch (shot.type) {
    case 'opener_hq_calendar':
      return <OpenerHqCalendar shot={shot} durFrames={durFrames} />;
    case 'press_channel_purge':
      return <PressChannelPurge shot={shot} durFrames={durFrames} />;
    case 'split3_purge_stats':
      return <Split3PurgeStats shot={shot} durFrames={durFrames} />;
    case 'split_not_copyright_reveal':
      return <SplitNotCopyrightReveal shot={shot} durFrames={durFrames} />;
    case 'real_photo_ticker':
      return <RealPhotoTicker shot={shot} durFrames={durFrames} />;
    case 'paper_doc_zoom':
      return <PaperDocZoom shot={shot} durFrames={durFrames} />;
    case 'yt_studio_split_2x':
      return <YtStudioSplit2x shot={shot} durFrames={durFrames} />;
    case 'live_yt_browser_pan':
      return <LiveYtBrowserPan shot={shot} durFrames={durFrames} />;
    case 'split_editor_calendar_6m':
      return <SplitEditorCalendar6m shot={shot} durFrames={durFrames} />;
    case 'split_reviewer_60s':
      return <SplitReviewer60s shot={shot} durFrames={durFrames} />;
    case 'daylight_allowed_split':
      return <DaylightAllowedSplit shot={shot} durFrames={durFrames} />;
    case 'split_5hit_vs_4safe':
      return <Split5HitVs4Safe shot={shot} durFrames={durFrames} />;
    case 'split_data_vs_panic':
      return <SplitDataVsPanic shot={shot} durFrames={durFrames} />;
    case 'yt_panic_masonry_wall':
      return <YtPanicMasonryWall shot={shot} durFrames={durFrames} />;
    case 'editorial_timeline_ribbon':
      return <EditorialTimelineRibbon shot={shot} durFrames={durFrames} />;
    case 'kapwing_study_split':
      return <KapwingStudySplit shot={shot} durFrames={durFrames} />;
    case 'shorts_4phone_split_wall':
      return <Shorts4PhoneSplitWall shot={shot} durFrames={durFrames} />;
    case 'press_plus_trailers_split':
      return <PressPlusTrailersSplit shot={shot} durFrames={durFrames} />;
    case 'split_2m_subs_1b_views':
      return <Split2mSubs1bViews shot={shot} durFrames={durFrames} />;
    case 'ceo_portrait_letter_split':
      return <CeoPortraitLetterSplit shot={shot} durFrames={durFrames} />;
    case 'crackdown_then_pause':
      return <CrackdownThenPause shot={shot} durFrames={durFrames} />;
    case 'split_subs_vs_views_shield':
      return <SplitSubsVsViewsShield shot={shot} durFrames={durFrames} />;
    case 'viral_zoomout_grid':
      return <ViralZoomoutGrid shot={shot} durFrames={durFrames} />;
    default:
      return <OpenerHqCalendar shot={shot} durFrames={durFrames} />;
  }
};

// ───────────────────────── CLEAN SINGLE-LINE WORD-BY-WORD CAPTIONS ─────────────────────────
type Phrase = { words: WordTok[]; start: number; end: number };
const PHRASES: Phrase[] = (() => {
  const out: Phrase[] = [];
  let cur: WordTok[] = [];
  let chars = 0;
  for (const tok of ALL_WORDS) {
    const gap = cur.length > 0 ? tok.s - cur[cur.length - 1].e : 0;
    const prevEnds = cur.length > 0 && /[.?!:]$/.test(cur[cur.length - 1].w);
    if (cur.length > 0 && (cur.length >= 6 || chars + tok.w.length > 36 || gap > 0.45 || prevEnds)) {
      out.push({ words: cur, start: cur[0].s, end: cur[cur.length - 1].e });
      cur = [];
      chars = 0;
    }
    cur.push(tok);
    chars += tok.w.length + 1;
  }
  if (cur.length > 0) out.push({ words: cur, start: cur[0].s, end: cur[cur.length - 1].e });
  return out;
})();

const WordByWordCaptions: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  const active = PHRASES.find((p) => t >= p.start - 0.04 && t <= p.end + 0.14);
  if (!active) return null;

  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 28, display: 'flex', justifyContent: 'center', pointerEvents: 'none', zIndex: 40 }}>
      <div
        style={{
          padding: '12px 28px',
          borderRadius: 12,
          background: 'rgba(11, 13, 18, 0.92)',
          border: '1px solid rgba(255,255,255,0.14)',
          boxShadow: '0 10px 28px rgba(0,0,0,0.45)',
          display: 'flex',
          alignItems: 'center',
          gap: 11,
          whiteSpace: 'nowrap',
        }}
      >
        {active.words.map((tok, i) => {
          if (t < tok.s - 0.02) return null;
          const isCur = t >= tok.s - 0.02 && t <= tok.e + 0.05;
          const pop = spring({ frame: Math.max(0, Math.round((t - tok.s) * fps)), fps, config: { damping: 16, stiffness: 260, mass: 0.6 } });
          return (
            <span
              key={i}
              style={{
                ...typ(38, isCur ? 900 : 750),
                color: isCur ? C.gold : '#FFFFFF',
                transform: `scale(${mix(0.88, isCur ? 1.05 : 1.0, pop).toFixed(3)})`,
                display: 'inline-block',
              }}
            >
              {tok.w}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// ───────────────────────── ROOT V5 COMPOSITION ─────────────────────────
export const Part1V5: React.FC = () => {
  const { fps } = useVideoConfig();
  const shots = specData.shots as Shot[];

  return (
    <AbsoluteFill style={{ background: C.dark }}>
      {shots.map((shot) => {
        const from = Math.round(shot.start * fps);
        const durFrames = Math.max(15, Math.round(shot.dur * fps));
        return (
          <Sequence key={shot.id} from={from} durationInFrames={durFrames}>
            <ShotWrap tr={shot.tr} durFrames={durFrames}>
              <RenderShot shot={shot} durFrames={durFrames} />
            </ShotWrap>
          </Sequence>
        );
      })}
      <WordByWordCaptions />
    </AbsoluteFill>
  );
};
