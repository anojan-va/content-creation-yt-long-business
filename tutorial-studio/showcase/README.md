# Showcase engines: "GitHub repos that make Claude insane at motion graphics"

The format (e.g. RandomAI's *7 GitHub Repos That Make Claude INSANE at Motion Graphics*): white-paper thumbnail with a
`/motion-graphics` marker title and glossy 3D app icons; in the video, one chapter per repo with a 10–40 s **showcase clip
the repo actually rendered**, then the install prompt and the repo URL. This folder makes those clips here in the container.

Install once per container: `./install_engines.sh` (clones are pinned and land in `showcase/ext/`, git-ignored).
All browser engines run on SwiftShader (software WebGL): fine, but slow for 3D. No GPU, so plan render time.

| # | Repo (licence) | What we render | Command | Time here |
|---|---|---|---|---|
| 1 | lemomo-ai/lemo-opuscar (code MIT; docs/style prompts CC BY-NC; films are yours) | tilt-shift miniature city film, 38 s | `cd ext/lemo-opuscar && PLAYWRIGHT_CHROME=/opt/pw-browsers/chromium node core/render/video.mjs styles/tilt-shift/demo --fps 24 --workers 3 --q noev --out <out.mp4>` (run `sh styles/tilt-shift/demo/tools/fonts.sh` once) | ~65 min (13 s/frame at 1080p) |
| 2 | Manim (MIT) | Fourier epicycles drawing a heart, 12 s | `ext/manim-venv/bin/manim -qh --fps 30 manim/epicycles.py Epicycles` (Text only: no LaTeX) | ~2 min |
| 3 | patch-gg/pixelfx (MIT) | pixel-art spell/sword moves → 16:9 montage | `cd ext/pixelfx && node tools/act.mjs moves/<meteor-call\|sword-combo\|lightning-call\|fireball-throw> --mp4`, then `./pixelfx_montage.sh` | ~1 min/move |
| 4 | librosa (ISC) | beat-synced sizzle reel of all clips | `python3 beat_cut.py out.mp4 a.mp4 b.mp4@6 ... --len 30` (synth beat if no `--music`) | ~2 min |
| 5 | video-shotcraft (Apache-2.0, vendored skill) | Terminal3D card with our commands | `node ../tools/shot_render.mjs --demo custom/Terminal3D.tsx --export Terminal3D --frames 246 --out x.mp4` | ~4 min |
| 6 | ahujasid/mcp-for-blender (MIT) | needs Blender + a desktop MCP client: show its README/demo GIF or a screen recording from the user's machine | n/a in the container | n/a |
| 7 | pmndrs/react-three-rapier (MIT) | Rapier domino spiral → giant dominoes → crate wall (three.js + `@dimforge/rapier3d-compat`, the same engine) | `cd physics && npm run render` | ~2 min |

Notes
- Physics scene is deterministic: `window.step()` = one 30 fps frame (6 × 1/120 s steps). Debug with `node probe.mjs` (fallen count per
  second) and `node still.mjs <frame> out.jpg` (top-down camera). Bodies that must wait (the wall) start asleep.
- Remotion (shot_render) must run at `--concurrency 1` here: parallel tabs in software GL capture random frames as a tiled mosaic.
- pixelfx clips have odd sizes (e.g. 784x504, 906x834): scale with `flags=neighbor` over a blurred copy, never bilinear.
- Use the clips as `media` visuals in edit.json (motion.py L_media / L_fan / L_wall frame them in device mockups).
