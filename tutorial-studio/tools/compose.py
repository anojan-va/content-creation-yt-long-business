"""Tutorial editor: edit.json + voice/sections.json -> out/<slug>.mp4 (+ chapters, captions, timeline).

  python tools/compose.py --project projects/<slug>                 # full render
  python tools/compose.py --project projects/<slug> --only hook,step1   # render just these sections (preview)
  python tools/compose.py --project projects/<slug> --stills         # one PNG per visual -> build/stills/ (fast QC)

edit.json "timeline": one entry per script section (in order). Each entry:
  {"section": "<id from script.md>",        # duration = that section's narration (+ "pad" seconds, default 0.2)
   "dur": 3,                                 # ...or a fixed duration for an un-narrated entry (no "section")
   "chapter": "Override chapter title" | false,
   "visuals": [ ...played back to back; give "dur" to some, the rest share what's left... ]}

Visual types (all coordinates are in a 1920x1080 frame):
  card     {"style": "title|chapter|cta|stat", "text": "BIG *ACCENT* words", "sub": "small pill", "label": "STEP 2"}
  clip     {"src": "rec/demo.mp4", "in": 4.0, "out": 30.5, "speed": null, "fit": "auto|cover|contain|blur",
            "keep_audio": false, "volume": 1.0, "max_speed": 2.5, "auto_zoom": false,
            "zooms": [{"t": 2.0, "dur": 3, "rect": [x, y, w, h]} | {"t":..,"dur":..,"at":[cx,cy],"z":1.8}],
            "highlights": [{"t": 1, "dur": 2, "rect": [x, y, w, h]}],
            "callouts": [{"t": 1.2 | "w:paste", "dur": 2.5, "text": "Paste the *skill* here",
                          "pos": [x, y] | "top|bottom|center|top-left|top-right|bottom-left|bottom-right",
                          "style": "box|dark|big", "arrow_to": [x, y]}
                         | {"anim": "assets/anim/x.svg|x.json|x.mov", "t": "w:free", "dur": 3, "pos": ..., "w": 500,
                            "loop": false, "sfx": "pop"}]}      # animated SVG / Lottie, auto-rendered with alpha
  image    {"src": "assets/x.png", "kenburns": true, "fit": "blur", "callouts": [...]}
  grid     {"title": "These channels get *millions*", "card_aspect": "9:16|16:9|1:1",
            "items": [{"src": "assets/a.mp4", "label": "Zelva", "views": "903K"}, ...], "callouts": [...]}
  motion   {"layout": "kinetic|stat|list|compare|media|wall|fan|doc|question|cta", ...}  HyperFrames/GSAP motion graphics
           (see tools/motion.py). Any visual may set "sfx_cues": [[t, "pop", -12], ...] (sounds for events baked into a clip),
           "tr": "smoothleft|zoomin|fadewhite|cut|..." = transition INTO it,
           and "captions": false to hide word captions while it is on screen.
Callout/zoom "t" is seconds from the visual's start, or "w:<word>" / "w:<word>#2" = when that word is spoken.
"""
import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from common import ROOT as ROOT_DIR, FONTS, FPS, H, MUSIC_PY, SFX_DIR, W, ffprobe_duration, ffprobe_size, has_audio, load_json, run, save_json, ts  # noqa: E402
import gfx  # noqa: E402
import motion  # noqa: E402
from PIL import Image, ImageDraw  # noqa: E402

VENC = ["-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", "-r", str(FPS)]
AENC = ["-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2"]
EPS = 1e-3


# ---------------------------------------------------------------- helpers
def word_time(spec, words, vstart_in_section):
    """'w:paste#2' -> seconds relative to the visual start."""
    m = re.match(r"w:([^#]+)(?:#(\d+))?", spec)
    if not m or not words:
        return 0.0
    target, nth, k = re.sub(r"[^a-z0-9]", "", m.group(1).lower()), int(m.group(2) or 1), 0
    for w in words:
        if re.sub(r"[^a-z0-9]", "", w["w"].lower()) == target:
            k += 1
            if k == nth:
                return max(0.0, w["s"] - vstart_in_section)
    print(f"  ! word '{target}' not found; using 0")
    return 0.0


def tval(v, words, vstart):
    return word_time(v, words, vstart) if isinstance(v, str) else float(v)


def fit_chain(src_w, src_h, fit, label_in, label_out):
    """Filter chain that fits [label_in] into 1920x1080 -> [label_out]."""
    ar, far = src_w / src_h, W / H
    if fit == "auto":
        fit = "cover" if abs(ar - far) / far < 0.04 else "blur"
    if fit == "cover":
        return f"[{label_in}]scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H},setsar=1[{label_out}]"
    if fit == "contain":
        return (f"[{label_in}]scale={W}:{H}:force_original_aspect_ratio=decrease:flags=lanczos,"
                f"pad={W}:{H}:(ow-iw)/2:(oh-ih)/2:color=0x0b0b14,setsar=1[{label_out}]")
    return (f"[{label_in}]split[{label_out}a][{label_out}b];"
            f"[{label_out}a]scale={W // 4}:{H // 4}:force_original_aspect_ratio=increase,crop={W // 4}:{H // 4},boxblur=12:3,"
            f"eq=brightness=-0.18:saturation=1.2,scale={W}:{H}[{label_out}bg];"
            f"[{label_out}b]scale={W}:{H - 40}:force_original_aspect_ratio=decrease:flags=lanczos[{label_out}fg];"
            f"[{label_out}bg][{label_out}fg]overlay=(W-w)/2:(H-h)/2,setsar=1[{label_out}]")


