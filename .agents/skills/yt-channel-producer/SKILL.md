---
name: yt-channel-producer
description: >-
  Use this skill when producing a long-form (10–15 min) faceless YouTube video
  for the business channel (cold email, lead gen, outbound, AI automation), or when
  coordinating the 5-wave Antigravity /swarm production pipeline from topic
  research and Creative Director scene planning through final master render and
  SEO packaging.
---

# YouTube Channel Producer & Swarm Orchestrator

Coordinates the end-to-end production of high-retention, documentary-grade 16:9 (`1920x1080`, 30 fps) long-form YouTube videos (10–15 min) in `tutorial-studio/projects/<slug>/`.

Read [format-playbook.md](../../../tutorial-studio/references/format-playbook.md) and `.agents/agents/director.md` before starting a new episode.

## Project Directory Structure

Scaffold each episode with:
```bash
cd tutorial-studio && python3 tools/new_project.py --name <slug> --title "<title>" --voice am_michael
```

Expected episode layout inside `tutorial-studio/projects/<slug>/`:
- `research.md` — Outlier research (≥3× outliers), verified primary-source facts, competitor angles
- `script.md` — Full narration script (`## id | Chapter title` sections, 1,700–2,400 words)
- `parts/p1.txt`..`pN.txt` — Script split cleanly into 5–8 reviewable parts at section boundaries
- `director_plan_part1.md` / `director_plan.md` — **Mandatory Creative Director scene-by-scene shot plan** (written BEFORE any capture or editing)
- `capture_list.json` — Machine-readable manifest of all real photos, official logos, 2× primary-source screenshots, live YouTube thumbnails/Shorts, screen recordings, and private uploads
- `uploads/` — Owner-supplied private/logged-in dashboard screenshots or raw clips (YouTube Studio, AdSense, Stripe)
- `assets/screenshots/` — Clean 2× retina PNGs + `manifest.json` + exact DOM highlight box JSON (`v4_boxes.json` format)
- `assets/recordings/` (or `rec/`) — Smooth 1080p MP4 screen walkthroughs + `.events.json`
- `assets/motion/` & `assets/shots/` — Remotion/Shotcraft scenes, HyperFrames/GSAP scenes, Lottie/SVG anims, blurred uploads
- `voice/` — Sequential Kokoro WAVs (`<id>.wav`) + Whisper word timestamps (`sections.json`) + cleaned word-caption JSON
- `qa_report.md` — Independent QA pass/fail log (including `tools/qa_gate.py` output & contact-sheet audits)
- `out/parts/part1.mp4`..`partN.mp4` — 5–8 reviewable rendered parts (**always deliver Part 1 first for owner style sign-off!**)
- `out/<slug>.mp4` & `out/chapters.txt` — Final 1080p −14.5 LUFS master + chapter timestamps
- `thumb/option1..3.png` & `metadata.md` — 3 high-CTR thumbnails, 3 titles, SEO description, disclaimers, ~20 tags
- `shorts/short1..3.mp4` — Optional 9:16 YouTube Shorts

## Core Documentary Production Standard (V5 Proven Formula)

