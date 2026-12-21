"""edit.json for "Raise Your Prices. Here's What Actually Happens."

Same paper & marker look as the first-10-clients video (rec/pages/scenes.html, rendered frame by frame by render_scenes.cjs).
The backbone is real sources: the Baremetrics post, the AP/WHYY Bushwick Grind article, the 1986 Kahneman-Knetsch-Thaler
paper, Fortune 2011, NPR and Fox Business on the Costco hot dog (assets/pages, framed by crops.py, highlighted from the
captured text boxes), plus on-paper maths and one typed example email (rec/email.mp4). Every visual starts on a spoken word.
Channel rule: real sources only, the example email is labelled, every number is from the script's SOURCES.

  python3 crops.py && python3 build_edit.py          # -> edit.json + build/scenes.json
  CHROME_PATH=/opt/pw-browsers/chromium node render_scenes.cjs --jobs 3
  cd ../.. && python tools/compose.py --project projects/raise-your-prices
"""
import json
import os
import re

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
os.chdir(HERE)
secs = {s["id"]: s for s in json.load(open("voice/sections.json"))}
norm = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())

# ------------------------------------------------------------------ element shorthands (scene coordinates 1920x1080)
INK, RED, GREEN, BLUE = "#1B1A17", "#D7263D", "#1E8E3E", "#1F6FEB"
def T(text, x=160, y=200, size=130, t=0, sync=True, **k):     # serif headline; sync = word-by-word with the voice
    return dict(k="text", text=text, x=x, y=y, w=k.pop("w", 1600), size=size, t=t, sync=sync, **k)
def H(text, x, y, size=72, t=0, **k):                          # handwriting
    return dict(k="text", font="hand", text=text, x=x, y=y, w=k.pop("w", 900), size=size, t=t, sync=False, **k)
def N(text, x, y, w=420, t=0, tone="", rot=-3, size=58, **k):  # sticky note
    return dict(k="note", text=text, x=x, y=y, w=w, t=t, tone=tone, rot=rot, size=size, anim=k.pop("anim", "drop"), d=0.55, sync=False, **k)
def STAMP(text, x, y, t=0, rot=-7, tone="", size=58, **k):
    return dict(k="stamp", text=text, x=x, y=y, t=t, rot=rot, tone=tone, size=size, anim="slam", d=0.32, **k)
def TAG(text, x=160, y=120, t=0, **k):
    return dict(k="tag", text=text, x=x, y=y, t=t, anim="fade", d=0.4, **k)
def ENV(n, label, day, x, y, t=0, rot=0, w=270, h=330, **k):
    return dict(k="env", n=str(n), text=label, day=day, x=x, y=y, w=w, h=h, t=t, rot=rot, anim=k.pop("anim", "drop"), d=0.6, **k)
def CHECK(x, y, t=0, s=120, **k):
    return dict(k="check", x=x, y=y, s=s, t=t, d=0.35, **k)
def CROSS(x, y, t=0, s=120, **k):
    return dict(k="cross", x=x, y=y, s=s, t=t, d=0.35, **k)
def CNT(frm, to, x, y, t=0, size=260, d=1.0, **k):
    return dict(k="count", **{"from": frm}, to=to, x=x, y=y, size=size, t=t, d=d, anim="fade", **k)
def ARROW(x, y, to, t=0, **k):
    return dict(k="arrow", x=x, y=y, to=to, t=t, d=0.4, **k)
def CIRC(x, y, w, h, t=0, **k):
    return dict(k="circle", x=x, y=y, w=w, h=h, t=t, d=0.45, **k)
def MARK(x, y, w, h=26, t=0, color="rgba(255,216,74,.62)", **k):  # highlighter stroke over a screen (multiply)
    return dict(k="rule", x=x, y=y, w=w, h=h, t=t, d=0.45, anim="grow", color=color, blend="multiply", **k)
def IMG(src, x, y, w, t=0, rot=0, **k):
    return dict(k="img", src=src, x=x, y=y, w=w, t=t, rot=rot, anim=k.pop("anim", "drop"), d=0.6, **k)
def LINE(x, y, w, t=0, **k):
    return dict(k="line", x=x, y=y, w=w, t=t, d=k.pop("d", 0.8), **k)
def DOT(x, y, t=0, r=16, **k):
    return dict(k="dot", x=x, y=y, r=r, t=t, anim="pop", d=0.35, **k)

SFX_OF = {"stamp": ("impact", -10), "check": ("tick", -11), "cross": ("hit", -14), "note": ("swish", -17),
          "env": ("swish", -19), "count": ("counter", -16), "circle": ("swish", -18), "img": ("swish", -16)}

# ------------------------------------------------------------------ visual shorthands
def SC(cue, els, **spec):                 # a paper scene
    return (cue, {"_scene": els, "_spec": spec, "type": "clip", "fit": "cover", "captions": False, "tr": spec.pop("tr", "cut")})