def zoom_chain(zooms, label_in, label_out):
    """Smooth eased zoom-ins via zoompan on a 2x-upscaled frame (sub-pixel smooth)."""
    if not zooms:
        return f"[{label_in}]null[{label_out}]"
    r = 0.45
    zt, xt, yt = [], [], []
    for z in zooms:
        a, b = z["t"], z["t"] + z["dur"]
        if "rect" in z:
            x, y, w, h = z["rect"]
            cx, cy = x + w / 2, y + h / 2
            zz = z.get("z") or max(1.15, min(2.6, 0.82 * min(W / max(w, 1), H / max(h, 1))))
        else:
            (cx, cy), zz = z["at"], z.get("z", 1.7)
        u = f"min(clip((it-{a:.3f})/{r},0,1),clip(({b:.3f}-it)/{r},0,1))"
        e = f"({u})*({u})*(3-2*({u}))"
        zt.append(f"{zz - 1:.4f}*{e}")
        xt.append(f"{e}*({cx * 2:.1f}-{W})")
        yt.append(f"{e}*({cy * 2:.1f}-{H})")
    Z = "1+" + "+".join(zt)
    CX = f"({W}+" + "+".join(xt) + ")"
    CY = f"({H}+" + "+".join(yt) + ")"
    return (f"[{label_in}]scale={W * 2}:{H * 2}:flags=lanczos,"
            f"zoompan=z='{Z}':x='clip({CX}-iw/zoom/2,0,iw-iw/zoom)':y='clip({CY}-ih/zoom/2,0,ih-ih/zoom)'"
            f":d=1:s={W}x{H}:fps={FPS},setsar=1[{label_out}]")


CAPTIONS_ON = False  # set in main(); lifts bottom callouts above the caption line
POS = {"top": (0.5, 0.11), "bottom": (0.5, 0.86), "center": (0.5, 0.5), "top-left": (0.05, 0.08),
       "top-right": (0.95, 0.08), "bottom-left": (0.05, 0.86), "bottom-right": (0.95, 0.86)}


def callout_inputs(callouts, accent, words, vstart, D, bdir, sfx_out, abs_t0):
    """Render callout PNGs; return list of (png, x, y, t0, t1)."""
    res = []
    for i, c in enumerate(callouts or []):
        t0 = tval(c.get("t", 0), words, vstart)
        if c.get("anim"):
            mov, aw, ah = anim_video(c["anim"], os.path.dirname(bdir), bdir)
            w = int(c.get("w", aw)) // 2 * 2
            h = int(round(ah * w / aw)) // 2 * 2
            t1 = min(D, t0 + float(c.get("dur", 3.0)))
            pos = c.get("pos", "center")
            if isinstance(pos, str):
                fx, fy = POS[pos]
                if CAPTIONS_ON and fy > 0.8:
                    fy = 0.70
                x = fx * W - w * (0.5 if fx == 0.5 else (0 if fx < 0.5 else 1))
                y = fy * H - h * (0.5 if fy in (0.5, 0.11, 0.86, 0.70) else (0 if fy < 0.5 else 1))
            else:
                x, y = pos
            res.append((mov, int(x), int(y), t0, t1, "anim", w, bool(c.get("loop"))))
            sfx_out.append((abs_t0 + t0, c.get("sfx", "pop"), -10))
            continue
        img = gfx.callout_png(c["text"], c.get("style", "box"), accent)
        t1 = min(D, t0 + float(c.get("dur", 2.5)))
        pos = c.get("pos", "top")
        if isinstance(pos, str):
            fx, fy = POS[pos]
            if CAPTIONS_ON and fy > 0.8:
                fy = 0.70
            x = fx * W - img.width * (0.5 if fx == 0.5 else (0 if fx < 0.5 else 1))
            y = fy * H - img.height * (0.5 if fy in (0.5, 0.11, 0.86, 0.70) else (0 if fy < 0.5 else 1))
        else:
            x, y = pos
        if c.get("arrow_to"):
            full = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            full.alpha_composite(img, (int(x), int(y)))
            sx = x + img.width / 2
            tx, ty = c["arrow_to"]
            sy = y + img.height if ty > y + img.height else y
            gfx.arrow(full, (sx, sy), (tx, ty), accent)
            img, x, y = full, 0, 0
        p = os.path.join(bdir, f"co_{hashlib.md5(json.dumps(c, sort_keys=True).encode()).hexdigest()[:10]}.png")
        img.save(p)
        res.append((p, int(x), int(y), t0, t1, "png", 0, False))
        sfx_out.append((abs_t0 + t0, "pop", -10))
    return res


def anim_video(src, P, bdir):
    """An .svg/.json (Lottie) animation -> cached transparent .mov via tools/anim_render.mjs; also accepts .mov/.webm."""
    path = src if os.path.isabs(src) else next((c for c in (os.path.join(P, src), os.path.join(ROOT_DIR, src)) if os.path.exists(c)), None)
    if not path:
        sys.exit(f"animation not found: {src}")
    if path.endswith((".svg", ".json")):
        key = hashlib.md5((path + str(os.path.getmtime(path))).encode()).hexdigest()[:10]
        out = os.path.join(bdir, "anim", f"{os.path.splitext(os.path.basename(path))[0]}_{key}")
        if not os.path.exists(out + ".mov"):
            os.makedirs(os.path.dirname(out), exist_ok=True)
            run(["node", os.path.join(ROOT_DIR, "tools", "anim_render.mjs"), "--in", path, "--out", out + ".mov"])
        path = out + ".mov"
    w, h = ffprobe_size(path)
    return path, w, h


def callout_input_args(co, D):
    p, kind, loop = co[0], co[5], co[7]
    if kind == "anim":
        return (["-stream_loop", "-1"] if loop else []) + ["-i", p]
    return ["-loop", "1", "-framerate", str(FPS), "-t", f"{D + 0.5:.3f}", "-i", p]


