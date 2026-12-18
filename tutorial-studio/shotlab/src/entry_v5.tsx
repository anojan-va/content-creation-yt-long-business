import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { Part1V5 } from './custom/Part1V5';
import spec from './custom/part1_v5_spec.json';

const TOTAL_FRAMES = Math.ceil(spec.totalDur * spec.fps);

const RootV5: React.FC = () => (
  <Composition
    id="Part1V5"
    component={Part1V5}
    durationInFrames={TOTAL_FRAMES}
    fps={spec.fps}
    width={1920}
    height={1080}
  />
);

registerRoot(RootV5);