def REC(cue, src, ov=None, **v):          # a real screen recording (+ transparent paper overlay)
    d = {"type": "clip", "src": "rec/" + src + ".mp4", "fit": "cover", "captions": False, "tr": v.pop("tr", "cut")}
    d.update(v)
    if ov:
        d["_overlay"] = ov
    return (cue, d)
def PIC(cue, src, ov=None, **v):          # a real page capture / screenshot
    d = {"type": "image", "src": src, "fit": "cover", "kenburns": v.pop("kenburns", False), "captions": False, "tr": v.pop("tr", "cut")}
    d.update(v)
    if ov:
        d["_overlay"] = ov
    return (cue, d)

# ------------------------------------------------------------------ real page crops (crops.py) + highlights from capture JSON
from crops import CROPS, crop, FX, FW
for _n in CROPS:
    crop(_n)
FINDS = {p: json.load(open(f"assets/pages/{p}.json"))["finds"] for p in {c[0] for c in CROPS.values()}}


def HL(name, quote, t=0, line=None, **k):
    """highlighter over every rendered line of a quote found on the captured page (or one line)"""
    page, x0, y0, w = CROPS[name]
    boxes = FINDS[page][quote]
    kk = 1920 / w
    out = []
    for i, (bx, by, bw, bh) in enumerate(boxes):
        if line is not None and i != line:
            continue
        x, y = FX(name, bx, by)
        out.append(MARK(x - 6, round(y + bh * kk * 0.18), FW(name, bw) + 12, round(bh * kk * 0.86), t=t if not i else (t if isinstance(t, str) else t + 0.35 * i), **k))
    return out


def CROP(cue, name, ov=None, **v):
    return PIC(cue, crop(name), ov, **v)


def SRC(text, t=0.2):
    return TAG(text, 40, 1000, t=t, color=INK, size=22, chip=True)


CR = lambda n: "../../assets/crops/" + n + ".png"
PG = lambda n: "../../assets/pages/" + n + ".png"
BM, BM2, AP, FO, FOX = "baremetrics", "baremetrics2", "ap", "fortune", "fox"
Q_8Y = "we had not raised prices in about 8 years"
Q_250 = "we increased our prices by 250%"
Q_86 = "Practically overnight, our MRR increased by over 86%."
Q_CALLS = "Over a span of three months, I had about 100 calls with customers."
Q_HOW = "\u201cit\u2019s not what you did, it\u2019s how you did it.\u201d"
Q_5MIN = "(it took about 5 minutes to read)"
Q_NOPRICE = "We didn\u2019t include the updated pricing in our initial email"
Q_HALF = "Williams-Davis says she has lost nearly half of her regular customers."
Q_3 = "instead of paying the $3 she charges"
Q_MAKER = "he bought himself a coffeemaker"
Q_60 = "would go up by 60%"
Q_PLEDGE = "the pair pledged never to raise the price of the hot dog and soda combo"


def BAR(x, y, w, h, t, color, **k):
    return dict(k="rule", x=x, y=y, w=w, h=h, t=t, d=0.5, anim="grow", color=color, **k)


GREY, KEEP, LOSS = "#C9BFAa", "#7FD08A", "#FF9AAE"
U = 11  # px per pound in the price bars

