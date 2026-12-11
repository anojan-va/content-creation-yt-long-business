"""Shared helpers: paths, JSON, ffprobe, audio decode, fonts, word lookup."""
import json, os, re, shutil, subprocess, sys

KIT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTS = os.path.join(KIT, "fonts")
SR = 48000


def die(msg):
    print("error: " + msg, file=sys.stderr)
    sys.exit(1)


def load_json(path, default=None):
    if not os.path.exists(path):
        if default is not None:
            return default
        die(f"missing {path}")
    with open(path) as f:
        return json.load(f)


def save_json(path, data):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, "w") as f:
        json.dump(data, f, indent=2)
        f.write("\n")


def need(binary):
    if not shutil.which(binary):
        die(f"{binary} not found. Install it first (see references/install.md).")


def probe(path):
    """Return dict with width, height, fps, duration, has_audio."""
    need("ffprobe")
    out = subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", path],
                         capture_output=True, text=True)
    if out.returncode != 0:
        die(f"ffprobe failed on {path}: {out.stderr.strip()}")
    info = json.loads(out.stdout)
    v = next((s for s in info["streams"] if s["codec_type"] == "video"), None)
    a = next((s for s in info["streams"] if s["codec_type"] == "audio"), None)
    res = {"duration": float(info["format"].get("duration", 0) or 0), "has_audio": a is not None}
    if v:
        num, den = (v.get("avg_frame_rate") or v.get("r_frame_rate") or "30/1").split("/")
        fps = float(num) / float(den) if float(den) else 30.0
        rot = 0
        for sd in v.get("side_data_list", []) or []:
            if "rotation" in sd:
                rot = int(sd["rotation"])
        w, h = int(v["width"]), int(v["height"])
        if abs(rot) in (90, 270):
            w, h = h, w
        res.update(width=w, height=h, fps=fps if fps > 1 else 30.0)
    return res


def load_audio(path, sr=SR, start=None, dur=None, filters=None):
    """Decode audio to mono float32 numpy at sr. Returns zeros-length array if no audio."""
    import numpy as np
    need("ffmpeg")
    cmd = ["ffmpeg", "-v", "error"]
    if start is not None:
        cmd += ["-ss", f"{start:.3f}"]
    if dur is not None:
        cmd += ["-t", f"{dur:.3f}"]
    cmd += ["-i", path, "-vn", "-ac", "1", "-ar", str(sr)]
    if filters:
        cmd += ["-af", filters]
    cmd += ["-f", "f32le", "-"]
    out = subprocess.run(cmd, capture_output=True)
    if out.returncode != 0:
        return np.zeros(0, dtype=np.float32)
    return np.frombuffer(out.stdout, dtype=np.float32).copy()


def font(weight="bold", size=40):
    from PIL import ImageFont
    names = {"regular": "Inter-Regular.otf", "semibold": "Inter-SemiBold.otf",
             "bold": "Inter-Bold.otf", "extrabold": "Inter-ExtraBold.otf"}
    path = os.path.join(FONTS, names.get(weight, "Inter-Bold.otf"))
    try:
        return ImageFont.truetype(path, int(size))
    except OSError:
        for alt in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
                    "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
                    "C:/Windows/Fonts/arialbd.ttf"):
            if os.path.exists(alt):
                return ImageFont.truetype(alt, int(size))
        return ImageFont.load_default()


def hex_rgb(c, alpha=255):
    if isinstance(c, (list, tuple)):
        return tuple(c) if len(c) == 4 else tuple(c) + (alpha,)
    c = c.lstrip("#")
    if len(c) == 3:
        c = "".join(ch * 2 for ch in c)
    r, g, b = int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16)
    a = int(c[6:8], 16) if len(c) == 8 else alpha
    return (r, g, b, a)


def norm_word(w):
    return re.sub(r"[^a-z0-9$%']", "", w.lower())


def resolve_time(t, words):
    """A time may be a number (source seconds) or '@word', '@word#2', '@two words', '@word+0.5'."""
    if isinstance(t, (int, float)):
        return float(t)
    s = str(t).strip()
    if not s.startswith("@"):
        return float(s)
    s = s[1:]
    off = 0.0
    m = re.search(r"([+-]\d+(?:\.\d+)?)$", s)
    if m:
        off = float(m.group(1))
        s = s[: m.start()]
    nth = 1
    m = re.search(r"#(\d+)$", s)
    if m:
        nth = int(m.group(1))
        s = s[: m.start()]
    target = [norm_word(x) for x in s.split()]
    target = [x for x in target if x]
    if not target:
        die(f"bad word anchor {t!r}")
    ws = [norm_word(w["word"]) for w in words]
    hits = 0
    for i in range(len(ws) - len(target) + 1):
        if ws[i:i + len(target)] == target:
            hits += 1
            if hits == nth:
                return words[i]["start"] + off
    die(f"word anchor {t!r} not found in the transcript (timeline/words.json)")


def project_paths(project):
    p = os.path.abspath(project)
    return {
        "root": p,
        "edit": os.path.join(p, "edit.json"),
        "words": os.path.join(p, "timeline", "words.json"),
        "activity": os.path.join(p, "timeline", "activity.json"),
        "cursor": os.path.join(p, "timeline", "cursor.json"),
        "build": os.path.join(p, "build"),
        "out": os.path.join(p, "out"),
    }


def project_file(project, rel):
    if rel is None:
        return None
    return rel if os.path.isabs(rel) else os.path.join(os.path.abspath(project), rel)
