"""Frame the real page captures (assets/pages/*.png, CSS px x2) as 1920x1080 crops in assets/crops/.
A crop = (page, x0, y0, w) in CSS px; FX(name, cx, cy) maps a CSS point of that page to frame px for highlights."""
import os
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
CROPS = {
    "bm_title":  ("baremetrics", 220, 90, 960),
    "bm_250":    ("baremetrics", 380, 1040, 760),
    "bm_8y":     ("baremetrics", 380, 2840, 760),
    "bm_86":     ("baremetrics2", 380, 2150, 760),
    "bm_calls":  ("baremetrics2", 380, 330, 760),
    "bm_how":    ("baremetrics2", 380, 5380, 760),
    "bm_noprice": ("baremetrics2", 380, 6880, 760),
    "ap_head":   ("ap", 110, 60, 960),
    "ap_photo":  ("ap", 144, 398, 730),
    "ap_half":   ("ap", 110, 1110, 800),
    "ap_maker":  ("ap", 110, 1760, 800),
    "fortune_head": ("fortune", 0, 470, 960),
    "fortune_60": ("fortune", 160, 1450, 800),
    "fox_head":  ("fox", 240, 290, 960),
    "fox_pledge": ("fox", 140, 1500, 800),
    "npr_head":  ("npr", 180, 210, 800),
}
def crop(name):
    page, x0, y0, w = CROPS[name]
    im = Image.open(os.path.join(HERE, "assets/pages", page + ".png"))
    h = w * 9 / 16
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
    ims = [Image.open(os.path.join(HERE, "assets/crops", n + ".png")).resize((480, 270)) for n in CROPS]
    sheet = Image.new("RGB", (480 * 4, 270 * ((len(ims) + 3) // 4)), "white")
    for i, im in enumerate(ims): sheet.paste(im, ((i % 4) * 480, (i // 4) * 270))
    sheet.save("/tmp/claude-0/s/616442404921/scratchpad/crops.png")
