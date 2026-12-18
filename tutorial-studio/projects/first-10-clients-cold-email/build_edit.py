"""edit.json for "How I'd Get My First 10 B2B Clients With Cold Email".

Look: warm paper, serif ink, highlighter, sticky notes, stamps, hand-drawn ticks (rec/pages/scenes.html, rendered
frame by frame by render_scenes.cjs). Deliberately NOT the motion.py layouts of the previous video. The backbone is the
real screen recordings in rec/ (composer typing each email, inbox, Maps, lead sheet, verifier, sender) with
transparent paper overlays (marker strokes, notes) on top, plus one re-texted video-shotcraft card (typewriter retype).
Every visual starts on a spoken word, and scene elements cue on words too ("w:word#n"), so they stay in sync.
Channel rule: real screens only, Sam is a labelled illustration, no invented numbers.

  python3 build_edit.py                      # → edit.json + build/scenes.json
  CHROME_PATH=/opt/pw-browsers/chromium node render_scenes.cjs --jobs 4
  cd ../.. && python tools/compose.py --project projects/first-10-clients-cold-email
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

# ------------------------------------------------------------------ FTC crops (real page capture, CSS px x2)
ftc = Image.open("assets/pages/ftc.png")
ftc.crop((220 * 2, 1130 * 2, (220 + 960) * 2, (1130 + 540) * 2)).save("assets/pages/ftc_rules.png")
FX = lambda cx, cy: ((cx - 220) * 2, (cy - 1130) * 2)     # css → crop px (= 1920x1080 frame px)

ENVS5 = lambda t0=0.0, step=0.12, y=560, labels=("The reason", "The nudge", "The proof", "New door", "Close the loop"): [
    ENV(i + 1, labels[i], "Day " + str((1, 3, 7, 12, 18)[i]), 250 + i * 290, y + (0, 14, 0, 14, 0)[i], t=t0 + i * step, rot=(-7, -3, 1, 4, 8)[i])
    for i in range(5)]

S = {
 "hook": [
  SC(0, [T("Five emails.|10 new *B2B clients.*", y=110, size=150, out="w:and#1"),
         T("All I had: a *laptop*|and *$150* a month.", y=110, size=130, t="w:all"),
         *ENVS5(0.25, 0.1)], push=0.05),
  SC("not", [T("~Not+a+funnel.~|~Not+ads.~", y=170, size=170, stt=None, dim=True),
             T("Five *plain* emails.", y=620, size=170, t="w:five#2")], tr="hblur"),
  SC("picture", [TAG("Illustration · a made-up example", y=150, color=RED),
                 T("Picture this.", y=220, size=190),
                 N("Sam|small IT support company", 1150, 560, w=560, t="w:sam", tone="blue", rot=3, size=66)], tr="fadewhite"),
  REC("it's", "inbox_empty", ov=[CIRC(205, 228, 300, 72, t="w:40"),
                                  N("come on... just one.", 1260, 760, w=520, t="w:come", rot=-4, size=62)], **{"in": 0.3}),
  SC("nothing", [CNT(40, 40, 260, 230, t=0, size=200, suffix=" sent", d=0.1), CNT(0, 0, 260, 520, t=0.35, size=260, suffix=" replies", color=RED, d=0.1),
                 STAMP("Nothing", 1150, 800, t=0.5, rot=-9, size=80)], push=0.06),
  SC("so#1", [T("So he decides:|cold email _doesn't_ work.", y=200, size=130),
              N("...back to waiting|for referrals", 1180, 640, w=540, t="w:waiting", tone="pink", rot=4)]),
  SC("but#1", [T("But Sam's problem|wasn't ~cold+email.~", y=160, size=140, out="w:he#2"),
               T("He sent *one* email.|It was about *Sam.*", y=160, size=140, t="w:he#2"),
               STAMP("No reason to reply", 520, 760, t="w:reason", rot=-6, size=64)]),
  SC("reason#2", [T("This is exactly where|most small businesses *quit.*", y=300, size=135, mk="pink")], push=0.07, tr="zoomin"),
  SC("so#2", [TAG("You're getting the whole sequence", y=130),
              *[x for i, (lab, cue) in enumerate([("The offer", "offer"), ("The list", "list"), ("All 5 emails, word for word", "word#1"), ("What to do when someone replies", "replies")])
                for x in (CHECK(170, 230 + i * 175, t="w:" + cue, s=110), T(lab, 320, 235 + i * 175, size=100, t="w:" + cue, sync=False, stag=0.03))]]),
  SC("stay", [*ENVS5(0, 0.05, y=520), STAMP("Most people skip this one", 860, 330, t="w:skip", rot=-5, size=50),
              ARROW(1400, 420, [60, 150], t="w:skip"),
              T("...quietly books the *most calls.*", y=900, size=96, t="w:quietly", sync=False, stag=0.05, x=170)]),
 ],
 "offer": [
  SC(0, [TAG("Step 1 · The offer", y=150, color=BLUE), T("Something worth|saying *yes* to.", y=230, size=170)], tr="zoomin"),
  SC("most", [N("Hi, could I get *30 minutes* of your time to tell you about *our services?*", 230, 230, w=1050, t=0.2, tone="white", rot=-2, size=74, anim="up"),
              STAMP("Big ask", 1330, 300, t="w:big", rot=-8, size=72), STAMP("Zero reason", 1080, 580, t="w:zero", rot=6, size=72)]),
  SC("so", [T("So we *flip* it.", y=400, size=200, align="center", x=960, w=1700, wanim="pop")], push=0.08),
  SC("the#1", [TAG("A good offer is", y=150),
               N("small", 180, 330, w=440, t="w:small", rot=-4, size=96), N("specific", 720, 300, w=440, t="w:specific", tone="blue", rot=2, size=96),
               N("useful", 1260, 330, w=440, t="w:useful", tone="green", rot=-2, size=96),
               H("...even if they never buy from you", 400, 800, size=80, t="w:even", anim="up")]),
  SC("here's", [TAG("The formula", y=140, color=BLUE),
                T("A quick *check*", y=230, size=130, t="w:quick"), T("of one thing they *care* about,", y=420, size=130, t="w:of#2", mk="blue"),
                T("with a clear *result.*", y=610, size=130, t="w:with", mk="green")]),
  ("for#3", {"type": "clip", "src": "assets/shots/offer_type.mp4", "fit": "cover", "speed": 0.75, "captions": False, "tr": "cut",
           "sfx_cues": [[0.1, "tick", -16], [2.4, "glitch", -16], [3.2, "tick", -16]]}),
  SC("and#2", [TAG("At the end, they'll know", y=160),
               T("Would your files *survive*|if your server died|tomorrow?", y=240, size=135, t="w:whether")]),
  SC("see", [T("See the difference?", y=110, size=110),
             T("A sales call", 170, 420, size=120, t="w:sales", sync=False, w=760), CROSS(170, 600, t="w:sales", s=170),
             T("An *answer* they want", 1000, 420, size=100, t="w:other", sync=False, w=900, mk="green"), CHECK(1000, 640, t="w:answer", s=170),
             dict(k="rule", x=940, y=380, w=4, h=500, t=0.3, d=0.4, anim="fade", color="#B9B09E")]),
  SC("version", [TAG("Your version might be", y=150),
              N("a free quote review", 160, 330, w=500, t="w:quote", rot=-3, size=70), N("a 5-minute audit video", 710, 380, w=500, t="w:audit", tone="blue", rot=2, size=70),
              N("a teardown of their booking page", 1260, 330, w=520, t="w:teardown", tone="green", rot=-1, size=70)]),
  SC("whatever", [T("Write it in|*one sentence.*", y=200, size=170),
                  H("Can't? No email sequence will save it.", 170, 760, size=84, t="w:can't", color=RED, anim="up", w=1500)]),
 ],
 "list": [
  SC(0, [TAG("Step 2 · The list", y=150, color=BLUE), T("Who gets|this email?", y=230, size=170),
         STAMP("Not everyone", 1020, 600, t="w:not", rot=-7, size=80)], tr="zoomin"),
  SC("one#1", [T("One *niche.*|One *area.*", y=130, size=150),
               N("dental practices|Leeds & Bradford", 1120, 170, w=560, t="w:dental", tone="blue", rot=3, size=70),
               *[x for i, (lab, cue) in enumerate([("small teams", "small"), ("patient records they can't lose", "patient"), ("no IT person in the building", "usually")])
                 for x in (CHECK(170, 540 + i * 150, t="w:" + cue, s=100), H(lab, 310, 535 + i * 150, size=88, t="w:" + cue, anim="up", w=1300))]]),
  REC("here's", "maps", ov=[TAG("Google Maps · \u201cdentists in Leeds\u201d · real results", 40, 1000, t=0.2, color=INK, size=22, chip=True),
                            N("copy by hand at first|or a Maps scraper for hundreds", 1230, 640, w=600, t="w:copy", rot=-3, size=58)],
      zooms=[{"t": "w:everresult", "dur": 4.6, "at": [300, 620], "z": 1.7}]),
  REC("then#1", "sheet", **{"in": 0.0, "out": 1.4}, zooms=[{"t": 0.0, "dur": 20, "at": [950, 520], "z": 1.25}],
      ov=[TAG("owner · email · verified", 40, 1000, t=0.2, color=INK, size=22, chip=True)]),
  REC("verify", "mv", ov=[TAG("Verify every address · e.g. MillionVerifier", 40, 1000, t=0.2, color=INK, size=22, chip=True)]),
  REC("add", "sheet", **{"in": 1.4, "out": 16.2}, zooms=[{"t": 0.0, "dur": 30, "at": [1500, 430], "z": 1.45}],
      ov=[STAMP("The column most people skip", 260, 820, t="w:skip", rot=-4, size=50)]),
  SC("that#2", [T("That one detail", y=170, size=130, t=0),
              ARROW(560, 360, [380, 260], t="w:become"),
              T("= the *first line* of email one.", y=660, size=120, t="w:first#2", sync=False, stag=0.05, x=480)]),
  SC("aim", [CNT(100, 200, 180, 170, t="w:100", size=250, d=1.4, prefix="100\u2013"), T("businesses to start", y=470, size=110, t="w:businesses", sync=False),
             N("enough to learn what works,|without burning anything", 1050, 700, w=640, t="w:plenty", tone="green", rot=-3, size=58)]),
 ],
 "email-1": [
  SC(0, [ENV(1, "The reason", "Day 1", 170, 330, t=0.1, rot=-5, w=380, h=460),
         T("One job:|give them a|*reason to reply.*", 700, 270, size=135, t="w:give", w=1150)], tr="zoomin"),
  REC("here", "email1", **{"in": 2.3}, ov=[MARK(248, 420, 880, 28, t=10.2), H("← about THEM (from your list)", 1370, 400, size=50, t=10.4, color=RED, anim="up", w=700),
                                           MARK(1100, 680, 440, 28, t=19.6), MARK(250, 732, 120, 28, t=19.9)]),
  SC("that's#2", [CNT(0, 61, 180, 150, t=0, size=230, d=0.9, suffix=" words"), H("(the limit: under 80)", 190, 400, size=80, t="w:under", anim="up"),
                  *[x for i, (lab, cue) in enumerate([("links", "links"), ("attachments", "attachments"), ("logo", "logo")])
                    for x in (CROSS((180, 640, 1260)[i], 580, t="w:" + cue, s=110), T(lab, (320, 780, 1400)[i], 585, size=90, t="w:" + cue, sync=False, w=460))],
                  H("Reads like an email from a person. Because it is.", 180, 800, size=84, t="w:reads", anim="up", w=1600)]),
  SC("notice", [TAG("What's NOT in there", y=150, color=RED),
                T("~\u201cI+hope+this+finds+you+well.\u201d~", y=240, size=110, t="w:hope", sync=False, stag=0.04, dim=True),
                T("~A+paragraph+about+Sam's+company~", y=420, size=110, t="w:paragraph", sync=False, stag=0.04, dim=True),
                T("Line one: *about them.*|The ask: *tiny.*", y=640, size=120, t="w:first")]),
 ],
 "email-2": [
  SC(0, [T("Most people won't reply|to email one.", y=150, size=130),
         T("Not because they ~hated~ it.", y=520, size=110, t="w:not"),
         N("They're busy.|It slid down the inbox.", 1150, 700, w=600, t="w:busy", tone="blue", rot=3, size=62)]),
  SC("therefore", [ENV(2, "The nudge", "Day 3", 170, 300, t=0.1, rot=-4, w=380, h=460), T("Day 3.|Same *thread.*", 700, 330, size=170, t="w:day", w=1100, sync=False, stag=0.25)], tr="zoomin"),
  REC("in#1", "email2", ov=[CIRC(320, 76, 370, 54, t=0.6), MARK(1030, 452, 595, 28, t="w:tested"),
                             N("one NEW piece of value", 1260, 740, w=520, t="w:far", rot=-3, size=60)]),
  SC("short", [N("Short.", 170, 200, w=380, t=0, rot=-4, size=100), N("One new piece of value.", 650, 220, w=600, t="w:piece", tone="green", rot=2, size=80),
               T("No guilt trip. *Ever.*", y=520, size=120, t="w:no#1", mk="pink"),
               T("~\u201cjust+following+up+again\u201d~  ~\u201cdid+you+see+my+last+email?\u201d~", y=760, size=70, t="w:no#2", sync=False, stag=0.05, w=1700)]),
 ],
 "email-3": [
  SC(0, [ENV(3, "The proof", "Day 7", 170, 300, t=0.1, rot=-4, w=380, h=460), T("*Show* them.|Don't tell them.", 700, 330, size=160, t="w:show", w=1150)], tr="zoomin"),
  PIC("for", "assets/pages/report.png", ov=[TAG("The sample report Sam attaches", 40, 1000, t=0.3, color=INK, size=22, chip=True),
                                            CHECK(1290, 240, t="w:three", s=80), CHECK(1290, 355, t="w:three", s=80), CHECK(1290, 470, t="w:green", s=80),
                                            CIRC(600, 575, 720, 120, t="w:red"), MARK(650, 736, 600, 30, t="w:fix")], kenburns=True),
  REC("hi#1", "email3", **{"in": 1.2}, ov=[MARK(830, 452, 740, 28, t="w:disguise")]),
  SC("if#1", [T("Got a real client result?", y=140, size=110),
              T("One sentence.|One *real* number.", y=330, size=150, t="w:sentence"),
              STAMP("Never invent one", 860, 760, t="w:never", rot=-6, size=70)]),
 ],
 "email-4": [
  SC(0, [*[ENV(i + 1, "", "Day " + str((1, 3, 7)[i]), 220 + i * 320, 480, t=0.05 * i, rot=(-5, 0, 5)[i]) for i in range(3)],
         *[CHECK(300 + i * 320, 650, t=0.6 + 0.12 * i, s=100) for i in range(3)],
         T("Maybe it's not the ~offer.~", y=150, size=120, t="w:maybe#1"),
         N("Maybe Priya isn't|the right person", 1270, 520, w=520, t="w:priya", tone="pink", rot=4, size=66)]),
  SC("so", [ENV(4, "New door", "Day 12", 170, 300, t=0.1, rot=-4, w=380, h=460), T("Open a|*different door.*", 700, 330, size=170, t="w:opens", w=1150)], tr="zoomin"),
  REC("hi", "email4", ov=[MARK(405, 452, 790, 28, t="w:computers")]),
  SC("this#2", [STAMP("Gold", 760, 140, t=0, rot=-8, size=130, tone="green"),
              N("easy to answer", 170, 520, w=470, t="w:easy", rot=-4, size=76), N("not pushy", 730, 560, w=420, t="w:pushy", tone="blue", rot=2, size=76),
              N("gets you a name & a warm intro", 1230, 520, w=540, t="w:name", tone="green", rot=-2, size=70)]),
 ],
 "email-5": [
  SC(0, [*ENVS5(0, 0.05, y=520), STAMP("I promised you this one", 900, 300, t="w:promised", rot=-5, size=54),
         T("The email most people *never send.*", y=900, size=96, t="w:email#1", x=170)]),
  SC("day", [ENV(5, "Close the loop", "Day 18", 170, 300, t=0.1, rot=-4, w=380, h=460), T("The|*close-the-loop.*", 700, 330, size=170, t=0, sync=False, stag=0.2, w=1150)], tr="zoomin"),
  REC("hi", "email5", ov=[MARK(250, 452, 430, 28, t="w:stop"), MARK(358, 604, 372, 28, t="w:stands")]),
  SC("why", [T("Why does it work?", y=140, size=110),
             T("It removes the *pressure.*", y=330, size=130, t="w:removes"),
             N("\u201cthis is the last one\u201d|→ people finally answer", 1080, 640, w=640, t="w:something", tone="blue", rot=-3, size=62)]),
  SC("sometimes#1", [N("\u201cYes, actually, let's do it.\u201d", 170, 170, w=760, t=0, tone="green", rot=-3, size=76, anim="left"),
                     N("\u201cNot now, try me in March.\u201d", 990, 380, w=760, t="w:sometimes#2", tone="white", rot=2, size=76, anim="right"),
                     T("Both are *wins.* Now you know.", y=780, size=120, t="w:both", mk="green")]),
 ],
 "send": [
  SC(0, [TAG("Step 4 · Sending", y=150, color=BLUE), T("How do you actually|*send* this?", y=230, size=160)], tr="zoomin"),
  REC("with", "instantly", **{"in": 2.0, "out": 9.0}, ov=[N("the Starter Stack|from my last video", 1260, 700, w=520, t=0.2, rot=-3, size=60)]),
  SC("separate", [N("separate domains", 170, 200, w=520, t=0, rot=-3, size=74), N("warmed-up inboxes", 760, 230, w=520, t="w:warmed", tone="blue", rot=2, size=74),
                  CNT(20, 30, 170, 560, t="w:20", size=230, d=0.8, prefix="20\u2013"), T("emails / inbox / day", 820, 640, size=100, t="w:per#1", sync=False, w=1000)]),
  SC("load", [TAG("One sequence · five emails", y=130),
              LINE(200, 560, 1520, t=0.4, d=1.2, color="#B9B09E", sw=8),
              *[x for i, (day, cue) in enumerate([("1", "day#2"), ("3", "3"), ("7", "7"), ("12", "12"), ("18", "18")])
                for x in (DOT(200 + i * 380, 570, t="w:" + cue, r=22), ENV(i + 1, "", "Day " + day, 200 + i * 380 - 110, 220, t="w:" + cue, rot=(-4, 2, -2, 3, -3)[i], w=220, h=260, lines=3),
                          T("Day " + day, 200 + i * 380 - 80, 630, size=80, t="w:" + cue, sync=False, w=300))],
              N("plain text", 300, 800, w=380, t="w:plain", tone="blue", rot=-3, size=66), STAMP("Stop the moment they reply", 820, 830, t="w:stop", rot=-4, size=52)]),
  PIC("one#2", "assets/pages/ftc_rules.png", ov=[TAG("FTC · CAN-SPAM compliance guide (US)", 40, 1000, t=0.2, color=INK, size=22, chip=True),
                                               MARK(*FX(342, 1299 - 4), 297 * 2, 34, t="w:address"), MARK(*FX(342, 1428 - 4), 611 * 2, 34, t="w:opt")]),
  SC("rules", [T("Rules differ by country.", y=200, size=130), T("*Check yours.*", y=400, size=150, t="w:check"),
               H("who you are · your address · an easy opt-out = the honest minimum", 170, 760, size=58, t="w:honest", anim="up", w=1600)]),
 ],
 "replies": [
  REC(0, "inbox_reply", ov=[CIRC(540, 235, 1200, 160, t="w:sure"), STAMP("A reply!", 1380, 600, t="w:reply", rot=-8, size=70, tone="green")]),
  SC("this", [T("This is where most people|*lose* the client.", y=150, size=120, mk="pink"),
              T("They answer the *next day.*", y=560, size=120, t="w:they#2", mk="pink")]),
  SC("answer#2", [T("Minutes.|Not ~hours.~", y=230, size=200, wanim="pop")], push=0.08),
  REC("reply#2", "reply", ov=[MARK(424, 452, 580, 28, t="w:slots"), N("2 time slots.|No booking link.", 1250, 650, w=520, t="w:not#2", rot=-3, size=62),
                             N("Got their number? CALL.", 1250, 300, w=520, t="w:phone", tone="pink", rot=3, size=58)]),
  SC("email", [T("Email opened the door.", y=280, size=130), T("*You* walk through it.", y=480, size=150, t="w:you#2")], push=0.06),
 ],
 "results": [
  SC(0, [STAMP("Running now", 170, 160, t=0, rot=-5, size=90, tone="green"),
         T("A real list.|Real numbers, *good or bad,*|in a follow-up video.", y=380, size=110, t="w:real#2")]),
  SC("here's", [TAG("How I judge it meanwhile", y=150),
                T("Reply rate", 170, 300, size=140, t="w:reply", sync=False), CHECK(780, 280, t="w:reply", s=150),
                T("~Open+rate~", 170, 560, size=140, t="w:open", sync=False, dim=True)]),
  SC("if#1", [TAG("Diagnosis", y=140, color=RED),
              T("Nobody replies → fix the *offer.*", y=250, size=105, t="w:if#1", sync=False, stag=0.04),
              H("(not the subject line)", 1100, 390, size=72, t="w:not#2", color=RED, anim="up"),
              T("Replies, no bookings → fix your *speed.*", y=560, size=105, t="w:if#2", sync=False, stag=0.04, mk="blue")]),
  SC("ten", [T("10 clients \u2260 one great email.", y=170, size=120),
             N("small, specific offer", 170, 480, w=480, t="w:small", rot=-4, size=70), N("the right list", 720, 520, w=420, t="w:right", tone="blue", rot=2, size=70),
             N("again & again", 1220, 480, w=440, t="w:again", tone="green", rot=-2, size=74)]),
 ],
 "recap": [
  SC(0, [TAG("The whole system", y=90),
         CHECK(170, 170, t="w:small", s=90), T("One small, useful *offer.*", 300, 175, size=90, t="w:one#1", sync=False, w=1500),
         CHECK(170, 300, t="w:niche", s=90), T("One niche · Google Maps · *verified.*", 300, 305, size=90, t="w:niche", sync=False, w=1500),
         *[ENV(i + 1, ("Reason", "Nudge", "Proof", "Right person", "Close loop")[i], "Day " + str((1, 3, 7, 12, 18)[i]), 170 + i * 330, 520,
               t=f"w:email#{i + 1}", rot=(-4, 2, -2, 3, -3)[i], w=290, h=360) for i in range(5)]], tr="zoomin"),
  SC("all", [T("All 5 templates", y=250, size=160), T("→ in the *description.*", y=450, size=140, t="w:description"),
             ARROW(960, 760, [0, 230], t="w:description"), H("copy them, make them yours", 1050, 800, size=76, t="w:copy", anim="up")]),
  SC("because", [T("Most cold emails don't fail|on email one.", y=180, size=120),
                 T("They fail because there was|never an *email two.*", y=520, size=120, t="w:they", mk="pink")]),
  SC("nobody", [T("Nobody remembers the stranger|who emailed *once.*", y=170, size=110),
                T("They remember the one who kept|showing up with something *useful.*", y=560, size=110, t="w:they#2", mk="green")],
     push=0.05, tr="fadewhite"),
 ],
}


# ------------------------------------------------------------------ timing
def wt(sid, cue):
    """section-relative time of the n-th occurrence of a word"""
    word, _, n = cue.partition("#")
    n, k = int(n or 1), 0
    for w in secs[sid]["words"]:
        if norm(w["w"]) == norm(word):
            k += 1
            if k == n:
                return w["s"]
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

cfg = json.load(open("edit.json"))
cfg.update({
    "title": "How I'd Get My First 10 B2B Clients With Cold Email",
    "captions": {"enabled": False},
    "music": {"mood": "calm", "intensity": 0.35, "volume_db": -25,
              "sections": {"hook": {"mood": "mystery", "intensity": 0.4}, "offer": {"mood": "hopeful", "intensity": 0.38},
                           "list": {"mood": "calm", "intensity": 0.4}, "email-1": {"mood": "playful", "intensity": 0.32},
                           "email-2": {"mood": "playful", "intensity": 0.32}, "email-3": {"mood": "wonder", "intensity": 0.35},
                           "email-4": {"mood": "calm", "intensity": 0.35}, "email-5": {"mood": "tension", "intensity": 0.35},
                           "send": {"mood": "action", "intensity": 0.35}, "replies": {"mood": "tension", "intensity": 0.42},
                           "results": {"mood": "hopeful", "intensity": 0.35}, "recap": {"mood": "triumph", "intensity": 0.4}},
              # music cuts out on "Nothing." and before the closing line
              "drops": [{"section": "hook", "at": "w:nothing", "lead": 0.3, "dur": 1.6},
                        {"section": "recap", "at": "w:they#1", "lead": 0.4, "dur": 3.0}]},
    "sfx": True, "brand": {"accent": "#FFD84A", "accent2": "#1F6FEB", "channel": ""},
    "grade": {"grain": 0, "vignette": False}, "timeline": tl})
cfg["voice"] = {"provider": "recorded", "file": "voice/enhanced/full_v2.mp3"}
json.dump(cfg, open("edit.json", "w"), indent=1, ensure_ascii=False)
print(sum(len(v) for v in S.values()), "visuals,", len(scenes), "scenes")
