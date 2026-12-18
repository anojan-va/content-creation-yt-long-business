"""YouTube thumbnails (1280x720) in the reference channels' style.

  python tools/thumbnail.py --spec projects/<slug>/thumb.json            # -> out/thumbnail_<layout>.png
  python tools/thumbnail.py --spec projects/<slug>/thumb.json --frames   # also grab card images from videos

Layouts:
  cards  - tool name + "FREE" badge on top, 2-4 tilted example cards with view counts, optional curved arrow
           (like "Claude [Free]" + Zelva / Zack D. Films cards)
  face   - subject (photo/AI image) on one side, 2-3 word headline on the other, badge, optional card
  versus - two panels side by side ("ZACK D. FILMS" vs "CLAUDE") with a VS badge

thumb.json:
{
  "layout": "cards",
  "brand_text": "Claude", "brand_icon": "assets/claude_logo.png",    # icon optional
  "headline": "MADE *THIS*",                     # *word* = highlight box
  "badge": "Free",
  "bg": ["#F4EEE4", "#E9DFCF"],                  # 2-colour gradient, or "bg_image": "assets/bg.jpg"
  "cards": [{"src": "assets/a.mp4", "t": 2.0, "label": "Zelva", "views": "903K"}, {"src": "assets/b.png", "views": "10M"}],
  "subject": "assets/face.png",                  # face layout: PNG with transparency is best; JPG gets a soft fade
  "subject_prompt": "shocked young man pointing, studio light",   # ...or generate it (Pollinations)
  "arrow": true,
  "dark": false
}
Rules from the references: <= 4 words, huge type, 1 accent colour, real view counts, faces show emotion,
the tool's logo/name is the hero. Check legibility at 25% size (the script writes a _small preview).
"""
import argparse
import os
import random
import subprocess
import sys
import urllib.parse
import urllib.request

sys.path.insert(0, os.path.dirname(__file__))
from common import load_json, font, hexrgb  # noqa: E402
import gfx  # noqa: E402
from PIL import Image, ImageDraw, ImageFilter, ImageOps  # noqa: E402

TW, TH = 1280, 720


def gen_image(prompt, out, w=1280, h=720, seed=None):
    """Pollinations (connected service in this environment) text-to-image."""
    q = urllib.parse.quote(prompt)
    seed = seed if seed is not None else random.randint(1, 10 ** 6)
    url = f"https://gen.pollinations.ai/image/{q}?width={w}&height={h}&nologo=true&model=flux&seed={seed}"
    with urllib.request.urlopen(url, timeout=180) as r:
        data = r.read()
    with open(out, "wb") as f:
        f.write(data)
    im = Image.open(out).convert("RGB")
    if im.size != (w, h):
        im = ImageOps.fit(im, (w, h), Image.LANCZOS)
        im.save(out)
    return out


def load_card(src, base, t=None):
    p = os.path.join(base, src)
    if p.lower().endswith((".mp4", ".mov", ".mkv", ".webm")):
        png = p + f".t{t or 1.0}.png"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(t or 1.0), "-i", p, "-frames:v", "1", png], check=True)
        p = png
    return Image.open(p).convert("RGBA")


