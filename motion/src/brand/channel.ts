// Channel design tokens. Keep in step with screencast-studio's "midnight" theme
// (kit/sc/overlays.py THEMES) so animated inserts and the screencast overlays look like one video.
import { LOOKS } from '../fixtures/Look';

export const CHANNEL = {
  name: 'Operator Screen',            // channel / series name used on cards (change to yours)
  accent: '#4F8CFF',                   // callouts, chapter numbers
  accent2: '#22D3A6',                  // success, prompts, counters
  warn: '#FF4D5E',
  bg: ['#0A0F1E', '#16233F'] as const,
  ink: '#FFFFFF',
  muted: '#A9B4CC',
  font: 'Inter, "SF Pro Display", "Helvetica Neue", Arial, sans-serif',
  mono: '"JetBrains Mono", "SF Mono", "DejaVu Sans Mono", Menlo, monospace',
};

// A shotcraft "Look" re-skinned with the channel tokens (shot cards keep their motion, not their colours)
export const CHANNEL_LOOK = {
  ...LOOKS.midnight,
  name: 'midnight' as const, // keeps the Look type; colours below are the channel's
  bg: ['#0d1426', '#0A0F1E', '#05070e'] as [string, string, string],
  accent: CHANNEL.accent2,
  accent2: CHANNEL.accent,
  ink: '#f2f5ff',
  ink2: CHANNEL.muted,
};
