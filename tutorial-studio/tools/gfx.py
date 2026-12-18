"""PIL graphics shared by compose.py (cards, callouts, grids) and thumbnail.py."""
import math
import os
import sys

from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(__file__))
from common import font, hexrgb  # noqa: E402

HEAD = "Anton-Regular.ttf"
BOLD = "Poppins-ExtraBold.ttf"
SEMI = "Poppins-SemiBold.ttf"


def gradient(w, h, c1="#0b0b14", c2="#22154a", angle=135, glow=None):
    """Diagonal 2-colour gradient, optional soft radial glow (colour) near the centre-top."""
    import numpy as np
    a, b = np.array(hexrgb(c1)[:3], float), np.array(hexrgb(c2)[:3], float)
    ca, sa = math.cos(math.radians(angle)), math.sin(math.radians(angle))
    span = abs(w * ca) + abs(h * sa)
    lo = min(0, w * ca) + min(0, h * sa)
    ys, xs = np.mgrid[0:h, 0:w]
    k = ((xs * ca + ys * sa) - lo) / span
    arr = a + (b - a) * k[..., None]
    base = Image.fromarray(arr.clip(0, 255).astype("uint8"), "RGB")
    if glow:
        g = Image.new("L", (w, h), 0)
        ImageDraw.Draw(g).ellipse((w * 0.2, -h * 0.35, w * 0.8, h * 0.55), fill=120)
        g = g.filter(ImageFilter.GaussianBlur(w // 8))
        base = Image.composite(Image.new("RGB", (w, h), hexrgb(glow)[:3]), base, g)
    return base.convert("RGBA")


def wrap(draw, text, fnt, maxw):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if draw.textlength(t.replace("*", ""), font=fnt) <= maxw or not cur:
            cur = t
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def fit_font(draw, text, name, maxw, maxh, start=200, min_size=28, line_gap=0.08, max_lines=3):
    size = start
    while size > min_size:
        f = font(name, size)
        lines = wrap(draw, text, f, maxw)
        lh = f.getbbox("Ag")[3]
        if len(lines) <= max_lines and lh * len(lines) * (1 + line_gap) <= maxh:
            return f, lines, lh
        size -= 4
    f = font(name, min_size)
    return f, wrap(draw, text, f, maxw), f.getbbox("Ag")[3]


def rich_line(draw, xy, line, fnt, fill="#FFFFFF", accent="#FFD400", stroke=0, stroke_fill="#000000", anchor_center=False, shadow=True):
    """Draw a line where *words* are in the accent colour. Returns width."""
    parts, hl = [], False
    for tok in line.split("*"):
        if tok:
            parts.append((tok, hl))
        hl = not hl
    total = sum(draw.textlength(t, font=fnt) for t, _ in parts)
    x, y = xy
    if anchor_center:
        x -= total / 2
    for t, h in parts:
        col = accent if h else fill
        if shadow:
            draw.text((x + 6, y + 8), t, font=fnt, fill=(0, 0, 0, 150), stroke_width=stroke, stroke_fill=(0, 0, 0, 150))
        draw.text((x, y), t, font=fnt, fill=col, stroke_width=stroke, stroke_fill=stroke_fill)
        x += draw.textlength(t, font=fnt)
    return total


def text_block(img, box, text, name=HEAD, fill="#FFFFFF", accent="#FFD400", stroke=0, align="center", start=200, max_lines=3, gap=0.08):
    """Auto-sized, wrapped, *accent*-aware text inside box=(x,y,w,h). Vertically centred."""
    d = ImageDraw.Draw(img)
    x, y, w, h = box
    f, lines, lh = fit_font(d, text, name, w, h, start=start, max_lines=max_lines, line_gap=gap)
    total = lh * len(lines) * (1 + gap)
    cy = y + (h - total) / 2
    for ln in lines:
        if align == "center":
            rich_line(d, (x + w / 2, cy), ln, f, fill, accent, stroke, anchor_center=True)
        else:
            rich_line(d, (x, cy), ln, f, fill, accent, stroke)
        cy += lh * (1 + gap)
    return f


def pill(img, xy, text, bg="#FFD400", fg="#000000", size=44, name=BOLD, pad=(28, 14), radius=None, shadow=True, center=False):
    d = ImageDraw.Draw(img)
    f = font(name, size)
    tw = d.textlength(text, font=f)
    bb = f.getbbox("Ag")
    th = bb[3] - bb[1]
    w, h = tw + pad[0] * 2, th + pad[1] * 2
    x, y = xy
    if center:
        x -= w / 2
    r = radius if radius is not None else h / 2
    if shadow:
        sh = Image.new("RGBA", img.size, (0, 0, 0, 0))
        ImageDraw.Draw(sh).rounded_rectangle((x + 6, y + 8, x + w + 6, y + h + 8), r, fill=(0, 0, 0, 120))
        img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6)))
    d.rounded_rectangle((x, y, x + w, y + h), r, fill=bg)
    d.text((x + pad[0], y + pad[1] - bb[1]), text, font=f, fill=fg)
    return (x, y, w, h)


