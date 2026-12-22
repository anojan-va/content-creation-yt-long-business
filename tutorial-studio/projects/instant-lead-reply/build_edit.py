"""edit.json for the instant lead reply video ("Your Business Can Send Quotes While You Sleep").

Same paper & marker look as raise-your-prices (rec/pages/scenes.html, rendered by render_scenes.cjs).
Real assets: the creator's screen recordings rec/clip01..09.mp4 (black placeholders from make_placeholders.sh until
filmed, see capture_list.md) and real page captures (assets/pages, framed by crops.py): HBR 2011, Zapier help + pricing,
Google Apps Script quotas, ntfy.sh, Twilio US SMS pricing. [PRICE] and [TIME] slots wait for the creator's numbers.

  python3 make_sections.py && python3 crops.py && python3 build_edit.py     # -> voice/sections.json, edit.json, build/scenes.json
  CHROME_PATH=/opt/pw-browsers/chromium node render_scenes.cjs --jobs 3
  cd ../.. && python tools/compose.py --project projects/instant-lead-reply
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

# ------------------------------------------------------------------ real page crops (crops.py)
from crops import CROPS, crop, FX, FW
for _n in CROPS:
    crop(_n)


def CROP(cue, name, ov=None, **v):
    return PIC(cue, crop(name), ov, **v)


def SRC(text, t=0.2):
    return TAG(text, 40, 1000, t=t, color=INK, size=22, chip=True)


def BAR(x, y, w, h, t, color, **k):
    return dict(k="rule", x=x, y=y, w=w, h=h, t=t, d=0.5, anim="grow", color=color, **k)


def CLIP(cue, n, label=None, **v):
    """the creator's screen recording rec/clipNN.mp4 (a black placeholder until it's filmed)"""
    ov = ([TAG(label, 40, 1000, t=0.2, color=INK, size=22, chip=True)] if label else []) + v.pop("ov", [])
    return REC(cue, f"clip{n:02d}", ov or None, **v)


GREEN_BAR, GREY_BAR, PINK_BAR = "#7FD08A", "#C9BFAa", "#FF9AAE"
PRICE = "\u00a3___ to \u00a3___"   # the creator's real range goes here (script [[PRICE]])
TIME = "[ your measured time ]"     # filled from the filmed tests (script [[RESULT]])

S = {
 "open": [
  CLIP(0, 8, "Demo"),
  CLIP("their name", 8, None, ov=[N("their name", 1240, 150, w=520, t=0, rot=-3, size=70),
                                   N("the job", 1240, 330, w=520, t="w:job", tone="blue", rot=2, size=70),
                                   N("a rough price", 1240, 510, w=520, t="w:rough", tone="green", rot=-2, size=70),
                                   N("when they'll get a call", 1240, 690, w=520, t="w:exactly", tone="pink", rot=2, size=62)]),
  SC("nobody at", [T("Nobody typed|a word of it.", y=230, size=150, light=True),
                   H("The owner's asleep.", 260, 760, size=110, t="w:asleep", color="#FFD84A", anim="fade", w=1400)], bg="dark", tr="fadeblack"),
  SC("the other two", [N("Company B", 200, 260, w=560, t=0, tone="white", rot=-3, size=90),
                       N("Company C", 1100, 280, w=560, t=0.25, tone="white", rot=3, size=90),
                       H("...will see it tomorrow, over breakfast", 220, 640, size=84, t="w:tomorrow", anim="up", w=1500),
                       STAMP("The first one already called", 380, 830, t="w:called", rot=-4, size=64, tone="green")]),
  SC("i'm going", [T("Built with you,|*step by step.*", y=170, size=150),
                   N("Free", 200, 650, w=380, t="w:free", rot=-4, size=96),
                   N("About 30 minutes", 700, 680, w=560, t="w:half", tone="blue", rot=2, size=80),
                   N("No code to write", 1360, 650, w=460, t="w:code", tone="green", rot=-2, size=72)], tr="zoomin"),
  SC("but first", [T("But first...", y=200, size=170, light=True),
                   T("the 15-minute delay|nobody mentions.", y=450, size=120, t="w:delay", light=True, sync=False),
                   STAMP("I timed it", 1200, 860, t="w:timed", rot=-6, size=76)], bg="dark"),
 ],
 "clock": [
  CROP(0, "hbr_head", ov=[SRC("Harvard Business Review \u00b7 March 2011")]),
  SC("sent test", [TAG("The test", y=130, color=BLUE),
                   T("Test enquiries sent to", 170, 230, size=110, t=0, sync=False),
                   CNT(0, 2241, 170, 420, t="w:more", size=240, suffix=" companies", d=1.0),
                   H("then they waited...", 900, 800, size=96, t="w:waited", anim="up", w=900)], lined=True),
  SC("23", [CNT(0, 23, 170, 200, t=0, size=380, suffix="%", d=0.8),
            T("*never* replied.", 170, 640, size=170, t="w:never", sync=False, mk="pink"),
            H("not slowly. never.", 1100, 880, size=84, t="w:slowly", anim="up", w=800)]),
  SC("and in the same", [TAG("Chance of a real conversation", y=120, color=BLUE),
                         T("within an hour", 170, 250, size=72, t="w:within", sync=False),
                         BAR(170, 350, 1300, 90, "w:seven", GREEN_BAR), H("nearly 7\u00d7", 1500, 350, size=90, t="w:seven", anim="up", w=400),
                         T("an hour later", 170, 500, size=72, t="w:later", sync=False),
                         BAR(170, 600, 186, 90, "w:later", GREY_BAR),
                         T("a day later", 170, 750, size=72, t="w:whole", sync=False),
                         BAR(170, 850, 22, 90, "w:whole", PINK_BAR), H("60\u00d7 lower than the first hour", 260, 840, size=80, t="w:gap", anim="up", w=1300)],
     lined=True),
  SC("think about", [T("When *you* want a quote...", y=140, size=120),
                     N("Form 1", 200, 450, w=420, t="w:one", rot=-4, size=96),
                     N("Form 2", 750, 480, w=420, t="w:three", tone="blue", rot=2, size=96),
                     N("Form 3", 1300, 450, w=420, t="w:three", tone="green", rot=-2, size=96)]),
  SC("and whoever", [T("Whoever replies *first*|gets the attention.", y=300, size=140)], push=0.05),
  SC("so the goal", [T("~Not+a+perfect+reply.~", y=200, size=120, dim=True, sync=False),
                     T("A reply that lands while|they're *still holding the phone.*", y=480, size=120, t="w:it's", mk="green")]),
 ],
 "trap": [
  SC(0, [T("What most people|try *first.*", y=280, size=160)], tr="zoomin"),
  CLIP("i connected", 2, "Zapier \u00b7 free plan"),
  CLIP("submitted", 3, "Stopwatch running"),
  SC(16.8, [T("The reply arrived after...", y=280, size=130, light=True, sync=False),
            H(TIME, 420, 600, size=110, t=0.4, color="#FFD84A", anim="fade", w=1200)], bg="dark", tr="fadeblack"),
  SC("here's why", [T("Here's why.", y=380, size=200)], push=0.06),
  CROP("on zapier's", "zapier_tbl", ov=[MARK(140, 395, 1540, 60, t="w:every"), SRC("Zapier help center \u00b7 How Classic Zap triggers work"),
                                        STAMP("Free = checks every 15 min", 760, 880, t="w:minutes", rot=-3, size=52)]),
  CLIP("the fast ones", 2, "Look for the lightning bolt"),
  SC("so your instant", [T("\u201cInstant\u201d reply...", y=200, size=150),
                         T("up to *15 minutes* late.", y=460, size=150, t="w:quarter", mk="pink")]),
  CROP("you can pay", "zapier_price", ov=[MARK(610, 200, 470, 52, t="w:20"), SRC("zapier.com/pricing \u00b7 Dec 2026")]),
  SC("or you can do", [T("Or cut out|*the middleman.*", y=300, size=160, t=0)], push=0.05),
 ],
 "form": [
  SC(0, [TAG("The whole system", y=130, color=BLUE),
         N("Google Form", 120, 360, w=400, t="w:form", rot=-3, size=70),
         ARROW(540, 430, [120, 0], t="w:saves", bend=-20),
         N("Google Sheet", 680, 360, w=400, t="w:sheet", tone="green", rot=2, size=70),
         ARROW(1100, 430, [120, 0], t="w:script", bend=-20),
         N("a small script", 1240, 360, w=420, t="w:script", tone="blue", rot=-2, size=66),
         H("\u2192 replies the second it lands", 900, 700, size=84, t="w:replies", anim="up", w=1000)]),
  SC("no subscriptions", [T("No subscriptions.", y=280, size=150),
                          H("just your normal Google account", 300, 620, size=96, t="w:just", anim="up", w=1300)]),
  CLIP("start with", 1, "Google Forms"),
  SC("that drop", [T("The dropdown is|the *clever bit.*", y=150, size=130),
                   N("they pick:|Garden fence", 200, 560, w=520, t="w:because", rot=-3, size=70),
                   ARROW(760, 680, [200, 0], t="w:reply", bend=-30),
                   N("the reply gives|a rough price for it", 1000, 560, w=640, t="w:rough", tone="green", rot=2, size=64)]),
  SC("every extra", [T("Every extra question|costs you *enquiries.*", y=140, size=120),
                     N("How did you hear about us?", 380, 600, w=1100, t="w:how", tone="white", rot=-2, size=76),
                     CROSS(1450, 560, t="w:don't", s=160),
                     H("ask them on the phone", 700, 880, size=84, t="w:ask", anim="up", w=1000)]),
  CLIP("type the names", 1, "Names must match exactly"),
  SC("no website", [T("No website?", y=150, size=150),
                    N("Google profile", 160, 520, w=480, t="w:profile", rot=-4, size=76),
                    N("Instagram bio", 720, 560, w=480, t="w:bio", tone="pink", rot=2, size=76),
                    N("email signature", 1280, 520, w=500, t="w:signature", tone="blue", rot=-2, size=72)]),
 ],
 "message": [
  SC(0, [T("Write the reply *first.*", y=250, size=150),
         H("it's the only part the customer sees", 280, 600, size=90, t="w:only", anim="up", w=1400)]),
  SC("not this", [N("Thank you for contacting us.|Your enquiry is important to us.|A member of our team will respond|within 3-5 business days.",
                    260, 200, w=1400, t=0, tone="white", rot=-1, size=60, anim="up"),
                  CROSS(820, 720, t="w:nobody's", s=200)]),
  SC("something more", [TAG("Example business", 120, 90, color=INK),
                        N("Hi Sam, it's Dan from Oakline Fencing.|Got your request for a garden fence.|Most of our garden fence jobs come in at|" + PRICE + ", depending on the job.|I'll ring you first thing tomorrow to get|the details and give you a proper price.|If it's urgent, call me on 07700 900123.|Dan",
                          70, 130, w=1150, t=0, tone="white", rot=-1, size=54, anim="up"),
                        H("\u2190 their name", 1260, 180, size=70, t="w:uses", anim="up", w=600),
                        H("\u2190 their job", 1260, 300, size=70, t="w:repeats", anim="up", w=600),
                        H("\u2190 a ballpark", 1260, 440, size=70, t="w:ballpark", anim="up", w=600),
                        H("\u2190 when you'll call", 1260, 620, size=70, t="w:tells", anim="up", w=650),
                        H("\u2190 a way to reach you", 1260, 770, size=70, t="w:way", anim="up", w=650)]),
  SC("the prices come", [TAG("Your price table (fill in once)", y=130, color=BLUE),
                         T("Garden fence", 170, 300, size=100, t="w:line", sync=False), H(PRICE, 1000, 300, size=100, t="w:line", anim="fade", w=800),
                         T("Gate", 170, 500, size=100, t="w:service", sync=False), H(PRICE, 1000, 500, size=100, t="w:service", anim="fade", w=800),
                         STAMP("honest ranges \u00b7 proper quote follows", 360, 800, t="w:honest", rot=-3, size=56)], lined=True),
  SC("one rule", [T("Only write what's *true*|whenever it gets sent.", y=320, size=140)]),
  SC("telling them", [T("\u201cI'm on a job right now\u201d", y=150, size=120, sync=False),
                      CHECK(300, 450, t="w:afternoon", s=140), H("2 pm", 480, 460, size=110, t="w:afternoon", anim="up", w=400),
                      CROSS(1000, 450, t="w:night", s=140), H("11 pm", 1180, 460, size=110, t="w:night", anim="up", w=400),
                      H("...it's a lie, and they'll know.", 400, 800, size=90, t="w:lie", anim="up", w=1300)]),
  SC("that's why", [TAG("The script checks the time", y=150, color=BLUE),
                    T("Before 5 \u2192 *later today*", 170, 360, size=120, t="w:before", sync=False),
                    T("After 5 \u2192 *first thing tomorrow*", 170, 600, size=120, t="w:after", sync=False)], lined=True),
  SC("and don't pretend", [T("Don't pretend it's|not automatic.", y=150, size=130),
                           T("Arrive *first.*|Then keep the promise.", y=560, size=130, t="w:needs", mk="green")]),
 ],
 "script": [
  CLIP(0, 4, "Extensions \u2192 Apps Script"),
  SC("you only touch", [TAG("You only touch the top", y=130, color=BLUE),
                        CHECK(170, 250, t="w:business", s=90), T("business name", 300, 258, size=80, t="w:business", sync=False),
                        CHECK(170, 400, t="w:first", s=90), T("your first name", 300, 408, size=80, t="w:first", sync=False),
                        CHECK(170, 550, t="w:phone", s=90), T("your phone number", 300, 558, size=80, t="w:phone", sync=False),
                        CHECK(170, 700, t="w:price", s=90), T("a price range per service", 300, 708, size=80, t="w:price", sync=False)], lined=True),
  CLIP("then click", 4, "Triggers \u2192 onLead \u2192 On form submit"),
  SC("now google", [T("Google will try|to scare you.", y=300, size=160, light=True)], bg="dark", tr="fadeblack"),
  CLIP("a big warning", 4, "Normal for your own script"),
  SC("that's normal", [T("Your script.|Your account.", y=180, size=150),
                       T("*Nobody else* can see it.", y=600, size=130, t="w:nobody", mk="green")]),
  CLIP("click advanced", 4, "Advanced \u2192 Go to project \u2192 Allow"),
  SC("that's the reply", [CHECK(170, 230, t=0, s=130), T("The reply: *done.*", 350, 240, size=130, t=0, sync=False),
                          T("But *you* still need to know.", 170, 600, size=120, t="w:still", sync=False)]),
 ],
 "alert": [
  CROP(0, "ntfy_head", ov=[SRC("ntfy.sh \u00b7 free & open source")]),
  CLIP("install it", 6, "ntfy \u00b7 subscribe to a topic"),
  SC("make it long", [T("Make the topic|*long and random.*", y=150, size=130),
                      N("like a password", 300, 620, w=560, t="w:password", rot=-3, size=80),
                      H("anyone who guesses it can read your alerts", 300, 860, size=72, t="w:anyone", anim="up", w=1500)]),
  CLIP("paste that", 4, "Same topic in the script"),
  CLIP("now when", 7, "The alert"),
  SC("that's the real", [T("The email *holds the door.*", y=260, size=130),
                         T("*You* make the call.", y=560, size=150, t="w:until", mk="green")]),
 ],
 "nudge": [
  SC(0, [T("Real life:", y=150, size=140),
         N("the alert comes in|while you're up a ladder", 200, 400, w=760, t="w:ladder", rot=-3, size=66),
         N("...then it's Thursday.", 1080, 470, w=640, t="w:thursday", tone="pink", rot=3, size=72)]),
  CLIP("so add two", 5, "Contacted \u2611 + Nudged"),
  SC("if a box", [T("Box still empty|after *24 hours?*", y=300, size=150)]),
  CLIP("it sends", 9, "The 24-hour follow-up", ov=[N("1 polite email|to the customer", 1240, 200, w=560, t=0, rot=-3, size=60),
                                                   N("1 buzz on|your phone", 1240, 480, w=520, t="w:buzzes", tone="blue", rot=2, size=60),
                                                   STAMP("Once.", 1400, 800, t="w:once", rot=-8, size=90, tone="ink")]),
  SC("nobody wants", [H("Nobody wants to be|chased by a robot.", 260, 300, size=130, t=0, anim="up", w=1500)], push=0.05),
 ],
 "rematch": [
  CLIP(0, 7, "Same form \u00b7 same fence"),
  SC(3.75, [TAG("Same form. Same fence.", y=120, color=BLUE),
           T("You, by hand:", 170, 270, size=100, t=0.3, sync=False), H("tonight?", 1000, 270, size=100, t=0.3, anim="fade", w=700),
           T("Zapier free:", 170, 470, size=100, t=1.5, sync=False), H(TIME, 1000, 470, size=80, t=1.5, anim="fade", w=800),
           T("This:", 170, 670, size=100, t=3.0, sync=False), H(TIME, 1000, 670, size=80, t=3.0, anim="fade", w=800),
           STAMP("Who got there first", 600, 880, t=5.5, rot=-3, size=64, tone="green")], lined=True),
 ],
 "limits": [
  SC(0, [T("The honest bits.", y=380, size=180)], tr="zoomin"),
  CROP("a free gmail", "gas_quota", ov=[MARK(0, 470, 1920, 52, t="w:100"), SRC("Google Apps Script \u00b7 Quotas")]),
  SC("the first reply", [T("It might land in *spam.*", y=130, size=130),
                         CHECK(170, 420, t="w:normal", s=100), T("your normal Gmail address", 320, 430, size=80, t="w:normal", sync=False),
                         CHECK(170, 580, t="w:plain", s=100), T("plain text", 320, 590, size=80, t="w:plain", sync=False),
                         CHECK(170, 740, t="w:links", s=100), T("no links", 320, 750, size=80, t="w:links", sync=False)]),
  SC("and it's email", [T("It's *email,*|not a text message.", y=300, size=140)]),
  CROP("you can add", "twilio", ov=[MARK(415, 540, 210, 50, t="w:cent"), SRC("Twilio \u00b7 US SMS pricing")]),
  SC("but in the us", [T("US texts need|*registration paperwork.*", y=230, size=130),
                       H("a whole video on its own", 500, 720, size=90, t="w:whole", anim="up", w=1100)]),
  SC("get the email", [T("Get the email version|working *first.*", y=300, size=140)]),
  SC("and none of", [T("It won't close the job.", y=180, size=120),
                     T("It makes sure *you're* the one|they're talking to.", y=480, size=120, t="w:makes", mk="green")]),
 ],
 "end": [
  SC(0, [TAG("Your half hour", y=110, color=BLUE),
         N("one form", 140, 260, w=420, t="w:form", rot=-4, size=80),
         N("one price table", 640, 300, w=520, t="w:price", tone="green", rot=2, size=74),
         N("one message|in your words", 1260, 260, w=520, t="w:message", tone="blue", rot=-2, size=68),
         N("one script", 360, 620, w=440, t="w:script", tone="pink", rot=3, size=80),
         N("one app on your phone", 940, 640, w=620, t="w:app", rot=-3, size=70)]),
  SC("next time", [N("Company B|sees it tonight", 140, 300, w=500, t="w:two", tone="white", rot=-3, size=70),
                   N("Company C|sees it tonight", 720, 330, w=500, t="w:two", tone="white", rot=2, size=70),
                   N("You|already called", 1300, 300, w=480, t="w:already", tone="green", rot=-2, size=76)]),
  SC("your customer", [T("They don't need you|to be *fast.*", y=170, size=140),
                       T("They need you|to be *first.*", y=560, size=160, t="w:they", mk="green", wanim="pop")], push=0.05, tr="fadewhite"),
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
    "title": "Your Business Can Send Quotes While You Sleep (Free Setup)",
    "captions": {"enabled": False},
    "music": {"mood": "calm", "intensity": 0.33, "volume_db": -26,
              "sections": {"open": {"mood": "mystery", "intensity": 0.38}, "clock": {"mood": "tension", "intensity": 0.34},
                           "trap": {"mood": "tension", "intensity": 0.36}, "form": {"mood": "playful", "intensity": 0.32},
                           "message": {"mood": "calm", "intensity": 0.32}, "script": {"mood": "playful", "intensity": 0.32},
                           "alert": {"mood": "action", "intensity": 0.34}, "nudge": {"mood": "calm", "intensity": 0.32},
                           "rematch": {"mood": "action", "intensity": 0.4}, "limits": {"mood": "calm", "intensity": 0.3},
                           "end": {"mood": "triumph", "intensity": 0.4}},
              "drops": [{"section": "open", "at": "w:nobody", "lead": 0.3, "dur": 2.0},
                        {"section": "end", "at": "w:your", "lead": 0.4, "dur": 3.5}]},
    "sfx": True, "brand": {"accent": "#FFD84A", "accent2": "#1F6FEB", "channel": ""},
    "grade": {"grain": 0, "vignette": False}, "timeline": tl})
cfg["voice"] = {"provider": "recorded", "file": "voice/instant-lead-reply_voiceover_clean.mp3"}
json.dump(cfg, open("edit.json", "w"), indent=1, ensure_ascii=False)
print(sum(len(v) for v in S.values()), "visuals,", len(scenes), "scenes")
