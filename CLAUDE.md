# Content repo: faceless long-form business YouTube

Strategy and formats are in `docs/faceless-channel-plan.md`. The core rule: every video is built on a real asset (a real build, real data, a real campaign) shown on a real screen, with the creator's own voice. No stock footage, no AI images, no invented numbers.

This repo also carries the full production system of the sister channel (`anojan-va/content-creation-yt-long-money-making`): `tutorial-studio/`, the `.agents/` multi-agent pipeline, and the studio kits. `AGENTS.md` indexes all of it. The niche and the rule above are this channel's; where the copied docs allow AI images or AI faces, this channel doesn't.

## Which tool for what
| Need | Use |
|---|---|
| Finish the creator's own screen + voice recording: cuts, zooms, blurs, callouts, captions, Shorts | `/finish-screencast` (`screencast-studio/`) |
| Write, rewrite or review a script (storytelling: but/therefore, true micro-stories, last line first) + Chatterbox voice lines | `write-script` skill (`.claude/skills/write-script/`, method in `tutorial-studio/references/storytelling-playbook.md`) |
| Scripted long-form tutorial / documentary end to end (research → script → voice → captures → motion scenes → render → thumbnail → SEO) | `make-tutorial` skill (`.claude/skills/make-tutorial/`, tools in `tutorial-studio/`) |
| Full multi-agent episode (director plan, captures, QA gates, parts) | `AGENTS.md` + `.agents/skills/yt-channel-producer` |
| **Any animation** (hook, title/end card, chapter transition, data reveal, how-it-works diagram, recap) | **video-shotcraft shot cards**: in `motion/` (channel style; insert with `/finish-screencast` `inserts`, see `screencast-studio/skills/finish-screencast/references/animations.md`) or via `tutorial-studio/tools/shot_render.mjs` inside a `make-tutorial` edit |
| Motion scenes synced to narration (kinetic text, stats, lists, browser zooms, bars, timelines) | `tutorial-studio/tools/motion.py` layouts (HyperFrames + GSAP) via `compose.py` |
| Stick-figure story scenes (cold-open analogies) | `aitrends-2d-studio` plugin |
| Cartoon / what-if Reels | `aitrends-2d-studio` / `whatif-3d-studio` plugins |

Use video-shotcraft whenever an animation is needed, without waiting to be asked. Pick the card that explains the moment best, re-skin it with `motion/src/brand/channel.ts`, and show only real content and numbers in it.

## Setup
- `./setup.sh` once per container: video-shotcraft submodule, espeak-ng/ffmpeg/tesseract, Python packages, npm for `aitrends-2d-studio`, `whatif-3d-studio`, `tutorial-studio`, `tutorial-studio/shotlab` and `motion`.
- Then `export CHROME_PATH=/opt/pw-browsers/chromium` before any Playwright or render command. The studio doctors report "Chromium for Playwright: MISSING"; that is expected, since the kits' `render.mjs` use CHROME_PATH.
- Optional, for "GitHub repos" showcase clips: `tutorial-studio/showcase/install_engines.sh`.
- Checks: `python screencast-studio/skills/finish-screencast/kit/tools/doctor.py`, `python aitrends-2d-studio/tools/doctor.py`, `python whatif-3d-studio/tools/doctor.py`.
- Technical notes (GSAP `immediateRender:false`, Remotion `--concurrency=1` under software GL, `faster-whisper` needs `av<16`): see `AGENTS.md`.

## Don't commit
Rendered videos and media (see `.gitignore`), root `projects/` (screencast projects), `motion/out/`, `node_modules/`, and scraped personal data (e.g. lead CSVs with emails). Do commit `tutorial-studio/projects/<slug>/` specs: script.md, edit.json, director plans, capture lists, thumb.json, description.md.