def card(img_src, w, h, label=None, views=None, radius=28, border=8):
    im = ImageOps.fit(img_src, (w, h), Image.LANCZOS).convert("RGBA")
    c = Image.new("RGBA", (w + border * 2, h + border * 2), (0, 0, 0, 0))
    ImageDraw.Draw(c).rounded_rectangle((0, 0, c.width - 1, c.height - 1), radius + border, fill="#FFFFFF")
    c.paste(im, (border, border), gfx.round_mask(w, h, radius))
    if label:
        gfx.pill(c, (border + 14, border + 14), label, bg="#FFFFFF", fg="#000000", size=max(16, w // 11), shadow=False)
    if views:
        gfx.views_badge(c, (border + 16, h - max(24, w // 8) - 6), views, size=max(22, w // 8))
    return c


def paste_shadow(base, im, xy, blur=14, off=(10, 14), alpha=150):
    sh = Image.new("RGBA", base.size, (0, 0, 0, 0))
    a = im.split()[3].point(lambda v: min(v, alpha))
    blk = Image.new("RGBA", im.size, (0, 0, 0, 255))
    blk.putalpha(a)
    sh.alpha_composite(blk, (int(xy[0] + off[0]), int(xy[1] + off[1])))
    base.alpha_composite(sh.filter(ImageFilter.GaussianBlur(blur)))
    base.alpha_composite(im, (int(xy[0]), int(xy[1])))


def headline(img, xy, text, size=110, dark_text=False, hl="#22C55E", center=False, maxw=None):
    """Words in *stars* get a coloured box (like 'MADE [THIS]'). Returns bottom y."""
    d = ImageDraw.Draw(img)
    f = font(gfx.HEAD, size)
    if maxw:
        while size > 40 and d.textlength(text.replace("*", ""), font=f) + 40 > maxw:
            size -= 4
            f = font(gfx.HEAD, size)
    toks, flag = [], False
    for t in text.split("*"):
        if t.strip():
            toks.append((t.strip(), flag))
        flag = not flag
    gap = size * 0.22
    widths = [d.textlength(t, font=f) + (size * 0.36 if h else 0) for t, h in toks]
    total = sum(widths) + gap * (len(toks) - 1)
    x, y = xy
    if center:
        x -= total / 2
    bb = f.getbbox("A")
    for (t, h), w in zip(toks, widths):
        if h:
            box = (x, y + bb[1] - size * 0.12, x + w, y + bb[3] + size * 0.14)
            d.rounded_rectangle((box[0] + 5, box[1] + 7, box[2] + 5, box[3] + 7), 10, fill=(0, 0, 0, 90))
            d.rounded_rectangle(box, 10, fill=hl)
            d.text((x + size * 0.18, y), t, font=f, fill="#FFFFFF", stroke_width=3, stroke_fill="#0a3d1f")
        else:
            col = "#111111" if dark_text else "#FFFFFF"
            sw = 0 if dark_text else 6
            d.text((x + 4, y + 6), t, font=f, fill=(0, 0, 0, 90 if dark_text else 160))
            d.text((x, y), t, font=f, fill=col, stroke_width=sw, stroke_fill="#000000")
        x += w + gap
    return y + bb[3] + size * 0.2


def badge(img, xy, text, bg="#FFD400", size=60):
    x, y = xy
    return gfx.pill(img, (x, y), text, bg=bg, fg="#000000", size=size, name=gfx.BOLD, pad=(26, 8), radius=16)


def subject_layer(path, h_target, side):
    im = Image.open(path).convert("RGBA")
    has_alpha = im.getextrema()[3][0] < 250
    s = h_target / im.height
    im = im.resize((int(im.width * s), h_target), Image.LANCZOS)
    if not has_alpha:
        # soft horizontal fade toward the text side so a plain photo blends in
        w = im.width
        m = Image.new("L", (w, 1))
        for x in range(w):
            k = x / w if side == "right" else 1 - x / w
            m.putpixel((x, 0), int(255 * min(1, max(0, (k - 0.02) / 0.3))))
        im.putalpha(m.resize(im.size))
    else:
        # white sticker outline around cut-outs
        a = im.split()[3]
        ol = a.filter(ImageFilter.MaxFilter(17))
        st = Image.new("RGBA", im.size, (255, 255, 255, 0))
        st.putalpha(ol)
        st.alpha_composite(im)
        im = st
    return im


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--spec", required=True)
    ap.add_argument("--out")
    a = ap.parse_args()
    spec = load_json(a.spec)
    base = os.path.dirname(os.path.abspath(a.spec))
    layout = spec.get("layout", "cards")
    out = a.out or os.path.join(base, "out", f"thumbnail_{layout}.png")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    dark = spec.get("dark", layout != "cards")
    bgc = spec.get("bg") or (["#0d0b1e", "#2a1a5e"] if dark else ["#F6F0E6", "#E8DCC8"])
    if spec.get("bg_image"):
        img = ImageOps.fit(Image.open(os.path.join(base, spec["bg_image"])).convert("RGBA"), (TW, TH))
    else:
        img = gfx.gradient(TW, TH, bgc[0], bgc[1], glow=spec.get("glow"))
    hl = spec.get("accent", "#22C55E")
    if spec.get("subject_prompt") and not spec.get("subject"):
        p = os.path.join(base, "assets", "thumb_subject.jpg")
        print("generating subject image (Pollinations)...")
        gen_image(spec["subject_prompt"], p, 1024, 1024)
        spec["subject"] = os.path.relpath(p, base)

    def brand_row(cx, y, size=84):
        d = ImageDraw.Draw(img)
        f = font(spec.get("brand_font", "Poppins-SemiBold.ttf"), size)
        txt = spec.get("brand_text", "")
        tw = d.textlength(txt, font=f)
        icon = None
        if spec.get("brand_icon"):
            icon = Image.open(os.path.join(base, spec["brand_icon"])).convert("RGBA")
            icon = icon.resize((int(size * 1.0 * icon.width / icon.height), int(size * 1.0)), Image.LANCZOS)
        total = tw + (icon.width + 18 if icon else 0)
        x = cx - total / 2
        if icon:
            img.alpha_composite(icon, (int(x), int(y + size * 0.12)))
            x += icon.width + 18
        d.text((x, y), txt, font=f, fill="#FFFFFF" if dark else "#1a1a1a")
        return x + tw

    if layout == "cards":
        items = spec.get("cards", [])
        n = max(1, len(items))
        end_x = brand_row(TW / 2 - (90 if spec.get("badge") else 0), 26)
        if spec.get("badge"):
            badge(img, (end_x + 40, 40), spec["badge"])
        if spec.get("headline"):
            headline(img, (TW / 2, 128), spec["headline"], size=80, dark_text=not dark, hl=hl, center=True, maxw=TW - 80)
        top = 268 if spec.get("headline") else 165
        ch = TH - top - 30
        cw = int(ch * spec.get("card_aspect", 9 / 16))
        gap = 26
        if cw * n + gap * (n - 1) > TW - 60:
            cw = int((TW - 60 - gap * (n - 1)) / n)
            ch = int(cw / spec.get("card_aspect", 9 / 16))
        x0 = (TW - (cw * n + gap * (n - 1))) / 2
        for i, it in enumerate(items):
            c = card(load_card(it["src"], base, it.get("t")), cw, ch, it.get("label"), it.get("views"))
            ang = (-4 + 8 * i / max(1, n - 1)) if n > 1 else 0
            c = c.rotate(ang, resample=Image.BICUBIC, expand=True)
            paste_shadow(img, c, (x0 + i * (cw + gap) - (c.width - cw) / 2, top - (c.height - ch) / 2))
        if spec.get("arrow") and n >= 2:
            gfx.arrow(img, (TW / 2 - 330, 75), (x0 + cw * 0.5, top - 14), "#111111" if not dark else "#FFFFFF", width=7, head=26)
    elif layout == "face":
        side = spec.get("subject_side", "right")
        if spec.get("subject"):
            s = subject_layer(os.path.join(base, spec["subject"]), int(TH * 1.0), side)
            x = TW - s.width + 20 if side == "right" else -20
            paste_shadow(img, s, (x, TH - s.height + 10), off=(0, 0), blur=20)
        tx = 60 if side == "right" else TW * 0.47
        maxw = TW * 0.55
        y = 60
        if spec.get("brand_text"):
            gfx.pill(img, (tx, y), spec["brand_text"], bg="#FFFFFF", fg="#000000", size=46, name=gfx.BOLD)
            y += 110
        for line in spec.get("headline", "").split("\\n"):
            y = headline(img, (tx, y), line, size=spec.get("headline_size", 140), hl=hl, maxw=maxw)
        if spec.get("badge"):
            badge(img, (tx, y + 10), spec["badge"], size=64)
        if spec.get("cards"):
            it = spec["cards"][0]
            c = card(load_card(it["src"], base, it.get("t")), 250, 330, it.get("label"), it.get("views")).rotate(6, resample=Image.BICUBIC, expand=True)
            cx = TW - c.width - 30 if side == "right" else 30
            paste_shadow(img, c, (cx, TH - c.height - 20))
    elif layout == "versus":
        items = spec["cards"][:2]
        for i, it in enumerate(items):
            src = load_card(it["src"], base, it.get("t"))
            panel = ImageOps.fit(src, (TW // 2, TH), Image.LANCZOS)
            img.alpha_composite(panel, (i * TW // 2, 0))
        d = ImageDraw.Draw(img)
        d.rectangle((TW // 2 - 5, 0, TW // 2 + 5, TH), fill="#FFFFFF")
        for i, it in enumerate(items):
            if it.get("label"):
                gfx.pill(img, (i * TW // 2 + TW // 4, 30), it["label"], bg="#FFFFFF", fg="#000000", size=46, center=True)
            if it.get("views"):
                gfx.views_badge(img, (i * TW // 2 + 30, TH - 80), it["views"], size=46)
        d.ellipse((TW / 2 - 70, TH / 2 - 70, TW / 2 + 70, TH / 2 + 70), fill="#E11D48", outline="#FFFFFF", width=8)
        f = font(gfx.HEAD, 80)
        d.text((TW / 2, TH / 2), "VS", font=f, fill="#FFFFFF", anchor="mm")
        if spec.get("headline"):
            headline(img, (TW / 2, TH - 190), spec["headline"], size=100, hl=hl, center=True, maxw=TW - 60)

    img = img.convert("RGB")
    img.save(out, quality=95)
    small = out.replace(".png", "_small.png")
    img.resize((320, 180), Image.LANCZOS).save(small)
    print(f"Thumbnail: {out}\nLegibility check (mobile size): {small}")


if __name__ == "__main__":
    main()
