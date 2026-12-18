---
name: web-capture
description: >-
  Use this skill when capturing clean ad-free 2x retina primary-source web
  screenshots with exact DOM highlight boxes, fetching real editorial photos and
  official SVG brand logos via Wikimedia Commons, scraping live YouTube
  thumbnails and vertical 9:16 Shorts cards, recording scripted 1080p MP4 screen
  walkthroughs, or handling private dashboards via uploads/.
---

# Real Media, Web Screenshot & Screen Video Capture

Produces authentic, ad-free, high-resolution visual proof for documentary YouTube videos inside `tutorial-studio/`. **Always prefer real photography, official logos, real primary-source web pages, and real YouTube thumbnails/Shorts over generic AI imagery.**

## Environment Setup

Before running Playwright or Chrome capture scripts:
```bash
export CHROME_PATH="${CHROME_PATH:-$(command -v google-chrome || echo /opt/pw-browsers/chromium)}"
```
Playwright lookup note: resolve `playwright` with fallback paths (`tutorial-studio/node_modules/playwright`, `aitrends-2d-studio/node_modules/playwright`, `whatif-3d-studio/node_modules/playwright`) so scripts work from any CWD.

## 1. Ad-Free 2× Retina Primary-Source Web Capture + Exact DOM Highlight Boxes

Reference implementation: `tutorial-studio/tools/capture_v4_sources.mjs`

Whenever narration quotes an official policy page, research study, blog post, or news article:
1. Launch Playwright Chromium at **`deviceScaleFactor: 2`** (`viewport: 1440×1000` or `1440×1100`) so zoomed-in document text stays razor sharp at 1080p.
2. **Block ad/tracker networks** via `page.route()` (`doubleclick.net`, `googlesyndication`, `adservice`, `criteo`, `taboola`, `outbrain`, `amazon-adsystem`, `pubmatic`, `adnxs`, etc.) so news outlets like CNET/Mashable never render leaderboard ad banners.
3. **Strip clutter via injected CSS + JS:** Hide sticky headers, sidebars, cookie banners, newsletter modals, `iframe`s, and `position: fixed/sticky` overlays.
4. **Scroll to the exact quoted phrase and measure DOM boxes:**
   - Use `scrollIntoView({ behavior: 'instant', block: 'center' })` on the tightest element matching the quoted phrase.
   - Use `document.createTreeWalker(..., NodeFilter.SHOW_TEXT)` + `document.createRange()` to extract exact CSS-pixel coordinates for both `elementBox` (the paragraph spotlight) and `rangeBox` (the exact quoted phrase for the animated marker-pen highlight wipe & cursor).
   - Export coordinates to JSON (`v4_boxes.json` schema: `{ id, url, file, viewport, dpr: 2, box: { matchedPhrase, elementBox, rangeBox } }`).

For simple batch captures without DOM range extraction, `tutorial-studio/tools/screenshot_browser.mjs` also supports `--capture-list` and single-shot `--url` modes.

## 2. Real Editorial Photography & Official Brand Logos (Wikimedia Commons API)

Reference implementation: `tutorial-studio/tools/fetch_v5_real_media.mjs`

Never generate AI fakes of real people (e.g., YouTube CEO Neal Mohan), real headquarters, real Creator Awards, or platform logos. Fetch clean verified real images directly from the Wikimedia Commons API:
```js
const apiUrl = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(
  wikiTitle
)}&prop=imageinfo&iiprop=url|mime|size&${thumbWidth ? `iiurlwidth=${thumbWidth}&` : ''}format=json`;
```
- Always send a descriptive `User-Agent` header (e.g., `DocumentaryStudio/1.0`) so Wikimedia serves files reliably.
- Pull **SVG logos** at native vector resolution (`thumbWidth = null`), e.g. `File:YouTube 2024 (white text).svg`, `File:YouTube full-color icon (2017).svg`, `File:Youtube shorts icon.svg`.
- Pull **editorial photos** at `1400–1920px` width (public-domain/CC portraits of executives, real HQ buildings, real Gold/Silver Play Buttons, real video editing desks & NLE screenshots).

## 3. Live YouTube Thumbnail & Vertical 9:16 Shorts Scraping

Reference implementation: `tutorial-studio/tools/fetch_v5_real_media.mjs`

Whenever narration references **dramatic YouTube thumbnails, creator panic, failing/passing channel formats, fake AI trailers, or AI slop Shorts**:
1. Open live YouTube search via Playwright (`https://www.youtube.com/results?search_query=<query>` — add `&sp=EgIYAQ%253D%253D` to filter for Shorts) and scroll twice to hydrate cards.
2. Extract unique 11-character video IDs from `a[href*="/shorts/"]` (for vertical Shorts) and `ytd-video-renderer a#video-title` (for landscape 16:9 thumbnails).
3. Download crisp original thumbnails directly from `i.ytimg.com`:
   - **Landscape 16:9 thumbnails:** try `maxresdefault.jpg` → `sddefault.jpg` → `hqdefault.jpg`.
   - **Vertical 9:16 YouTube Shorts (for 3–4 phone split-screen walls):** try `oar2.jpg` → `oardefault.jpg` → `frame0.jpg` (delivers crisp true `1080×1920` / `720×1280` portrait frames!).
4. Save a structured manifest (`v5_media_manifest.json`) mapping every asset to its title, query, and category — and **never reuse the same video ID across two categories**.

## 4. Automated Screen Video Recording (`screen-recorder`)

Tool: `tutorial-studio/tools/record_browser.mjs`
```bash
cd tutorial-studio
node tools/record_browser.mjs \
  --steps projects/<slug>/rec/<id>.steps.json \
  --out projects/<slug>/assets/recordings/<id>.mp4
```
- Outputs 1080p H.264 MP4 + `.events.json` for click/type/highlight timestamps.
- **Playwright `ffmpeg-1011` fallback note:** If Playwright's bundled `ffmpeg` binary is absent on a VM (`PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1`), prefer animating crisp 2× Retina screenshots in Remotion (`PaperDocZoom` / `LiveYtBrowserPan`) for smoother camera easing, sharper zoomed text, exact DOM marker wipes, and zero dropped frames.

## 5. Private / Logged-In Dashboards (Hybrid Workflow)

Never attempt to bypass logins, 2FA, paywalls, or CAPTCHAs (YouTube Studio, AdSense, Stripe).
1. Check `projects/<slug>/uploads/` for owner-supplied raw clips/screenshots.
2. Hand off to `motion-designer` to blur emails, channel IDs, API keys, and personal info.
3. If absent, build a clearly-labeled educational UI/chart mockup (never fake proof).

## 6. Mandatory Raw-Asset Visual Contact Sheet Audit

Before passing ANY assets to `editor`, build a Pillow contact sheet of every downloaded photo, thumbnail, Short, and web screenshot and inspect it with `view_file`:
- Reject blank/dark unloaded captures (e.g., `< 30 KB` YouTube pages that needed `networkidle`).
- Reject photos with distracting unrelated stage banners/watermarks or off-topic YouTube thumbnails (e.g., reaction faces when demonstrating faceless niches).
- Reject any web capture containing ad banners, cookie bars, or misaligned highlight targets.