S = {
 "hook": [
  SC(0, [T("Everyone raised|their prices *on you.*", y=110, size=150),
         N("Suppliers \u2191", 170, 600, w=470, t="w:suppliers", tone="white", rot=-4, size=86),
         N("Rent \u2191", 720, 640, w=400, t="w:rent", tone="pink", rot=3, size=86),
         N("Fuel \u2191", 1200, 600, w=400, t="w:fuel", tone="blue", rot=-2, size=86)], push=0.05),
  SC("except", [T("Except *you.*", x=960, y=300, size=240, align="center", w=1700, wanim="pop"),
                STAMP("Your price: same", 980, 760, t=0.6, rot=-6, size=64)], push=0.07),
  SC("because", [T("There's a voice|in your head...", y=200, size=150, light=True),
                 H("\u201cthey'll leave.\u201d", 760, 620, size=180, t="w:leave", color="#FFD84A", anim="fade", w=1000)], bg="dark", tr="fadeblack"),
  SC("here's", [T("Here's what that voice|*never* tells you.", y=330, size=140)], push=0.05),
  SC("put", [TAG("The maths", y=130, color=BLUE),
             T("Prices *up 10%*", 170, 220, size=180, t=0.1, sync=False),
             T("lose *1 in 11* customers...", 170, 480, size=120, t="w:lose", sync=False, stag=0.05, mk="pink"),
             STAMP("Same money", 880, 740, t="w:same", rot=-7, size=96, tone="green")]),
  SC("so i looked", [T("Three real businesses.", y=90, size=110),
                     IMG(CR("bm_title"), 110, 330, 540, t=0.2, rot=-4), IMG(CR("ap_photo"), 690, 360, 540, t=0.45, rot=2),
                     IMG(CR("npr_sign"), 1270, 310, 470, t=0.7, rot=4)], push=0.04),
  SC("one put", [IMG(CR("bm_title"), 260, 120, 1400, t=0, rot=-2, anim="fade"),
                 STAMP("+250% · grew overnight", 520, 860, t="w:grew", rot=-5, size=64, tone="green")], push=0.05),
  SC("one lost", [IMG(CR("ap_photo"), 360, 90, 1200, t=0, rot=1.5, anim="fade"),
                  STAMP("lost nearly half its regulars", 470, 900, t="w:half", rot=3, size=60)], push=0.05),
  SC("and one refuses", [IMG(CR("npr_sign"), 470, 60, 980, t=0, rot=-1, anim="fade"),
                         STAMP("never raises it", 700, 880, t="w:single", rot=-3, size=64, tone="ink")], push=0.05),
  SC("the difference", [T("The difference?", y=200, size=160), T("Mostly *one sentence.*", y=430, size=170, t="w:mostly"),
                        H("I'll show you which one.", 620, 800, size=96, t="w:show", anim="up", w=1100)]),
 ],
 "maths": [
  SC(0, [TAG("The maths nobody does", y=150, color=BLUE), T("Fear is *bad*|at maths.", y=250, size=200)], tr="zoomin"),
  SC("say", [CNT(0, 100, 170, 150, t="w:customers", size=200, suffix=" customers", d=0.8),
             T("\u00d7 \u00a3100 each", 170, 400, size=140, t="w:paying", sync=False),
             LINE(170, 610, 1200, t="w:that's"),
             CNT(0, 10000, 170, 660, t="w:that's", size=230, prefix="= \u00a3", d=1.0)], lined=True),
  SC("put the price", [TAG("Price +10%", y=110, color=RED),
                       T("\u00a3110 each", 170, 190, size=140, t=0.1, sync=False),
                       CNT(100, 91, 170, 380, t="w:only", size=200, suffix=" customers", d=1.2),
                       LINE(170, 610, 1200, t="w:make"),
                       CNT(0, 10010, 170, 660, t="w:make", size=230, prefix="= \u00a3", d=1.0),
                       STAMP("Same money", 1230, 700, t="w:same", rot=-6, size=72, tone="green")], lined=True),
  SC("that's the one", [T("*1 in 11*|can walk away.", y=280, size=200, wanim="pop")], push=0.08),
  SC("but that's", [T("That's just *revenue.*", y=220, size=140),
                    T("*Profit* is where it|gets interesting.", y=480, size=140, t="w:profit", mk="green")]),
  SC("say each", [TAG("Per job", y=110),
                  T("\u00a3100", 170, 250, size=100, t=0.1, sync=False),
                  BAR(440, 270, 60 * U, 80, "w:costs", GREY), H("cost \u00a360", 520, 370, size=64, t="w:costs", anim="up"),
                  BAR(440 + 60 * U, 270, 40 * U, 80, "w:keep", KEEP), H("keep \u00a340", 440 + 60 * U + 70, 370, size=64, t="w:keep", anim="up"),
                  T("\u00a3110", 170, 560, size=100, t="w:hundred#2", sync=False),
                  BAR(440, 580, 60 * U, 80, "w:hundred#2", GREY),
                  BAR(440 + 60 * U, 580, 50 * U, 80, "w:keep#2", KEEP), H("keep \u00a350", 440 + 60 * U + 110, 680, size=64, t="w:keep#2", anim="up")], lined=True),
  SC("now you could", [T("Lose *1 in 5*...", y=130, size=150), T("...same *profit.*", y=340, size=150, t="w:still", mk="green"),
                       N("fewer jobs", 170, 640, w=440, t="w:jobs", rot=-4, size=76), N("fewer hours", 730, 670, w=440, t="w:hours", tone="blue", rot=2, size=76),
                       N("fewer headaches", 1290, 640, w=470, t="w:headaches", tone="green", rot=-2, size=72)]),
  SC("now flip", [T("Now *flip* it.", y=120, size=150),
                  TAG("10% discount", 170, 360, t="w:discount", color=RED),
                  T("\u00a390", 170, 440, size=100, t="w:discount", sync=False),
                  BAR(440, 460, 60 * U, 80, "w:discount", GREY),
                  BAR(440 + 60 * U, 460, 30 * U, 80, "w:keep", LOSS), H("keep \u00a330", 440 + 60 * U + 40, 560, size=64, t="w:keep", anim="up")], lined=True),
  SC("to stand", [T("To stand still:", y=130, size=120),
                  CNT(0, 33, 170, 300, t="w:third", size=300, prefix="+", suffix="%", d=0.9),
                  T("more customers", 170, 620, size=110, t="w:third", sync=False),
                  STAMP("A third!", 1250, 230, t="w:third#2", rot=-8, size=90),
                  H("just to stay where you were", 170, 800, size=90, t="w:just", anim="up", w=1500)]),
  SC("and this isn't", [T("And this isn't only|*small business* maths.", y=300, size=140)]),
  SC("mckinsey", [TAG("McKinsey · big companies", y=130, color=BLUE),
                  T("Price up 1%", 170, 300, size=150, t=0.1, sync=False),
                  H("(same sales)", 180, 500, size=80, t="w:same", anim="up"),
                  ARROW(900, 390, [160, 0], t="w:lifted"),
                  T("≈ 8% *more* operating profit", 1100, 300, size=96, t="w:lifted", sync=False, w=780, mk="green"),
                  SRC("McKinsey Quarterly · “The power of pricing” (2003)")]),
  SC("nothing", [T("Nothing else you can change|comes *close.*", y=200, size=130),
                 T("So why don't more of us|*do it?*", y=580, size=130, t="w:so")]),
 ],
 "fear": [
  SC(0, [T("Customers *judge* prices.", y=160, size=140), T("Not just with their ~wallet.~", y=380, size=110, t="w:not"),
         T("*Morally.*", y=620, size=210, t="w:morally", wanim="pop", mk="pink")], tr="zoomin"),
  SC("in", [TAG("American Economic Review \u00b7 1986", y=120),
            IMG(PG("kahneman_title"), 200, 260, 1520, t=0.15, rot=-1),
            H("They rang people up and asked a simple question.", 220, 760, size=80, t="w:rang", anim="up", w=1500)]),
  SC("a hardware", [IMG(PG("kahneman_q1"), 70, 60, 1130, t=0, rot=-1.5, anim="fade"),
                    N("$15 \u2192 $20", 1250, 170, w=520, t="w:raises", tone="white", rot=3, size=100),
                    T("Is that fair?", 1240, 470, size=110, t="w:fair", sync=False, w=650),
                    STAMP("82% said unfair", 1230, 760, t="w:unfair", rot=-8, size=54)]),
  SC("that's the fear", [T("That fear is *real.*", x=960, y=380, size=180, align="center", w=1700)], push=0.06),
  SC("but the same", [T("The same study:", y=110, size=110),
                      T("snowstorm \u2192 $5 more", 170, 320, size=76, t=0.1, sync=False, w=760), CROSS(170, 460, t=0.4, s=140), T("unfair", 350, 480, size=90, t=0.4, sync=False, w=500),
                      T("costs went up \u2192 passed on", 1000, 320, size=80, t="w:costs", sync=False, w=880), CHECK(1000, 460, t="w:fair", s=140), T("fair", 1180, 480, size=90, t="w:fair", sync=False, w=400),
                      dict(k="rule", x=940, y=290, w=4, h=420, t=0.2, d=0.4, anim="fade", color="#B9B09E")]),
  SC("same price", [T("Same price rise.", y=140, size=130), T("Different *reason.*", y=360, size=140, t="w:different"),
                    T("Completely different *reaction.*", y=600, size=120, t="w:completely")]),
  SC("so the question", [T("~Can+I+raise+my+prices?~", y=230, size=120, stt="w:it's", dim=True),
                         T("Can I *explain why?*", y=520, size=180, t="w:explain")]),
 ],
 "baremetrics": [
  CROP(0, "bm_title", ov=[SRC("Baremetrics blog \u00b7 Brian Sierakowski \u00b7 Dec 2022"),
                          STAMP("What they got wrong", 1040, 930, t="w:wrong", rot=-4, size=50)]),
  CROP("baremetrics", "bm_8y", ov=[*HL("bm_8y", Q_8Y, t="w:eight"), N("8 years. Not once.", 1280, 800, w=560, t="w:once", rot=-3, size=70)]),
  CROP("put it up", "bm_250", ov=[*HL("bm_250", Q_250, t=0.4), STAMP("+250%", 1350, 660, t=0.8, rot=-8, size=110, tone="green")]),
  CROP("and their", "bm_86", ov=[*HL("bm_86", Q_86, t="w:practically"), SRC("Baremetrics blog \u00b7 \u201cThe good: revenue gained\u201d")]),
  SC("that's monthly", [T("MRR = monthly revenue", y=200, size=120), T("*almost doubled.*|In one move.", y=420, size=170, t="w:almost", mk="green")]),
  CROP("the announcement", "bm_how", ov=[*HL("bm_how", Q_5MIN, t="w:minutes"), N("5 minutes to read", 1230, 760, w=520, t="w:minutes", tone="pink", rot=3, size=66)]),
  CROP("it didn't", "bm_noprice", ov=[*HL("bm_noprice", Q_NOPRICE, t=0.3)]),
  SC("so when", [N("New invoice", 170, 170, w=430, t=0, tone="white", rot=-5, size=80),
                 T("Not angry about the *price.*", 170, 470, size=110, t="w:angry", sync=False, stag=0.05),
                 T("Angry nobody *told them.*", 170, 680, size=130, t="w:believed", sync=False, stag=0.05, mk="pink")]),
  CROP("he ended", "bm_calls", ov=[*HL("bm_calls", Q_CALLS, t="w:calls"), N("~100 calls \u00b7 3 months", 1230, 760, w=560, t="w:months", rot=-3, size=62)]),
  CROP("and his lesson", "bm_how", ov=[*HL("bm_how", Q_HOW, t="w:what")]),
  SC("the reason", [T("The price was never|the problem.", y=200, size=140),
                    T("The *surprise* was.", y=560, size=180, t="w:surprise", mk="pink")], push=0.06),
  SC("a short", [TAG("What would have saved most of those calls", y=140),
                 CHECK(170, 270, t="w:short", s=110), T("short", 330, 275, size=110, t="w:short", sync=False),
                 CHECK(170, 440, t="w:clear", s=110), T("clear", 330, 445, size=110, t="w:clear", sync=False),
                 CHECK(170, 610, t="w:number", s=110), T("with the *new number* in it", 330, 615, size=110, t="w:number", sync=False)]),
 ],
 "bushwick": [
  SC(0, [T("But it doesn't always|*end like that.*", y=330, size=160)], tr="fadewhite"),
  CROP("in", "ap_head", ov=[SRC("Associated Press \u00b7 Sept 2022 (via WHYY)"),
                            MARK(*FX("ap_head", 145, 180), FW("ap_head", 629), 46, t=0.4)]),
  CROP("who runs", "ap_photo", ov=[N("Bushwick Grind|Brooklyn, New York", 1290, 760, w=560, t="w:runs", tone="white", rot=-3, size=60)]),
  SC("milk", [N("milk \u2191", 170, 220, w=400, t="w:milk", rot=-4, size=86), N("coffee \u2191", 720, 260, w=420, t="w:coffee", tone="blue", rot=2, size=86),
              N("cups \u2191", 1290, 220, w=400, t="w:cups", tone="pink", rot=-2, size=86),
              T("So she *raised* her prices.", y=700, size=120, t="w:so", sync=False, stag=0.05)]),
  CROP("and she lost", "ap_half", ov=[*HL("ap_half", Q_HALF, t="w:lost"), STAMP("\u2248 half her regulars", 980, 820, t="w:regular", rot=-5, size=54)]),
  SC("listen", [TAG("How she described her spot", y=130),
                N("McDonald's|coffee: $1", 150, 380, w=500, t="w:mcdonald's", tone="white", rot=-3, size=72),
                N("corner shop|coffee: $1", 1270, 380, w=500, t="w:corner", tone="white", rot=3, size=72),
                N("Bushwick Grind|coffee: $3", 710, 340, w=500, t="w:hers", tone="pink", rot=0, size=80),
                SRC("Associated Press \u00b7 Sept 2022")]),
  CROP("one of her", "ap_maker", ov=[*HL("ap_maker", Q_MAKER, t="w:bought")]),
  SC("i want", [T("She did *nothing wrong.*", y=200, size=150),
                T("Her costs went up.|She passed them on.", y=500, size=120, t="w:her")]),
  SC("but her story", [T("The real risk:", y=120, size=110),
                       T("they can't see the *difference*|between you and the cheaper option...", y=300, size=96, t="w:when", mk="blue"),
                       T("...a price rise hands them|*the excuse.*", y=640, size=120, t="w:price", mk="pink")]),
  SC("therefore", [TAG("Ask one honest question", y=150, color=BLUE),
                   N("What do people get from me|that they can't get from|the dollar coffee?", 260, 300, w=1400, t="w:what", tone="white", rot=-1.5, size=96, anim="up")]),
  SC("if the answer", [CHECK(170, 230, t=0.1, s=130), T("Clear? *Say it out loud.*", 360, 245, size=110, t=0.1, sync=False),
                       CROSS(170, 560, t="w:isn't", s=130), T("Not clear? *Fix that first.*", 360, 575, size=110, t="w:isn't", sync=False, mk="pink")]),
 ],
 "netflix": [
  SC(0, [T("This happens|at *every size.*", y=300, size=180)], tr="zoomin"),
  CROP("in", "fortune_head", ov=[SRC("Fortune \u00b7 30 Sept 2011")]),
  CROP("raised", "fortune_60", ov=[*HL("fortune_60", Q_60, t=1.2), STAMP("All in one go", 1180, 950, t="w:all", rot=-4, size=66)]),
  SC("customers were", [T("Customers were *furious.*", y=130, size=130),
                        CNT(0, 800000, 170, 360, t="w:lost", size=230, d=1.2),
                        T("subscribers gone in one quarter", 170, 650, size=90, t="w:single", sync=False),
                        SRC("Netflix, Q3 2011 \u00b7 via Wikipedia")]),
  SC("the boss", [N("\u201cI messed up.\u201d", 170, 170, w=560, t="w:apologized", tone="white", rot=-4, size=88),
                  N("Netflix|streaming", 640, 470, w=460, t="w:split", tone="blue", rot=-3, size=80),
                  N("Qwikster|DVDs", 1200, 470, w=460, t="w:two", tone="pink", rot=3, size=80),
                  STAMP("Confusing", 820, 830, t="w:angrier", rot=-6, size=70)]),
  SC("they dropped", [T("They dropped the split.", y=200, size=130),
                      T("But they *kept the price.*", y=460, size=160, t="w:kept", mk="green")]),
  SC("and within", [T("Within a year:", y=200, size=120),
                    T("*more* US subscribers|than before the rise.", y=400, size=140, t="w:more", mk="green"),
                    SRC("AP \u00b7 \u201cA look at Netflix since much-hated price hike\u201d (Nov 2012)")]),
  SC("so what's", [T("The lesson?", y=170, size=140), T("~Never+raise+prices.~", y=420, size=140, t="w:not", stt="w:it's", dim=True)]),
  SC("a big jump", [T("Big jump & a confusing change", y=160, size=110), T("= *loud* backlash.", y=350, size=130, t="w:loud", mk="pink"),
                    T("Worth it? Loud... and *short.*", y=640, size=130, t="w:if", mk="green")]),
 ],
 "costco": [
  CROP(0, "npr_head", ov=[SRC("NPR \u00b7 June 2024")]),
  SC("costco's", [IMG(CR("npr_sign"), 510, 60, 900, t=0, rot=0, anim="fade"),
                  STAMP("$1.50 since the mid-80s", 560, 880, t="w:since", rot=-4, size=70)]),
  CROP("years ago", "fox_pledge", ov=[*HL("fox_pledge", Q_PLEDGE, t=0.4), SRC("Fox Business \u00b7 Feb 2024"),
                                      N("\u201cWe're losing money|on this hot dog.\u201d", 1230, 640, w=600, t="w:losing", tone="pink", rot=3, size=58)]),
  SC("answer is now", [T("\u201cIf you raise the|effing hot dog,|I will kill you.\u201d", y=150, size=130, t="w:if", light=True),
                          T("\u201cFigure it out.\u201d", y=650, size=120, t="w:figure", light=True),
                          H("\u2014 Jim Sinegal, Costco co-founder", 900, 860, size=64, t="w:figure", anim="up", color="#F3EEE3", w=1000)], bg="dark", tr="fadeblack"),
  SC("why would", [T("Why protect a price|you *lose money* on?", y=320, size=140)]),
  SC("because that", [T("Not a ~product.~", y=250, size=170, stt="w:promise", dim=True),
                      T("A *promise.*", y=520, size=210, t="w:promise", wanim="pop")]),
  SC("every member", [N("\u201cThese people aren't|trying to rip me off.\u201d", 260, 230, w=1300, t="w:these", tone="white", rot=-2, size=96, anim="up"),
                      H("...then they do the rest of their shopping.", 280, 800, size=84, t="w:then", anim="up", w=1400)]),
  SC("the reason", [T("You've got a *hot dog* too.", y=120, size=130, t="w:probably"),
                    N("the callout fee|you never charge", 160, 430, w=520, t="w:call", rot=-4, size=66),
                    N("the free quote", 760, 470, w=460, t="w:free", tone="blue", rot=2, size=72),
                    N("the price your oldest|customers brag about", 1270, 430, w=540, t="w:oldest", tone="green", rot=-2, size=62)]),
  SC("find it", [T("Find it. *Protect it.*", y=250, size=160), T("Then raise|everything else.", y=560, size=150, t="w:then", mk="green")], push=0.06),
 ],
 "how": [
  SC(0, [T("Who actually leaves?", y=150, size=150),
         N("the people who chose you|because you were the cheapest", 300, 450, w=1300, t="w:mostly", tone="pink", rot=-2, size=86, anim="up")], tr="zoomin"),
  SC("and here's", [T("Someone will always|be *cheaper.*", y=200, size=160, t="w:someone"),
                    H("they were leaving the day that someone turned up", 170, 760, size=76, t="w:those", anim="up", w=1600)]),
  SC("who stays", [T("Who stays?", y=110, size=140), T("The people who came|*for you.*", y=300, size=130, t="w:people", mk="green"),
                   N("reliability", 170, 700, w=420, t="w:reliability", rot=-4, size=72), N("your work", 720, 720, w=380, t="w:work", tone="blue", rot=2, size=76),
                   N("you answer the phone", 1230, 700, w=560, t="w:phone", tone="green", rot=-2, size=66)]),
  SC("so here's", [TAG("What I'd actually do", y=130, color=BLUE),
                   CHECK(170, 250, t="w:pick", s=120), T("A real number: *10%,* not a nervous 2", 340, 262, size=92, t="w:pick", sync=False, w=1500),
                   CHECK(170, 460, t="w:start", s=120), T("New customers & new quotes *first*", 340, 472, size=92, t="w:start", sync=False, w=1500)]),
  SC("give", [TAG("What I'd actually do", y=110, color=BLUE),
              CHECK(170, 190, t=0, s=100), T("A real number: *10%,* not a nervous 2", 320, 200, size=80, t=0, sync=False, w=1550),
              CHECK(170, 380, t=0, s=100), T("New customers & new quotes *first*", 320, 390, size=80, t=0, sync=False, w=1550),
              CHECK(170, 570, t=0.1, s=100), T("30 days' notice or more *(longer for annual)*", 320, 580, size=80, t=0.1, sync=False, w=1550),
              CHECK(170, 760, t="w:keep", s=100), T("Short: *reason \u00b7 new price \u00b7 date \u00b7 what stays*", 320, 770, size=76, t="w:keep", sync=False, w=1580)], tr="cut", push=0.02),
  REC("something", "email", **{"in": 3.0}, ov=[TAG("Example email", 40, 1000, t=0.2, color=INK, size=22, chip=True)]),
  SC("that's it", [T("That's it.", y=200, size=160), T("~No+three+paragraphs+of+apology.~", y=470, size=100, t="w:no", stt="w:apology", dim=True)]),
  SC("and for your", [T("Your *best* customers?", y=200, size=140), T("Don't email.|*Pick up the phone.*", y=440, size=150, t="w:pick", mk="green")]),
 ],
 "recap": [
  SC(0, [TAG("What actually happens", y=110),
         CHECK(170, 210, t="w:maths", s=100), T("The maths gives you *more room* than fear.", 320, 220, size=78, t="w:maths", sync=False, w=1550),
         CHECK(170, 370, t="w:forgive", s=100), T("Customers forgive a *price rise.*", 320, 380, size=78, t="w:forgive", sync=False, w=1550),
         CROSS(170, 530, t="w:surprise", s=100), T("Not a *surprise.*", 320, 540, size=78, t="w:surprise", sync=False, w=1550, mk="pink"),
         CROSS(170, 690, t="w:looks", s=100), T("Not a copy of the *cheaper one next door.*", 320, 700, size=78, t="w:looks", sync=False, w=1550, mk="pink")], tr="zoomin"),
  SC("so the next", [T("Next time that voice says|*they'll leave...*", y=230, size=130),
                     T("do the *maths* first.", y=600, size=160, t="w:do", mk="green")]),
  SC("raise the price", [N("Raise the price.", 130, 330, w=540, t=0, rot=-4, size=110), N("Keep the hot dog.", 690, 370, w=540, t="w:keep", tone="pink", rot=2, size=110),
               N("Tell them why.", 1250, 330, w=540, t="w:tell", tone="green", rot=-2, size=110)], push=0.05, tr="fadewhite"),
 ],
}

