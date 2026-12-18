"""Create a tutorial video project.

  python tools/new_project.py --name claude-3d-shorts --title "How I Make Viral 3D Shorts with Claude (Free)"

Creates projects/<name>/ with:
  script.md   sectioned voiceover script (## id | Chapter title)
  edit.json   timeline: which visuals play under each section
  rec/        screen recordings (yours from OBS, or tools/record_browser.mjs output)
  assets/     showcase clips, images, logos, face photo
  voice/      generated or recorded narration per section + word timings
  build/      intermediate renders      out/  final MP4, thumbnail, chapters, description
"""
import argparse
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from common import ROOT, save_json  # noqa: E402

SCRIPT = """# {title}

<!-- One section per chapter. Heading format:  ## <id> | <Chapter title shown on screen & in YouTube chapters>
     Write exactly what is spoken. Keep sentences short; one idea per sentence.
     Formula (from reference channels): HOOK (show result + numbers) -> PROOF (examples, views) ->
     WHAT YOU NEED -> STEP 1..N (screen demo) -> RESULT -> MONETIZE -> CTA (free skill / subscribe). -->

## hook | Intro
These videos get millions of views, and I made this one in ten minutes with Claude, for free. Let me show you exactly how.

## proof | Why this niche works
Channels in this niche are pulling huge numbers with almost no editing.

## step1 | Step 1: Install the skill
First, open Claude and install the skill. The link is in the description.

## result | The result
And here is the finished video.

## cta | Get the free skill
Grab the free skill in the description, and subscribe for the next one.
"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--name", required=True)
    ap.add_argument("--title", required=True)
    ap.add_argument("--voice", default="am_michael", help="Kokoro voice id (am_michael, am_adam, af_heart, af_nova, bm_george, bf_emma...)")
    a = ap.parse_args()
    P = os.path.join(ROOT, "projects", a.name)
    if os.path.exists(P):
        sys.exit(f"{P} already exists")
    for d in ("rec", "assets", "voice", "build", "out"):
        os.makedirs(os.path.join(P, d), exist_ok=True)
    with open(os.path.join(P, "script.md"), "w", encoding="utf-8") as f:
        f.write(SCRIPT.format(title=a.title))
    save_json(os.path.join(P, "edit.json"), {
        "title": a.title,
        "voice": {"provider": "kokoro", "voice": a.voice, "speed": 1.0},
        "captions": {"enabled": False},
        "music": {"mood": "hopeful", "intensity": 0.35, "volume_db": -26},
        "sfx": True,
        "brand": {"accent": "#FFD400", "accent2": "#22C55E", "channel": "YOUR CHANNEL"},
        "timeline": [
            {"section": "hook", "visuals": [{"type": "card", "style": "title", "text": a.title.upper(), "sub": "FREE METHOD"}]},
            {"section": "proof", "visuals": [{"type": "card", "style": "chapter", "text": "Why this niche works"}]},
            {"section": "step1", "visuals": [{"type": "card", "style": "chapter", "text": "Step 1"}]},
            {"section": "result", "visuals": [{"type": "card", "style": "chapter", "text": "The result"}]},
            {"section": "cta", "visuals": [{"type": "card", "style": "cta", "text": "FREE SKILL IN THE DESCRIPTION", "sub": "Subscribe for part 2"}]},
        ],
    })
    print(f"Created {P}\nNext: edit script.md, then  python tools/voice.py --project {os.path.relpath(P, ROOT)}")


if __name__ == "__main__":
    main()
