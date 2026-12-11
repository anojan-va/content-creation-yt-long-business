#!/usr/bin/env python3
"""render.py — finish a screen recording from edit.json.

  python render.py --project projects/my-video                    # full 16:9 render -> out/<slug>.mp4 (+ .srt, chapters)
  python render.py --project P --preview --from 60 --to 90         # fast low-res preview of output 60-90 s
  python render.py --project P --stills 5,42.5,120                 # PNG stills at output times (QC)
  python render.py --project P --short spf-tip                     # one 9:16 Short from edit.json "shorts"
  python render.py --project P --all-shorts

Pipeline per frame: source frame -> privacy blurs -> zoom camera -> framed canvas -> overlays -> captions -> x264.
"""
import argparse, math, os, re, subprocess, sys, time
import numpy as np
import cv2
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sc.common import load_json, probe, project_paths, project_file, resolve_time, need, die, hex_rgb
from sc.timeline import Timeline, ZoomTrack, crop_rect, clip_segments
from sc.overlays import OverlayRenderer, caption_chunks, draw_caption, theme, wrap
from sc.common import font
from sc import audio

DEFAULT_DUR = {"callout": 3.5, "highlight": 3.0, "box": 2.5, "arrow": 2.5, "text": 3.0, "chapter": 2.6,
               "lower_third": 4.0, "counter": 3.5, "warning": 3.0, "keys": 2.0, "checklist": 6.0, "image": 3.0, "click": 0.5}


# ---------------------------------------------------------------- setup helpers
def gradient(W, H, c0, c1):
    a, b = np.array(hex_rgb(c0)[:3][::-1], np.float32), np.array(hex_rgb(c1)[:3][::-1], np.float32)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    u = np.clip((xx / W * 0.6 + yy / H * 0.4), 0, 1)[..., None]
    return (a * (1 - u) + b * u).astype(np.uint8)


def rounded_mask(w, h, r):
    m = np.zeros((h, w), np.uint8)
    cv2.rectangle(m, (r, 0), (w - r - 1, h - 1), 255, -1)
    cv2.rectangle(m, (0, r), (w - 1, h - r - 1), 255, -1)
    for cx, cy in ((r, r), (w - r - 1, r), (r, h - r - 1), (w - r - 1, h - r - 1)):
        cv2.circle(m, (cx, cy), r, 255, -1, lineType=cv2.LINE_AA)
    return m.astype(np.float32)[..., None] / 255.0


