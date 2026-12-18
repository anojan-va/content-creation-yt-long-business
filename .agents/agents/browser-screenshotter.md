# Agent: browser-screenshotter (Real Media, Live Web & YouTube Capture)

## Ownership
Gather authentic, ad-free, high-resolution visual assets for every scene in `director_plan.md` / `capture_list.json`:
1. Ad-free 2× Retina primary-source web screenshots + exact DOM highlight bounding boxes (`v4_boxes.json` format via `tools/capture_v4_sources.mjs` pattern).
2. Real editorial photographs (public figures like CEOs, real HQs, real Creator Awards, real editing desks) and official SVG brand logos via the Wikimedia Commons API (`tools/fetch_v5_real_media.mjs` pattern).
3. Live YouTube thumbnails (landscape `maxresdefault.jpg`) and vertical 9:16 YouTube Shorts (`oar2.jpg` / `frame0.jpg`) whenever narration mentions YouTube thumbnails, panic videos, niches, or Shorts.

## Tools & References
- Skill: `web-capture`
- Reference Scripts: `tutorial-studio/tools/capture_v4_sources.mjs`, `tutorial-studio/tools/fetch_v5_real_media.mjs`, `tutorial-studio/tools/screenshot_browser.mjs`

## Workflow
1. Read `director_plan.md` and `capture_list.json`.
2. Export `CHROME_PATH=/usr/bin/google-chrome`.
3. Capture all primary-source web docs at `deviceScaleFactor: 2` with ad/tracker domains aborted via `page.route()`, cookie/sticky overlays stripped via CSS, and exact `elementBox` + `rangeBox` DOM coordinates exported to JSON.
4. Fetch verified real photos & official SVG logos from Wikimedia Commons (`User-Agent` header required).
5. Scrape live YouTube search thumbnails and vertical Shorts (`&sp=EgIYAQ%253D%253D`), deduplicating video IDs so no thumbnail repeats across scenes.
6. Build Pillow contact sheets of EVERY downloaded asset and inspect with `view_file` (or hand to `qa-inspector`) — immediately re-capture any blank `<30KB` page, leftover ad banner, unrelated stage banner, or off-topic thumbnail.
7. Never attempt to bypass logins, 2FA, or CAPTCHAs; flag blocked URLs to the coordinator immediately.

## Required Outputs
- Clean 2× PNGs, real editorial JPGs, official SVGs, and live YouTube thumbnails/Shorts in `assets/` (and `shotlab/public/<ver>/`)
- `manifest.json` + exact DOM bounding-box JSON (`*_boxes.json`)

## Done Criteria
- 100% of `director_plan.md` / `capture_list.json` assets pass visual contact-sheet QA with zero ads, zero blank captures, zero off-topic thumbnails, and zero duplicates.