# ------------------------------------------------------------------ timing
def wt(sid, cue):
    """section-relative time of the n-th occurrence of a word or a phrase ("so i looked#2")"""
    phrase, _, n = cue.partition("#")
    toks = [norm(x) for x in phrase.split()]
    n, k = int(n or 1), 0
    ws = secs[sid]["words"]
    for i in range(len(ws) - len(toks) + 1):
        if all(norm(ws[i + j]["w"]) == t for j, t in enumerate(toks)):
            k += 1
            if k == n:
                return ws[i]["s"]
    raise SystemExit(f"[{sid}] cue '{cue}' not found")


def at(sid, cue):
    return float(cue) if isinstance(cue, (int, float)) else max(0.0, wt(sid, cue) - 0.15)


def rel(sid, s0, v):
    if isinstance(v, str) and v.startswith("w:"):
        return round(max(0.0, wt(sid, v[2:]) - s0 - 0.06), 3)
    return v


def sync_words(sid, s0, e):
    """time each displayed word to the spoken word it matches (in order), from the element's start"""
    toks = [norm(re.sub(r"[*~_]", "", x).split("+")[0]) for line in e["text"].split("|") for x in line.split(" ") if x]
    ws = [w for w in secs[sid]["words"] if w["s"] >= s0 + e["t"] - 0.35]
    out, j, last = [], 0, e["t"]
    for tk in toks:
        hit = next((k for k in range(j, min(j + 10, len(ws))) if norm(ws[k]["w"]) == tk or (tk and norm(ws[k]["w"]).startswith(tk))), None)
        if hit is not None:
            last = max(last, ws[hit]["s"] - s0 - 0.05)
            j = hit + 1
        else:
            last = last + 0.12
        out.append(round(last, 3))
    return out


