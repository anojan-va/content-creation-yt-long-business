"""tools/outro.py — append a reaction clip (e.g. a laughing-person meme) after the finished skit.

  python tools/outro.py --project projects/<slug> --clip input/laugh.mp4 [--start 0] [--dur 3.5] [--gain 0] [--fit pad|fill]

Many skit Reels end with a 2–5 s live-action reaction clip after the punchline. Use ONLY a clip the user owns or has the
rights to use (their own footage, a licensed stock clip): famous meme clips are usually copyrighted and can get a Reel
muted or removed. The clip is scaled into the video's frame (default: fitted with a blurred copy behind it), resampled
to the project fps, its audio levelled, and joined after out/<title>.mp4 -> out/<title>_outro.mp4.
"""
import argparse, json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(__file__))
from common import load_json, probe_duration, run

ap = argparse.ArgumentParser()
ap.add_argument("--project", required=True)
ap.add_argument("--clip", required=True, help="reaction clip (path, or relative to the project)")
ap.add_argument("--video", help="defaults to out/<title>.mp4")
ap.add_argument("--start", type=float, default=0.0)
ap.add_argument("--dur", type=float, default=None, help="seconds of the clip to use (default: all, max 8)")
ap.add_argument("--gain", type=float, default=0.0, help="clip audio gain in dB")
ap.add_argument("--fit", choices=["pad", "fill"], default="pad", help="pad = whole clip over a blurred copy; fill = crop to fill the frame")
a = ap.parse_args()

P = a.project
cfg = load_json(os.path.join(P, "config.json"))
title = re.sub(r"[^\w\-]+", "_", cfg.get("title") or "video").strip("_")
video = a.video or os.path.join(P, "out", f"{title}.mp4")
if not os.path.exists(video):
    sys.exit(f"finished video not found: {video} (run render.mjs and audio/mix.py first)")
clip = a.clip if os.path.exists(a.clip) else os.path.join(P, a.clip)
if not os.path.exists(clip):
    sys.exit(f"clip not found: {a.clip}")
info = json.loads(run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height", "-of", "json", video]))
vs = [s for s in info["streams"] if s["codec_type"] == "video"][0]
W, H, fps = vs["width"], vs["height"], cfg.get("fps", 30)
has_audio = "audio" in run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type", "-of", "csv=p=0", clip])
cdur = probe_duration(clip) - a.start
dur = min(a.dur or min(cdur, 8.0), cdur)
if dur <= 0.2:
    sys.exit("the clip is too short after --start")

if a.fit == "pad":
    vf = (f"[1:v]trim=start={a.start}:duration={dur},setpts=PTS-STARTPTS,fps={fps},split[c1][c2];"
          f"[c1]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},boxblur=30:2,eq=brightness=-0.08[bg];"
          f"[c2]scale={W}:-2[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1,format=yuv420p[cv]")
else:
    vf = (f"[1:v]trim=start={a.start}:duration={dur},setpts=PTS-STARTPTS,fps={fps},"
          f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},setsar=1,format=yuv420p[cv]")
af_main = "[0:a]aresample=48000,aformat=channel_layouts=stereo[ma]"
if has_audio:
    af_clip = f"[1:a]atrim=start={a.start}:duration={dur},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,volume={a.gain}dB,afade=t=out:st={max(0, dur - 0.3)}:d=0.3[ca]"
    inputs = ["-i", video, "-i", clip]
else:
    af_clip = f"[2:a]atrim=duration={dur},aresample=48000,aformat=channel_layouts=stereo[ca]"
    inputs = ["-i", video, "-i", clip, "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo"]
fc = f"{vf};{af_main};{af_clip};[0:v]fps={fps},setsar=1,format=yuv420p[mv];[mv][ma][cv][ca]concat=n=2:v=1:a=1[v][a]"
out = os.path.join(os.path.dirname(video), f"{title}_outro.mp4")
run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", fc, "-map", "[v]", "-map", "[a]",
     "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out])
print(f"outro added ({dur:.1f}s): {out}  (total {probe_duration(out):.1f}s)")