class Layout:
    """Where the screen sits in the output frame, plus the static background."""

    def __init__(self, W, H, src_aspect, style, mode="long"):
        self.W, self.H, self.mode = W, H, mode
        th = theme(style)
        fr = style.get("frame", {})
        self.framed = mode == "long" and fr.get("enabled", True)
        if mode == "short":
            sw = W - int(W * 0.06)
            sh = int(sw / style.get("short_aspect", 1.0))
            self.rect = ((W - sw) // 2, int(H * 0.27), sw, sh)
            self.aspect = sw / sh
            self.radius = int(W * 0.03)
            self.bg = None
        elif self.framed:
            pad = fr.get("padding", 0.045)
            bg = fr.get("background", th["bg"])
            px = int(H * pad)
            aw, ah = W - 2 * px, H - 2 * px
            if aw / ah > src_aspect:
                sh, sw = ah, int(ah * src_aspect)
            else:
                sw, sh = aw, int(aw / src_aspect)
            self.rect = ((W - sw) // 2, (H - sh) // 2, sw, sh)
            self.aspect = sw / sh
            self.radius = int(fr.get("radius", 14) * H / 1080)
            self.bg = gradient(W, H, bg[0], bg[1])
            if fr.get("shadow", True):
                x, y, w, h = self.rect
                sh_m = np.zeros((H, W), np.float32)
                cv2.rectangle(sh_m, (x, y + int(H * 0.012)), (x + w, y + h + int(H * 0.012)), 1.0, -1)
                sh_m = cv2.GaussianBlur(sh_m, (0, 0), H * 0.02)[..., None] * 0.55
                self.bg = (self.bg * (1 - sh_m)).astype(np.uint8)
        else:
            self.rect = (0, 0, W, H)
            self.aspect = W / H
            self.radius = 0
            self.bg = None
        x, y, w, h = self.rect
        self.mask = rounded_mask(w, h, self.radius) if self.radius > 0 else None

    def compose(self, screen, canvas):
        x, y, w, h = self.rect
        if self.mask is None:
            canvas[y:y + h, x:x + w] = screen
            return canvas
        r = self.radius + 2
        canvas[y + r:y + h - r, x:x + w] = screen[r:h - r]
        for (yy0, yy1) in ((0, r), (h - r, h)):
            m = self.mask[yy0:yy1]
            reg = canvas[y + yy0:y + yy1, x:x + w].astype(np.float32)
            canvas[y + yy0:y + yy1, x:x + w] = (screen[yy0:yy1] * m + reg * (1 - m)).astype(np.uint8)
        return canvas


def sample_crop(frame, crop, out_w, out_h):
    """Resample source crop (float x,y,w,h) to out size without shimmer."""
    x, y, w, h = crop
    f = w / out_w
    src = frame
    if f > 1.3:  # pre-shrink with area filter to avoid aliasing
        k = f / 1.0
        nw, nh = max(1, int(frame.shape[1] / k)), max(1, int(frame.shape[0] / k))
        src = cv2.resize(frame, (nw, nh), interpolation=cv2.INTER_AREA)
        sx, sy = nw / frame.shape[1], nh / frame.shape[0]
        x, y, w, h = x * sx, y * sy, w * sx, h * sy
    M = np.array([[w / out_w, 0, x], [0, h / out_h, y]], np.float32)
    return cv2.warpAffine(src, M, (out_w, out_h), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)


def apply_blurs(frame, blurs, ts):
    H, W = frame.shape[:2]
    for b in blurs:
        if not (b.get("start", 0) <= ts <= b.get("end", 1e9)):
            continue
        x, y, w, h = b["rect"]
        x0, y0 = max(0, int(x * W)), max(0, int(y * H))
        x1, y1 = min(W, int((x + w) * W) + 1), min(H, int((y + h) * H) + 1)
        if x1 - x0 < 2 or y1 - y0 < 2:
            continue
        reg = frame[y0:y1, x0:x1]
        mode = b.get("mode", "blur")
        if mode == "pixelate":
            s = max(2, int(min(W, H) * 0.012))
            small = cv2.resize(reg, (max(1, (x1 - x0) // s), max(1, (y1 - y0) // s)), interpolation=cv2.INTER_AREA)
            frame[y0:y1, x0:x1] = cv2.resize(small, (x1 - x0, y1 - y0), interpolation=cv2.INTER_NEAREST)
        elif mode == "box":
            frame[y0:y1, x0:x1] = hex_rgb(b.get("color", "#111827"))[:3][::-1]
        else:
            sw, sh = max(1, (x1 - x0) // 10), max(1, (y1 - y0) // 10)
            small = cv2.GaussianBlur(cv2.resize(reg, (sw, sh), interpolation=cv2.INTER_AREA), (0, 0), 1.5)
            frame[y0:y1, x0:x1] = cv2.resize(small, (x1 - x0, y1 - y0), interpolation=cv2.INTER_LINEAR)
    return frame


def prep_layer(layer):
    """Crop an RGBA PIL layer to its content and pre-split it for fast blending."""
    bbox = layer.getbbox()
    if not bbox:
        return None
    arr = np.asarray(layer.crop(bbox))
    a = arr[..., 3].astype(np.float32) * (1 / 255.0)
    return bbox, np.ascontiguousarray(arr[..., 2::-1]), a, 1.0 - a


def blend_prepped(canvas, prep):
    if prep is None:
        return canvas
    (x0, y0, x1, y1), rgb, a, inv = prep
    canvas[y0:y1, x0:x1] = cv2.blendLinear(rgb, np.ascontiguousarray(canvas[y0:y1, x0:x1]), a, inv)
    return canvas


def blend_layer(canvas, layer):
    return blend_prepped(canvas, prep_layer(layer))


# ---------------------------------------------------------------- decoding
class SegmentReader:
    def __init__(self, path, t_in, t_out, speed, fps, work_w, nframes):
        vf = f"setpts=(PTS-STARTPTS)/{speed},fps={fps},scale={work_w}:-2:flags=area"
        self.cmd = ["ffmpeg", "-v", "error", "-ss", f"{t_in:.4f}", "-t", f"{t_out - t_in:.4f}", "-i", path,
                    "-an", "-vf", vf, "-f", "rawvideo", "-pix_fmt", "bgr24", "-"]
        self.n = nframes
        self.p = None
        self.last = None

    def frames(self, W, H):
        self.p = subprocess.Popen(self.cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, bufsize=W * H * 3 * 4)
        size = W * H * 3
        for _ in range(self.n):
            buf = self.p.stdout.read(size) if self.p else b""
            if len(buf) == size:
                self.last = np.frombuffer(buf, np.uint8).reshape(H, W, 3).copy()
            elif self.last is None:
                self.last = np.zeros((H, W, 3), np.uint8)
            yield self.last
        if self.p:
            self.p.stdout.close()
            self.p.kill()
            self.p.wait()


def grab_frame(path, ts, work_w):
    r = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{max(0, ts):.4f}", "-i", path, "-frames:v", "1",
                        "-vf", f"scale={work_w}:-2:flags=area", "-f", "rawvideo", "-pix_fmt", "bgr24", "-"], capture_output=True)
    return r.stdout


# ---------------------------------------------------------------- main renderer
class Renderer:
    def __init__(self, project, short=None, preview=False, scale=1.0):
        self.project = project
        self.P = project_paths(project)
        self.edit = load_json(self.P["edit"])
        self.words = load_json(self.P["words"], default=[])
        src = self.edit["source"]
        self.video = project_file(project, src["video"])
        if not os.path.exists(self.video):
            die(f"source video not found: {self.video}")
        self.info = probe(self.video)
        self.style = self.edit.get("style", {})
        self.th = theme(self.style)
        outc = self.edit.get("output", {})
        self.fps = float(outc.get("fps", 30))
        self.short = short
        segs = self.edit.get("segments") or [{"in": 0, "out": self.info["duration"], "speed": 1}]
        if short:
            self.W, self.H = 1080, 1920
            segs = clip_segments(segs, float(resolve_time(short["start"], self.words)), float(resolve_time(short["end"], self.words)))
            inserts = []
        else:
            self.W, self.H = int(outc.get("width", 1920)), int(outc.get("height", 1080))
            inserts = self.edit.get("inserts", [])
        if preview:
            scale = min(scale, 0.5)
        if scale != 1.0:
            self.W, self.H = int(self.W * scale) // 2 * 2, int(self.H * scale) // 2 * 2
        self.tl = Timeline(segs, inserts, project, self.info["duration"])
        self.layout = Layout(self.W, self.H, self.info["width"] / self.info["height"], self.style, "short" if short else "long")
        sw = self.layout.rect[2]
        max_zoom = float(self.style.get("max_zoom", 2.4))
        self.work_w = min(self.info["width"], int(sw * max_zoom) // 2 * 2)
        self.work_h = int(round(self.info["height"] * self.work_w / self.info["width"] / 2) * 2)
        zooms = self.edit.get("zooms", [])
        self.zt = ZoomTrack(zooms, float(self.style.get("zoom_ease", 0.7)), max_zoom)
        self.blurs = self.edit.get("blurs", [])
        self.ov = OverlayRenderer(self.W, self.H, self.style)
        self.overlays = self.resolve_overlays()
        cap = self.edit.get("captions", {})
        self.burn = bool(short) or cap.get("burn", False)
        self.chunks = caption_chunks(self.out_words(), **({"max_words": 3, "max_chars": 18} if short else {}))
        if short:
            self.hook = short.get("hook")
        self.preview = preview

    # -- times
    def out_words(self):
        """Words in output time, with edit.json "glossary" spelling fixes (e.g. {"spf one": "SPF1"})."""
        gl = {k.lower(): v for k, v in self.edit.get("glossary", {}).items()}
        words = [dict(w) for w in self.words]
        if gl:
            i = 0
            while i < len(words):
                for k, v in gl.items():
                    toks = k.split()
                    seg = [re.sub(r"[^\w$%'-]", "", w["word"].lower()) for w in words[i:i + len(toks)]]
                    if seg == toks:
                        tail = re.sub(r"^.*?([.,!?;:]*)$", r"\1", words[i + len(toks) - 1]["word"])
                        words[i:i + len(toks)] = [{"word": v + tail, "start": words[i]["start"], "end": words[i + len(toks) - 1]["end"]}]
                        break
                i += 1
        res = []
        for w in words:
            if self.tl.speed_at_src(w["start"]) == 1:
                a = self.tl.src_to_out(w["start"], snap=False)
                b = self.tl.src_to_out(min(w["end"], w["start"] + 2), snap=False)
                if a is not None:
                    res.append({"word": w["word"].strip(), "start": a, "end": b if b is not None else a + 0.3})
        return res

    def resolve_overlays(self):
        res = []
        ovs = [dict(o) for o in self.edit.get("overlays", []) if o.get("enabled", True)]
        if self.style.get("click_rings", True) and os.path.exists(self.P["cursor"]):
            for c in load_json(self.P["cursor"]).get("clicks", []):
                ovs.append({"type": "click", "t": c["t"], "at": [c["x"], c["y"]]})
        for o in ovs:
            if self.short and o["type"] in ("chapter", "lower_third") and not o.get("in_shorts"):
                continue
            ts = resolve_time(o["t"], self.words)
            t0 = self.tl.src_to_out(ts)
            if t0 is None:
                continue
            o["_t0"] = t0
            o["dur"] = float(o.get("dur", DEFAULT_DUR.get(o["type"], 3.0)))
            if o["type"] == "checklist" and o.get("items_at"):
                o["_item_t"] = [self.tl.src_to_out(resolve_time(x, self.words)) or t0 for x in o["items_at"]]
            if o["type"] == "image":
                o["_file"] = project_file(self.project, o["file"])
            res.append(o)
        return res

    # -- one frame
    def frame(self, src_frame, ts, t_out):
        fr = apply_blurs(src_frame, self.blurs, ts) if self.blurs else src_frame
        x, y, sw, sh = self.layout.rect
        state = self.zt.at(ts) if not self.short else self.short_state(ts)
        crop = crop_rect(state, self.work_w, self.work_h, self.layout.aspect)
        screen = sample_crop(fr, crop, sw, sh)
        if self.short:
            canvas = self.short_bg(fr)
        elif self.layout.bg is not None:
            canvas = self.layout.bg.copy()
        else:
            canvas = np.zeros((self.H, self.W, 3), np.uint8)
        self.layout.compose(screen, canvas)
        cx, cy, cw, ch = crop

        def map_pt(nx, ny):
            return (x + (nx * self.work_w - cx) / cw * sw, y + (ny * self.work_h - cy) / ch * sh)

        return self.decorate(canvas, t_out, map_pt)

    def short_state(self, ts):
        s, cx, cy = self.zt.at(ts)
        base = self.short.get("zoom", 1.0)
        focus = self.short.get("focus", [0.5, 0.5])
        if s <= 1.001:
            return (base, focus[0], focus[1])
        return (max(s, base), cx, cy)

    def short_bg(self, fr):
        # blurred, darkened copy of the screen behind the 9:16 layout; refreshed 5x per second
        self._bgn = getattr(self, "_bgn", 0) + 1
        if getattr(self, "_bg", None) is None or self._bgn % 6 == 1:
            small = cv2.resize(fr[::4, ::4], (64, int(64 * fr.shape[0] / fr.shape[1])), interpolation=cv2.INTER_AREA)
            small = cv2.GaussianBlur(small, (0, 0), 3)
            bg = cv2.resize(small, (self.W // 4, self.H // 4), interpolation=cv2.INTER_LINEAR)
            self._bg = cv2.resize(cv2.convertScaleAbs(bg, alpha=0.35), (self.W, self.H), interpolation=cv2.INTER_LINEAR)
        return self._bg.copy()

    def decorate(self, canvas, t_out, map_pt):
        layer = self.ov.render(t_out, self.overlays, map_pt)
        if layer is None and (self.burn or (self.short and self.hook)):
            # captions + hook only: cache by (chunk, current word, hook fade) - most frames repeat
            key = self.text_key(t_out)
            if key is not None and getattr(self, "_tk", None) == key:
                return blend_prepped(canvas, self._tl)
            prep = prep_layer(self.text_layer(t_out))
            if key is not None:
                self._tk, self._tl = key, prep
            return blend_prepped(canvas, prep)
        if self.burn or (self.short and self.hook):
            self.text_layer(t_out, layer)
        if layer is not None:
            blend_layer(canvas, layer)
        return canvas

    def text_key(self, t):
        hook = None if not (self.short and self.hook) else (min(1.0, round(t / 0.25, 2)), int(t * 4))
        if hook and hook[0] < 1:
            return None
        cap = None
        if self.burn:
            for i, c in enumerate(self.chunks):
                if c["start"] - 0.05 <= t <= c["end"] + 0.25:
                    cur = next((j for j, w in enumerate(c["words"]) if w["start"] <= t < w["end"] + 0.08), None)
                    cap = (i, cur)
                    break
        return (hook, cap)

    def text_layer(self, t_out, layer=None):
        from PIL import Image as _I
        if layer is None:
            layer = _I.new("RGBA", (self.W, self.H), (0, 0, 0, 0))
        if self.short and self.hook:
            self.draw_hook(layer, t_out)
        if self.burn:
            for c in self.chunks:
                if c["start"] - 0.05 <= t_out <= c["end"] + 0.25:
                    draw_caption(layer, t_out, c, self.W, self.H, self.th, self.ov.k, "short" if self.short else "box",
                                 0.875 if self.short else 0.9)
                    break
        return layer

    def draw_hook(self, layer, t):
        from PIL import ImageDraw
        k = self.W / 1080
        f = font("extrabold", 78 * k)
        lines = wrap(self.hook.upper(), f, self.W * 0.88)
        d = ImageDraw.Draw(layer)
        y = int(self.H * 0.075)
        a = min(1.0, t / 0.25)
        for ln in lines:
            d.text((self.W / 2, y), ln, font=f, anchor="mt", fill=(255, 255, 255, int(255 * a)), stroke_width=int(7 * k), stroke_fill=(0, 0, 0, int(255 * a)))
            y += int(f.size * 1.12)
        bar = int(self.W * min(1, int(t * 4) / 4 / max(0.1, self.tl.duration)))
        d.rectangle([0, self.H - int(14 * k), bar, self.H], fill=hex_rgb(self.th["accent"]))

    def insert_frame(self, raw, t_out):
        canvas = np.zeros((self.H, self.W, 3), np.uint8)
        h, w = raw.shape[:2]
        canvas[(self.H - h) // 2:(self.H - h) // 2 + h, (self.W - w) // 2:(self.W - w) // 2 + w] = raw
        return self.decorate(canvas, t_out, lambda a, b: (a * self.W, b * self.H))

    # -- full pass
    def render_video(self, out_path, t_from=0.0, t_to=None, preset="medium", crf=18):
        need("ffmpeg")
        t_to = self.tl.duration if t_to is None else min(t_to, self.tl.duration)
        enc = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{self.W}x{self.H}",
                                "-r", str(self.fps), "-i", "-", "-c:v", "libx264", "-preset", preset, "-crf", str(crf),
                                "-pix_fmt", "yuv420p", "-movflags", "+faststart", out_path], stdin=subprocess.PIPE)
        f_from, f_to = int(round(t_from * self.fps)), int(round(t_to * self.fps))
        total = f_to - f_from
        done = 0
        t0 = time.time()
        for it in self.tl.items:
            a, b = int(round(it["o0"] * self.fps)), int(round(it["o1"] * self.fps))
            a2, b2 = max(a, f_from), min(b, f_to)
            if b2 <= a2:
                continue
            if it["kind"] == "seg":
                s_in = it["in"] + (a2 - a) / self.fps * it["speed"]
                s_out = it["in"] + (b2 - a) / self.fps * it["speed"] + 0.2
                rd = SegmentReader(self.video, s_in, min(s_out, self.info["duration"]), it["speed"], self.fps, self.work_w, b2 - a2)
                for i, fr in enumerate(rd.frames(self.work_w, self.work_h)):
                    fi = a2 + i
                    ts = it["in"] + (fi / self.fps - it["o0"]) * it["speed"]
                    enc.stdin.write(self.frame(fr, ts, fi / self.fps).tobytes())
                    done += 1
                    self.progress(done, total, t0)
            else:
                iw, ih = self.fit(it)
                local = (a2 - a) / self.fps
                rd = SegmentReader(it["file"], local, it["dur"] + 0.2, 1.0, self.fps, iw, b2 - a2)
                for i, fr in enumerate(rd.frames(iw, ih)):
                    enc.stdin.write(self.insert_frame(fr, (a2 + i) / self.fps).tobytes())
                    done += 1
                    self.progress(done, total, t0)
        enc.stdin.close()
        enc.wait()
        print()
        return out_path

    def fit(self, it):
        info = probe(it["file"])
        r = min(self.W / info["width"], self.H / info["height"])
        w, h = int(info["width"] * r) // 2 * 2, int(info["height"] * r) // 2 * 2
        return w, h

    def progress(self, done, total, t0):
        if done % 30 == 0 or done == total:
            el = time.time() - t0
            fps = done / el if el else 0
            eta = (total - done) / fps if fps else 0
            print(f"\r  frame {done}/{total}  {fps:5.1f} fps  eta {eta/60:5.1f} min", end="", flush=True)

    def still(self, t_out, path):
        it, local = self.tl.locate(t_out)
        if it["kind"] == "seg":
            ts = it["in"] + local * it["speed"]
            raw = grab_frame(self.video, ts, self.work_w)
            fr = np.frombuffer(raw, np.uint8).reshape(self.work_h, self.work_w, 3).copy() if raw else np.zeros((self.work_h, self.work_w, 3), np.uint8)
            img = self.frame(fr, ts, t_out)
        else:
            iw, ih = self.fit(it)
            raw = grab_frame(it["file"], local, iw)
            fr = np.frombuffer(raw, np.uint8).reshape(ih, iw, 3).copy() if raw else np.zeros((ih, iw, 3), np.uint8)
            img = self.insert_frame(fr, t_out)
        cv2.imwrite(path, img)
        return path

    # -- sound + sidecars
    def zoom_moves_out(self):
        res = []
        for ts, zin in self.zt.transitions():
            if self.tl.is_kept(ts):
                res.append((self.tl.src_to_out(ts), zin))
        return res

    def write_srt(self, path):
        def fmt(t):
            ms = int(round(t * 1000))
            return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
        with open(path, "w") as f:
            cs = caption_chunks(self.out_words())
            for i, c in enumerate(cs, 1):
                end = min(c["end"] + 0.15, cs[i]["start"] - 0.01) if i < len(cs) else c["end"] + 0.15
                f.write(f"{i}\n{fmt(c['start'])} --> {fmt(end)}\n{' '.join(w['word'] for w in c['words'])}\n\n")

    def write_chapters(self, path):
        chs = sorted([o for o in self.overlays if o["type"] == "chapter"], key=lambda o: o["_t0"])
        if not chs:
            return None
        lines = []
        if chs[0]["_t0"] > 1.0:
            lines.append("00:00 Intro")
        for o in chs:
            t = int(o["_t0"]) if lines else 0
            lines.append(f"{t // 60:02d}:{t % 60:02d} {o['title']}")
        with open(path, "w") as f:
            f.write("\n".join(lines) + "\n")
        return path


def slugify(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-") or "video"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True)
    ap.add_argument("--preview", action="store_true")
    ap.add_argument("--from", dest="t_from", type=float, default=0.0)
    ap.add_argument("--to", dest="t_to", type=float)
    ap.add_argument("--scale", type=float, default=1.0)
    ap.add_argument("--stills")
    ap.add_argument("--short")
    ap.add_argument("--all-shorts", action="store_true")
    ap.add_argument("--no-audio", action="store_true")
    a = ap.parse_args()
    P = project_paths(a.project)
    edit = load_json(P["edit"])
    os.makedirs(P["build"], exist_ok=True)
    os.makedirs(P["out"], exist_ok=True)
    slug = slugify(edit.get("title", os.path.basename(P["root"])))

    shorts = edit.get("shorts", [])
    targets = [None]
    if a.short:
        sh = next((s for s in shorts if s["name"] == a.short), None)
        if not sh:
            die(f"no short named {a.short!r} in edit.json")
        targets = [sh]
    elif a.all_shorts:
        targets = shorts

    for sh in targets:
        r = Renderer(a.project, short=sh, preview=a.preview, scale=a.scale)
        name = f"short-{sh['name']}" if sh else slug
        if a.stills:
            d = os.path.join(P["build"], "stills")
            os.makedirs(d, exist_ok=True)
            for t in [float(x) for x in a.stills.split(",")]:
                print(r.still(t, os.path.join(d, f"{name}_{t:08.2f}.png")))
            continue
        print(f"{name}: {r.tl.duration:.1f} s output at {r.W}x{r.H}, {len(r.overlays)} overlays, {len(r.tl.items)} pieces")
        tag = "preview" if a.preview else "final"
        vid = os.path.join(P["build"], f"{name}.{tag}.video.mp4")
        t_to = a.t_to if a.t_to is not None else (r.tl.duration if not a.preview else min(r.tl.duration, a.t_from + 30))
        r.render_video(vid, a.t_from, t_to, preset="ultrafast" if a.preview else edit.get("output", {}).get("preset", "medium"),
                       crf=23 if a.preview else edit.get("output", {}).get("crf", 18))
        if a.no_audio:
            print(vid)
            continue
        wav = os.path.join(P["build"], f"{name}.mix.wav")
        audio.build_mix(edit, r.tl, a.project, r.video, wav, r.overlays, r.zoom_moves_out(), shorts_mode=bool(sh))
        if a.t_from or a.t_to is not None or a.preview:
            cut = wav.replace(".wav", ".part.wav")
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(a.t_from), "-t", str(t_to - a.t_from), "-i", wav, cut], check=True)
            wav = cut
        out = os.path.join(P["out"] if not a.preview else P["build"], f"{name}{'.preview' if a.preview else ''}.mp4")
        audio.mux(vid, wav, out, edit.get("output", {}).get("lufs", -14))
        if not a.preview and not sh:
            r.write_srt(os.path.join(P["out"], f"{name}.srt"))
            ch = r.write_chapters(os.path.join(P["out"], f"{name}.chapters.txt"))
            if ch:
                print(ch)
        print(out)


if __name__ == "__main__":
    main()
