---
name: yt-qa-packaging
description: >-
  Use this skill for independent visual, audio, freeze-detect, privacy, and
  YouTube monetization policy QA (qa-inspector), or for generating high-CTR
  thumbnails, title variants, chapters, disclaimers, and SEO metadata (packaging).
---

# Independent QA Inspector & YouTube Packaging

Separates quality/compliance verification (`qa-inspector`) from production, and builds high-CTR publishing assets (`packaging`).

## 1. Independent QA Audit (`qa-inspector`)

`qa-inspector` MUST verify raw assets, pre-render stills, and final rendered MP4s independently from production steps. Write all findings to `projects/<slug>/qa_report.md`.

### Gate A — Raw Real-Media & Capture Audit (Wave 3)
Build Pillow contact sheets of EVERY downloaded real photo, official logo, live YouTube thumbnail/Short, and 2× primary-source web capture, and inspect with `view_file`:
- [ ] **Real-media-first compliance:** Real people (e.g., CEOs), logos, HQs, awards, YouTube thumbnails, and vertical Shorts are genuine — no AI-generated art at all on this channel.
- [ ] **Zero ads/popups/blank pages:** No leaderboard ads (e.g., CNET banners), cookie modals, chat widgets, 404s, or unloaded blank captures (`< 30 KB`).
- [ ] **Exact narration match:** Quoted policy/article sentences match the narration and have accurate DOM bounding boxes (`v4_boxes.json`), and YouTube thumbnails actually match the niche being discussed (no off-topic reaction faces or unrelated stage banners).
- [ ] **Privacy blurs:** Every private `uploads/` asset has 100% unreadable blur over emails, channel/account IDs, API keys, personal names, and private balances.
- **Action on fail:** Mark `FAIL` in `qa_report.md` with exact fix instructions and route back to `browser-screenshotter` / `motion-designer` until 100% pass.

### Gate B — Pre-Render Automated Spec & 16-Frame Stills Audit (Wave 4)
Before launching full video rendering:
1. Run the automated spec gate:
   ```bash
   python3 tutorial-studio/tools/qa_gate.py --spec <part_spec.json>
   ```
   Must PASS: **0 repeated assets**, **all headlines ≤ 5 words**, **every visual shot or split-screen beat interval ≤ 4.8s**.
2. Render a **12–16 frame pre-render contact sheet** (`npx remotion still` → `ffmpeg tile=4x4`) covering every scene layout and inspect both the sheet and key full-res 1080p frames with `view_file`:
   - [ ] Highlighter boxes sit dead-on the exact quoted text (never shifted onto bylines or empty margins).
   - [ ] All thumbnails, charts, and browser frames sit cleanly above the caption safe margin (`bottom ≥ 112px`) with zero overlap and zero cropped thumbnail text.
   - [ ] Varied visual designs across consecutive scenes (no repeated dark-box templates); calendar animations appear ONLY where no dated document is shown.
   - [ ] Cleaned captions contain zero Whisper tokenization splits (`4.7`, `8,000`, `21%`, proper brand spelling).

### Gate C — Post-Render Video Freeze, Loudness, Contact Sheet & Policy Audit (Wave 4 & 5)
Run on every rendered part (`out/parts/part<N>.mp4`) and final master (`out/<slug>.mp4`):
```bash
# 1. Automated freeze & spec gate (ZERO freezes > 1.5s!)
python3 tutorial-studio/tools/qa_gate.py --spec <spec.json> --video <out.mp4> --max-still 1.5

# 2. EBU R128 loudness check (-14.0 to -15.0 LUFS)
ffmpeg -i <out.mp4> -af ebur128 -f null - 2>&1 | grep -E "^\s*(I:|LRA:)" | tail -n 4

# 3. 24-frame final MP4 audit sheet (inspect with view_file!)
ffmpeg -y -i <out.mp4> -vf "fps=24/<duration_sec>,scale=480:270,tile=4x6" -frames:v 1 /tmp/final_24frames.png
```
Verify:
- [ ] **`qa_gate.py` PASSES** with **0 frozen stretches > 1.5s** and **0 repeated assets**.
- [ ] **Loudness:** Integrated loudness between **−14.0 and −15.0 LUFS**, restrained SFX (~12–19 hits per 3 min, never noisy SFX on every cut/text), no dead silence > 1.5s.
- [ ] **24-frame MP4 contact sheet:** Zero Remotion mosaic/tiled frames, zero clipped text, zero audio/video drift.
- [ ] **YouTube Monetization Policy Compliance:**
  - Original script & commentary; verified primary-source facts only; never invent revenue, reply/open rates, client results or view stats.
  - Educational projections/mockups clearly labeled; no fake earnings proof.
  - Fair-use commentary thumbnails/press clippings only — never re-upload full third-party clips or copy reference characters.
  - Affiliate and educational/earnings disclaimers present in `metadata.md`.

### Review Delivery to Owner (Part 1 First)
Upload rendered review parts to Google Drive via the connected `gdrive` plugin (`gdrive mutate upload <mp4> --mime-type "video/mp4" --json` + `gdrive readonly url <id>`) and create a user-facing `.url.json` artifact for owner approval.

---

## 2. Thumbnails, Titles & SEO Packaging (`packaging`)

Follow [format-playbook.md](../../../tutorial-studio/references/format-playbook.md) for proven formulas.

### 3 High-CTR Thumbnail Options
Save 3 distinct options to `projects/<slug>/thumb/option1.png`, `option2.png`, `option3.png`:
- Clean focal visual (real UI/policy proof, creator/CEO portrait, or tilted showcase cards with verified numbers).
- Bold **2–4 word** curiosity hook, high contrast, recognizable brand mark.
- Use `tutorial-studio/tools/thumbnail.py` with real screenshots/results (this channel: no AI-generated faces or subjects, so leave `subject_prompt` out).
- Always inspect a 25% scale preview for mobile legibility.

### 3 Title Options & `metadata.md`
Write `projects/<slug>/metadata.md` (and sync `out/description.md`) containing:
1. **3 Title Options** (< 70 chars, curiosity gap + concrete year/rule/tool early).
2. **SEO Description:** 1–2 sentence hook, verified primary-source links, exact chapter timestamps copied from `out/chapters.txt` (`0:00` start, each chapter ≥ 10s), CTA, hashtags, and mandatory **earnings/educational + affiliate disclosure**.
3. **Tags:** ~20 high-intent SEO tags.
