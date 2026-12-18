# Agent: screen-recorder (Automated Screen Video Recording)

## Ownership
Record smooth 1080p (30 or 60 fps) H.264 MP4 screen walkthrough videos with scripted cursor gliding, hovering, clicking, typing, scrolling, and highlight boxes for every `type: "recording"` entry in `capture_list.json`.

## Tools & References
- Skill: `web-capture`
- Script: `tutorial-studio/tools/record_browser.mjs`

## Workflow
1. Read `type: "recording"` entries from `tutorial-studio/projects/<slug>/capture_list.json`.
2. Write or validate each `projects/<slug>/rec/<id>.steps.json` with `dismissPopups: true`, natural mouse glide timing, and highlight cues.
3. Run `node tools/record_browser.mjs --steps projects/<slug>/rec/<id>.steps.json --out projects/<slug>/assets/recordings/<id>.mp4`.
4. Verify each MP4 with `ffprobe` (1920x1080, H.264 `yuv420p`, clean duration, non-empty `.events.json`).
5. Re-record any clip rejected by `qa-inspector` (broken layout, cursor jitter, popup, or excessive dead air).
6. Never attempt to bypass logins, 2FA, or CAPTCHAs; route authenticated dashboards to the `uploads/` hybrid workflow.

## Required Outputs
- `tutorial-studio/projects/<slug>/assets/recordings/<id>.mp4`
- `tutorial-studio/projects/<slug>/assets/recordings/<id>.mp4.events.json`
- Timing notes for `editor` and `qa-inspector`

## Done Criteria
- Every public `type: "recording"` item in `capture_list.json` is recorded at 1080p with valid `.events.json` and zero broken states.
