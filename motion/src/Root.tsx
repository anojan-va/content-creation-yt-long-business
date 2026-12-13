// Register every channel shot here. One <Composition> per shot; defaultProps = the shot's defaults,
// override per video with --props=<json>. 30 fps, 1920x1080 (vertical variants: add a 1080x1920 composition).
import React from 'react';
import { Composition } from 'remotion';
import { TerminalRun, TERMINAL_RUN_DURATION, terminalRunDefaults } from './shots/terminal-run/TerminalRun';
import { MarkerTitle, MARKER_TITLE_DURATION, markerTitleDefaults } from './shots/marker-title/MarkerTitle';

export const Root: React.FC = () => (
  <>
    <Composition id="TerminalRun" component={TerminalRun} durationInFrames={TERMINAL_RUN_DURATION}
      fps={30} width={1920} height={1080} defaultProps={terminalRunDefaults} />
    <Composition id="MarkerTitle" component={MarkerTitle} durationInFrames={MARKER_TITLE_DURATION}
      fps={30} width={1920} height={1080} defaultProps={markerTitleDefaults} />
  </>
);
