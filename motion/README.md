# motion/: animated shots for the channel

Remotion workspace for animations that go into screencast videos as inserts. The shots are adapted from [video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft) shot cards (submodule in `vendor/video-shotcraft`) and re-skinned with `src/brand/channel.ts`.

```bash
npm install                                                   # once
npx tsc -p .                                                  # type-check
scripts/render-shot.sh TerminalRun out/terminal-run.png "" --still 120
scripts/render-shot.sh TerminalRun out/terminal-run.mp4 props.json
npm run studio                                                # live preview in the browser
```

| Composition | Source card | Props |
|---|---|---|
| `TerminalRun` (8.2 s) | `camera/terminal-3d` | `windows` (3 × step/name/path/cmd/lines), `progress` {total, label}, `ready` |
| `MarkerTitle` (2.5 s) | `typography/marker-underline-title` | `before`, `keyword`, `after`, `line2`, `eyebrow`, `markerWidth` |

How to add a shot and the rules for it: `../screencast-studio/skills/finish-screencast/references/animations.md`.
