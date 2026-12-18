"""Shared helpers for Tutorial Studio (paths, fonts, ffmpeg, JSON)."""
import json
import os
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = os.path.dirname(ROOT)
FONTS = os.path.join(ROOT, "assets", "fonts")
SFX_DIR = os.path.join(REPO, "aitrends-2d-studio", "library", "sounds", "preview")
MUSIC_PY = os.path.join(REPO, "aitrends-2d-studio", "audio", "music.py")
W, H, FPS = 1920, 1080, 30


def font(name="Poppins-ExtraBold.ttf", size=64):
    from PIL import ImageFont
    p = os.path.join(FONTS, name)
    if name.startswith("Montserrat"):
        f = ImageFont.truetype(os.path.join(FONTS, "Montserrat.ttf"), size)
        try:
            f.set_variation_by_name("Black")
        except Exception:
            pass
        return f
    return ImageFont.truetype(p, size)


def run(cmd, quiet=True):
    """Run a command; on failure print its stderr tail and exit."""
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        sys.stderr.write("FAILED: " + " ".join(map(str, cmd))[:1500] + "\n" + r.stderr[-3000:] + "\n")
        sys.exit(1)
    if not quiet:
        print(r.stdout)
    return r.stdout


def ffprobe_duration(path):
    out = run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", path])
    return float(out.strip())


def ffprobe_size(path):
    out = run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
               "-of", "csv=p=0", path])
    w, h = out.strip().split("\n")[0].split(",")[:2]
    return int(w), int(h)


def has_audio(path):
    out = run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", path])
    return bool(out.strip())


def load_json(p):
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def save_json(p, data):
    os.makedirs(os.path.dirname(os.path.abspath(p)), exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)


def hexrgb(h, a=255):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (a,)


def ts(sec):
    """Seconds -> YouTube chapter timestamp (m:ss or h:mm:ss)."""
    sec = int(round(sec))
    h, m, s = sec // 3600, (sec % 3600) // 60, sec % 60
    return f"{h}:{m:02d}:{s:02d}" if h else f"{m:02d}:{s:02d}"


def need(tool):
    if not shutil.which(tool):
        sys.exit(f"{tool} not found on PATH")