def overlay_callouts(fc, base, cos, first_input_idx):
    for k, (p, x, y, t0, t1, kind, w, loop) in enumerate(cos):
        ii = first_input_idx + k
        if kind == "anim":
            fc.append(f"[{ii}:v]format=rgba,scale={w}:-2:flags=lanczos,setpts=PTS-STARTPTS+{t0:.3f}/TB,"
                      f"fade=out:st={max(t0, t1 - 0.2):.3f}:d=0.2:alpha=1[co{k}]")
        else:
            fc.append(f"[{ii}:v]format=rgba,fade=in:st={t0:.3f}:d=0.18:alpha=1,fade=out:st={max(t0, t1 - 0.18):.3f}:d=0.18:alpha=1[co{k}]")
        fc.append(f"[{base}][co{k}]overlay={x}:{y}:enable='between(t,{t0:.3f},{t1:.3f})'[cb{k}]")
        base = f"cb{k}"
    return base


def encode(inputs, fc, vlabel, alabel, D, out):
    with open(out + ".fc.txt", "w") as f:
        f.write(";\n".join(fc))
    cmd = ["ffmpeg", "-y", "-v", "error"] + inputs + ["-filter_complex_script", out + ".fc.txt",
                                                     "-map", f"[{vlabel}]", "-map", alabel, "-t", f"{D:.3f}"] + VENC + AENC + [out]
    run(cmd)


# ---------------------------------------------------------------- visuals
def card_png(v, brand, path):
    acc, acc2 = brand.get("accent", "#FFD400"), brand.get("accent2", "#22C55E")
    style = v.get("style", "chapter")
    if style == "cta":
        img = gfx.gradient(W, H, "#111111", "#2a2a2a", glow=acc)
    else:
        img = gfx.gradient(W, H, v.get("bg1", "#0b0b14"), v.get("bg2", "#23164f"), glow=v.get("glow", "#3b1d8f"))
    d = ImageDraw.Draw(img)
    if style == "title":
        gfx.text_block(img, (140, 200, W - 280, 560), v["text"], accent=acc, stroke=6, start=190)
        if v.get("sub"):
            gfx.pill(img, (W / 2, 820), v["sub"], bg=acc, size=56, center=True)
    elif style == "chapter":
        lab = v.get("label")
        d.rectangle((0, 0, 26, H), fill=acc)
        if lab:
            gfx.pill(img, (150, 330), lab, bg=acc, size=52)
        gfx.text_block(img, (150, 430, W - 300, 380), v["text"], accent=acc, stroke=4, align="left", start=150)
    elif style == "stat":
        gfx.text_block(img, (140, 220, W - 280, 420), v["text"], accent=acc, stroke=8, start=300, max_lines=1)
        if v.get("sub"):
            gfx.text_block(img, (240, 660, W - 480, 160), v["sub"], name=gfx.BOLD, fill="#E6E6F0", accent=acc, start=70, max_lines=2)
    elif style == "cta":
        gfx.text_block(img, (140, 220, W - 280, 480), v["text"], fill="#FFFFFF", accent=acc, stroke=6, start=170)
        if v.get("sub"):
            gfx.pill(img, (W / 2, 790), v["sub"], bg=acc2, fg="#000000", size=54, center=True)
    if brand.get("channel") and style in ("title", "cta"):
        gfx.pill(img, (60, 50), brand["channel"], bg="#FFFFFF", fg="#000000", size=30, shadow=False)
    img.convert("RGB").save(path)


def render_card(v, D, brand, out, bdir, sfx, t_abs, words, vstart):
    png = out + ".png"
    card_png(v, brand, png)
    sfx.append((t_abs, "whoosh", -8))
    cos = callout_inputs(v.get("callouts"), brand.get("accent", "#FFD400"), words, vstart, D, bdir, sfx, t_abs)
    inputs = ["-loop", "1", "-framerate", str(FPS), "-t", f"{D + 0.5:.3f}", "-i", png]
    fc = [f"[0:v]scale={W * 2}:{H * 2},zoompan=z='1.0+0.035*min(it/{max(D, 0.5):.3f},1)':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s={W}x{H}:fps={FPS},"
          f"fade=in:st=0:d=0.12,setsar=1[v0]"]
    for co in cos:
        inputs += callout_input_args(co, D)
    base = overlay_callouts(fc, "v0", cos, 1)
    inputs += ["-f", "lavfi", "-t", f"{D:.3f}", "-i", "anullsrc=r=48000:cl=stereo"]
    encode(inputs, fc, base, f"{1 + len(cos)}:a", D, out)


