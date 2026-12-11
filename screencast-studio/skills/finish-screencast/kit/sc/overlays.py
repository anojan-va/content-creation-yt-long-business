"""Overlay graphics drawn with Pillow: callouts, spotlights, arrows, chapter cards, counters, captions...

Each overlay has an output-time window [t0, t0+dur]. Overlays that point at the screen use SOURCE
normalized coordinates ([x, y] or [x, y, w, h], 0..1) and are mapped through the zoom camera each frame,
so they stay glued to the right button even while the camera moves.
"""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from .common import font, hex_rgb
from .timeline import ease_out_back, ease_in_out

THEMES = {
    "midnight": {"accent": "#4F8CFF", "accent2": "#22D3A6", "warn": "#FF4D5E", "panel": "#0F172AEE",
                 "text": "#FFFFFF", "muted": "#A9B4CC", "bg": ["#0A0F1E", "#16233F"]},
    "neon": {"accent": "#B26BFF", "accent2": "#2EF2C8", "warn": "#FF3D71", "panel": "#120B1FEE",
             "text": "#FFFFFF", "muted": "#B9A9D6", "bg": ["#0B0614", "#251040"]},
    "clean": {"accent": "#2563EB", "accent2": "#059669", "warn": "#DC2626", "panel": "#FFFFFFF2",
              "text": "#0F172A", "muted": "#475569", "bg": ["#E9EEF6", "#CBD6E8"]},
    "warm": {"accent": "#FF8A3D", "accent2": "#FFD166", "warn": "#EF476F", "panel": "#1C1410EE",
             "text": "#FFFFFF", "muted": "#D8C3B0", "bg": ["#1A120D", "#3A2416"]},
}


def theme(style):
    th = dict(THEMES.get(style.get("theme", "midnight"), THEMES["midnight"]))
    for k in ("accent", "accent2", "warn", "panel", "text", "muted"):
        if style.get(k):
            th[k] = style[k]
    return th


def wrap(text, fnt, max_w):
    lines = []
    for para in str(text).split("\n"):
        cur = ""
        for word in para.split():
            trial = (cur + " " + word).strip()
            if fnt.getlength(trial) <= max_w or not cur:
                cur = trial
            else:
                lines.append(cur)
                cur = word
        lines.append(cur)
    return lines


def text_block(draw, xy, lines, fnt, fill, spacing=1.18, anchor_x="l"):
    x, y = xy
    lh = fnt.size * spacing
    for i, ln in enumerate(lines):
        w = fnt.getlength(ln)
        xx = x - w / 2 if anchor_x == "c" else (x - w if anchor_x == "r" else x)
        draw.text((xx, y + i * lh), ln, font=fnt, fill=fill)
    return lh * len(lines)


def paste(layer, im, x, y):
    """alpha_composite that tolerates negative / off-canvas positions."""
    x, y = int(round(x)), int(round(y))
    sx, sy = max(0, -x), max(0, -y)
    if sx >= im.width or sy >= im.height or x >= layer.width or y >= layer.height:
        return
    if sx or sy:
        im = im.crop((sx, sy, im.width, im.height))
    layer.alpha_composite(im, (x + sx, y + sy))


