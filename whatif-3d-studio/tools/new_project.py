"""tools/new_project.py — create a project folder for one video.

  python tools/new_project.py --name my-video --voice "C:/path/voiceover.mp3" [--script path] \
      --aspect 16:9|9:16 --resolution 720p|1080p|1440p|2160p [--style dusk] [--fps 24] [--captions]

  python tools/new_project.py --preset whatif --name what-if-moon [--voice file] --script narration.txt
      "What if" Reel: 9:16, 1080x1920, 30 fps, cosmic style, no letterbox, captions/titles left to the
      compositor (HyperFrames or Remotion). --voice can be omitted when tools/tts.py will generate the voice.
"""
import argparse, os, shutil, sys
sys.path.insert(0, os.path.dirname(__file__))
from common import probe_duration, save_json

ap = argparse.ArgumentParser()
ap.add_argument("--name", required=True)
ap.add_argument("--voice", help="voiceover audio (omit when tools/tts.py will generate it)")
ap.add_argument("--preset", choices=["whatif"], help="whatif = 9:16 1080p 30fps cosmic-style 3D reel defaults")
ap.add_argument("--script")
ap.add_argument("--aspect", default=None, choices=["16:9", "9:16"])
ap.add_argument("--resolution", default="1080p", choices=["720p", "1080p", "1440p", "2160p", "4k"])
ap.add_argument("--style", default=None)
ap.add_argument("--fps", type=int, default=None)
ap.add_argument("--title", default="")
ap.add_argument("--captions", action="store_true", help="burn word-by-word captions (recommended for 9:16)")
a = ap.parse_args()
reels = a.preset == "whatif"
a.aspect = a.aspect or ("9:16" if reels else "16:9")
a.style = a.style or ("cosmic" if reels else "dusk")
a.fps = a.fps or (30 if reels else 24)

root = os.path.join("projects", a.name)
for d in ["input", "timeline", "story", "scenes/sets", "scenes/shots", "build", "out", "audio"]:
    os.makedirs(os.path.join(root, d), exist_ok=True)
voice_dst = None
if a.voice:
    voice_dst = os.path.join("input", "voiceover" + os.path.splitext(a.voice)[1].lower())
    shutil.copy2(a.voice, os.path.join(root, voice_dst))
script_dst = None
if a.script:
    script_dst = os.path.join("input", "script" + os.path.splitext(a.script)[1].lower())
    shutil.copy2(a.script, os.path.join(root, script_dst))
dur = probe_duration(os.path.join(root, voice_dst)) if voice_dst else 0.0
cfg = {"title": a.title or a.name, "aspect": a.aspect, "resolution": a.resolution, "fps": a.fps, "style": a.style,
       "voiceover": voice_dst.replace("\\", "/") if voice_dst else None, "script": script_dst.replace("\\", "/") if script_dst else None,
       "duration": round(dur, 3), "captions": bool(a.captions), "bars": None, "fadeIn": 0.5, "fadeOut": 0.8,
       "music": {"enabled": True, "gainDb": -17}, "sfx": {"enabled": True, "gainDb": -6}, "loudness": -14}
if reels:
    # Reels UI covers roughly the top 14% and bottom 35% of the screen: keep captions above the caption/CTA area.
    # captions, the hook title, progress bar and end card are added by the compositor (tools/compose.mjs);
    # set "captions": true here only to burn the engine's own captions instead.
    cfg.update({"preset": "whatif", "bars": "none", "fadeIn": 0, "fadeOut": 0.4, "captions": False,
                "compositor": "hyperframes", "hook": None, "captionStyle": {"y": 0.7, "max": 3, "size": 92},
                "music": {"enabled": True, "gainDb": -19}, "sfx": {"enabled": True, "gainDb": -5}})
save_json(os.path.join(root, "config.json"), cfg)
print(f"created {root}  (voiceover {dur:.1f}s, {a.aspect} {a.resolution} @ {a.fps}fps, style {a.style})" + ("  [whatif preset]" if reels else ""))
if voice_dst is None:
    print("no voiceover yet: run tools/tts.py --project " + root + " to generate it from the narration script (NARRATOR: lines)")
if reels and dur > 90:
    print(f"note: {dur:.0f}s is long for a Reel; 30-60 s What-If reels perform best (90 s is the usual cap for Reels distribution).")
