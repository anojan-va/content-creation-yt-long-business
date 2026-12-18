---
name: yt-video-editor
description: >-
  Use this skill when generating narration and cleaned Whisper word timestamps
  (voice), building Director-planned documentary Remotion compositions with
  progressive split-screens, real media, varied designs, tactile calendars, and
  2x Retina document zooms, mixing restrained intentional SFX to -14.5 LUFS,
  rendering fast software-GL chunks, or repurposing 9:16 YouTube Shorts.
---

# Video Production, Documentary Motion Design, Voice Sync & Editing

Covers `voice`, `motion-designer`, `editor`, and `shorts-clipper` workflows inside `tutorial-studio/` and `tutorial-studio/shotlab/`.

Reference production blueprint: `tutorial-studio/shotlab/src/custom/Part1V5.tsx`, `part1_v5_spec.json`, and `tutorial-studio/tools/mix_part1_v5_audio.py`.

---

## 1. Narration & Cleaned Word-Level Timings (`voice`)

Run Kokoro TTS **sequentially** (1 call at a time):
```bash
cd tutorial-studio
python3 tools/voice.py --project projects/<slug>
```
- Output: `voice/<id>.wav` + `voice/sections.json` (`w`, `s`, `e`).
- **Mandatory Caption Token Cleanup (before rendering captions):** Whisper often splits numbers, percentages, hyphenated words, and brand names (`"4"` + `".7"`, `"8"` + `",000"`, `"21"` + `"%"`, `"cap"` + `"-wing"`, `"in"` + `"authentic"`, `"Neil"` instead of `"Neal"`). Always run a cleanup pass merging split numeric/brand tokens while keeping exact start/end (`s`, `e`) timestamps into `part<N>_words.json` so single-line word-by-word captions read cleanly.

---

## 2. Director-Planned Documentary Visual Architecture (`Part1V5.tsx` Pattern)

Read `projects/<slug>/director_plan_part<N>.md` BEFORE writing any scene code. Enforce these proven design standards:

1. **Zero AI-Slop Dark-Box Templates:** Never fall back to empty dark-void icon-in-a-circle or bare-number-on-black slides. Anchor scenes in **real photography, real primary-source documents, official SVG logos, real YouTube thumbnails, and real vertical Shorts**.
2. **Progressive Divided Split-Screens for Multi-Item Narration:**
   - When one sentence lists 2–3 stats/claims/formats, build **ONE unified divided frame** whose panels animate on exact spoken word timestamps (never separate single-stat slides):
     - **3-Column Edge-to-Edge Triptych** (e.g., `35M Subscribers` | `4.7B Views` | `$10M/yr` with real Play Button photo + scrolling viral feed + revenue bars, stamping `GONE` at the end).
     - **2-Panel Divided Split-Screen** (e.g., YouTube Studio `4,000→8,000 Watch Hours` | `10M→20M Shorts Views`; `AI Tools Allowed ✓` | `Faceless Channels Allowed ✓`; `Millions of Subscribers` | `Billions of Views` → `Scale ≠ Shield` | `Views ≠ Shield`; `5 Real Failing Styles` | `4 Real Safe Formats`).
     - **4-Phone Vertical Shorts Wall** (4 sleek smartphone frames side-by-side displaying 4 real vertical `9:16` YouTube Shorts scrolling/moving in parallel + a progressive top stat bar).
     - **Split Verdict → Curtain Reveal** (2 panels cross off myths, then slide apart horizontally to reveal real footage/Shorts underneath).
3. **Varied Visual Design Systems Within One Cohesive Palette:**
   - Cohesive documentary palette: **Warm Obsidian (`#0B0D12`)** + **Crisp Editorial Paper (`#F5F3EE`)** + **YouTube Red (`#FF0033`)** + **Editorial Amber (`#F59E0B`)** + **Verified Emerald (`#10B981`)**.
   - Alternate visual grammars across adjacent shots so no two consecutive scenes look alike:
     - Real documentary photography + lower-third news plate
     - **Bright Warm-Paper Document Close-Up (`PaperDocZoom`)** — breaks dark monotony! Uses exact 2× Retina DOM boxes (`v4_boxes.json`) with paragraph spotlight, amber marker-pen highlight wipe, and moving cursor
     - Native YouTube Studio dark-grey (`#0F0F0F`) + red eligibility bars
     - Tactile white-paper spiral desk calendar (`PaperDeskCalendar`)
     - Dual-row parallax live YouTube thumbnail wall (`YtPanicMasonryWall`)
     - Bright-paper horizontal magazine timeline ribbon (`EditorialTimelineRibbon`)
     - Documentary Executive Portrait + Official Letter Split (`CeoPortraitLetterSplit`)
     - Single viral video zooming smoothly out to reveal a 9-video whole-channel grid (`ViralZoomoutGrid`)
4. **Strict Date-Calendar Rule:**
   - Show a flipping spiral desk calendar **only** when a spoken date or duration has NO dated document on screen (e.g., `JAN 2026` opener, `6 Months` grind alongside a real NLE timeline).
   - When a real document/blog/article prints the date (`Feb 1, 2027`, `July 15, 2025`, `Nov 2025`, `Dec 2025`, `Jan 21, 2026`), go **directly** to that document — no redundant calendar animation beforehand.
