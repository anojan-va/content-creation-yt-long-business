// one composition; its size, fps and length come from the reel spec passed with --props (see tools/compose.mjs)
import { Composition } from 'remotion';
import { WhatIfReel } from './WhatIfReel.jsx';

export const Root = () => (
  <Composition
    id="WhatIfReel"
    component={WhatIfReel}
    width={1080} height={1920} fps={30} durationInFrames={300}
    defaultProps={{ width: 1080, height: 1920, fps: 30, duration: 10, videoFile: null, audioFile: null, hook: null, cta: null, captions: [], progress: true, theme: { hot: '#ffd23f', red: '#ff3b3b', cyan: '#3fe0ff', ink: '#0a0b10', white: '#ffffff' }, highlight: [] }}
    calculateMetadata={({ props }) => ({ width: props.width, height: props.height, fps: props.fps, durationInFrames: Math.ceil(props.duration * props.fps) })}
  />
);