def shadow_panel(layer, box, radius, fill, k, alpha=1.0, outline=None, width=0):
    x0, y0, x1, y1 = [int(round(v)) for v in box]
    pad = int(30 * k)
    sh = Image.new("RGBA", (x1 - x0 + pad * 2, y1 - y0 + pad * 2), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle([pad, pad + int(6 * k), pad + x1 - x0, pad + y1 - y0 + int(6 * k)],
                                         radius, fill=(0, 0, 0, int(120 * alpha)))
    sh = sh.filter(ImageFilter.GaussianBlur(12 * k))
    paste(layer, sh, x0 - pad, y0 - pad)
    d = ImageDraw.Draw(layer)
    c = hex_rgb(fill)
    d.rounded_rectangle([x0, y0, x1, y1], radius, fill=c[:3] + (int(c[3] * alpha),),
                        outline=hex_rgb(outline, int(255 * alpha)) if outline else None, width=width)


def env(t, t0, dur, tin=0.28, tout=0.22):
    """(appear progress 0..1, alpha 0..1) for an overlay window."""
    a = (t - t0) / tin
    b = (t0 + dur - t) / tout
    return max(0.0, min(1.0, a)), max(0.0, min(1.0, a, b))


class OverlayRenderer:
    def __init__(self, W, H, style, k=None):
        self.W, self.H = W, H
        self.th = theme(style)
        self.k = k or min(W, H) / 1080.0

    # ---- public -------------------------------------------------------------
    def render(self, t, overlays, map_pt, map_scale=1.0):
        """Return an RGBA layer (or None) with every overlay active at output time t."""
        active = [o for o in overlays if o["_t0"] - 0.01 <= t <= o["_t0"] + o["dur"] + 0.01]
        if not active:
            return None
        layer = Image.new("RGBA", (self.W, self.H), (0, 0, 0, 0))
        # spotlights first (they dim the frame), then everything else
        for o in sorted(active, key=lambda o: 0 if o["type"] == "highlight" else 1):
            fn = getattr(self, "_" + o["type"], None)
            if fn:
                fn(layer, t, o, map_pt, map_scale)
        return layer

    # ---- screen-anchored ----------------------------------------------------
    def _callout(self, layer, t, o, map_pt, ms):
        k, th = self.k, self.th
        p, al = env(t, o["_t0"], o["dur"])
        if al <= 0:
            return
        px, py = map_pt(*o["at"][:2])
        d = ImageDraw.Draw(layer)
        acc = hex_rgb(th["accent"])
        # pulsing ring + dot
        ph = ((t - o["_t0"]) % 1.2) / 1.2
        rr = (14 + 26 * ph) * k
        d.ellipse([px - rr, py - rr, px + rr, py + rr], outline=acc[:3] + (int(200 * (1 - ph) * al),), width=max(2, int(3 * k)))
        r = 9 * k * ease_out_back(p)
        d.ellipse([px - r, py - r, px + r, py + r], fill=acc[:3] + (int(255 * al),), outline=(255, 255, 255, int(255 * al)), width=max(1, int(2 * k)))
        # label
        f = font("bold", 34 * k)
        lines = wrap(o["text"], f, 520 * k)
        tw = max(f.getlength(l) for l in lines)
        th_ = f.size * 1.18 * len(lines)
        padx, pady = 22 * k, 14 * k
        bw, bh = tw + padx * 2, th_ + pady * 2
        side = o.get("side", "auto")
        if side == "auto":
            side = "left" if px > self.W * 0.6 else "right"
            if py < self.H * 0.2:
                side = "bottom"
            elif py > self.H * 0.85:
                side = "top"
        gap = 120 * k
        if side == "right":
            bx, by = px + gap, py - bh / 2
        elif side == "left":
            bx, by = px - gap - bw, py - bh / 2
        elif side == "top":
            bx, by = px - bw / 2, py - gap - bh
        else:
            bx, by = px - bw / 2, py + gap
        bx = min(max(bx, 20 * k), self.W - bw - 20 * k)
        by = min(max(by, 20 * k), self.H - bh - 20 * k)
        # leader line grows with p
        cx, cy = bx + bw / 2, by + bh / 2
        ex, ey = min(max(px, bx), bx + bw), min(max(py, by), by + bh)
        u = ease_in_out(p)
        d.line([px, py, px + (ex - px) * u, py + (ey - py) * u], fill=acc[:3] + (int(255 * al),), width=max(2, int(4 * k)))
        if p > 0.35:
            a2 = al * min(1, (p - 0.35) / 0.4)
            off = (1 - ease_out_back(min(1, (p - 0.35) / 0.65))) * 18 * k
            shadow_panel(layer, (bx, by + off, bx + bw, by + bh + off), 14 * k, th["panel"], k, a2, outline=th["accent"], width=max(2, int(3 * k)))
            d = ImageDraw.Draw(layer)
            tc = hex_rgb(th["text"], int(255 * a2))
            text_block(d, (bx + padx, by + off + pady - 2 * k), lines, f, tc)

    def _highlight(self, layer, t, o, map_pt, ms):
        k, th = self.k, self.th
        p, al = env(t, o["_t0"], o["dur"], 0.35, 0.3)
        x, y, w, h = o["rect"]
        x0, y0 = map_pt(x, y)
        x1, y1 = map_pt(x + w, y + h)
        pad = 8 * k
        x0, y0, x1, y1 = x0 - pad, y0 - pad, x1 + pad, y1 + pad
        dim = Image.new("RGBA", (self.W, self.H), (5, 8, 16, int(255 * o.get("dim", 0.6) * al)))
        hole = Image.new("L", (self.W, self.H), 255)
        ImageDraw.Draw(hole).rounded_rectangle([x0, y0, x1, y1], 12 * k, fill=0)
        dim.putalpha(Image.fromarray(np.minimum(np.array(dim.split()[3]), np.array(hole))))
        layer.alpha_composite(dim)
        d = ImageDraw.Draw(layer)
        d.rounded_rectangle([x0, y0, x1, y1], 12 * k, outline=hex_rgb(th["accent"], int(255 * al)), width=max(2, int(4 * k)))
        if o.get("label"):
            f = font("bold", 32 * k)
            tw = f.getlength(o["label"])
            lx, ly = x0, y0 - 56 * k if y0 > 80 * k else y1 + 14 * k
            shadow_panel(layer, (lx, ly, lx + tw + 36 * k, ly + 46 * k), 10 * k, th["accent"], k, al)
            ImageDraw.Draw(layer).text((lx + 18 * k, ly + 5 * k), o["label"], font=f, fill=(255, 255, 255, int(255 * al)))

    def _box(self, layer, t, o, map_pt, ms):
        k, th = self.k, self.th
        p, al = env(t, o["_t0"], o["dur"])
        x, y, w, h = o["rect"]
        x0, y0 = map_pt(x, y)
        x1, y1 = map_pt(x + w, y + h)
        g = (1 - ease_out_back(p)) * 20 * k
        col = th["warn"] if o.get("color") == "warn" else (th["accent2"] if o.get("color") == "good" else th["accent"])
        ImageDraw.Draw(layer).rounded_rectangle([x0 - 8 * k - g, y0 - 8 * k - g, x1 + 8 * k + g, y1 + 8 * k + g], 12 * k,
                                                outline=hex_rgb(col, int(255 * al)), width=max(3, int(5 * k)))

    def _arrow(self, layer, t, o, map_pt, ms):
        k, th = self.k, self.th
        p, al = env(t, o["_t0"], o["dur"], 0.4)
        tx, ty = map_pt(*o["at"][:2])
        if o.get("from"):
            fx, fy = map_pt(*o["from"])
        else:
            ang = math.atan2(ty - self.H / 2, tx - self.W / 2) + math.pi
            fx, fy = tx + math.cos(ang) * 220 * k, ty + math.sin(ang) * 220 * k
        u = ease_in_out(p)
        ex, ey = fx + (tx - fx) * u, fy + (ty - fy) * u
        col = hex_rgb(th["warn"] if o.get("color") == "warn" else th["accent"], int(255 * al))
        d = ImageDraw.Draw(layer)
        d.line([fx, fy, ex, ey], fill=col, width=max(4, int(9 * k)))
        a = math.atan2(ey - fy, ex - fx)
        L = 34 * k
        pts = [(ex + math.cos(a) * 6 * k, ey + math.sin(a) * 6 * k),
               (ex - math.cos(a - 0.5) * L, ey - math.sin(a - 0.5) * L),
               (ex - math.cos(a + 0.5) * L, ey - math.sin(a + 0.5) * L)]
        d.polygon(pts, fill=col)
        if o.get("text"):
            f = font("bold", 34 * k)
            tw = f.getlength(o["text"])
            bx = fx - tw / 2 - 18 * k
            by = fy - 60 * k if fy < ty else fy + 14 * k
            shadow_panel(layer, (bx, by, bx + tw + 36 * k, by + 50 * k), 10 * k, th["panel"], k, al)
            ImageDraw.Draw(layer).text((bx + 18 * k, by + 6 * k), o["text"], font=f, fill=hex_rgb(th["text"], int(255 * al)))

    def _click(self, layer, t, o, map_pt, ms):
        k = self.k
        u = (t - o["_t0"]) / o["dur"]
        if not 0 <= u <= 1:
            return
        px, py = map_pt(*o["at"][:2])
        r = (10 + 40 * ease_in_out(u)) * k
        a = int(230 * (1 - u))
        ImageDraw.Draw(layer).ellipse([px - r, py - r, px + r, py + r], outline=hex_rgb(self.th["accent"], a), width=max(2, int(4 * k)))

    # ---- screen-space -------------------------------------------------------
    def _text(self, layer, t, o, map_pt, ms):
        k, th = self.k, self.th
        p, al = env(t, o["_t0"], o["dur"], 0.3)
        big = font("extrabold", o.get("size", 64) * k)
        sub = font("semibold", 32 * k)
        lines = wrap(o["text"], big, self.W * 0.7)
        slines = wrap(o.get("sub", ""), sub, self.W * 0.6) if o.get("sub") else []
        tw = max([big.getlength(l) for l in lines] + [sub.getlength(l) for l in slines])
        th_ = big.size * 1.12 * len(lines) + (sub.size * 1.25 * len(slines) + 16 * k if slines else 0)
        bw, bh = tw + 80 * k, th_ + 60 * k
        pos = o.get("position", "center")
        bx = (self.W - bw) / 2
        by = {"top": 70 * k, "bottom": self.H - bh - 90 * k}.get(pos, (self.H - bh) / 2)
        s = ease_out_back(p)
        by += (1 - s) * 30 * k
        shadow_panel(layer, (bx, by, bx + bw, by + bh), 22 * k, th["panel"], k, al, outline=th["accent"], width=max(2, int(3 * k)))
        d = ImageDraw.Draw(layer)
        y = by + 30 * k
        y += text_block(d, (self.W / 2, y), lines, big, hex_rgb(th["text"], int(255 * al)), 1.12, "c")
        if slines:
            text_block(d, (self.W / 2, y + 16 * k), slines, sub, hex_rgb(th["muted"], int(255 * al)), 1.25, "c")

    def _chapter(self, layer, t, o, map_pt, ms):
        k, th = self.k, self.th
        p, al = env(t, o["_t0"], o["dur"], 0.35, 0.3)
        num = str(o.get("number", ""))
        if o.get("full"):
            bg = Image.new("RGBA", (self.W, self.H), hex_rgb(th["bg"][0], int(255 * al)))
            layer.alpha_composite(bg)
            d = ImageDraw.Draw(layer)
            fn, ft = font("extrabold", 150 * k), font("extrabold", 76 * k)
            u = ease_out_back(p)
            d.text((self.W / 2, self.H / 2 - 70 * k - (1 - u) * 40 * k), num, font=fn, anchor="mm", fill=hex_rgb(th["accent"], int(255 * al)))
            text_block(d, (self.W / 2, self.H / 2 + 30 * k), wrap(o["title"], ft, self.W * 0.75), ft, hex_rgb(th["text"], int(255 * al)), 1.1, "c")
            return
        fn, ft = font("extrabold", 40 * k), font("bold", 40 * k)
        label = o["title"]
        nw = fn.getlength(num) + 40 * k if num else 0
        bw = nw + ft.getlength(label) + 50 * k
        bh = 76 * k
        bx = 48 * k - (1 - ease_out_back(p)) * (bw + 60 * k)
        by = 48 * k
        shadow_panel(layer, (bx, by, bx + bw, by + bh), 16 * k, th["panel"], k, al)
        d = ImageDraw.Draw(layer)
        if num:
            d.rounded_rectangle([bx, by, bx + nw, by + bh], 16 * k, fill=hex_rgb(th["accent"], int(255 * al)))
            d.text((bx + nw / 2, by + bh / 2), num, font=fn, anchor="mm", fill=(255, 255, 255, int(255 * al)))
        d.text((bx + nw + 25 * k, by + bh / 2), label, font=ft, anchor="lm", fill=hex_rgb(th["text"], int(255 * al)))

    def _lower_third(self, layer, t, o, map_pt, ms):
        k, th = self.k, self.th
        p, al = env(t, o["_t0"], o["dur"], 0.35)
        f1, f2 = font("extrabold", 46 * k), font("semibold", 30 * k)
        tw = max(f1.getlength(o["title"]), f2.getlength(o.get("subtitle", "")))
        bw, bh = tw + 70 * k, (118 if o.get("subtitle") else 80) * k
        bx = 60 * k - (1 - ease_out_back(p)) * 60 * k
        by = self.H - bh - 80 * k
        shadow_panel(layer, (bx, by, bx + bw, by + bh), 14 * k, th["panel"], k, al)
        d = ImageDraw.Draw(layer)
        d.rectangle([bx, by + 14 * k, bx + 8 * k, by + bh - 14 * k], fill=hex_rgb(th["accent"], int(255 * al)))
        d.text((bx + 34 * k, by + 14 * k), o["title"], font=f1, fill=hex_rgb(th["text"], int(255 * al)))
        if o.get("subtitle"):
            d.text((bx + 34 * k, by + 70 * k), o["subtitle"], font=f2, fill=hex_rgb(th["muted"], int(255 * al)))

    def _counter(self, layer, t, o, map_pt, ms):
        k, th = self.k, self.th
        p, al = env(t, o["_t0"], o["dur"])
        roll = ease_in_out((t - o["_t0"]) / max(0.3, o["dur"] * o.get("roll", 0.55)))
        a, b = float(o.get("from", 0)), float(o["to"])
        v = a + (b - a) * roll
        dec = int(o.get("decimals", 0 if float(b).is_integer() else 1))
        num = f"{o.get('prefix', '')}{v:,.{dec}f}{o.get('suffix', '')}"
        final = f"{o.get('prefix', '')}{b:,.{dec}f}{o.get('suffix', '')}"
        fn, fl = font("extrabold", o.get("size", 110) * k), font("semibold", 34 * k)
        tw = max(fn.getlength(final), fl.getlength(o.get("label", "")))
        bw, bh = tw + 90 * k, fn.size * 1.1 + (60 * k if o.get("label") else 0) + 50 * k
        pos = o.get("position", "center")
        if pos == "top-right":
            bx, by = self.W - bw - 60 * k, 60 * k
        elif pos == "top-left":
            bx, by = 60 * k, 60 * k
        else:
            bx, by = (self.W - bw) / 2, (self.H - bh) / 2
        by += (1 - ease_out_back(p)) * 30 * k
        shadow_panel(layer, (bx, by, bx + bw, by + bh), 24 * k, th["panel"], k, al, outline=th["accent"], width=max(2, int(3 * k)))
        d = ImageDraw.Draw(layer)
        col = th["accent2"] if o.get("color") != "warn" else th["warn"]
        d.text((bx + bw / 2, by + 25 * k), num, font=fn, anchor="mt", fill=hex_rgb(col, int(255 * al)))
        if o.get("label"):
            d.text((bx + bw / 2, by + bh - 30 * k), o["label"], font=fl, anchor="mb", fill=hex_rgb(th["muted"], int(255 * al)))

    def _warning(self, layer, t, o, map_pt, ms):
        k, th = self.k, self.th
        p, al = env(t, o["_t0"], o["dur"])
        f = font("extrabold", 40 * k)
        txt = "⚠  " + o["text"] if o.get("icon", False) else o["text"]
        tw = f.getlength(txt)
        bw, bh = tw + 80 * k, 84 * k
        bx = (self.W - bw) / 2
        by = 44 * k - (1 - ease_out_back(p)) * 140 * k
        if o.get("position") == "bottom":
            by = self.H - bh - 60 * k + (1 - ease_out_back(p)) * 140 * k
        shadow_panel(layer, (bx, by, bx + bw, by + bh), 16 * k, th["warn"], k, al)
        ImageDraw.Draw(layer).text((self.W / 2, by + bh / 2), txt, font=f, anchor="mm", fill=(255, 255, 255, int(255 * al)))

    def _keys(self, layer, t, o, map_pt, ms):
        k, th = self.k, self.th
        p, al = env(t, o["_t0"], o["dur"])
        f = font("bold", 40 * k)
        keys = o["keys"]
        widths = [max(f.getlength(x) + 48 * k, 76 * k) for x in keys]
        plus = 46 * k
        total = sum(widths) + plus * (len(keys) - 1)
        x = (self.W - total) / 2
        y = self.H - 170 * k + (1 - ease_out_back(p)) * 40 * k
        for i, (key, w) in enumerate(zip(keys, widths)):
            shadow_panel(layer, (x, y, x + w, y + 76 * k), 14 * k, th["panel"], k, al, outline=th["muted"], width=max(2, int(3 * k)))
            d = ImageDraw.Draw(layer)
            d.text((x + w / 2, y + 38 * k), key, font=f, anchor="mm", fill=hex_rgb(th["text"], int(255 * al)))
            x += w
            if i < len(keys) - 1:
                d.text((x + plus / 2, y + 38 * k), "+", font=f, anchor="mm", fill=hex_rgb(th["muted"], int(255 * al)))
                x += plus

    def _checklist(self, layer, t, o, map_pt, ms):
        k, th = self.k, self.th
        p, al = env(t, o["_t0"], o["dur"], 0.35)
        ft, fi = font("extrabold", 40 * k), font("semibold", 34 * k)
        items = o["items"]
        times = o.get("_item_t") or [o["_t0"] + 0.4 + i * (o["dur"] * 0.6 / max(1, len(items))) for i in range(len(items))]
        bw = max([ft.getlength(o.get("title", ""))] + [fi.getlength(x) + 70 * k for x in items]) + 80 * k
        bw = min(bw, self.W * 0.45)
        rows = [wrap(x, fi, bw - 120 * k) for x in items]
        bh = 90 * k + sum(fi.size * 1.2 * len(r) + 22 * k for r in rows) + 30 * k
        side = o.get("position", "right")
        bx = self.W - bw - 60 * k if side == "right" else 60 * k
        bx += (1 - ease_out_back(p)) * (80 * k if side == "right" else -80 * k)
        by = (self.H - bh) / 2
        shadow_panel(layer, (bx, by, bx + bw, by + bh), 20 * k, th["panel"], k, al, outline=th["accent"], width=max(2, int(3 * k)))
        d = ImageDraw.Draw(layer)
        d.text((bx + 40 * k, by + 30 * k), o.get("title", ""), font=ft, fill=hex_rgb(th["text"], int(255 * al)))
        y = by + 100 * k
        for rlines, ti in zip(rows, times):
            q = max(0.0, min(1.0, (t - ti) / 0.3))
            a2 = int(255 * al * q)
            if a2 > 0:
                cx, cy = bx + 56 * k, y + fi.size * 0.6
                d.ellipse([cx - 16 * k, cy - 16 * k, cx + 16 * k, cy + 16 * k], fill=hex_rgb(th["accent2"], a2))
                d.line([cx - 8 * k, cy, cx - 2 * k, cy + 7 * k, cx + 9 * k, cy - 7 * k], fill=(255, 255, 255, a2), width=max(2, int(4 * k)))
                text_block(d, (bx + 90 * k, y), rlines, fi, hex_rgb(th["text"], a2), 1.2)
            y += fi.size * 1.2 * len(rlines) + 22 * k

    def _image(self, layer, t, o, map_pt, ms):
        k = self.k
        p, al = env(t, o["_t0"], o["dur"])
        if "_img" not in o:
            o["_img"] = Image.open(o["_file"]).convert("RGBA")
        im = o["_img"]
        w = int(o.get("width", 0.4) * self.W)
        h = int(im.height * w / im.width)
        im2 = im.resize((w, h), Image.LANCZOS)
        if al < 1:
            a = im2.split()[3].point(lambda v: int(v * al))
            im2.putalpha(a)
        pos = o.get("position", "center")
        x = {"left": int(60 * k), "right": self.W - w - int(60 * k)}.get(pos, (self.W - w) // 2)
        y = (self.H - h) // 2 + int((1 - ease_out_back(p)) * 30 * k)
        paste(layer, im2, x, y)


# ---- captions -------------------------------------------------------------------
def caption_chunks(words, max_words=7, max_chars=42, gap=0.45):
    """Group words (with output times) into caption chunks."""
    chunks, cur = [], []
    for w in words:
        if cur:
            text = " ".join(x["word"] for x in cur + [w])
            if (len(cur) >= max_words or len(text) > max_chars or w["start"] - cur[-1]["end"] > gap
                    or cur[-1]["word"].rstrip().endswith((".", "?", "!"))):
                chunks.append(cur)
                cur = []
        cur.append(w)
    if cur:
        chunks.append(cur)
    return [{"start": c[0]["start"], "end": c[-1]["end"], "words": c} for c in chunks]


def draw_caption(layer, t, chunk, W, H, th, k, style="box", y_frac=0.86):
    words = chunk["words"]
    f = font("extrabold", (64 if style == "short" else 44) * k)
    text = " ".join(w["word"].strip() for w in words)
    if style == "short":
        text = text.upper()
    lines = wrap(text, f, W * (0.86 if style == "short" else 0.7))
    d = ImageDraw.Draw(layer)
    lh = f.size * 1.18
    y0 = H * y_frac - lh * len(lines) / 2
    if style != "short":
        tw = max(f.getlength(l) for l in lines)
        d.rounded_rectangle([(W - tw) / 2 - 24 * k, y0 - 12 * k, (W + tw) / 2 + 24 * k, y0 + lh * len(lines) + 8 * k], 14 * k, fill=(0, 0, 0, 170))
    # current-word highlight for shorts
    cur = None
    for i, w in enumerate(words):
        if w["start"] <= t < w["end"] + 0.08:
            cur = i
    idx = 0
    for li, ln in enumerate(lines):
        toks = ln.split()
        x = (W - f.getlength(ln)) / 2
        y = y0 + li * lh
        for tok in toks:
            hl = style == "short" and idx == cur
            fill = hex_rgb(th["accent2"]) if hl else (255, 255, 255, 255)
            d.text((x, y), tok, font=f, fill=fill, stroke_width=int((6 if style == "short" else 0) * k), stroke_fill=(0, 0, 0, 255))
            x += f.getlength(tok + " ")
            idx += 1