def render_clip(v, D, brand, out, bdir, sfx, t_abs, words, vstart, P, is_image=False):
    src = os.path.join(P, v["src"])
    sw, sh = ffprobe_size(src)
    inputs, fc = [], []
    if is_image:
        inputs += ["-loop", "1", "-framerate", str(FPS), "-t", f"{D + 0.5:.3f}", "-i", src]
        fc.append(f"[0:v]fps={FPS},setpts=PTS-STARTPTS[raw]")
        speed = 1.0
        a_in = None
    else:
        dur = ffprobe_duration(src)
        t_in = float(v.get("in", 0))
        t_out = float(v.get("out", dur))
        srcd = max(0.1, t_out - t_in)
        speed = v.get("speed")
        if speed is None:
            speed = 1.0
            if srcd > D + EPS and v.get("max_speed", 2.5) > 1:
                speed = min(srcd / D, float(v.get("max_speed", 2.5)))
        inputs += ["-ss", f"{t_in:.3f}", "-t", f"{srcd:.3f}", "-i", src]
        hold = max(0.0, D - srcd / speed) + 0.5
        fc.append(f"[0:v]fps={FPS},setpts=(PTS-STARTPTS)/{speed:.5f},tpad=stop_mode=clone:stop_duration={hold:.3f}[raw]")
        a_in = v.get("keep_audio") and has_audio(src)
    fc.append(fit_chain(sw, sh, v.get("fit", "auto"), "raw", "fit"))
    base = "fit"
    # highlights (drawn before zoom so they zoom with the content)
    for i, hl in enumerate(v.get("highlights", [])):
        t0 = tval(hl.get("t", 0), words, vstart)
        t1 = t0 + float(hl.get("dur", 2))
        x, y, w, h = hl["rect"]
        col = brand.get("accent", "#FFD400").lstrip("#")
        fc.append(f"[{base}]drawbox=x={x}:y={y}:w={w}:h={h}:color=0x{col}@1:t=7:enable='between(t,{t0:.3f},{t1:.3f})'[hl{i}]")
        base = f"hl{i}"
    zooms = []
    for z in v.get("zooms", []):
        zz = dict(z)
        zz["t"] = tval(z.get("t", 0), words, vstart)
        zz["dur"] = float(z.get("dur", 2.5))
        zooms.append(zz)
    if v.get("auto_zoom") and not is_image:
        ev = load_json(src + ".events.json") if os.path.exists(src + ".events.json") else {"events": [], "viewport": [sw, sh]}
        vw, vh = ev.get("viewport", [sw, sh])
        k = min(W / vw, H / vh)
        for e in ev["events"]:
            t = (e["t"] - float(v.get("in", 0))) / speed - 0.35
            if 0 <= t < D - 0.5 and e["kind"] in ("click", "type", "highlight"):
                if zooms and t < zooms[-1]["t"] + zooms[-1]["dur"] + 0.2:
                    zooms[-1]["dur"] = max(zooms[-1]["dur"], t + 2.0 - zooms[-1]["t"])
                    continue
                zooms.append({"t": t, "dur": 2.2, "at": [e["x"] * k, e["y"] * k], "z": v.get("auto_zoom_level", 1.6)})
    if zooms:
        fc.append(zoom_chain(zooms, base, "zm"))
        base = "zm"
    elif is_image and v.get("kenburns", True):
        fc.append(f"[{base}]scale={W * 2}:{H * 2},zoompan=z='1.0+0.07*min(it/{max(D, 0.5):.3f},1)':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s={W}x{H}:fps={FPS},setsar=1[kb]")
        base = "kb"
    cos = callout_inputs(v.get("callouts"), brand.get("accent", "#FFD400"), words, vstart, D, bdir, sfx, t_abs)
    for co in cos:
        inputs += callout_input_args(co, D)
    base = overlay_callouts(fc, base, cos, 1)
    if a_in:
        vol = float(v.get("volume", 1.0))
        tempo = []
        s = speed
        while s > 2.0:
            tempo.append("atempo=2.0"); s /= 2.0
        tempo.append(f"atempo={s:.5f}")
        fc.append(f"[0:a]aresample=48000,{','.join(tempo)},volume={vol},apad,aformat=channel_layouts=stereo[aout]")
        alabel = "[aout]"
    else:
        inputs += ["-f", "lavfi", "-t", f"{D:.3f}", "-i", "anullsrc=r=48000:cl=stereo"]
        alabel = f"{1 + len(cos)}:a"
    encode(inputs, fc, base, alabel, D, out)


def render_grid(v, D, brand, out, bdir, sfx, t_abs, words, vstart, P):
    items = v["items"]
    n = len(items)
    acc = brand.get("accent", "#FFD400")
    asp = {"9:16": 9 / 16, "16:9": 16 / 9, "1:1": 1.0, "4:5": 0.8}[v.get("card_aspect", "9:16")]
    top = 200 if v.get("title") else 90
    gap = 46
    avail_w, avail_h = W - 160, H - top - 90
    ch = avail_h
    cw = ch * asp
    if cw * n + gap * (n - 1) > avail_w:
        cw = (avail_w - gap * (n - 1)) / n
        ch = cw / asp
    cw, ch = int(cw) // 2 * 2, int(ch) // 2 * 2
    x0 = (W - (cw * n + gap * (n - 1))) / 2
    y0 = top + (avail_h - ch) / 2
    bg = gfx.gradient(W, H, "#0b0b14", "#23164f", glow="#3b1d8f")
    if v.get("title"):
        gfx.text_block(bg, (100, 30, W - 200, 150), v["title"], accent=acc, stroke=4, start=110, max_lines=1)
    over = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(over)
    pos = []
    for i, it in enumerate(items):
        x, y = int(x0 + i * (cw + gap)), int(y0)
        pos.append((x, y))
        od.rounded_rectangle((x - 5, y - 5, x + cw + 5, y + ch + 5), 30, outline="#FFFFFF", width=6)
        if it.get("label"):
            gfx.pill(over, (x + 18, y + 18), it["label"], bg="#FFFFFF", fg="#000000", size=max(22, int(cw / 12)), shadow=False)
        if it.get("views"):
            gfx.views_badge(over, (x + 22, y + ch - 62), it["views"], size=max(26, int(cw / 10)))
    bgp, ovp, mp = out + ".bg.png", out + ".ov.png", out + ".mask.png"
    bg.convert("RGB").save(bgp)
    over.save(ovp)
    gfx.round_mask(cw, ch, 26).save(mp)
    inputs = ["-loop", "1", "-framerate", str(FPS), "-t", f"{D + 0.5:.3f}", "-i", bgp,
              "-loop", "1", "-framerate", str(FPS), "-t", f"{D + 0.5:.3f}", "-i", ovp,
              "-loop", "1", "-framerate", str(FPS), "-t", f"{D + 0.5:.3f}", "-i", mp]
    fc = ["[0:v]fps=30,format=rgba[b0]", f"[2:v]format=gray,scale={cw}:{ch},split={n}" + "".join(f"[m{i}]" for i in range(n))]
    base = "b0"
    stagger = float(v.get("stagger", 0.3))
    for i, it in enumerate(items):
        src = os.path.join(P, it["src"])
        ii = 3 + i
        if src.lower().endswith((".png", ".jpg", ".jpeg", ".webp")):
            inputs += ["-loop", "1", "-framerate", str(FPS), "-t", f"{D + 0.5:.3f}", "-i", src]
        else:
            inputs += ["-stream_loop", "-1", "-ss", f"{float(it.get('in', 0)):.3f}", "-t", f"{D + 0.5:.3f}", "-i", src]
        t0 = i * stagger
        fc.append(f"[{ii}:v]fps={FPS},setpts=PTS-STARTPTS,scale={cw}:{ch}:force_original_aspect_ratio=increase:flags=lanczos,crop={cw}:{ch},format=rgba[c{i}]")
        fc.append(f"[c{i}][m{i}]alphamerge,fade=in:st={t0:.2f}:d=0.25:alpha=1[r{i}]")
        fc.append(f"[{base}][r{i}]overlay={pos[i][0]}:{pos[i][1]}:enable='gte(t,{t0:.2f})'[g{i}]")
        base = f"g{i}"
        sfx.append((t_abs + t0, "pop", -12))
    fc.append(f"[1:v]format=rgba,fade=in:st={(n - 1) * stagger:.2f}:d=0.3:alpha=1[ovl]")
    fc.append(f"[{base}][ovl]overlay=0:0,format=yuv420p[gr]")
    base = "gr"
    cos = callout_inputs(v.get("callouts"), acc, words, vstart, D, bdir, sfx, t_abs)
    first = sum(1 for x in inputs if x == "-i")
    for co in cos:
        inputs += callout_input_args(co, D)
    base = overlay_callouts(fc, base, cos, first)
    nin = sum(1 for x in inputs if x == "-i")
    inputs += ["-f", "lavfi", "-t", f"{D:.3f}", "-i", "anullsrc=r=48000:cl=stereo"]
    encode(inputs, fc, base, f"{nin}:a", D, out)


