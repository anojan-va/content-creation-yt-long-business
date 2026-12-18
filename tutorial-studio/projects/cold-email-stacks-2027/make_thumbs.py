"""Two A/B thumbnails for "The 4 Cold Email Stacks That Still Work in 2027".

Real assets only: logo chips captured from each tool's own site; numbers are the ones said in the video
(starter stack ~$150-250/mo, agency stack $1,400/mo just for inboxes).
Run from this folder:  python3 make_thumbs.py   -> out/thumb_a.png, out/thumb_b.png (+ _small previews)
"""
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "tools"))
from common import font  # noqa: E402
from PIL import Image, ImageDraw, ImageFilter  # noqa: E402

W, H = 1280, 720
CH = "assets/logos/chips/"
BLUE, GREEN, AMBER, RED, PURPLE, YEL = "#4F8CFF", "#22D3A6", "#F5A524", "#EF4444", "#A855F7", "#FFD43B"
os.makedirs("out", exist_ok=True)


def bg(c1, c2, glow, gx, gy):
    im = Image.new("RGB", (W, H), c1)
    d = ImageDraw.Draw(im)
    for y in range(H):  # vertical gradient
        t = y / H
        a, b = Image.new("RGB", (1, 1), c1).getpixel((0, 0)), Image.new("RGB", (1, 1), c2).getpixel((0, 0))
        d.line([(0, y), (W, y)], fill=tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3)))
    g = Image.new("RGB", (W, H), (0, 0, 0))
    ImageDraw.Draw(g).ellipse([gx - 380, gy - 280, gx + 380, gy + 280], fill=glow)
    from PIL import ImageChops
    im = ImageChops.screen(im, g.filter(ImageFilter.GaussianBlur(170)))
    px = im.load()  # light grain
    rnd = random.Random(7)
    for _ in range(60000):
        x, y = rnd.randrange(W), rnd.randrange(H)
        r, gg, b = px[x, y]
        n = rnd.randint(-10, 10)
        px[x, y] = (max(0, min(255, r + n)), max(0, min(255, gg + n)), max(0, min(255, b + n)))
    return im


def shadow_paste(base, im, xy, blur=18, off=(0, 12), alpha=150):
    sh = Image.new("RGBA", (im.width + blur * 4, im.height + blur * 4), (0, 0, 0, 0))
    m = im.split()[-1].point(lambda v: alpha if v else 0)
    sh.paste((0, 0, 0, alpha), (blur * 2, blur * 2), m)
    sh = sh.filter(ImageFilter.GaussianBlur(blur))
    base.alpha_composite(sh, (xy[0] - blur * 2 + off[0], xy[1] - blur * 2 + off[1]))
    base.alpha_composite(im, xy)


def chip(name, w):
    im = Image.open(CH + name + ".png").convert("RGBA")
    return im.resize((w, int(im.height * w / im.width)), Image.LANCZOS)


def text_hl(d, xy, parts, f, fill="#fff", hl=BLUE, pad=(14, 2), stroke=0):
    """parts: [(text, highlighted)] drawn left to right; highlighted words get a box."""
    x, y = xy
    for t, h in parts:
        bb = d.textbbox((x, y), t, font=f)
        if h:
            d.rounded_rectangle([bb[0] - pad[0], bb[1] - pad[1] - 8, bb[2] + pad[0], bb[3] + pad[1] + 8], 10, fill=hl)
        d.text((x, y), t, font=f, fill=fill, stroke_width=stroke, stroke_fill="#000")
        x = bb[2] + (2 * pad[0] if h else 0) + f.size * 0.22
    return x