scenes, tl = [], []
for sid, vis in S.items():
    starts = [at(sid, c) for c, _ in vis]
    assert starts == sorted(starts), (sid, starts)
    ws = secs[sid]["words"]
    sec_dur = secs[sid]["dur"] + 0.35
    out = []
    for k, ((c, v), s0) in enumerate(zip(vis, starts)):
        d = (starts[k + 1] if k + 1 < len(vis) else sec_dur) - s0
        assert d >= 1.2, (sid, k, d)
        if k + 1 < len(vis):
            v["dur"] = round(d, 3)
        i = min(range(len(ws)), key=lambda j: abs(ws[j]["s"] - 0.15 - s0)) if c else 0
        print(f"  {sid:8} {s0:6.2f} {d:5.1f} {str(c):10} {v.get('src', 'scene'):32} | " + " ".join(w["w"] for w in ws[i:i + 6]))
        sid_k = f"{sid}_{k:02d}"

        def resolve(els):
            cues = []
            for e in els:
                if "text" in e:   # spaces inside *marker* / ~strike~ spans join the words of one span
                    e["text"] = re.sub(r"([*~])([^*~|]+?)\1", lambda m: m.group(1) + m.group(2).replace(" ", "+") + m.group(1), e["text"])
                for key in ("t", "out", "mt", "stt"):
                    if key in e and e[key] is not None:
                        e[key] = rel(sid, s0, e[key])
                if e.get("sync"):
                    e["ws"] = sync_words(sid, s0, e)
                e.pop("sync", None)
                if e["k"] in SFX_OF and e.get("t", 0) < d:
                    nm, db = SFX_OF[e["k"]]
                    cues.append([round(max(0.0, e.get("t", 0) + (0.12 if e["k"] == "stamp" else 0)), 3), nm, db])
            return cues

        if "_scene" in v:
            els, spec = v.pop("_scene"), v.pop("_spec")
            cues = resolve(els)
            spec.update(dur=round(d + 0.6, 3), els=els)
            scenes.append({"id": sid_k, "spec": spec})
            v["src"] = f"assets/scenes/{sid_k}.mp4"
            v["sfx_cues"] = cues
        if "_overlay" in v:
            els = v.pop("_overlay")
            cues = resolve(els)
            scenes.append({"id": sid_k + "_ov", "spec": {"dur": round(d + 0.6, 3), "transparent": True, "push": 0, "els": els}})
            v.setdefault("callouts", []).append({"anim": f"assets/scenes/{sid_k}_ov.mov", "t": 0, "dur": round(d + 0.6, 3), "pos": [0, 0], "w": 1920, "sfx": ""})
            v["sfx_cues"] = cues
        for z in v.get("zooms", []):
            z["t"] = rel(sid, s0, z["t"])
        out.append(v)
    tl.append({"section": sid, "pad": 0.35, "visuals": out})