def arrow(img, p0, p1, color="#FFD400", width=14, head=40):
    """Curved hand-drawn style arrow from p0 to p1 (quadratic bezier)."""
    d = ImageDraw.Draw(img)
    (x0, y0), (x1, y1) = p0, p1
    mx, my = (x0 + x1) / 2, (y0 + y1) / 2
    nx, ny = -(y1 - y0), (x1 - x0)
    L = math.hypot(nx, ny) or 1
    cx, cy = mx + nx / L * 0.25 * L, my + ny / L * 0.25 * L
    pts = []
    for i in range(41):
        t = i / 40
        pts.append(((1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1))
    for k in range(len(pts) - 1):
        d.line([pts[k], pts[k + 1]], fill="#000000", width=width + 8)
    for k in range(len(pts) - 1):
        d.line([pts[k], pts[k + 1]], fill=color, width=width)
    ang = math.atan2(y1 - pts[-4][1], x1 - pts[-4][0])
    tri = [(x1 + math.cos(ang) * 6, y1 + math.sin(ang) * 6),
           (x1 - head * math.cos(ang - 0.5), y1 - head * math.sin(ang - 0.5)),
           (x1 - head * math.cos(ang + 0.5), y1 - head * math.sin(ang + 0.5))]
    d.polygon(tri, fill=color, outline="#000000", width=4)


def callout_png(text, style="box", accent="#FFD400", maxw=900):
    """Transparent PNG for an on-screen callout. Styles: box (accent label), dark, big (huge outlined word)."""
    tmp = Image.new("RGBA", (10, 10))
    d = ImageDraw.Draw(tmp)
    if style == "big":
        f = font(HEAD, 150)
        lines = wrap(d, text.upper(), f, 1700)
        lh = f.getbbox("Ag")[3]
        w = int(max(d.textlength(l.replace("*", ""), font=f) for l in lines)) + 60
        h = int(lh * len(lines) * 1.05) + 60
        img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        dd = ImageDraw.Draw(img)
        y = 20
        for ln in lines:
            rich_line(dd, (w / 2, y), ln, f, "#FFFFFF", accent, stroke=10, anchor_center=True)
            y += lh * 1.05
        return img
    f = font(BOLD, 46)
    lines = wrap(d, text, f, maxw)
    bb = f.getbbox("Ag")
    lh = bb[3] - bb[1]
    tw = int(max(d.textlength(l.replace("*", ""), font=f) for l in lines))
    padx, pady = 34, 22
    w, h = tw + padx * 2, int(lh * len(lines) * 1.25 + pady * 2)
    img = Image.new("RGBA", (w + 24, h + 24), (0, 0, 0, 0))
    sh = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle((8, 12, w + 8, h + 12), 22, fill=(0, 0, 0, 140))
    img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(7)))
    dd = ImageDraw.Draw(img)
    if style == "dark":
        dd.rounded_rectangle((0, 0, w, h), 22, fill=(15, 15, 22, 235), outline=accent, width=4)
        fg, acc = "#FFFFFF", accent
    else:
        dd.rounded_rectangle((0, 0, w, h), 22, fill=accent, outline="#000000", width=4)
        fg, acc = "#000000", "#B00020"
    y = pady - bb[1]
    for ln in lines:
        rich_line(dd, (padx, y), ln, f, fg, acc, shadow=False)
        y += lh * 1.25
    return img


def round_mask(w, h, r):
    m = Image.new("L", (w, h), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), r, fill=255)
    return m


def views_badge(img, xy, text, size=34):
    d = ImageDraw.Draw(img)
    f = font(BOLD, size)
    x, y = xy
    tri = [(x, y + 6), (x, y + size), (x + size * 0.75, y + size / 2 + 3)]
    d.polygon([(px + 3, py + 3) for px, py in tri], fill=(0, 0, 0, 160))
    d.polygon(tri, fill="#FFFFFF")
    d.text((x + size * 0.95 + 3, y - size * 0.18 + 3), text, font=f, fill=(0, 0, 0, 170))
    d.text((x + size * 0.95, y - size * 0.18), text, font=f, fill="#FFFFFF")
