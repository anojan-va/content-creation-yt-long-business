# Screencast Studio

Turns a raw screen recording into a finished, faceless YouTube video. You do the real work on screen and talk through it; the finisher does the editing.

**What it does**
- **Cuts dead air and retakes.** Say "scratch that" and repeat the line; false starts and um/uh are removed too.
- **Speeds up silent screen work** (page loads, typing) instead of cutting it, so the viewer never loses the thread.
- **Auto-zooms** where things happen on screen, or on your clicks if you run the small cursor logger while recording. Smooth eased camera, max 2.2×.
- **Privacy pass:** OCR finds e-mails, API keys, tokens and phone numbers and blurs them. Add your own boxes for anything else.
- **Graphics that explain:** callouts glued to buttons (they follow the zoom), spotlights, arrows, boxes, chapter cards, lower thirds, counters, warnings, keyboard shortcuts, checklists, images. Anchor them to spoken words (`"t": "@click save"`).
- **Framed look:** your screen on a gradient canvas with rounded corners and shadow, in 4 themes (midnight, neon, clean, warm).
- **Sound:** cleaned voice, optional music with ducking, subtle pops and whooshes, loudness −14 LUFS.
- **Outputs:** 1080p MP4, SRT captions, YouTube chapters text, and 9:16 Shorts with hook title and word-highlight captions.
- **Inserts:** drop in your 2D cold open (aiTrends 2D Studio) or motion-graphics clips (What If 3D Studio mograph) at any point.

Say: "finish my screen recording", "make Shorts from this recording", or `/finish-screencast`.

**Requirements:** ffmpeg, Python 3.9+, `pip install -r skills/finish-screencast/kit/requirements.txt`; optional tesseract (privacy scan) and pynput on your own computer (cursor log). Test the install with `python skills/finish-screencast/kit/example/make_sample.py sample` (needs node + Playwright and espeak-ng).

**Animated shots (0.2.0):** hooks, title/end cards, transitions and data reveals come from [video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft) shot cards. They are adapted and re-skinned in the content repo's `motion/` Remotion workspace, rendered to MP4 and dropped in as `inserts`. See `skills/finish-screencast/references/animations.md`.