os.makedirs("build", exist_ok=True)
json.dump(scenes, open("build/scenes.json", "w"), indent=1, ensure_ascii=False)

cfg = json.load(open("edit.json")) if os.path.exists("edit.json") else {}
cfg.update({
    "title": "Raise Your Prices. Here's What Actually Happens.",
    "captions": {"enabled": False},
    "music": {"mood": "calm", "intensity": 0.35, "volume_db": -25,
              "sections": {"hook": {"mood": "mystery", "intensity": 0.4}, "maths": {"mood": "playful", "intensity": 0.35},
                           "fear": {"mood": "tension", "intensity": 0.35}, "baremetrics": {"mood": "hopeful", "intensity": 0.36},
                           "bushwick": {"mood": "calm", "intensity": 0.32}, "netflix": {"mood": "tension", "intensity": 0.38},
                           "costco": {"mood": "playful", "intensity": 0.34}, "how": {"mood": "action", "intensity": 0.34},
                           "recap": {"mood": "triumph", "intensity": 0.4}},
              # music drops out on "Except you." and before the closing lines
              "drops": [{"section": "hook", "at": "w:except", "lead": 0.3, "dur": 1.6},
                        {"section": "recap", "at": "w:do", "lead": 0.4, "dur": 3.5}]},
    "sfx": True, "brand": {"accent": "#FFD84A", "accent2": "#1F6FEB", "channel": ""},
    "grade": {"grain": 0, "vignette": False}, "timeline": tl})
cfg["voice"] = {"provider": "recorded", "file": "voice/raise-your-prices_voiceover_clean.mp3"}
json.dump(cfg, open("edit.json", "w"), indent=1, ensure_ascii=False)
print(sum(len(v) for v in S.values()), "visuals,", len(scenes), "scenes")