Every episode MUST follow these non-negotiable Creative Director rules:
1. **Director Plans Every Scene First:** Run `director` (`.agents/agents/director.md`) right after `scriptwriter` to map every beat (`Timecode | Narration | Visual Concept & Split-Screen | Real Asset Source | Design System | Date Rule | SFX YES/NONE`) before capturing or rendering anything.
2. **Real Asset Only — No AI Imagery (this channel):** Every video is built on a real asset (a real build, real data, a real campaign) shown on a real screen: screen recordings, 2× primary-source web captures, owner-supplied dashboards in `uploads/` (blurred), official logos, real photos. No stock footage, no AI images or faces, no invented numbers. See `docs/faceless-channel-plan.md`.
3. **Progressive Divided Split-Screens for Multi-Fact Narration:** Whenever a sentence names 2–3 metrics, claims, or comparisons (e.g., *"35M subscribers, 4.7B views, $10M revenue"*, *"4K→8K hours and 10M→20M Shorts"*, *"millions of subscribers and billions of views"*, *"AI slop Shorts"*), show them in **ONE divided split-screen** (2-panel, 3-column triptych, or 4-phone vertical Shorts wall) where each panel reveals on its exact spoken word.
4. **Varied Design Systems (Zero Repeated Templates):** Keep one cohesive documentary palette (e.g., Warm Obsidian `#0B0D12` + Editorial Paper `#F5F3EE` + YouTube Red `#FF0033` + Amber `#F59E0B` + Emerald `#10B981`), but vary the visual architecture across consecutive scenes (full-bleed photography, bright warm-paper document close-ups, native platform UI splits, spiral paper desk calendars, 4-phone vertical Shorts walls, dual-row YouTube thumbnail masonry, magazine timeline ribbons, executive portrait splits, zoom-out channel grids).
5. **Date & Calendar Rule:** Use tactile flipping calendar animations **only** when a date or time span is narrated without a dated document on screen (e.g., *"in January 2026"*, *"spend the next six months"*). If a referenced document/article already prints the date, cut **directly** to that document and highlight the date/clause — do not add a redundant calendar shot before it.
6. **Selective, Restrained Sound Design:** **Not every cut or text animation gets an SFX.** Limit SFX to **~12–19 intentional high-impact beats per 3 minutes** (opening hook, major stat reveals, verdict stamps, chapter shifts, 2–3 key highlights). Keep regular cuts and text builds clean so narration and ducked music breathe.
7. **Zero Freezes & Zero Asset Repeats:** Every shot/beat has continuous subtle camera or UI motion (`ffmpeg freezedetect=n=0.002:d=1.5` must report **0 freezes > 1.5s**), and `tools/qa_gate.py` must confirm **0 repeated assets** and **≤ 5-word headlines**.

## `capture_list.json` Asset Types

Support all real-media capture types planned by `director`:
```json
{
  "project": "<slug>",
  "captures": [
    {
      "id": "doc_01_ypp_2027",
      "part": "p1",
      "type": "primary_doc_2x",
      "url": "https://support.google.com/youtube/answer/12843009?hl=en",
      "scale": 2,
      "stripAds": true,
      "scrollSearch": ["8,000 qualified watch hours", "Starting Feb. 1, 2027"],
      "highlightPhrases": ["8,000 qualified watch hours", "20M qualified Shorts"]
    },
    {
      "id": "photo_ceo_neal_mohan",
      "part": "p1",
      "type": "real_photo_or_logo",
      "source": "wikimedia_commons",
      "wikiTitle": "File:Neal Mohan at Brandcast in May 2026 (cropped).png",
      "width": 1400
    },
    {
      "id": "yt_slop_shorts_4split",
      "part": "p1",
      "type": "youtube_shorts_scrape",
      "queries": ["AI cat story shorts", "AI brainrot shorts", "AI baby podcast shorts"],
      "count": 8,
      "preferVertical": true
    },
    {
      "id": "yt_panic_wall",
      "part": "p1",
      "type": "youtube_thumbnails_scrape",
      "queries": ["cold email deliverability 2026 google yahoo sender rules"],
      "count": 8
    },
    {
      "id": "priv_01_campaign_stats",
      "part": "p1",
      "type": "private_upload_or_mockup",
      "source": "uploads/campaign_stats.png",
      "blurTargets": ["channel email", "channel ID", "account avatar"],
      "fallback": "labeled_educational_ui_mockup"
    }
  ]
}
```

## 5-Wave Swarm Execution Plan

Agent role blueprints live in `.agents/agents/`. Spawn workers in waves using their blueprint instructions:

### Wave 1 — Strategy, Script & Creative Direction (Sequential)
1. `niche-researcher` (`.agents/agents/niche-researcher.md`): run `tools/research.py` + live web search, verify current primary-source facts/policies/stats, write `research.md`.
2. `scriptwriter` (`.agents/agents/scriptwriter.md`): write `script.md` (hook → proof → tools → steps → result → mistakes → results/offer → looped CTA) and split into `parts/p1..pN.txt`.
3. **`director` (`.agents/agents/director.md`):** read `parts/p1..pN.txt`, write `director_plan.md` (and `director_plan_part1.md`) applying all 7 Documentary Production rules above, and output the real-media-first `capture_list.json`.
4. **Human Gate 1 (optional):** Present script, director's plan, factual claims, and any `uploads/` needed from the owner.