# ---------------------------------------------------------------- captions
def ass_captions(entries, accent, path, size=78):
    def at(s):
        h, m = int(s // 3600), int(s % 3600 // 60)
        return f"{h}:{m:02d}:{s % 60:05.2f}"
    acc = accent.lstrip("#")
    bgr = acc[4:6] + acc[2:4] + acc[0:2]
    head = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Anton,{size},&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,0,0,0,0,100,100,1,0,1,6,2,2,80,80,70,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    lines = []
    for off, words in entries:
        chunks, cur = [], []
        for w in words:
            if cur and (len(cur) >= 4 or w["s"] - cur[-1]["e"] > 0.35 or re.search(r"[.!?,:;]$", cur[-1]["w"])):
                chunks.append(cur); cur = []
            cur.append(w)
        if cur:
            chunks.append(cur)
        for ch in chunks:
            for i, w in enumerate(ch):
                s = off + w["s"]
                e = off + (ch[i + 1]["s"] if i + 1 < len(ch) else w["e"] + 0.15)
                txt = " ".join((f"{{\\c&H{bgr}&\\fscx112\\fscy112}}{x['w'].upper()}{{\\c&HFFFFFF&\\fscx100\\fscy100}}" if j == i else x["w"].upper())
                               for j, x in enumerate(ch))
                if i == 0:
                    txt = "{\\fscx60\\fscy60\\t(0,110,\\fscx100\\fscy100)}" + txt
                lines.append(f"Dialogue: 0,{at(s)},{at(e)},Cap,,0,0,0,,{txt}")
    with open(path, "w", encoding="utf-8") as f:
        f.write(head + "\n".join(lines) + "\n")


# ---------------------------------------------------------------- transitions
TR_DUR = {"hblur": 0.3, "pixelize": 0.36, "smoothleft": 0.32, "cut": 0.034, "zoomin": 0.45, "fadewhite": 0.3, "fadeblack": 0.4, "circleopen": 0.45, "radial": 0.45, "dissolve": 0.4}
TR_SFX = {"pixelize": ("glitch", -12), "hblur": ("whoosh", -11), "cut": None, "fadewhite": ("flash", -12), "zoomin": ("whoosh", -9), "circleopen": ("swish", -11)}
AUTO_IN = ["smoothleft", "smoothup", "slideleft", "wipeleft", "smoothright", "coverup"]


def pick_transition(v, k, first_in_section, si):
    tr = v.get("tr")
    if not tr:
        tr = (["zoomin", "circleopen", "fadewhite"][si % 3]) if first_in_section else AUTO_IN[k % len(AUTO_IN)]
    return tr, TR_DUR.get(tr, 0.32)


def caption_on(v):
    if "captions" in v:
        return bool(v["captions"])
    t = v.get("type", "clip")
    if t == "motion":
        return motion.CAPTION_DEFAULT.get(v.get("layout", "kinetic"), True)
    return t != "card"


# ---------------------------------------------------------------- main
def section_music(mus, plan, total, bdir):
    """Music bed that follows the story: a mood per section (crossfaded) and 'drops' (music cut out before a reveal).
    edit.json music: {"sections": {"hook": {"mood": "tension", "intensity": 0.5}, ...}, "mood": <fallback>,
                      "drops": [{"section": "hook", "at": "w:but#1", "dur": 1.5, "lead": 0.4}]}"""
    parts, filt, inputs = [], [], []
    for pe in plan:
        spec = mus["sections"].get(pe["sid"]) or {"mood": mus.get("mood", "mystery"), "intensity": mus.get("intensity", 0.35)}
        mood, inten = spec["mood"], float(spec.get("intensity", 0.4))
        src = os.path.join(bdir, f"music_{mood}_{int(inten * 100)}_{int(total) + 4}.wav")
        if not os.path.exists(src):
            print(f"generating music ({mood} {inten})...")
            run([sys.executable, MUSIC_PY, "--mood", mood, "--intensity", str(inten), "--dur", f"{total + 4:.1f}", "--out", src])
        k = len(inputs) // 2; inputs += ["-i", src]
        a, d = pe["start"], pe["dur"] + 1.0
        fi = "" if k == 0 else "afade=t=in:d=0.8,"
        filt.append(f"[{k}:a]atrim={a:.3f}:{a + d:.3f},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,"
                    f"{fi}afade=t=out:st={d - 1.0:.3f}:d=1.0,adelay={int(a * 1000)}|{int(a * 1000)}[m{k}]")
        parts.append(f"[m{k}]")
    dips = []
    for dr in mus.get("drops", []):
        pe = next((x for x in plan if x["sid"] == dr["section"]), None)
        if not pe:
            continue
        t0 = pe["start"] + tval(dr["at"], pe["words"], 0) - float(dr.get("lead", 0.4))
        dips.append((t0, t0 + float(dr.get("dur", 1.5))))
    vol = "+".join(f"between(t,{x:.3f},{y:.3f})" for x, y in dips)
    tail = f",volume='if({vol},0.04,1)':eval=frame" if dips else ""
    filt.append(f"{''.join(parts)}amix=inputs={len(parts)}:normalize=0:dropout_transition=0,atrim=0:{total + 1:.3f}{tail}[out]")
    out = os.path.join(bdir, "music_bed.wav")
    run(["ffmpeg", "-y", "-v", "error"] + inputs + ["-filter_complex", ";".join(filt), "-map", "[out]", out])
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True)
    ap.add_argument("--only", help="comma list of section ids to render (preview)")
    ap.add_argument("--stills", action="store_true", help="QC: one mid-point PNG per visual")
    ap.add_argument("--force", action="store_true", help="ignore segment cache")
    a = ap.parse_args()
    P = os.path.abspath(a.project)
    slug = os.path.basename(P)
    cfg = load_json(os.path.join(P, "edit.json"))
    brand = cfg.get("brand", {})
    global CAPTIONS_ON
    CAPTIONS_ON = bool(cfg.get("captions", {}).get("enabled"))
    secs = {}
    sj = os.path.join(P, "voice", "sections.json")
    if os.path.exists(sj):
        secs = {s["id"]: s for s in load_json(sj)}
    bdir = os.path.join(P, "build")
    os.makedirs(bdir, exist_ok=True)
    os.makedirs(os.path.join(P, "out"), exist_ok=True)
    only = set(a.only.split(",")) if a.only else None

    plan, t = [], 0.0
    for ei, ent in enumerate(cfg["timeline"]):
        sid = ent.get("section")
        if only and sid not in only:
            continue
        if sid:
            if sid not in secs:
                sys.exit(f"section '{sid}' has no narration: run tools/voice.py first (or fix the id)")
            S = secs[sid]
            dur = S["dur"] + float(ent.get("pad", 0.2))
            words = S.get("words", [])
            title = ent.get("chapter", S.get("title"))
        else:
            dur, words, title = float(ent["dur"]), [], ent.get("chapter", False)
        vis = ent["visuals"]
        fixed = sum(float(v["dur"]) for v in vis if "dur" in v)
        free = [v for v in vis if "dur" not in v]
        rest = max(0.0, dur - fixed)
        if fixed > dur + EPS and not free:
            dur = fixed
        each = rest / len(free) if free else 0
        vt = 0.0
        vplan = []
        for v in vis:
            d = float(v["dur"]) if "dur" in v else each
            if d < 0.3:
                print(f"  ! [{sid}] visual {v.get('type')} gets only {d:.2f}s")
                d = max(d, 0.3)
            vplan.append((v, d, vt))
            vt += d
        dur = vt
        plan.append({"entry": ent, "sid": sid, "start": t, "dur": dur, "words": words, "title": title, "visuals": vplan})
        t += dur
    total = t
    print(f"timeline: {len(plan)} entries, {total:.1f}s ({ts(total)})")

    # flatten visuals; transition INTO each visual k>0 overlaps the tail of visual k-1
    flat = []
    for pi, pe in enumerate(plan):
        for vi, (v, d, vst) in enumerate(pe["visuals"]):
            flat.append({"pi": pi, "vi": vi, "v": v, "d": d, "vst": vst, "t": pe["start"] + vst, "pe": pe})
    for k, f in enumerate(flat):
        if k == 0:
            f["tr"], f["trd"] = None, 0.0
        else:
            f["tr"], f["trd"] = pick_transition(f["v"], k, f["vi"] == 0, f["pi"])
    for k, f in enumerate(flat):
        f["tail"] = flat[k + 1]["trd"] if k + 1 < len(flat) else 0.0

    sfx, segs = [], []
    for k, f in enumerate(flat):
        pi, vi, v, d, vst, t_abs, pe, tail = f["pi"], f["vi"], f["v"], f["d"], f["vst"], f["t"], f["pe"], f["tail"]
        typ = v.get("type", "clip")
        key_src = []
        srcs = [v.get("src")] + [it.get("src") for it in v.get("items", [])] + [(v.get("odd") or {}).get("src")] + [c.get("anim") for c in v.get("callouts") or []]
        for s_ in srcs:
            if s_ and os.path.exists(os.path.join(P, s_)):
                key_src.append(os.path.getmtime(os.path.join(P, s_)))
        uses_words = typ == "motion" or "callouts" in v or "zooms" in v or "highlights" in v
        key = hashlib.md5(json.dumps([v, round(d, 3), round(tail, 3), vst, pe["words"] if uses_words else 0,
                                      brand, key_src, CAPTIONS_ON, 8, os.path.getmtime(motion.__file__) if typ == "motion" else 0],
                                     sort_keys=True, default=str).encode()).hexdigest()[:12]
        out = os.path.join(bdir, f"seg_{pi:03d}_{vi:02d}_{key}.mp4")
        segs.append(out)
        local_sfx = []
        label = f"[{pe['sid'] or 'entry' + str(pi)}] {typ}{'/' + v.get('layout', '') if typ == 'motion' else ''} {d:.1f}s"
        words_rel = [dict(w, s=w["s"] - vst, e=w["e"] - vst) for w in pe["words"]]
        tv = (lambda spec, _w=pe["words"], _s=vst: tval(spec, _w, _s))
        if os.path.exists(out) and not a.force:
            print(f"  cached {label}")
            if typ == "motion":
                local_sfx = [(t_abs + st, nm, db) for (st, nm, db) in motion.motion_sfx(v, d, words_rel, brand, P, bdir, tv)]
            else:
                _collect_sfx(v, d, t_abs, pe["words"], vst, local_sfx)
        else:
            print(f"  render {label}")
            if typ == "motion":
                cues = motion.render_motion(v, d, tail, words_rel, brand, P, bdir, tv, out)
                local_sfx = [(t_abs + st, nm, db) for (st, nm, db) in cues]
            elif typ == "card":
                render_card(v, d + tail, brand, out, bdir, local_sfx, t_abs, pe["words"], vst)
            elif typ == "grid":
                render_grid(v, d + tail, brand, out, bdir, local_sfx, t_abs, pe["words"], vst, P)
            elif typ == "image":
                render_clip(v, d + tail, brand, out, bdir, local_sfx, t_abs, pe["words"], vst, P, is_image=True)
            else:
                render_clip(v, d + tail, brand, out, bdir, local_sfx, t_abs, pe["words"], vst, P)
        if typ in ("card",):
            local_sfx = [x for x in local_sfx if not (x[1] == "whoosh" and abs(x[0] - t_abs) < 0.01)]
        # "sfx_cues": [[t_seconds_from_visual_start, name, db], ...] = extra sounds for events baked into a clip
        local_sfx += [(t_abs + float(c[0]), c[1], float(c[2])) for c in v.get("sfx_cues", []) if float(c[0]) < d]
        if f["tr"] and TR_SFX.get(f["tr"], ("whoosh", -12)):
            nm, db = TR_SFX.get(f["tr"], ("whoosh", -12))
            local_sfx.append((max(0, t_abs - 0.12), nm, db))
        sfx += local_sfx
        if a.stills:
            sd = os.path.join(bdir, "stills")
            os.makedirs(sd, exist_ok=True)
            run(["ffmpeg", "-y", "-v", "error", "-ss", f"{min(d * 0.6, d - 0.1):.2f}", "-i", out, "-frames:v", "1",
                 "-vf", "scale=960:-2", os.path.join(sd, f"{pi:03d}_{vi:02d}_{pe['sid']}.png")])
    save_json(os.path.join(bdir, "segs.json"), [{"seg": sg, "sid": f["pe"]["sid"], "t": f["t"], "d": f["d"]} for sg, f in zip(segs, flat)])
    if a.stills:
        sd = os.path.join(bdir, "stills")
        pngs = sorted(f for f in os.listdir(sd) if f.endswith(".png"))
        cols = 4
        rows = (len(pngs) + cols - 1) // cols
        sheet = Image.new("RGB", (cols * 960, rows * 570), "#111")
        dd = ImageDraw.Draw(sheet)
        for k, f in enumerate(pngs):
            im = Image.open(os.path.join(sd, f))
            sheet.paste(im, ((k % cols) * 960, (k // cols) * 570))
            dd.text(((k % cols) * 960 + 8, (k // cols) * 570 + 542), f, fill="#fff")
        sheet.save(os.path.join(bdir, "stills_sheet.png"))
        print(f"QC sheet: {os.path.join(bdir, 'stills_sheet.png')}")
        return

    # timeline video: xfade chain (each segment carries a tail for the transition into the next)
    timeline = os.path.join(bdir, "timeline.mkv")
    vin, vfc = [], []
    for k, f in enumerate(flat):
        vin += ["-i", segs[k]]
        # pad by cloning the last frame: a segment a frame short would push the next xfade offset past its end and end the timeline
        vfc.append(f"[{k}:v]settb=AVTB,fps={FPS},format=yuv420p,setsar=1,tpad=stop_mode=clone:stop_duration=1[s{k}]")
    cur = "s0"
    for k in range(1, len(flat)):
        tr = flat[k]["tr"]
        xt = "fade" if tr == "cut" else tr
        vfc.append(f"[{cur}][s{k}]xfade=transition={xt}:duration={flat[k]['trd']:.3f}:offset={flat[k]['t']:.3f}[x{k}]")
        cur = f"x{k}"
    with open(timeline + ".fc.txt", "w") as fh:
        fh.write(";\n".join(vfc))
    print("joining segments with transitions...")
    run(["ffmpeg", "-y", "-v", "error"] + vin + ["-filter_complex_script", timeline + ".fc.txt", "-map", f"[{cur}]",
         "-t", f"{total:.3f}", "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", "-pix_fmt", "yuv420p", timeline])
    clip_audio = [(segs[k], f["t"]) for k, f in enumerate(flat) if f["v"].get("keep_audio")]

    # audio: voice + music (ducked) + sfx + clip audio
    mus = cfg.get("music") or {}
    ain, af, vlabels = [], [], []
    idx = 1  # 0 = timeline
    for pe in plan:
        if pe["sid"]:
            ain += ["-i", os.path.join(P, secs[pe["sid"]]["wav"])]
            ms = int(pe["start"] * 1000)
            af.append(f"[{idx}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={ms}|{ms}[v{idx}]")
            vlabels.append(f"[v{idx}]")
            idx += 1
    mpath = None
    if mus.get("sections"):
        mpath = section_music(mus, plan, total, bdir)
        ain += ["-i", mpath]
    elif mus.get("file"):
        mpath = os.path.join(P, mus["file"])
        ain += ["-stream_loop", "-1", "-i", mpath]
    elif mus.get("mood"):
        mpath = os.path.join(bdir, f"music_{mus['mood']}_{int(total)}.wav")
        if not os.path.exists(mpath):
            print(f"generating music ({mus['mood']})...")
            run([sys.executable, MUSIC_PY, "--mood", mus["mood"], "--intensity", str(mus.get("intensity", 0.35)),
                 "--dur", f"{total + 1:.1f}", "--out", mpath])
        ain += ["-i", mpath]
    sfx_lbl = []
    if cfg.get("sfx", True):
        for (st, name, db) in sfx:
            p = os.path.join(SFX_DIR, f"{name}.mp3")
            if not os.path.exists(p) or st >= total:
                continue
            ain += ["-i", p]
    # assemble filter
    n_voice = len(vlabels)
    if vlabels:
        af.append(f"{''.join(vlabels)}amix=inputs={n_voice}:normalize=0:dropout_transition=0,apad[vo]")
        af.append("[vo]asplit=2[vox][vsc]" if (mus.get("file") or mus.get("mood") or mus.get("sections")) else "[vo]anull[vox]")
    else:
        af.append("anullsrc=r=48000:cl=stereo[vox];anullsrc=r=48000:cl=stereo[vsc]")
    mix = ["[vox]"]
    if mpath:
        mi = idx; idx += 1
        af.append(f"[{mi}:a]aresample=48000,aformat=channel_layouts=stereo,volume={mus.get('volume_db', -26)}dB,"
                  f"afade=t=out:st={max(0, total - 2.5):.2f}:d=2.5[mus0]")
        af.append("[mus0][vsc]sidechaincompress=threshold=0.02:ratio=6:attack=30:release=500[mus]")
        mix.append("[mus]")
    elif vlabels:
        pass  # no music: [vo] was not split, so there is no sidechain branch to sink (an apad'ed sink never ends)
    else:
        af.append("[vsc]anullsink")
    if cfg.get("sfx", True):
        k = 0
        for (st, name, db) in sfx:
            p = os.path.join(SFX_DIR, f"{name}.mp3")
            if not os.path.exists(p) or st >= total:
                continue
            ms = int(max(0, st) * 1000)
            af.append(f"[{idx}:a]aresample=48000,aformat=channel_layouts=stereo,volume={db}dB,adelay={ms}|{ms}[s{k}]")
            mix.append(f"[s{k}]")
            idx += 1; k += 1
    for (sp, st) in clip_audio:
        ain += ["-i", sp]
        ms = int(st * 1000)
        af.append(f"[{idx}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={ms}|{ms}[ca{idx}]")
        mix.append(f"[ca{idx}]")
        idx += 1
    af.append(f"{''.join(mix)}amix=inputs={len(mix)}:normalize=0:dropout_transition=0,"
              f"atrim=0:{total:.3f},loudnorm=I=-14:TP=-1.5:LRA=11[aout]")
    mixed = os.path.join(bdir, "mix.wav")
    with open(mixed + ".fc.txt", "w") as f:
        f.write(";\n".join(af))
    run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo"] + ain + ["-filter_complex_script", mixed + ".fc.txt",
                                                                  "-map", "[aout]", "-ar", "48000", mixed])

    final = os.path.join(P, "out", f"{slug}{'_' + '-'.join(sorted(only)) if only else ''}.mp4")
    cap = cfg.get("captions", {})
    grade = cfg.get("grade", {"grain": 3, "vignette": True})
    vf = []
    if grade.get("vignette"):
        vf.append("vignette=angle=PI/5.5")
    if grade.get("grain"):
        vf.append(f"noise=alls={int(grade['grain'])}:allf=t")
    if cap.get("enabled"):
        assp = os.path.join(bdir, "captions.ass")
        on = [(f["t"], f["t"] + f["d"]) for f in flat if caption_on(f["v"])]
        entries = []
        for pe in plan:
            ws = [w for w in pe["words"] if any(a0 <= pe["start"] + w["s"] < a1 for a0, a1 in on)]
            if ws:
                entries.append((pe["start"], ws))
        ass_captions(entries, brand.get("accent", "#FFD400"), assp, int(cap.get("size", 78)))
        vf.append(f"subtitles={assp}:fontsdir={FONTS}")
    vcodec = (["-c:v", "libx264", "-preset", "medium", "-crf", "19", "-maxrate", "12M", "-bufsize", "24M", "-pix_fmt", "yuv420p"]
              if vf else ["-c:v", "copy"])  # 12 Mbit/s cap: grain is incompressible, YouTube 1080p30 target
    run(["ffmpeg", "-y", "-v", "error", "-i", timeline, "-i", mixed, "-map", "0:v", "-map", "1:a"] + (["-vf", ",".join(vf)] if vf else []) + vcodec +
        ["-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-t", f"{total:.3f}", final])

    # chapters + timeline
    chap = [(pe["start"], pe["title"]) for pe in plan if pe["title"]]
    if chap and chap[0][0] > 0.5:
        chap.insert(0, (0.0, "Intro"))
    with open(os.path.join(P, "out", "chapters.txt"), "w") as f:
        for i, (s, ttl) in enumerate(chap):
            f.write(f"{ts(0 if i == 0 else s)} {ttl}\n")
    short = [c for i, c in enumerate(chap) if (chap[i + 1][0] if i + 1 < len(chap) else total) - c[0] < 10]
    if short:
        print(f"  note: YouTube ignores chapters shorter than 10s: {[c[1] for c in short]}")
    save_json(os.path.join(P, "out", "timeline.json"), [{"section": pe["sid"], "start": round(pe["start"], 2), "dur": round(pe["dur"], 2)} for pe in plan])
    print(f"\nDone: {final}  ({ts(total)})\nChapters: {os.path.join(P, 'out', 'chapters.txt')}")


def _collect_sfx(v, d, t_abs, words, vst, out):
    typ = v.get("type", "clip")
    if typ == "card":
        out.append((t_abs, "whoosh", -8))
    if typ == "grid":
        for i in range(len(v["items"])):
            out.append((t_abs + i * float(v.get("stagger", 0.3)), "pop", -12))
    for c in v.get("callouts") or []:
        out.append((t_abs + tval(c.get("t", 0), words, vst), c.get("sfx", "pop") if c.get("anim") else "pop", -10))


if __name__ == "__main__":
    main()
