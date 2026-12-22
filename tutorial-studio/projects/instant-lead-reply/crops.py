"""Frame the real page captures (assets/pages/*.png, CSS px x2) as 1920x1080 crops in assets/crops/.
A crop = (page, x0, y0, w) in CSS px; FX(name, cx, cy) maps a CSS point of that page to frame px for highlights."""
import os
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
CROPS = {
    "hbr_head":     ("hbr", 180, 470, 820),
    "zapier_tbl":   ("zapier_triggers", 100, 1640, 900),
    "zapier_price": ("zapier_pricing", 60, 470, 1100),
    "gas_quota":    ("gas_quotas", 330, 860, 900),
    "twilio":       ("twilio_us", 140, 1065, 1100),
    "ntfy_head":    ("ntfy", 90, 150, 1250),
}
def crop(name):
    page, x0, y0, w = CROPS[name]
    im = Image.open(os.path.join(HERE, "assets/pages", page + ".png")).convert("RGB")
    h = w * 9 / 16
    os.makedirs(os.path.join(HERE, "assets/crops"), exist_ok=True)
    out = os.path.join(HERE, "assets/crops", name + ".png")
    im.crop((x0 * 2, y0 * 2, int((x0 + w) * 2), int((y0 + h) * 2))).resize((1920, 1080), Image.LANCZOS).save(out)
    return "assets/crops/" + name + ".png"
def FX(name, cx, cy):
    page, x0, y0, w = CROPS[name]
    k = 1920 / w
    return round((cx - x0) * k), round((cy - y0) * k)
def FW(name, wcss):
    return round(wcss * 1920 / CROPS[name][3])
if __name__ == "__main__":
    for n in CROPS: crop(n)
    ims = [Image.open(os.path.join(HERE, "assets/crops", n + ".png")).resize((640, 360)) for n in CROPS]
    sheet = Image.new("RGB", (640 * 3, 360 * 2), "white")
    for i, im in enumerate(ims): sheet.paste(im, ((i % 3) * 640, (i // 3) * 360))
    sheet.save("/tmp/claude-0/s/616442404921/scratchpad/ilr_crops.png")