### Wave 2 — Parallel Production (4 Agents Concurrently)
- `voice` (`.agents/agents/voice.md`): run `tools/voice.py` sequentially (1 TTS call at a time) + Whisper word timings + cleaned word-caption JSON (fixing split numbers/brands).
- `browser-screenshotter` (`.agents/agents/browser-screenshotter.md`): capture ad-free 2× primary-source docs + exact DOM bounding boxes (`capture_v4_sources.mjs` pattern), fetch real Wikimedia editorial photos & official SVG logos, and scrape live YouTube thumbnails & vertical 9:16 Shorts (`fetch_v5_real_media.mjs` pattern).
- `screen-recorder` (`.agents/agents/screen-recorder.md`): record scripted walkthrough MP4s when interactive software demos are needed (`record_browser.mjs`).
- `packaging` (`.agents/agents/packaging.md`): draft 3 title options, description skeleton, and 3 thumbnail concepts.

### Wave 3 — Visual Audit, Enhancement & Independent QA Gate (Parallel + Feedback Loop)
- `qa-inspector` (`.agents/agents/qa-inspector.md`): build contact sheets of ALL captured photos, thumbnails, Shorts, and 2× web docs and inspect every single asset with `view_file`. Reject blank captures, ad banners, unrelated stage text, or off-topic thumbnails back to `browser-screenshotter` until 100% pass.
- `motion-designer` (`.agents/agents/motion-designer.md`): apply privacy blurs to `uploads/` and build any bespoke Remotion/Shotcraft or HyperFrames visual components.

### Wave 4 — Part 1 Style Lock, Stills QA & Part-by-Part Rendering
1. **`editor` (`.agents/agents/editor.md`) — Part 1 First:** Build the Part 1 composition (`Part1.tsx` + `part1_spec.json` + selective SFX mixer) following `director_plan_part1.md`.
2. **Pre-Render Automated + Visual QA:**
   - Run `python3 tools/qa_gate.py --spec <spec.json>` (0 repeated assets, ≤5-word headlines, ≤4.8s per visual beat).
   - Render a **12–16 frame pre-render stills contact sheet** (`npx remotion still` → `ffmpeg tile=4x4`) and inspect every frame with `qa-inspector` before committing to full video render. Fix any highlight offset, cropped thumbnail, or safe-margin issue immediately.
3. **Render Part 1 (Chunked `--concurrency=1`) + Post-Render QA:**
   - Render in ~600-frame chunks, concat losslessly, mux restrained −14.5 LUFS SFX audio, run `qa_gate.py --spec ... --video ... --max-still 1.5`, check `ebur128`, and inspect a 24-frame final MP4 contact sheet.
4. **Human Gate 2 (Part 1 Approval):** Upload `out/parts/part1.mp4` to Google Drive (via `gdrive mutate upload`) and share the review card. **Do NOT render Parts 2–N until the owner approves the Part 1 style.** Once approved, execute the exact same Director → Real-Media → Pre-Render QA → Chunked Render workflow for Parts 2–N.

### Wave 5 — Final Merge, Final QA & Packaging (Parallel)
- `editor`: apply any targeted fixes to flagged parts and concat/merge `out/<slug>.mp4` (1080p, −14.5 LUFS) + `out/chapters.txt`.
- `qa-inspector`: verify final loudness (−14.0 to −15.0 LUFS), 0 freezes > 1.5s, sync, and YouTube monetization compliance.
- `packaging`: finalize `metadata.md` / `out/description.md` (with chapter timestamps + affiliate/educational disclaimers) and 3 high-CTR thumbnails (`thumb/option1..3.png`).
- *(Optional)* `shorts-clipper`: cut 2–3 vertical 9:16 Shorts (`shorts/short1..3.mp4`).
- **Human Gate 3:** Deliver final master, 3 thumbnails, and 3 title options.

## Validation Checklist
- `director_plan.md` exists and every scene follows real-media-first, split-screen, varied-design, date-calendar, and selective-SFX rules.
- `python3 tools/qa_gate.py --spec ... --video ... --max-still 1.5` returns **PASSED** (0 repeated assets, ≤5-word headlines, 0 freezes > 1.5s).
- Integrated loudness is **−14.0 to −15.0 LUFS** with restrained, intentional SFX.
- 16-frame pre-render sheet and 24-frame post-render MP4 contact sheet visually inspected with zero defects.
- `metadata.md` matches `out/chapters.txt` and includes affiliate + educational/earnings disclaimers.
