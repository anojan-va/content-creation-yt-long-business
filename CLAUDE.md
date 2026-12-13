# Content repo: faceless long-form business YouTube

Strategy and formats are in `docs/faceless-channel-plan.md`. The core rule: every video is built on a real asset (a real build, real data, a real campaign) shown on a real screen, with the creator's own voice. No stock footage, no AI images, no invented numbers.

## Which tool for what
| Need | Use |
|---|---|
| Finish a screen recording: cuts, zooms, blurs, callouts, captions, Shorts | `/finish-screencast` (`screencast-studio/`) |
| **Any animation** (hook, title/end card, chapter transition, data reveal, how-it-works diagram, recap) | **video-shotcraft shot cards**, adapted and rendered in `motion/`, then inserted with `/finish-screencast` `inserts`. Follow `screencast-studio/skills/finish-screencast/references/animations.md`. |
| Stick-figure story scenes (cold-open analogies) | `aitrends-2d-studio` plugin |
| Cartoon / what-if Reels | `aitrends-2d-studio` / `whatif-3d-studio` plugins |

Use video-shotcraft whenever an animation is needed, without waiting to be asked. Pick the card that explains the moment best, re-skin it with `motion/src/brand/channel.ts`, and show only real content and numbers in it.

## Setup
- `git submodule update --init vendor/video-shotcraft` if `vendor/video-shotcraft` is empty. `.claude/skills/video-shotcraft` links to it.
- `cd motion && npm install` before the first Remotion render. `motion/scripts/render-shot.sh` finds a headless Chromium automatically.
- Screencast finisher: `python screencast-studio/skills/finish-screencast/kit/tools/doctor.py`.

## Don't commit
Rendered videos, `projects/`, `motion/out/`, `node_modules/`, and scraped personal data (e.g. lead CSVs with emails).