def layer_bar(w, h, n, name, tone, logos):
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w - 1, h - 1], 18, fill=(14, 20, 38, 240), outline=tone, width=4)
    r = h // 2 - 14
    d.ellipse([18, h // 2 - r, 18 + 2 * r, h // 2 + r], fill=tone)
    fn = font("Anton-Regular.ttf", int(r * 1.3))
    d.text((18 + r, h // 2), str(n), font=fn, fill="#fff", anchor="mm")
    d.text((36 + 2 * r, h // 2), name, font=font("Anton-Regular.ttf", int(h * 0.48)), fill="#fff", anchor="lm")
    x = w - 16
    for lg in reversed(logos):
        c = chip(lg, int((h - 24) * 3.2))
        x -= c.width
        im.alpha_composite(c, (x, (h - c.height) // 2))
        x -= 10
    return im


# ---------------- A: the stack tower + "4 STACKS THAT WORK" ----------------
a = bg("#070B18", "#0B1430", (40, 90, 220), 900, 380).convert("RGBA")
tower = Image.new("RGBA", (560, 560), (0, 0, 0, 0))
rows = [(5, "BRAIN", PURPLE, ["clay"]), (4, "SENDER", BLUE, ["instantly"]), (3, "VERIFY", AMBER, ["millionverifier"]),
        (2, "DATA", GREEN, ["apollo"]), (1, "INBOXES", RED, ["workspace"])]
bh, gap = 98, 12
for k, (n, nm, tone, lg) in enumerate(rows):
    bar = layer_bar(520, bh, n, nm, tone, lg)
    tower.alpha_composite(bar, (20, k * (bh + gap)))
tower = tower.rotate(4, resample=Image.BICUBIC, expand=True)
shadow_paste(a, tower, (712, 95), blur=24, off=(0, 20), alpha=170)
d = ImageDraw.Draw(a)
big = font("Anton-Regular.ttf", 150)
d.text((48, 90), "4 STACKS", font=big, fill="#fff", stroke_width=4, stroke_fill="#000")
text_hl(d, (48, 290), [("THAT", False), ("WORK", True)], big, hl=BLUE, stroke=4)
bf = font("Anton-Regular.ttf", 92)
d.rounded_rectangle([52, 520, 330, 640], 18, fill=YEL)
d.text((191, 578), "IN 2027", font=bf, fill="#0A0A0A", anchor="mm")
a = a.convert("RGB")
a.save("out/thumb_a.png")

# ---------------- B: price split "~$150/mo" vs "$1,400/mo" ----------------
b = bg("#07090F", "#111522", (30, 30, 30), 640, 360).convert("RGBA")
d = ImageDraw.Draw(b)
for x0, tone in [(0, GREEN), (W // 2, RED)]:
    ov = Image.new("RGBA", (W // 2, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    for i in range(H):
        od.line([(0, i), (W // 2, i)], fill=Image.new("RGB", (1, 1), tone).getpixel((0, 0)) + (int(70 * (1 - i / H)),))
    b.alpha_composite(ov, (x0, 0))
d = ImageDraw.Draw(b)
d.line([(W // 2, 0), (W // 2, H)], fill="#ffffff", width=6)
lab = font("Anton-Regular.ttf", 76)
price = font("Anton-Regular.ttf", 170)
small = font("Poppins-ExtraBold.ttf", 36)
d.text((W // 4, 70), "SOLO", font=lab, fill=GREEN, anchor="mm", stroke_width=3, stroke_fill="#000")
d.text((3 * W // 4, 70), "AGENCY", font=lab, fill=RED, anchor="mm", stroke_width=3, stroke_fill="#000")
d.text((W // 4, 250), "$150+", font=price, fill="#fff", anchor="mm", stroke_width=5, stroke_fill="#000")
d.text((3 * W // 4, 250), "$1,400", font=price, fill="#fff", anchor="mm", stroke_width=5, stroke_fill="#000")
d.text((W // 4, 365), "PER MONTH", font=small, fill="#E5E7EB", anchor="mm")
d.text((3 * W // 4, 365), "PER MONTH · INBOXES ALONE", font=small, fill="#E5E7EB", anchor="mm")
for names, cx in [(["instantly", "apollo"], W // 4), (["emailbison", "plusvibe"], 3 * W // 4)]:
    cs = [chip(n, 250) for n in names]
    tw = sum(c.width for c in cs) + 20
    x = cx - tw // 2
    for c in cs:
        shadow_paste(b, c, (x, 440), blur=12, off=(0, 8))
        x += c.width + 20
d = ImageDraw.Draw(b)
vs = font("Anton-Regular.ttf", 64)
d.ellipse([W // 2 - 62, 250 - 62, W // 2 + 62, 250 + 62], fill="#fff", outline="#000", width=5)
d.text((W // 2, 250), "VS", font=vs, fill="#000", anchor="mm")
hf = font("Anton-Regular.ttf", 92)
txt = "WHICH STACK?"
tb = d.textbbox((0, 0), txt, font=hf)
tw = tb[2] - tb[0]
d.rounded_rectangle([W // 2 - tw // 2 - 26, 575, W // 2 + tw // 2 + 26, 690], 16, fill=YEL)
d.text((W // 2, 632), txt, font=hf, fill="#0A0A0A", anchor="mm")
b = b.convert("RGB")
b.save("out/thumb_b.png")

for n in ("a", "b"):
    Image.open(f"out/thumb_{n}.png").resize((320, 180), Image.LANCZOS).save(f"out/thumb_{n}_small.png")
print("out/thumb_a.png out/thumb_b.png")
