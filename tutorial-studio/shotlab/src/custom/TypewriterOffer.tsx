// Adapted from video-shotcraft typography/typewriter-moves (TypewriterErrorRetype) for first-10-clients-cold-email:
// types "Offer: IT services", deletes "IT services", retypes "free backup check", marker under the new offer.
import React from 'react';
import { useCurrentFrame } from 'remotion';
import { G } from '../demos/_fixtures/Fixtures';
import { Backdrop, EASE, FONT, ramp } from '../demos/_fixtures/Polish';

export const TYPEWRITER_OFFER_DURATION = 165;

const TEXT1 = 'Offer: IT services'; // 16 chars
const KEEP = 7; // "just " 保留
const DEL = TEXT1.length - KEEP; // 11 chars 待删
const TEXT2 = 'free backup check'; // 19 chars

const T1 = 2; // 第一遍打字起点，2f/字符
const PAUSE_START = T1 + (TEXT1.length - 1) * 2; // f32 打完
const DS = PAUSE_START + 16; // f48 开删，1.5f/字符
const RS = 72; // 重打起点，1.5f/字符（删完 f64.5 后小顿 3.5f）
const TYPE2_END = RS + (TEXT2.length - 1) * 1.5; // f95 打完
const CURSOR_OFF = 117; // 两个 10f 闪烁周期后熄灭（最后一次视觉变化 f110）

const SIZE = 100; // 字号
const CHAR_W = 60; // 等宽字体 100px 的字符宽（0.6em）
const LEFT = (1920 - 24 * CHAR_W) / 2; // 最终句 24 字符整体居中，打字过程左缘锚定不横移
const HL_START = 97; // 马克笔底色起：打完即铺，和完稿两闪同时，f110 前铺完
const HL_DUR = 14;
const HL_FROM = 7; // "cinematic crew" 起始字符序号（最终句 "just your cinematic crew" 第 10 字符起）
const HL_LEN = 17;

const cursorOn = (f: number): boolean => {
  if (f >= CURSOR_OFF) return false;
  if (f >= TYPE2_END) {
    // f95 起：on[95,100) off[100,105) on[105,110) off[110,115)
    return Math.floor((f - TYPE2_END) / 5) % 2 === 0;
  }
  if (f >= DS) return true; // 删除 + 重打：常亮（果断）
  if (f >= PAUSE_START) {
    // 犹豫段 f32–48：on[32,36) off[36,40) on[40,44) off[44,48)
    return Math.floor((f - PAUSE_START) / 4) % 2 === 0;
  }
  return true; // 第一遍打字：常亮
};

export const TypewriterOffer: React.FC = () => {
  const f = useCurrentFrame();

  // 第一遍已打出字符数
  const n1 = f < T1 ? 0 : Math.min(TEXT1.length, Math.floor((f - T1) / 2) + 1);
  // 已删除字符数（从尾部删）
  const removed = f < DS ? 0 : Math.min(DEL, Math.floor((f - DS) / 1.5) + 1);
  // 第二遍已打出字符数
  const n2 = f < RS ? 0 : Math.min(TEXT2.length, Math.floor((f - RS) / 1.5) + 1);

  const shown =
    TEXT1.slice(0, Math.max(KEEP, n1 - removed)).slice(0, n1) +
    TEXT2.slice(0, n2);

  const chars = shown.split('');

  const hl = ramp(f, HL_START, HL_DUR, EASE.snappy);

  return (
    <div style={{ width: 1920, height: 1080, position: 'relative', overflow: 'hidden' }}>
      <Backdrop tone="light" light={{ x: 0.42, y: 0.3 }} accent="#FFD84A" />
      {/* 马克笔底色：只铺在宣言词下半身，左→右 */}
      {hl > 0 && (
        <div style={{
          position: 'absolute', left: LEFT + HL_FROM * CHAR_W - 10, top: 540 + SIZE * 0.06,
          width: (HL_LEN * CHAR_W + 20) * hl, height: SIZE * 0.36, borderRadius: 6,
          background: 'linear-gradient(90deg, rgba(255,216,74,0.85) 0%, rgba(255,216,74,0.75) 100%)',
        }} />
      )}
      {/* 眉题：与打字行左缘对齐，开场 10f 淡入，交代"这是一句产品介绍"——video-shotcraft 标志 + 小写品牌名 */}
      <div style={{
        position: 'absolute', left: LEFT + 6, top: 540 - SIZE * 0.55 - 70,
        display: 'flex', alignItems: 'center', gap: 12,
        fontFamily: FONT.sans, fontSize: 34, fontWeight: 500, letterSpacing: '0.01em', color: G.ink3,
        opacity: ramp(f, 0, 10, EASE.out),
      }}>
        <span>Sam&apos;s offer, <span style={{ fontWeight: 700, color: G.ink1 }}>in one sentence</span></span>
      </div>
      {/* 左缘锚定：打字过程不横移（真打字机感）；行垂直居中于 540 */}
      <div
        style={{
          position: 'absolute',
          left: LEFT,
          top: 540 - (SIZE * 1.1) / 2,
          display: 'flex',
          alignItems: 'center',
          height: SIZE * 1.1,
        }}
      >
        {chars.map((c, i) => (
          <span
            key={i}
            style={{
              display: 'inline-block',
              width: CHAR_W,
              textAlign: 'center',
              fontFamily: FONT.mono,
              fontSize: SIZE,
              fontWeight: 600,
              color: G.ink1,
              lineHeight: 1.1,
            }}
          >
            {c === ' ' ? '\u00a0' : c}
          </span>
        ))}
        {/* 光标：强调色竖条，条件挂载而非 opacity 0 */}
        {cursorOn(f) && (
          <span
            style={{
              display: 'inline-block',
              width: 6,
              height: SIZE * 0.98,
              marginLeft: 4,
              borderRadius: 3,
              background: '#1F6FEB',
              boxShadow: '0 0 12px rgba(31,111,235,0.35)',
            }}
          />
        )}
      </div>
    </div>
  );
};