5. **Continuous Motion & Strict Caption Safe Margins:**
   - Every single scene MUST maintain subtle continuous motion from frame 0 to the final frame (scale push `1.00→1.05`, pan, scroll, sweeping playhead, cursor glide, or ticker drift) so **`ffmpeg freezedetect=n=0.002:d=1.5` returns 0 freezes > 1.5s**.
   - Keep every scene's main visual content cleanly above **`bottom: 112–145px`** (`minHeight: 0` on flex/grid image containers) so the single-line word-by-word caption pill (`bottom: 28px`) NEVER overlaps browser edges, thumbnails, or verdict stamps.
   - Keep all kinetic headlines **≤ 5 words** and every visual beat/panel interval **≤ 4.5s**.

---

## 3. Fast, Reliable Remotion Rendering on Linux VMs (Hard-Won Rules)

Headless Chrome software-GL (`--gl=angle`) on CPU-only Linux VMs has strict performance rules:
1. **Avoid Software-GL Bottlenecks Inside Remotion Components:**
   - **NO** `backdropFilter: 'blur(...)'`
   - **NO** full-screen animated SVG `feTurbulence` Grain filters (`<Stage grain={0}>`)
   - **NO** dozens of blurred CSS `<Dust>` particles
   - **NO** full-frame `mixBlendMode: 'screen' | 'multiply'` readbacks
   - Removing these keeps frames crisp while doubling speed (~0.35–0.5s/frame at 1080p).
2. **ALWAYS Render at `--concurrency=1`:** Higher concurrency causes tiled/mosaic artifacts in software GL.
3. **Bundle Once → Pre-Render Stills QA → Chunked Render → Lossless Concat:**
   ```bash
   export CHROME_PATH=/usr/bin/google-chrome
   cd tutorial-studio/shotlab

   # 1. Pre-render spec QA gate (0 repeats, <=5-word headlines, <=4.8s beat gaps)
   python3 ../tools/qa_gate.py --spec src/custom/part1_v5_spec.json

   # 2. Bundle once
   npx remotion bundle src/entry_v5.tsx --out-dir build/v5_bundle

   # 3. Render 16 representative QA stills BEFORE full video render
   #    Tile into 4x4 contact sheet and inspect with view_file!
   npx remotion still build/v5_bundle Part1V5 /tmp/f_01.png --frame=65 --browser-executable="$CHROME_PATH" --gl=angle --log=error

   # 4. Render in ~600-frame chunks (~3–4 min each, safe from command timeouts)
   npx remotion render build/v5_bundle Part1V5 build/v5_chunks/c01.mp4 \
     --frames=0-635 --concurrency=1 --image-format=jpeg --jpeg-quality=92 \
     --browser-executable="$CHROME_PATH" --gl=angle --codec=h264 --crf=18 \
     --pixel-format=yuv420p --log=error
   ```
4. **Lossless Concat + Master Audio Mux:**
   ```bash
   ffmpeg -y -f concat -safe 0 -i build/v5_chunks/concat.txt \
     -i projects/<slug>/build/part1_v5_master_audio.wav \
     -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -ar 48000 \
     -movflags +faststart -shortest \
     projects/<slug>/out/parts/part1_v5.mp4
   ```

---

## 4. Restrained, Intentional Documentary Sound Design

Reference implementation: `tutorial-studio/tools/mix_part1_v5_audio.py`
SFX library: `aitrends-2d-studio/library/sounds/preview/` & `pack/` (`boom_real.wav`, `impact.mp3`, `hit.mp3`, `whoosh.mp3`, `pop.mp3`, `shimmer.mp3`, `glass_break.mp3`, `riser.mp3`).

- **DO NOT put SFX on every cut or text animation.** That sounds mechanical and exhausting.
- Place ONLY **~12–19 intentional SFX cues per 3 minutes** (hook opener, major stat/ceiling shocks, rejection stamps, tone/chapter shifts, and 2–3 key document highlight wipes). Leave normal cuts and text reveals silent.
- Duck subtle tension BGM to **−27.5 dB** under narration with smooth fade-in/out.
- Normalize the final mix using two-pass `ffmpeg loudnorm` targeting **−14.5 LUFS** (`TP=-1.2`, `LRA=9`) and verify with `ebur128` (**−14.0 to −15.0 LUFS**).

---

## 5. Secondary Tools: HyperFrames, Shotcraft, Privacy Blurs & Shorts

- **HyperFrames / GSAP (`tools/motion.py` + `tools/compose.py`):** Good for fast quick-turn drafts; remember GSAP `fromTo` after `t=0` on visible elements requires `immediateRender: false`.
- **Single Shotcraft Cards (`tools/shot_render.mjs`):** Always keep concurrency `1`.
- **Privacy Blurs for `uploads/`:** Blur emails, channel/account IDs, API keys, and personal info (`Pillow ImageFilter.GaussianBlur(radius=18)` for images; `ffmpeg boxblur=20:5` overlay for videos).
- **9:16 Shorts (`shorts-clipper`):** Cut 2–3 vertical 30–55 s highlights (`1080x1920`) from the strongest hooks/proof beats into `projects/<slug>/shorts/short1..3.mp4`.

## Validation
- `python3 tools/qa_gate.py --spec <spec.json> --video <out.mp4> --max-still 1.5` returns **PASSED**.
- Final `ebur128` integrated loudness is **−14.0 to −15.0 LUFS**.
- Visual audit of both the 16-frame pre-render sheet and final 24-frame MP4 contact sheet passes with zero clipping, overlap, or tiled frames.
