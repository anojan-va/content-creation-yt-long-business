# Animated shots with video-shotcraft

Use this whenever a video needs an animation the screencast overlays can't do: a cold-open hook, a title or end card, a chapter transition, a data reveal, a "how it works" diagram, a recap. The animation is rendered as an MP4 in the `motion/` Remotion workspace and dropped into the screencast with `edit.json` → `inserts`.

- **Library:** `vendor/video-shotcraft` (git submodule, Apache-2.0), also loaded as the project skill `video-shotcraft`. It holds 145 shot recipe cards in `references/shots/<group>/<card>.md`, each with a tuned Remotion demo in `demos/`. You can browse them visually at https://vincentwei1021.github.io/video-shotcraft/library.html.
- **Workspace:** `motion/` (Remotion 4.0.484). Shots go in `motion/src/shots/<name>/`, channel colours in `motion/src/brand/channel.ts`, copied fixtures in `motion/src/fixtures/`.
- **If `vendor/video-shotcraft` is empty,** run `git submodule update --init vendor/video-shotcraft` first. On first use, run `cd motion && npm install`.

## Rules (anti-slop, and the library's own quality bar)
1. **The real screen stays the main event.** Animations frame it: hook, titles, transitions, recaps of what was really shown. Never use an animated fake UI in place of a real build, and never animate numbers that aren't real (they come from the recording or the user).
2. **Read the card in full, then the exact demo source it names under "参考实现" (reference implementation).** Copy that TSX and adapt it. Don't rewrite a shot from its name. Values marked in the card's "已知坑" (known pitfalls) section keep their tuned value: timing, easing, hold frames.
3. **Re-skin, don't re-design.** Keep the card's motion, timing and camera. Replace colours, fonts and brand with `CHANNEL` / `CHANNEL_LOOK` from `motion/src/brand/channel.ts`, which matches the screencast's midnight theme. Remove shotcraft logos and copy (`fixtures/Brand.tsx`).
4. **Expose the content as props** with defaults (see `TerminalRun`, `MarkerTitle`), so one shot can be reused across videos with `--props=props.json`.
5. **Each motion trick plays the lead once per video. Let it breathe:** hold at least 1 s after a title lands, and give the opening move its full time. Text must stay readable at phone size (≥ 32 px at 1080p).
6. **Keep renders deterministic:** no `Math.random()` / `Date.now()`. Use seeded helpers.
7. **Check before inserting:** render 3–4 stills (`--still <frame>`) and look at them, then render the MP4 and check a contact strip.

## Workflow
```bash
# 1. pick a card (table below, or ask the user to pick from the online gallery), read it + its demo
cat vendor/video-shotcraft/references/shots/<group>/<card>.md
# 2. copy the demo into motion/src/shots/<name>/, fix imports to ../../fixtures/*, re-skin, expose props,
#    register it in motion/src/Root.tsx, type-check
cd motion && npx tsc -p .
# 3. stills, then the MP4 (props optional)
scripts/render-shot.sh <CompId> out/<name>.png props.json --still 60
scripts/render-shot.sh <CompId> out/<name>.mp4 props.json
# 4. copy into the screencast project and insert it
cp out/<name>.mp4 ../projects/<slug>/assets/
#    edit.json: "inserts": [{"at": 0, "file": "assets/<name>.mp4", "audio": false}]   (at = source seconds; 999 = end)
```
Shots are 1920×1080 at 30 fps. For Shorts, add a 1080×1920 composition of the same component and lay it out for vertical.

## Ready in `motion/` (reuse first)
| Composition | From card | Use |
|---|---|---|
| `TerminalRun` | `camera/terminal-3d` | Cold open or recap for any CLI / Claude Code build: 3 windows (command → real output), ends on `● READY <file>`. Keep commands ≤ 16 characters. |
| `MarkerTitle` | `typography/marker-underline-title` | Title and end cards. A marker stroke underlines the one key word (`$0`, `free`, `2027`). |

## Card picks for this channel's formats
| Need | Cards (group/card) |
|---|---|
| Cold-open hook | `camera/terminal-3d`, `opening/spotlight-hero-card` (spotlight on a real result), `camera/crash-zoom-punch` (punch into a number), `opening/text-as-mask`, `typography/flying-words` (keyword tunnel behind a title) |
| Title / chapter card | `typography/marker-underline-title`, `typography/blur-slide`, `typography/paper-title-card`, `typography/title-demote-to-label` (title shrinks into the section label), `typography/lead-word-zoom-assemble` |
| How it works (sources → result) | `ui-entrance/bezier-source-converge-merge` (OSM + websites → CSV), `ui-entrance/integration-hub-map` (tool stack), `ui-entrance/list-reveal`, `ui-entrance/list-stack-press` |
| Real data and results | `ui-entrance/value-stagger-gradient` (bar chart of real numbers), `data/chart-live-moves`, `data/gauge-readout-moves` (deliverability score), `data/timeline-travel` (warm-up schedule), `data/scroll-brake-moves` (scroll a long lead list, brake on one row) |
| Before/after, teardowns | `data/before-after-slider-scrub` (email before/after the rewrite), `typography/typewriter-moves` (error-retype: weak line → better line) |
| Focus on a real screenshot | `effects/scanline-annotate-focus`, `camera/cursor-flyover`, `effects/spotlight-sweep-moves`, `ui-entrance/draw-svg-trace`, `effects/fui-hud-moves` |
| Tools compared | `ui-entrance/deck-deal-flyin`, `ui-entrance/carousel-3d`, `rhythm/quad-split-parallel-scenes` |
| Chapter transition (sparingly) | `transition/shot-transitions` (whip-pan), `transition/bottom-push-stack-wipe`, `transition/circle-match-iris` |
| Outro / recap | `outro/neon-triple-marquee` (3-word recap), `outro/ui-to-brand-morph`, `outro/logo-shrink-wordmark-lockup` (needs a channel logo) |

The full library also covers full product-promo films (the Ink Press template), beat-synced edits, a Freesound SFX sourcing tool, a CapCut (JianYing) export and social publishing. Those follow the `video-shotcraft` skill's own SKILL.md and only apply when the user asks for them.

## Licences
- video-shotcraft: Apache-2.0. Adapted files keep a header naming the source card. `motion/NOTICE` carries the attribution. Crediting the author (@VincentWei93) in a video description is optional. Mention it once when delivering a video that uses these shots.
- Remotion: free for individuals and companies of up to 3 people. Larger companies need a Remotion company licence.
