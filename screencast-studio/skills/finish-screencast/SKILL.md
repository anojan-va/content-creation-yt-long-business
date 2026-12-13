---
name: finish-screencast
description: "This skill should be used when the user runs /finish-screencast or wants to turn a raw screen recording into a finished faceless YouTube video, e.g. \"finish my screen recording\", \"edit this screencast\", \"cut the silences and retakes\", \"add zooms to my recording\", \"blur my email/API key in the video\", \"add callouts / chapter cards / captions to my tutorial\", \"make Shorts from my long video\", or \"render my Full Setup video\". It transcribes the narration, cuts dead air and retakes, speeds up silent screen work, auto-zooms on the action (or on clicks from a cursor log), blurs private data, adds callouts, spotlights, counters, checklists, chapter cards and captions, inserts 2D/motion-graphics clips, mixes voice + music + subtle SFX at -14 LUFS, and exports a 16:9 MP4 with SRT and YouTube chapters plus 9:16 Shorts."
metadata:
  version: "0.2.0"
---

# /finish-screencast: raw screen recording → finished video

The core of the faceless "Operator's Screen" format (see `docs/faceless-channel-plan.md` in the content repo): real screen work, the creator's own voice, and graphics that only exist to explain what's on screen.

`KIT` = this skill's `kit/` folder. Run every tool with `python KIT/...` from the user's content folder; projects live in `projects/<slug>/`. Read `references/edit-spec.md` before writing `edit.json`. Read `references/recording-guide.md` when the user asks how to record, or before their first recording.

## 0. Check the tools (first use only)
`ffmpeg`, Python 3.10+ with `pip install numpy opencv-python-headless pillow faster-whisper`. Optional: `tesseract` (privacy scan), `pynput` on the user's own computer (cursor log). `python KIT/tools/doctor.py` checks everything. Whisper downloads its model on the first run.

## 1. Intake (ask only what is missing, in one message)
- The recording (any format OBS/QuickTime/Screen Studio/Loom export). Separate voiceover file? If the voice was recorded separately, ask how it lines up (default offset 0).
- Optional: cursor log (`cursor.csv` from `KIT/tools/cursor_log.py`), music file the user has rights to, 2D/motion-graphics clips to insert, the title, which Shorts to cut.
- Never invent results. Numbers in counters, comparisons and charts must come from the user or from what's visible in the recording.

## 2. Project + transcript
```
python KIT/tools/new_project.py --name <slug> --video <path> [--audio vo.wav] --title "<title>" [--theme midnight|neon|clean|warm]
python KIT/tools/transcribe.py --project projects/<slug> [--model small.en]
```
Read `timeline/transcript.txt`. Add spelling fixes for jargon to `edit.json` → `"glossary"` (e.g. `{"spf one": "SPF1", "d kim": "DKIM"}`). They apply to captions and the SRT.

## 3. Screen activity, cursor sync and the edit plan
```
python KIT/tools/analyze.py --project projects/<slug> [--cursor input/cursor.csv]
python KIT/tools/plan_edit.py --project projects/<slug>
```
`plan_edit` writes `segments` (kept speech, cut pauses, retakes removed, silent screen work sped up ×1.3–6) and auto zooms. Read its report and `timeline/outline.txt` (each sentence with OUTPUT and SOURCE times). Check every retake it removed reads correctly. If something good was cut, widen that segment by hand and re-run with `--keep-segments` (zooms only). Tuning lives in `edit.json` → `"plan"`.

## 4. Privacy pass (never skip)
```
python KIT/tools/privacy_scan.py --project projects/<slug> [--terms "Client Name,+44 7700,home street"]
```
OCR finds e-mails, API keys/tokens, phone and card numbers. Then **look** at stills (step 6) of every screen that shows accounts, inboxes, billing, CRM rows or settings, and add manual `blurs` for anything OCR missed: names, avatars, invoice amounts the user didn't approve, other people's data. Ask the user about anything unclear.

## 5. Write the graphics (edit.json → overlays, inserts, shorts)
Use word anchors (`"t": "@click save"`, `"@DKIM#2"`, `"@propagation+0.5"`) so graphics stay synced if cuts change. Screen positions are normalized source coordinates. Read them off a still (`render.py --stills`, then pixel / source size).

Anti-slop rules. Every graphic must make a screen moment easier to follow:
- **chapter** at each step of the build (becomes the YouTube chapters). **callout/arrow/highlight/box** on the exact button, field or number being talked about. **keys** for shortcuts. **warning** for real mistakes and gotchas. **checklist** to recap a step. **counter** only for real numbers. **text** for the one line people should copy or remember.
- About 2–6 graphics per minute. None during fast speed-ups. Never cover what the viewer needs to read: move it (`side`, `position`) instead.
- No stock footage and no AI images. Inserts (`inserts`) are the user's own clips: an animated shot from video-shotcraft, a 2D cold open from `aitrends-2d-studio` (`/make-2d-video`), or a real screenshot.
- **Animations:** whenever the video needs one (cold-open hook, title/end card, chapter transition, data reveal, how-it-works, recap), build it from a video-shotcraft shot card in the `motion/` Remotion workspace and insert the MP4. Do this without waiting to be asked. Read `references/animations.md` first: it has the card picks for each need, the re-skin rules and the render commands. Reuse the shots already in `motion/` (`TerminalRun`, `MarkerTitle`) before adapting a new card.
- Shorts: one tactic each, 20–50 s, with a hook in the viewer's words (`"hook"`), `zoom` 1.3–1.6 and `focus` on where the action is. Cut them from moments that make sense on their own.

## 6. Check and preview
```
python KIT/tools/check.py --project projects/<slug>            # validation + build/contact.png
python KIT/render.py --project projects/<slug> --stills 12,48.5 # exact frames
python KIT/render.py --project projects/<slug> --preview --from 60 --to 90
```
Look at `build/contact.png` yourself: zoom framing, callouts on target, blurs covering everything, nothing important covered, readable text. Fix and re-check. Send the contact sheet / preview to the user and get approval before the full render if they asked for checkpoints.

## 7. Render and deliver
```
python KIT/render.py --project projects/<slug>                 # out/<title>.mp4 + .srt + .chapters.txt
python KIT/render.py --project projects/<slug> --all-shorts    # out/short-<name>.mp4 (1080x1920, burned captions)
```
Speed: about 25–50 fps at 1080p on a 4-core machine (a 20-min video takes ~15–25 min). Shorts take about 20 fps. Deliver the MP4s, the `.srt` (upload as YouTube subtitles rather than burning them on long-form), and the chapters text for the description. Report what was cut (from the plan report) so the user can object.

## Fixes
- Zoom too tight or loose, or on the wrong spot: edit or add `zooms` (manual zooms have no `"auto"` key and survive re-planning). Set `"enabled": false` to drop an auto zoom.
- Cut too tight: raise `plan.pad_after` / `max_gap`. Too slow: lower `min_cut`, raise `speedup_max`.
- Voice sounds processed: `source.voice_fx: false`. Music too loud: `music.gain_db` −2 to −3 at a time. SFX off: `sfx.enabled: false`.
- Cursor log out of sync (low confidence): `analyze.py --offset <seconds>` (video time = cursor time + offset).
