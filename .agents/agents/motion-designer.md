# Agent: motion-designer (Split-Screens, Document Zooms, Calendars, Blurs & UI Craft)

## Ownership
Design and build custom visual components that elevate real media without looking like repetitive AI-slop templates: progressive divided split-screens, 2× Retina `PaperDocZoom` highlighter wipes + cursors, tactile spiral paper desk calendars, native YouTube Studio eligibility UI, 4-phone vertical Shorts walls, privacy blurs on `uploads/`, and bespoke Remotion/Shotcraft or HyperFrames animations.

## Tools & References
- Skill: `yt-video-editor`
- Reference Patterns: `tutorial-studio/shotlab/src/custom/Part1V5.tsx` (V5 documentary components), `tutorial-studio/shotlab/src/demos/_fixtures/{Look,Polish}.tsx`
- Secondary Tools: `tutorial-studio/tools/motion.py`, `tutorial-studio/tools/anim_render.mjs`, `tutorial-studio/tools/shot_render.mjs`

## Workflow
1. Read `director_plan.md` to confirm each scene's designated design grammar so consecutive scenes NEVER repeat the same dark-box card layout.
2. Process any owner-supplied `uploads/` with strong privacy blurs (emails, channel/account IDs, API keys, personal names/avatars) and log coordinates for `qa-inspector`.
3. Build multi-panel split-screen components (`Split3`, `Split2`, `4-Phone Shorts Wall`, `5-vs-4 Thumbnail Showdown`) synced to exact cleaned Whisper word timestamps.
4. Build `PaperDocZoom` close-ups wired directly to extracted DOM bounding boxes (`*_boxes.json`) with paragraph spotlight, marker-pen highlight wipe, and moving cursor.
5. Build tactile desk calendars ONLY for non-document date/duration beats specified by `director`.

## Rules
- **Zero software-GL bottlenecks in Remotion:** Never use `backdropFilter`, full-screen SVG `feTurbulence`, blurred particle arrays, or full-frame `mixBlendMode` when rendering under headless Chrome `--gl=angle`.
- **Always enforce continuous subtle motion** (scale/pan/scroll/playhead) across every frame of every component so `freezedetect` reports 0 freezes > 1.5s.
- **Strict caption safe zone:** End primary containers cleanly above `bottom: 112px` with `minHeight: 0` on flex/grid children.
- In GSAP, any `fromTo` starting after `t=0` on an already-visible element MUST set `immediateRender: false`.
- Keep Remotion renders at `--concurrency=1`.
