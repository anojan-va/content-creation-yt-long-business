"""Motion-graphics scenes for compose.py, rendered with HyperFrames (HTML + one paused GSAP timeline, frame-exact).

A visual {"type": "motion", "layout": "...", ...} becomes build/hf/<key>/index.html and is rendered to an mp4 segment.
Times ("t") are seconds from the visual's start or "w:<word>[#n]" (when the narration says it).

Common fields (every layout):
  "palette": purple|red|green|blue|dark|gold     background colours (animated gradient, light blobs, grid, dust)
  "label":   small pill above the headline
  "callouts": [{"t", "dur", "text": "with *accent*", "pos": "top|bottom|top-left|..|[x,y]", "style": "pill|big|tag",
                "arrow_to": [x, y]} | {"anim": "assets/anim/x.svg|x.json|x.webm", "t", "dur", "pos", "w"}]
  "fx": {"punch": [t..], "shake": [t..], "flash": [t..]}     camera zoom punch / screen shake / white flash
  "captions": true|false                                    word captions under this visual (default per layout)

Layouts:
  kinetic   {"text": "Line one\\n*accent* line", "sub": "...", "icon": "x|check|warn|q|lottie path", "align": "center|left",
             "emph": ["word", ...]}           headline words fly in; accent words get a wiping highlight; emph words pulse when spoken
  stat      {"value": 60000, "suffix": "+", "prefix": "", "unit": "VIEWS", "sub": "..."}   rolling counter + ring
  list      {"title": "...", "items": [{"text": "...", "t": "w:word", "icon": "x|check|num|dot"}], "cols": 1|2}
  compare   {"left": {"title", "tone": "red|green|amber", "icon", "items": [{"text", "t"}]}, "right": {...}}
  media     {"src": "assets/x.jpg|x.mp4", "in": 0, "move": "push|pull|pan-left|pan-right", "title": "...",
             "stamp": {"text": "DEMONETIZED", "t": "w:money"}, "scan": true}
  wall      {"src": "assets/tile.jpg", "cols": 6, "rows": 4, "t_clone": 0.8, "odd": {"src": "...", "t": "w:human"},
             "title": "..."}          one tile, then identical clones fill the screen
  fan       {"title": "...", "items": [{"src": "...", "label": "...", "in": 0}]}   3D card fan
  doc       {"title": "YOUTUBE POLICY", "from": "Repetitious content", "to": "Inauthentic content", "t_to": "w:inauthentic",
             "lines": [{"text": "...", "t": "w:mass", "hl": true}], "note": "Paraphrased"}
  question  {"n": "1", "text": "Could a viewer tell your videos *apart*?"}
  cta       {"text": "...", "sub": "...", "t_click": 2.0, "items": [{"src": ...}]}
  browser   {"src": "assets/pages/x.png" (+ x.json from tools/page_capture.mjs), "url": "...", "t_zoom": 1.3, "s0": 1.5,
             "steps": [{"find": "<quote passed to --find>", "t": "w:word", "t_hl": "w:word", "zoom": 2.4}], "cursor": true}
             tilted window flattens, page scrolls, zooms into each quote, spotlight + highlighter wipe, cursor click
  bars      {"title", "bars": [{"label", "sub", "value", "suffix", "tone", "t"}], "max", "stamp": {"text": "2X", "t"}}
  timeline  {"title", "events": [{"date", "text", "t", "tone"}]}   line draws itself, each event pops on its spoken date
Extras: kinetic "sync": true (each word appears when spoken; "style": "pop|up"), "embers": true|"#color";
  media "move": push|pull|pan-left|pan-right|dolly|rise, "sweep": true (light sweep), "embers";
  stat "decimals", "from", "from_text", "chips": [{"text", "sub", "t"}]; callouts {"icon": "x|check|warn", "w", "t", "pos"};
  fx "glitch": [t..]
"""
import hashlib
import html
import json
import os
import re
import shutil
import subprocess

from common import FONTS, ROOT, W, H, FPS, ffprobe_duration

NODE_BIN = os.path.join(ROOT, "node_modules", ".bin", "hyperframes")
PALETTES = {
    "purple": ("#07061a", "#1f0f4d", "#7c3aed", "#22d3ee"),
    "red": ("#120305", "#3f0a10", "#dc2626", "#f59e0b"),
    "green": ("#03120a", "#093a22", "#16a34a", "#a3e635"),
    "blue": ("#020a1a", "#0b2557", "#2563eb", "#22d3ee"),
    "dark": ("#080809", "#1b1b21", "#52525b", "#FFD400"),
    "gold": ("#120d02", "#3d2a05", "#d97706", "#FFD400"),
    "paper": ("#e4e0d6", "#fbfaf6", "#fca5a5", "#93c5fd"),
}
TONES = {"red": "#ef4444", "green": "#22c55e", "amber": "#f59e0b", "blue": "#3b82f6", "white": "#ffffff"}
POS = {"top": (0.5, 0.12), "bottom": (0.5, 0.80), "center": (0.5, 0.5), "top-left": (0.06, 0.12),
       "top-right": (0.94, 0.12), "bottom-left": (0.06, 0.80), "bottom-right": (0.94, 0.80),
       "left": (0.06, 0.5), "right": (0.94, 0.5)}
CAPTION_DEFAULT = {"media": True, "wall": True, "fan": True, "kinetic": False, "stat": False, "list": False,
                   "compare": False, "doc": False, "question": False, "cta": False,
                   "repo": False, "term": False, "browser": False, "bars": False, "timeline": False,
                   "split": False, "calendar": False, "photo": True, "progress": False}
GH_SVG = ('<svg class="gh" viewBox="0 0 16 16"><path fill="#fff" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>')
ICONS = {
    "pause": '<svg viewBox="0 0 100 100"><circle class="ic-c" cx="50" cy="50" r="46" fill="#ffffff22" stroke="#fff" stroke-width="4"/><path class="ic-p" d="M38 30V70M62 30V70" stroke="#fff" stroke-width="12" stroke-linecap="round" fill="none"/></svg>',
    "x": '<svg viewBox="0 0 100 100"><circle class="ic-c" cx="50" cy="50" r="44" fill="#E11D48"/><path class="ic-p" d="M33 33L67 67M67 33L33 67" stroke="#fff" stroke-width="10" stroke-linecap="round" fill="none"/></svg>',
    "check": '<svg viewBox="0 0 100 100"><circle class="ic-c" cx="50" cy="50" r="44" fill="#16A34A"/><path class="ic-p" d="M30 52L44 66L71 36" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>',
    "warn": '<svg viewBox="0 0 100 100"><path class="ic-c" d="M50 8L94 88H6Z" fill="#F59E0B" stroke="#F59E0B" stroke-width="6" stroke-linejoin="round"/><path class="ic-p" d="M50 36V60M50 72V74" stroke="#111" stroke-width="10" stroke-linecap="round" fill="none"/></svg>',
    "q": '<svg viewBox="0 0 100 100"><circle class="ic-c" cx="50" cy="50" r="44" fill="#7C3AED"/><path class="ic-p" d="M38 38a12 12 0 1 1 18 10c-5 3-6 6-6 10M50 70V72" stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none"/></svg>',
    "dot": '<svg viewBox="0 0 100 100"><circle class="ic-c" cx="50" cy="50" r="22" fill="#FFD400"/><path class="ic-p" d="M50 50" fill="none"/></svg>',
}


def esc(s):
    return html.escape(str(s), quote=True)


def n3(x):
    return f"{float(x):.3f}"


def norm(w):
    return re.sub(r"[^a-z0-9]", "", w.lower())


class Scene:
    def __init__(self, v, D, tail, words, brand, P, bdir, tval):
        self.v, self.D, self.tail, self.T = v, D, tail, D + tail
        self.words = [dict(w, s=w["s"], e=w["e"]) for w in words]  # already relative to the visual start
        self.brand, self.P, self.bdir, self.tval_fn = brand, P, bdir, tval
        self.acc = brand.get("accent", "#FFD400")
        pal = PALETTES.get(v.get("palette", "purple"), PALETTES["purple"])
        self.bg1, self.bg2, self.glow, self.glow2 = pal
        self.html, self.css, self.js, self.sfx, self.assets = [], [], [], [], {}
        self.uid = 0
        self.track = 0

    # ---------- helpers
    def t(self, spec, default=0.0):
        if spec is None:
            return default
        return max(0.0, min(self.D - 0.2, self.tval_fn(spec)))

    def id(self, p="e"):
        self.uid += 1
        return f"{p}{self.uid}"

    def asset(self, path):
        """Copy a project/kit file into the scene's assets dir; returns the relative URL."""
        src = path if os.path.isabs(path) else next(
            (c for c in (os.path.join(self.P, path), os.path.join(ROOT, path)) if os.path.exists(c)), None)
        if not src:
            raise FileNotFoundError(path)
        ext = os.path.splitext(src)[1].lower()
        if ext in (".mp4", ".mov", ".mkv"):
            src = dense_keyframes(src, self.bdir)
            ext = ".mp4"
        key = hashlib.md5(src.encode()).hexdigest()[:8] + ext
        self.assets[key] = src
        return "assets/" + key

    def spoken(self, word, after=0.0):
        k = norm(word)
        for w in self.words:
            if norm(w["w"]) == k and w["s"] >= after - 0.01 and w["s"] < self.D:
                return w["s"]
        return None

    def rich(self, text, cls="tok"):
        """'Big *accent* words\\nline 2' -> spans. Returns (html, [(id, word, is_acc)])."""
        out, toks = [], []
        text = re.sub(r"\*([^*]+)\*([,.?!:;…]+)", r"*\1\2*", text)
        for li, line in enumerate(text.split("\n")):
            parts = re.split(r"(\*[^*]+\*)", line)
            spans = []
            for p in parts:
                if not p:
                    continue
                acc = p.startswith("*") and p.endswith("*")
                p = p.strip("*") if acc else p
                for w in p.split():
                    i = self.id("w")
                    toks.append((i, w, acc))
                    if acc:
                        spans.append(f'<span id="{i}" class="{cls} acc"><span class="bar" id="{i}b"></span><span class="tx">{esc(w)}</span></span>')
                    else:
                        spans.append(f'<span id="{i}" class="{cls}">{esc(w)}</span>')
            out.append('<div class="ln">' + " ".join(spans) + "</div>")
        return "".join(out), toks

    def reveal(self, toks, t0, step=0.055, style="up"):
        for k, (i, w, acc) in enumerate(toks):
            tt = t0 + k * step
            if style == "up":
                self.js.append(f"tl.fromTo('#{i}',{{y:70,opacity:0,rotation:4,filter:'blur(10px)'}},{{y:0,opacity:1,rotation:0,filter:'blur(0px)',duration:.45,ease:'power3.out'}},{n3(tt)});")
            else:
                self.js.append(f"tl.fromTo('#{i}',{{scale:2.2,opacity:0}},{{scale:1,opacity:1,duration:.35,ease:'back.out(2)'}},{n3(tt)});")
            if acc:
                self.js.append(f"tl.fromTo('#{i}b',{{scaleX:0}},{{scaleX:1,duration:.32,ease:'power2.inOut'}},{n3(tt + 0.2)});")
        return t0 + len(toks) * step + 0.45

    def emph(self, toks, words):
        """Pulse the given (or accent) words when the narrator says them."""
        targets = {norm(w) for w in words} if words else None
        for i, w, acc in toks:
            if (targets is not None and norm(w) in targets) or (targets is None and acc):
                ts = self.spoken(w)
                if ts is not None and ts > 0.5:
                    self.js.append(f"tl.to('#{i}',{{scale:1.16,duration:.12,ease:'power2.out',yoyo:true,repeat:1}},{n3(ts)});")

    def pill_label(self, text, t0, x=None, y=None, center=True):
        if not text:
            return
        i = self.id("lb")
        style = f"left:{x}px;top:{y}px;" if x is not None else ""
        self.html.append(f'<div id="{i}" class="label{" lc" if center else ""}" style="{style}"><span class="ldot"></span>{esc(text)}</div>')
        self.js.append(f"tl.fromTo('#{i}',{{opacity:0,y:-30,scale:.8}},{{opacity:1,y:0,scale:1,duration:.4,ease:'back.out(2)'}},{n3(t0)});")

    def icon_html(self, name, size, iid):
        if name in ICONS:
            return f'<div id="{iid}" class="icon" style="width:{size}px;height:{size}px">{ICONS[name]}</div>'
        return ""

    def icon_anim(self, iid, t0, name):
        self.js.append(f"tl.fromTo('#{iid} .ic-c',{{scale:0,transformOrigin:'50% 50%'}},{{scale:1,duration:.35,ease:'back.out(2.6)'}},{n3(t0)});")
        self.js.append(f"tl.fromTo('#{iid} .ic-p',{{strokeDasharray:200,strokeDashoffset:200}},{{strokeDashoffset:0,duration:.35,ease:'power2.out'}},{n3(t0 + 0.18)});")

    def lottie(self, path, x, y, w, t0, dur=None):
        i = self.id("lt")
        data = open(path if os.path.isabs(path) else (os.path.join(self.P, path) if os.path.exists(os.path.join(self.P, path)) else os.path.join(ROOT, path))).read()
        meta = json.loads(data)
        frames = meta.get("op", 60) - meta.get("ip", 0)
        fr = meta.get("fr", 30)
        dur = dur or frames / fr
        h = w * meta.get("h", 512) / meta.get("w", 512)
        self.html.append(f'<div id="{i}" class="abs" style="left:{x}px;top:{y}px;width:{w}px;height:{h}px"></div>')
        self.pre_js.append(f"const {i}A=lottie.loadAnimation({{container:document.getElementById('{i}'),renderer:'svg',loop:false,autoplay:false,animationData:{data}}});")
        self.js.append(f"(()=>{{const p={{f:0}};tl.to(p,{{f:{frames - 1},duration:{n3(min(dur, frames / fr))},ease:'none',onUpdate:()=>{i}A.goToAndStop(p.f,true)}},{n3(t0)});}})();")
        self.js.append(f"tl.set('#{i}',{{opacity:0}},0);tl.set('#{i}',{{opacity:1}},{n3(t0)});")
        self.need_lottie = True
        return i

    def video_el(self, src, t0, dur, media_in=0.0, cls="fill", style=""):
        i = self.id("vd")
        self.track += 1
        self.html_media = True
        return (f'<video id="{i}" class="{cls}" style="{style}" src="{self.asset(src)}" data-start="{n3(t0)}" data-duration="{n3(dur)}" '
                f'data-media-start="{n3(media_in)}" data-track-index="{self.track}" muted playsinline></video>')

    def media_el(self, src, t0, dur, media_in=0.0, cls="fill", style=""):
        if src.lower().endswith((".mp4", ".mov", ".webm", ".mkv")):
            return self.video_el(src, t0, dur, media_in, cls, style)
        i = self.id("im")
        return f'<img id="{i}" class="{cls}" style="{style}" src="{self.asset(src)}">'

    # ---------- background
    def background(self, kind="grad"):
        b = (f'<div id="bg" class="abs full" style="background:radial-gradient(120% 90% at 50% 40%,{self.bg2} 0%,{self.bg1} 70%)">'
             f'<div id="blob1" class="blob" style="background:radial-gradient(circle,{self.glow}aa 0%,{self.glow}00 65%);left:-10%;top:-30%"></div>'
             f'<div id="blob2" class="blob" style="background:radial-gradient(circle,{self.glow2}55 0%,{self.glow2}00 65%);left:55%;top:40%"></div>'
             f'<div id="grid" class="grid"></div><div id="dust" class="abs full">')
        import random
        rnd = random.Random(hash(json.dumps(self.v, sort_keys=True, default=str)) & 0xffff)
        for k in range(26):
            x, y, s = rnd.uniform(0, W), rnd.uniform(0, H), rnd.uniform(2, 6)
            b += f'<i id="d{k}" class="dust" style="left:{x:.0f}px;top:{y:.0f}px;width:{s:.1f}px;height:{s:.1f}px;opacity:{rnd.uniform(.15, .5):.2f}"></i>'
            self.js.append(f"tl.fromTo('#d{k}',{{y:0,x:0}},{{y:{-rnd.uniform(40, 160):.0f},x:{rnd.uniform(-60, 60):.0f},duration:{n3(self.T)},ease:'none'}},0);")
        b += "</div></div>"
        self.html.insert(0, b)
        self.js.append(f"tl.fromTo('#blob1',{{x:0,y:0,scale:1}},{{x:260,y:120,scale:1.25,duration:{n3(self.T)},ease:'sine.inOut'}},0);")
        self.js.append(f"tl.fromTo('#blob2',{{x:0,y:0}},{{x:-300,y:-160,duration:{n3(self.T)},ease:'sine.inOut'}},0);")
        self.js.append(f"tl.fromTo('#grid',{{backgroundPositionY:'0px'}},{{backgroundPositionY:'{int(90 * self.T)}px',duration:{n3(self.T)},ease:'none'}},0);")

    # ---------- callouts + fx
    def callouts(self):
        for c in self.v.get("callouts") or []:
            t0 = self.t(c.get("t", 0))
            t1 = min(self.T, t0 + float(c.get("dur", 2.5)))
            pos = c.get("pos", "top")
            fx, fy = POS[pos] if isinstance(pos, str) else (pos[0] / W, pos[1] / H)
            ax = "-50%" if 0.2 < fx < 0.8 else ("0%" if fx <= 0.2 else "-100%")
            ay = "-50%"
            if c.get("anim"):
                a = c["anim"]
                w = int(c.get("w", 400))
                if a.endswith(".json"):
                    h = w
                    x = fx * W - (w / 2 if ax == "-50%" else (0 if ax == "0%" else w))
                    y = fy * H - h / 2
                    i = self.lottie(a, x, y, w, t0, t1 - t0)
                    self.js.append(f"tl.to('#{i}',{{opacity:0,duration:.2}},{n3(t1 - 0.2)});")
                else:
                    webm = anim_webm(a, self.P, self.bdir)
                    i = self.id("av")
                    self.track += 1
                    self.html.append(f'<video id="{i}" class="abs" style="left:{fx * 100:.2f}%;top:{fy * 100:.2f}%;width:{w}px;transform:translate({ax},{ay})" '
                                     f'src="{self.asset(webm)}" data-start="{n3(t0)}" data-duration="{n3(t1 - t0)}" data-track-index="{self.track}" muted playsinline></video>')
                if c.get("sfx", "pop"):
                    self.sfx.append((t0, c.get("sfx", "pop"), -9))
                continue
            if c.get("icon"):
                i = self.id("bi")
                w = int(c.get("w", 300))
                self.html.append(f'<div id="{i}" class="bigic" style="left:{fx * W - w / 2:.0f}px;top:{fy * H - w / 2:.0f}px;width:{w}px;height:{w}px">{ICONS[c["icon"]]}</div>')
                self.js.append(f"tl.fromTo('#{i}',{{scale:0,rotation:-25}},{{scale:1,rotation:0,duration:.4,ease:'back.out(2.4)'}},{n3(t0)});")
                self.js.append(f"tl.fromTo('#{i} .ic-p',{{strokeDasharray:200,strokeDashoffset:200}},{{strokeDashoffset:0,duration:.35,ease:'power2.out'}},{n3(t0 + 0.2)});")
                self.js.append(f"tl.to('#{i}',{{scale:0,opacity:0,duration:.22,ease:'power2.in'}},{n3(max(t0 + 0.5, t1 - 0.22))});")
                if c["icon"] == "x":
                    self.js.append(f"tl.fromTo('#shk',{{x:-16,y:9}},{{immediateRender:false,x:16,y:-9,duration:.04,repeat:7,yoyo:true,ease:'none'}},{n3(t0 + 0.25)});tl.set('#shk',{{x:0,y:0}},{n3(t0 + 0.6)});")
                if c.get("sfx", True):
                    self.sfx.append((t0, "buzz" if c["icon"] == "x" else "ding", -14))
                continue
            st = c.get("style", "pill")
            i = self.id("co")
            body, toks = self.rich(c["text"], "ctok")
            self.html.append(f'<div id="{i}" class="co co-{st}" style="left:{fx * 100:.2f}%;top:{fy * 100:.2f}%">{body}</div>')
            rot = -2.5 if st != "big" else -3
            xp = ax.rstrip("%")
            self.js.append(f"tl.fromTo('#{i}',{{xPercent:{xp},yPercent:-50,scale:0,rotation:{rot * 4},opacity:0}},{{xPercent:{xp},yPercent:-50,scale:1,rotation:{rot},opacity:1,duration:.42,ease:'back.out(2.4)'}},{n3(t0)});")
            for k, (ti, w, acc) in enumerate(toks):
                if acc:
                    self.js.append(f"tl.fromTo('#{ti}b',{{scaleX:0}},{{scaleX:1,duration:.3,ease:'power2.inOut'}},{n3(t0 + 0.25)});")
            self.js.append(f"tl.to('#{i}',{{scale:.6,opacity:0,duration:.22,ease:'power2.in'}},{n3(max(t0 + 0.4, t1 - 0.22))});")
            if c.get("arrow_to"):
                tx, ty = c["arrow_to"]
                sx, sy = fx * W, fy * H + (60 if ty > fy * H else -60)
                mx, my = (sx + tx) / 2 + 120, (sy + ty) / 2
                ai = self.id("ar")
                self.html.append(f'<svg id="{ai}" class="abs full" viewBox="0 0 {W} {H}"><path d="M{sx:.0f} {sy:.0f} Q{mx:.0f} {my:.0f} {tx:.0f} {ty:.0f}" stroke="{self.acc}" stroke-width="12" fill="none" stroke-linecap="round" class="arp"/>'
                                 f'<circle cx="{tx}" cy="{ty}" r="16" fill="{self.acc}" class="arh"/></svg>')
                self.js.append(f"tl.fromTo('#{ai} .arp',{{strokeDasharray:1600,strokeDashoffset:1600}},{{strokeDashoffset:0,duration:.45,ease:'power2.out'}},{n3(t0 + 0.2)});")
                self.js.append(f"tl.fromTo('#{ai} .arh',{{scale:0,transformOrigin:'50% 50%'}},{{scale:1,duration:.25,ease:'back.out(3)'}},{n3(t0 + 0.6)});")
                self.js.append(f"tl.to('#{ai}',{{opacity:0,duration:.2}},{n3(max(t0 + 0.4, t1 - 0.2))});")
            if c.get("sfx", "pop"):
                self.sfx.append((t0, c.get("sfx", "pop"), -11))

    def fx(self):
        f = self.v.get("fx") or {}
        for t in f.get("punch", []):
            tt = self.t(t)
            self.js.append(f"tl.to('#cam',{{scale:'+=0.07',duration:.12,ease:'power2.out'}},{n3(tt)});tl.to('#cam',{{scale:'-=0.07',duration:.5,ease:'power2.inOut'}},{n3(tt + 0.12)});")
        for t in f.get("shake", []):
            tt = self.t(t)
            self.js.append(f"tl.fromTo('#shk',{{x:-18,y:10}},{{immediateRender:false,x:18,y:-10,duration:.04,repeat:9,yoyo:true,ease:'none'}},{n3(tt)});tl.set('#shk',{{x:0,y:0}},{n3(tt + 0.42)});")
            self.sfx.append((tt, "impact", -6))
        for t in f.get("glitch", []):
            tt = self.t(t)
            self.js.append(f"tl.fromTo('#cam',{{x:-34,filter:'hue-rotate(80deg) saturate(3) contrast(1.4)'}},{{immediateRender:false,x:0,filter:'hue-rotate(0deg) saturate(1) contrast(1)',duration:.32,ease:'steps(6)'}},{n3(tt)});")
            self.sfx.append((tt, "glitch", -10))
        for t in f.get("flash", []):
            tt = self.t(t)
            self.js.append(f"tl.fromTo('#flash',{{opacity:.85}},{{immediateRender:false,opacity:0,duration:.35,ease:'power2.out'}},{n3(tt)});")
            self.sfx.append((tt, "flash", -10))

    # ---------- layouts
    def L_kinetic(self):
        v = self.v
        align = v.get("align", "center")
        self.background()
        icon = v.get("icon")
        top = 0.1
        if v.get("label"):
            self.pill_label(v["label"], top + 0.05, *( (None, None) if align == "center" else (150, 300)), center=align == "center")
        body, toks = self.rich(v["text"])
        big = v.get("size", 175 if len(v["text"]) < 26 else 145 if len(v["text"]) < 44 else 112)
        cls = ("kin lc" if align == "center" else "kin ll") + (" strike" if v.get("style") == "strike" else "")
        ic = ""
        if icon:
            iid = self.id("ic")
            if icon in ICONS:
                ic = self.icon_html(icon, 190, iid)
                self.icon_anim(iid, 0.25, icon)
                self.sfx.append((0.3, "pop", -10))
            else:
                self.lottie(icon, W / 2 - 130, 120, 260, 0.2)
        if v.get("img"):
            ic += f'<img id="kimg" class="kimg" src="{self.asset(v["img"])}">'
            self.js.append("tl.fromTo('#kimg',{scale:.6,opacity:0,y:-40},{scale:1,opacity:1,y:0,duration:.5,ease:'back.out(2)'},0.05);")
        self.html.append(f'<div id="kin" class="{cls}" style="font-size:{big}px">{ic}{body}'
                         + (f'<div id="sub" class="sub">{esc(v["sub"])}</div>' if v.get("sub") else "") + "</div>")
        if v.get("sync"):
            end = self.reveal_at(toks, self.synced_times(toks), {"strike": "pop"}.get(v.get("style", "pop"), v.get("style", "pop")))
        else:
            end = self.reveal(toks, 0.22)
        if v.get("sub"):
            self.js.append(f"tl.fromTo('#sub',{{opacity:0,y:30}},{{opacity:1,y:0,duration:.45,ease:'power3.out'}},{n3(min(end, self.D * 0.6))});")
        if not v.get("sync"):
            self.emph(toks, v.get("emph"))
        if v.get("embers"):
            self.embers(26, v["embers"] if isinstance(v["embers"], str) else "#ff5a3c")
        self.js.append(f"tl.fromTo('#kin',{{scale:1}},{{scale:1.045,duration:{n3(self.T)},ease:'none'}},0);")

    def L_question(self):
        v = self.v
        self.background()
        self.html.append(f'<div id="bigq" class="bigq">?</div>')
        self.js.append(f"tl.fromTo('#bigq',{{rotation:-20,scale:.6,opacity:0}},{{rotation:8,scale:1,opacity:.12,duration:{n3(self.T)},ease:'power1.out'}},0);")
        body, toks = self.rich(v["text"])
        self.html.append(f'<div class="kin lc" id="kin" style="font-size:{v.get("size", 112)}px"><div id="qn" class="qn">QUESTION {esc(v.get("n", ""))}</div>{body}</div>')
        self.js.append("tl.fromTo('#qn',{opacity:0,letterSpacing:'40px'},{opacity:1,letterSpacing:'12px',duration:.6,ease:'power3.out'},0.1);")
        self.reveal(toks, 0.3, step=0.07)
        self.emph(toks, v.get("emph"))
        self.sfx.append((0.1, "swish", -10))

    def L_stat(self):
        v = self.v
        self.background()
        val = float(v["value"])
        fmt = v.get("format", "K" if val >= 10000 else "")
        self.html.append(f'''<div id="stat" class="stat">
<svg id="ring" class="ring" viewBox="0 0 600 600"><circle cx="300" cy="300" r="270" stroke="#ffffff22" stroke-width="14" fill="none"/>
<circle id="ringp" cx="300" cy="300" r="270" stroke="{self.acc}" stroke-width="18" fill="none" stroke-linecap="round" transform="rotate(-90 300 300)"/></svg>
<div class="num"><span class="pre">{esc(v.get("prefix", ""))}</span><span id="cnt">{esc(str(v.get("from_text", "0")))}</span><span class="suf">{esc(v.get("suffix", ""))}</span></div>
<div id="unit" class="unit">{esc(v.get("unit", ""))}</div></div>''' + (f'<div id="sub" class="sub statsub">{esc(v["sub"])}</div>' if v.get("sub") else ""))
        self.pill_label(v.get("label"), 0.1, None, None)
        fm = ("(Math.round(p.v/100)/10)+'K'" if fmt == "K" else "Math.round(p.v).toLocaleString('en-US')")
        if "decimals" in v:
            fm = f"p.v.toFixed({int(v['decimals'])})"
        v0 = float(v.get("from", 0))
        for k, ch in enumerate(v.get("chips", [])):
            if k == 0:
                self.html.append('<div class="statchips">' + "".join(f'<div id="sc{j}" class="schip">{esc(c["text"])}<small>{esc(c.get("sub", ""))}</small></div>' for j, c in enumerate(v["chips"])) + "</div>")
            tc = self.t(ch.get("t"), 1.2 + k * 0.4) if ch.get("t") is not None else 1.2 + k * 0.4
            self.js.append(f"tl.fromTo('#sc{k}',{{y:80,opacity:0,scale:.7}},{{y:0,opacity:1,scale:1,duration:.4,ease:'back.out(2)'}},{n3(tc)});")
            self.sfx.append((tc, "pop", -12))
        dur = min(1.6, self.D * 0.5)
        self.js.append(f"(()=>{{const p={{v:{v0}}};tl.to(p,{{v:{val},duration:{n3(dur)},ease:'power3.out',onUpdate:()=>{{document.getElementById('cnt').textContent={fm};}}}},0.25);}})();")
        self.js.append(f"tl.fromTo('#ringp',{{strokeDasharray:1700,strokeDashoffset:1700}},{{strokeDashoffset:{1700 * (1 - v.get('ring', 0.82)):.0f},duration:{n3(dur)},ease:'power3.out'}},0.25);")
        self.js.append("tl.fromTo('#stat',{scale:.6,opacity:0},{scale:1,opacity:1,duration:.5,ease:'back.out(1.8)'},0.05);")
        self.js.append(f"tl.fromTo('#unit',{{opacity:0,y:20}},{{opacity:1,y:0,duration:.4}},{n3(0.25 + dur * 0.6)});")
        if v.get("sub"):
            self.js.append(f"tl.fromTo('#sub',{{opacity:0,y:30}},{{opacity:1,y:0,duration:.45}},{n3(0.4 + dur)});")
        self.js.append(f"tl.to('#stat',{{scale:1.06,duration:{n3(self.T - 0.6)},ease:'none'}},0.6);")
        self.sfx += [(0.25, "counter", -12), (0.25 + dur, "ding", -12)]

    def L_list(self):
        v = self.v
        self.background()
        items = v["items"]
        cols = v.get("cols", 1)
        top = 250 if v.get("title") else 150
        if v.get("title"):
            body, toks = self.rich(v["title"])
            self.html.append(f'<div id="ltitle" class="ltitle">{body}</div>')
            self.reveal(toks, 0.1, 0.04)
        self.pill_label(v.get("label"), 0.05, 150, 90 if not v.get("title") else 60, center=False)
        n = len(items)
        rows = (n + cols - 1) // cols
        gap = 30
        ih = min(190, (H - top - 110 - gap * (rows - 1)) / rows)
        iw = (W - 300 - (cols - 1) * 40) / cols
        top = top + max(0, (H - top - 80 - rows * ih - gap * (rows - 1)) / 2)
        default_t = 0.5
        for k, it in enumerate(items):
            r, c = k % rows, k // rows
            x, y = 150 + c * (iw + 40), top + r * (ih + gap)
            t0 = self.t(it.get("t"), default_t + k * 0.35) if it.get("t") is not None else default_t + k * 0.35
            i = self.id("li")
            icn = it.get("icon", v.get("icon", "num"))
            if icn == "num":
                ic = f'<div class="numb" id="{i}n">{it.get("n", k + 1)}</div>'
            else:
                ic = self.icon_html(icn, int(ih * 0.62), i + "i")
            body, toks = self.rich(it["text"], "itok")
            self.html.append(f'<div id="{i}" class="item" style="left:{x:.0f}px;top:{y:.0f}px;width:{iw:.0f}px;height:{ih:.0f}px;font-size:{int(min(ih * 0.36, 62))}px">{ic}<div class="itx">{body}</div></div>')
            self.js.append(f"tl.fromTo('#{i}',{{x:-120,opacity:0}},{{x:0,opacity:1,duration:.45,ease:'power3.out'}},{n3(t0)});")
            if icn == "num":
                self.js.append(f"tl.fromTo('#{i}n',{{scale:0,rotation:-90}},{{scale:1,rotation:0,duration:.4,ease:'back.out(2.5)'}},{n3(t0 + 0.08)});")
            else:
                self.icon_anim(i + "i", t0 + 0.1, icn)
            for ti, w, acc in toks:
                if acc:
                    self.js.append(f"tl.fromTo('#{ti}b',{{scaleX:0}},{{scaleX:1,duration:.3,ease:'power2.inOut'}},{n3(t0 + 0.35)});")
            self.js.append(f"tl.fromTo('#{i}',{{boxShadow:'0 0 0px {self.acc}00'}},{{boxShadow:'0 0 40px {self.acc}aa',duration:.25,yoyo:true,repeat:1}},{n3(t0 + 0.3)});")
            self.sfx.append((t0, "pop" if icn != "x" else "buzz", -12 if icn != "x" else -16))

    def L_tower(self):
        """Stack of blocks built bottom-up ("blocks"[0] = bottom), each dropping in on its cue.
        blocks: [{"text", "sub", "t", "tone", "logos": ["assets/logos/chips/x.png", ...], "n": "1"}]
        "fall": {"t": cue}         wobble, then the blocks tumble off screen (a tower built the wrong way)
        "crown": {"text", "sub", "t"}   an extra glowing block lands on top
        "hl": [{"i": k, "t": cue}]  pulse block k later (when it is named again)"""
        v = self.v
        self.background()
        blocks = list(v["blocks"])
        crown = v.get("crown")
        n = len(blocks) + (1 if crown else 0)
        top = 210 if v.get("title") else 90
        if v.get("title"):
            body, toks = self.rich(v["title"])
            self.html.append(f'<div class="ltitle wt">{body}</div>')
            self.reveal(toks, 0.1, 0.04)
        self.pill_label(v.get("label"), 0.05, 150, 90 if not v.get("title") else 60, center=False)
        gap = 14
        bh = min(132, (H - top - 70 - gap * (n - 1)) / n)
        bw = v.get("width", 1240)
        x = (W - bw) / 2
        bottom = H - 70
        self.html.append('<div id="tw" class="tw">')
        for k, b in enumerate(blocks + ([dict(crown, crown=True)] if crown else [])):
            y = bottom - (k + 1) * bh - k * gap
            i = self.id("tb")
            t0 = self.t(b.get("t"), 0.3 + k * 0.35) if b.get("t") is not None else 0.3 + k * 0.35
            tone = TONES.get(b.get("tone", "white"), b.get("tone", "#fff"))
            num = "" if b.get("crown") else f'<div class="tnum" style="background:{tone}">{esc(str(b.get("n", k + 1)))}</div>'
            logos = "".join(f'<img class="tlogo" src="{self.asset(l)}">' for l in b.get("logos", []))
            sub = f'<div class="tsub">{esc(b["sub"])}</div>' if b.get("sub") else ""
            body, _ = self.rich(b["text"], "ttok")
            cls = "tblk tcrown" if b.get("crown") else "tblk"
            self.html.append(f'<div id="{i}" class="{cls}" style="left:{x:.0f}px;top:{y:.0f}px;width:{bw}px;height:{bh:.0f}px;border-color:{tone}">'
                             f'{num}<div class="ttx" style="font-size:{int(min(bh * 0.42, 58))}px">{body}{sub}</div><div class="tlogos" style="height:{bh * 0.62:.0f}px">{logos}</div></div>')
            drop = -(y + bh + 80)
            self.js.append(f"tl.fromTo('#{i}',{{y:{drop:.0f},opacity:0}},{{y:0,opacity:1,duration:.55,ease:'bounce.out'}},{n3(max(0, t0 - 0.35))});")
            for j, _l in enumerate(b.get("logos", [])):
                self.js.append(f"tl.fromTo('#{i} .tlogo:nth-child({j + 1})',{{scale:0,opacity:0}},{{scale:1,opacity:1,duration:.35,ease:'back.out(2)'}},{n3(t0 + 0.25 + j * 0.18)});")
            if b.get("crown"):
                self.js.append(f"tl.fromTo('#{i}',{{boxShadow:'0 0 0px #FFD400'}},{{boxShadow:'0 0 90px #FFD400',duration:.6,yoyo:true,repeat:3}},{n3(t0 + 0.2)});")
                self.sfx.append((t0, "impact", -10))
            else:
                self.sfx.append((t0, "hit", -17))
        for h in v.get("hl", []):
            th = self.t(h.get("t"), 1.0)
            self.js.append(f"tl.fromTo('#tw .tblk:nth-child({h['i'] + 1})',{{scale:1}},{{scale:1.06,duration:.25,yoyo:true,repeat:1,ease:'power2.out'}},{n3(th)});")
        self.html.append('</div>')
        f = v.get("fall")
        if f:
            tf = self.t(f.get("t"), self.D * 0.6)
            self.js.append(f"tl.to('#tw',{{rotation:3,transformOrigin:'50% 100%',duration:.18,yoyo:true,repeat:5,ease:'sine.inOut'}},{n3(tf - 1.1)});")
            for k in range(len(blocks)):
                kk = len(blocks) - 1 - k
                self.js.append(f"tl.to('#tw .tblk:nth-child({kk + 1})',{{y:{H + 300},x:{(-1) ** k * (120 + 60 * k)},rotation:{(-1) ** k * (25 + 9 * k)},duration:.75,ease:'power2.in'}},{n3(tf + k * 0.07)});")
            self.sfx.append((tf + 0.35, "glass_break", -12))

    def L_compare(self):
        v = self.v
        self.background()
        self.html.append('<div id="vs" class="vs">VS</div>')
        self.js.append("tl.fromTo('#vs',{scale:0,rotation:-30},{scale:1,rotation:0,duration:.45,ease:'back.out(2.5)'},0.45);")
        for side, sx, dx in (("left", 120, -1), ("right", W / 2 + 60, 1)):
            s = v[side]
            col = TONES.get(s.get("tone", "red"), s.get("tone"))
            i = self.id("cp")
            icn = s.get("icon", "x" if side == "right" else "check")
            ic = self.icon_html(icn, 110, i + "i")
            self.html.append(f'<div id="{i}" class="cpanel" style="left:{sx:.0f}px;border-color:{col};box-shadow:0 30px 80px {col}33">'
                             f'<div class="cphead" style="background:{col}">{ic}<span>{esc(s["title"])}</span></div><div class="cpbody" id="{i}b"></div></div>')
            self.js.append(f"tl.fromTo('#{i}',{{x:{dx * 500},opacity:0,rotationY:{dx * 25}}},{{x:0,opacity:1,rotationY:0,duration:.6,ease:'power3.out'}},{n3(0.1 if side == 'left' else 0.3)});")
            self.icon_anim(i + "i", 0.5 if side == "left" else 0.7, icn)
            rows = []
            for k, it in enumerate(s.get("items", [])):
                ri = self.id("cr")
                t0 = self.t(it.get("t"), 0.9 + k * 0.4) if it.get("t") is not None else 0.9 + k * 0.4 + (0.3 if side == "right" else 0)
                rows.append(f'<div id="{ri}" class="crow"><span class="cdot" style="background:{col}"></span>{esc(it["text"])}</div>')
                self.js.append(f"tl.fromTo('#{ri}',{{y:30,opacity:0}},{{y:0,opacity:1,duration:.35,ease:'power3.out'}},{n3(t0)});")
                self.sfx.append((t0, "tick", -10))
            self.html[-1] = self.html[-1].replace(f'id="{i}b"></div>', f'id="{i}b">' + "".join(rows) + "</div>")
            if s.get("t"):
                tt = self.t(s["t"])
                self.js.append(f"tl.to('#{i}',{{scale:1.05,duration:.18,yoyo:true,repeat:1}},{n3(tt)});")

    def L_media(self):
        v = self.v
        src = v["src"]
        move = v.get("move", "push")
        el = self.media_el(src, 0, self.T, float(v.get("in", 0)), "fill", "")
        self.html.append(f'<div id="mwrap" class="abs full mwrap">{el}</div><div class="abs full shade"></div>')
        if v.get("fit"):
            el = el.replace('class="fill"', f'class="fill" style="object-fit:{v["fit"]};background:#fff"', 1)
        mv = {"push": ("{scale:1.02}", "{scale:1.16}"), "pull": ("{scale:1.18}", "{scale:1.03}"),
              "pan-left": ("{scale:1.15,xPercent:3}", "{scale:1.15,xPercent:-3}"), "pan-right": ("{scale:1.15,xPercent:-3}", "{scale:1.15,xPercent:3}"),
              "dolly": ("{scale:1.05,rotation:-1.2,yPercent:2}", "{scale:1.28,rotation:1.2,yPercent:-2}"),
              "rise": ("{scale:1.2,yPercent:5}", "{scale:1.2,yPercent:-5}")}[move]
        cam = v.get("cam")
        if cam:  # {"from": [fx, fy, s], "to": [fx, fy, s], "t": start, "dur": seconds}
            a, b = cam["from"], cam["to"]
            tc = self.t(cam.get("t"), 0.2)
            self.js.append(f"tl.set('#mwrap',{self.cam_state(*a)},0);")
            self.js.append(f"tl.to('#mwrap',{{...{self.cam_state(*b)},duration:{n3(float(cam.get('dur', max(.6, self.T - tc))))},ease:'{cam.get('ease', 'power2.inOut')}'}},{n3(tc)});")
        else:
            self.js.append(f"tl.fromTo('#mwrap',{mv[0]},{{...{mv[1]},duration:{n3(self.T)},ease:'sine.inOut'}},0);")
        if v.get("sweep"):
            self.sweep()
        if v.get("embers"):
            self.embers(34, v["embers"] if isinstance(v["embers"], str) else "#ff5a3c")
        if v.get("scan"):
            self.html.append('<div id="scan" class="scan"></div><div id="scangrid" class="abs full scangrid"></div>')
            self.js.append(f"tl.fromTo('#scan',{{yPercent:-100}},{{yPercent:1100,duration:1.6,repeat:{int(self.T / 1.6)},ease:'sine.inOut',yoyo:true}},0.2);")
            self.js.append("tl.fromTo('#scangrid',{opacity:0},{opacity:.5,duration:.6},0.2);")
            self.sfx.append((0.2, "detector_beep", -16))
        if v.get("title"):
            body, toks = self.rich(v["title"])
            self.html.append(f'<div id="lower" class="lower"><div id="lbar" class="lbar"></div>{body}</div>')
            self.js.append("tl.fromTo('#lbar',{scaleY:0},{scaleY:1,duration:.35,ease:'power3.out'},0.15);")
            self.reveal(toks, 0.25, 0.05)
        if v.get("label"):
            self.pill_label(v["label"], 0.1, 120, 90, center=False)
        st = v.get("stamp")
        if st:
            t0 = self.t(st.get("t", 0.6))
            self.html.append(f'<div id="stamp" class="stamp"><div class="stin"><span>{esc(st.get("text", "DEMONETIZED"))}</span></div></div>')
            self.js.append(f"tl.fromTo('#stamp',{{scale:3.2,rotation:-24,opacity:0}},{{scale:1,rotation:-9,opacity:1,duration:.32,ease:'power4.in'}},{n3(t0)});")
            self.js.append(f"tl.fromTo('#shk',{{x:-22,y:14}},{{immediateRender:false,x:22,y:-14,duration:.04,repeat:9,yoyo:true,ease:'none'}},{n3(t0 + 0.32)});tl.set('#shk',{{x:0,y:0}},{n3(t0 + 0.72)});")
            self.js.append(f"tl.fromTo('#mwrap',{{filter:'saturate(1) brightness(1)'}},{{immediateRender:false,filter:'saturate(0.15) brightness(0.55)',duration:.5}},{n3(t0 + 0.3)});")
            self.js.append(f"tl.fromTo('#flash',{{opacity:.6}},{{immediateRender:false,opacity:0,duration:.3}},{n3(t0 + 0.32)});")
            self.sfx += [(t0 + 0.25, "impact", -4), (t0 + 0.3, "glitch", -14)]

    def L_wall(self):
        v = self.v
        self.background("dark")
        cols, rows = v.get("cols", 6), v.get("rows", 4)
        gap = 18
        top = 190 if v.get("title") else 70
        cw = (W - 140 - gap * (cols - 1)) / cols
        asp = float(v.get("tile_aspect", 16 / 9))
        ch = cw / asp
        if ch * rows + gap * (rows - 1) > H - top - 60:
            ch = (H - top - 60 - gap * (rows - 1)) / rows
            cw = ch * asp
        x0 = (W - (cw * cols + gap * (cols - 1))) / 2
        y0 = top + (H - top - 40 - (ch * rows + gap * (rows - 1))) / 2
        srcs = [self.asset(x) for x in (v.get("srcs") or [v["src"]])]
        tile = srcs[0]
        intro = v.get("intro", "clone")
        tc = self.t(v.get("t_clone", 0.9))
        mid = (rows // 2) * cols + cols // 2 - (1 if cols % 2 == 0 else 0)
        odd = v.get("odd")
        odd_idx = odd.get("index", mid) if odd else -1
        self.html.append('<div id="wall" class="abs full">')
        cx, cy = W / 2 - cw / 2, y0 + (ch * rows + gap * (rows - 1)) / 2 - ch / 2
        import random
        rnd = random.Random(7)
        order = list(range(cols * rows))
        rnd.shuffle(order)
        for k in range(cols * rows):
            r, c = divmod(k, cols)
            x, y = x0 + c * (cw + gap), y0 + r * (ch + gap)
            src = srcs[k % len(srcs)]
            if k == odd_idx:
                src = self.asset(odd["src"]) if not odd["src"].endswith(".mp4") else None
            i = f"tl{k}"
            inner = f'<img src="{src}">' if src else self.video_el(odd["src"], 0, self.T, float(odd.get("in", 0)), "fill")
            self.html.append(f'<div id="{i}" class="tile" style="left:{x:.0f}px;top:{y:.0f}px;width:{cw:.0f}px;height:{ch:.0f}px">{inner}'
                             + ('<span class="copy">COPY</span>' if v.get("copy", True) else "") + '</div>')
            if intro == "zoomout":
                pass
            elif intro == "grid":
                d = 0.05 + order.index(k) * min(0.03, 0.9 / (cols * rows))
                self.js.append(f"tl.fromTo('#{i}',{{scale:.6,opacity:0}},{{scale:1,opacity:1,duration:.4,ease:'back.out(1.8)'}},{n3(d)});")
            elif k == mid:
                self.js.append(f"tl.fromTo('#{i}',{{x:{cx - x:.0f},y:{cy - y:.0f},scale:2.4,opacity:0}},{{opacity:1,duration:.3}},0.05);")
                self.js.append(f"tl.to('#{i}',{{x:0,y:0,scale:1,duration:.55,ease:'power3.inOut'}},{n3(tc)});")
            else:
                d = tc + 0.15 + order.index(k) * min(0.035, 1.2 / (cols * rows))
                self.js.append(f"tl.fromTo('#{i}',{{x:{cx - x:.0f},y:{cy - y:.0f},scale:.4,opacity:0}},{{x:0,y:0,scale:1,opacity:1,duration:.5,ease:'power3.out'}},{n3(d)});")
            if v.get("copy", True):
                self.js.append(f"tl.set('#{i} .copy',{{opacity:{0 if k == mid else 1}}},0);")
        self.html.append("</div>")
        if intro == "clone":
            self.sfx += [(tc, "whoosh", -10), (tc + 0.2, "shimmer", -14)]
        if intro == "zoomout":
            zi = int(v.get("zoom_index", mid))
            r, c = divmod(zi, cols)
            fx = (x0 + c * (cw + gap) + cw / 2) / W
            fy = (y0 + r * (ch + gap) + ch / 2) / H
            s0 = min(W / cw, H / ch) * 0.92
            tz = self.t(v.get("t_zoom"), self.D * 0.5)
            self.js.append(f"tl.set('#wall',{self.cam_state(fx, fy, s0)},0);")
            self.js.append(f"tl.to('#wall',{{...{self.cam_state(fx, fy, s0 * 1.06)},duration:{n3(tz)},ease:'none'}},0);")
            self.js.append(f"tl.to('#wall',{{scale:1,x:0,y:0,duration:1.3,ease:'power3.inOut'}},{n3(tz)});")
            self.js.append(f"tl.to('#wall',{{scale:1.05,duration:{n3(max(.4, self.T - tz - 1.3))},ease:'none'}},{n3(tz + 1.3)});")
        else:
            self.js.append(f"tl.fromTo('#wall',{{scale:1}},{{scale:{v.get('zoom', 1.08)},duration:{n3(self.T)},ease:'none'}},0);")
        vn = v.get("vanish")
        if vn:
            tv = self.t(vn.get("t"), self.D * 0.5)
            dv = float(vn.get("dur", 1.6))
            for j, k in enumerate(order):
                tt = tv + dv * j / len(order)
                self.js.append(f"tl.to('#tl{k}',{{scale:.2,opacity:0,filter:'hue-rotate(90deg) brightness(2)',duration:.18,ease:'power2.in'}},{n3(tt)});")
            self.sfx.append((tv, "glitch", -10))
        if odd:
            to = self.t(odd.get("t", self.D * 0.6))
            oi = f"tl{odd_idx}"
            self.js.append(f"tl.to('#wall .tile:not(#{oi})',{{filter:'grayscale(1) brightness(.35)',duration:.5}},{n3(to)});")
            self.js.append(f"tl.to('#{oi}',{{scale:2.1,zIndex:5,boxShadow:'0 0 0 8px {self.acc}, 0 30px 90px #000',duration:.6,ease:'back.out(1.6)'}},{n3(to)});")
            self.js.append(f"tl.set('#{oi} .copy',{{opacity:0}},{n3(to)});")
            self.sfx.append((to, "powerup", -12))
        if v.get("title"):
            body, toks = self.rich(v["title"])
            self.html.append(f'<div id="ltitle" class="ltitle wt">{body}</div>')
            self.reveal(toks, 0.1, 0.05)

    def L_fan(self):
        v = self.v
        self.background()
        items = v["items"]
        n = len(items)
        asp = v.get("aspect", 16 / 9 if n <= 3 else 9 / 16)
        if isinstance(asp, str):
            a, b = asp.split(":")
            asp = float(a) / float(b)
        top = 210 if v.get("title") else 80
        ov = 0.86 if n > 1 else 1.0
        cw = min((W - 360) / (1 + (n - 1) * ov), (H - top - 150) * asp)
        ch = cw / asp
        self.html.append(f'<div id="fan" class="abs full fan">')
        cyc = top + (H - top - 60) / 2
        for k, it in enumerate(items):
            off = k - (n - 1) / 2
            x = W / 2 + off * cw * ov - cw / 2
            y = cyc - ch / 2 + abs(off) * 26
            rot = off * 5
            i = self.id("fc")
            inner = self.media_el(it["src"], 0, self.T, float(it.get("in", 0)), "fill")
            lab = f'<span class="flabel">{esc(it["label"])}</span>' if it.get("label") else ""
            self.html.append(f'<div id="{i}" class="fcard" style="left:{x:.0f}px;top:{y:.0f}px;width:{cw:.0f}px;height:{ch:.0f}px">{inner}{lab}</div>')
            t0 = self.t(it.get("t"), 0.25 + k * float(v.get("stagger", 0.22))) if it.get("t") is not None else 0.25 + k * float(v.get("stagger", 0.22))
            self.js.append(f"tl.fromTo('#{i}',{{y:700,rotation:{rot * 3:.1f},rotationY:{-off * 40:.0f},opacity:0}},{{y:0,rotation:{rot:.1f},rotationY:{-off * 8:.0f},opacity:1,duration:.7,ease:'power3.out'}},{n3(t0)});")
            self.js.append(f"tl.to('#{i}',{{y:{-14 if k % 2 else 14},duration:{n3(max(0.5, self.T - t0 - 0.7))},ease:'sine.inOut'}},{n3(t0 + 0.7)});")
            self.sfx.append((t0, "swish", -13))
        self.html.append("</div>")
        self.js.append(f"tl.fromTo('#fan',{{scale:.96}},{{scale:1.04,duration:{n3(self.T)},ease:'none'}},0);")
        if v.get("title"):
            body, toks = self.rich(v["title"])
            self.html.append(f'<div id="ltitle" class="ltitle">{body}</div>')
            self.reveal(toks, 0.1, 0.05)

    def L_doc(self):
        v = self.v
        self.background()
        self.html.append('<div id="doc" class="doc"><div class="dhead"><span class="dlogo"></span><span>' + esc(v.get("title", "POLICY")) +
                         '</span><span class="dnote">' + esc(v.get("note", "")) + '</span></div><div class="dname">'
                         + (f'<span id="dfrom" class="dfrom">{esc(v["from"])}<i id="dstrike"></i></span>' if v.get("from") else "")
                         + (f'<span id="dto" class="dto">{esc(v["to"])}</span>' if v.get("to") else "") + '</div><div class="dlines">')
        self.js.append("tl.fromTo('#doc',{yPercent:-50,y:900,rotation:6},{yPercent:-50,y:0,rotation:-1.5,duration:.7,ease:'power3.out'},0.05);")
        self.js.append(f"tl.to('#doc',{{rotation:0.5,y:-10,duration:{n3(self.T - 0.8)},ease:'sine.inOut'}},0.75);")
        self.sfx.append((0.05, "slide_up", -10))
        if v.get("from"):
            self.js.append("tl.fromTo('#dfrom',{opacity:0},{opacity:1,duration:.3},0.5);")
        if v.get("to"):
            tt = self.t(v.get("t_to"), 1.2)
            self.js.append(f"tl.fromTo('#dstrike',{{scaleX:0}},{{scaleX:1,duration:.3,ease:'power2.inOut'}},{n3(max(0.7, tt - 0.4))});")
            self.js.append(f"tl.to('#dfrom',{{opacity:.45,fontSize:'0.55em',duration:.3}},{n3(max(0.9, tt - 0.1))});")
            self.js.append(f"tl.fromTo('#dto',{{scale:0,opacity:0,rotation:-6}},{{scale:1,opacity:1,rotation:-2,duration:.42,ease:'back.out(2.4)'}},{n3(tt)});")
            self.sfx += [(max(0.7, tt - 0.4), "swish", -10), (tt, "stinger", -12)]
        for k, ln in enumerate(v.get("lines", [])):
            i = self.id("dl")
            t0 = self.t(ln.get("t"), 0.8 + k * 0.4) if ln.get("t") is not None else 0.8 + k * 0.4
            self.html.append(f'<div id="{i}" class="dline"><span id="{i}h" class="dhl"></span><span class="dtx">{esc(ln["text"])}</span></div>')
            self.js.append(f"tl.fromTo('#{i}',{{opacity:0,x:-40}},{{opacity:1,x:0,duration:.35}},{n3(max(0.6, t0 - 0.25))});")
            if ln.get("hl", True):
                self.js.append(f"tl.fromTo('#{i}h',{{scaleX:0}},{{scaleX:1,duration:.45,ease:'power2.inOut'}},{n3(t0)});")
                self.sfx.append((t0, "swish", -15))
        self.html.append("</div></div>")

    def L_cta(self):
        v = self.v
        self.background()
        for k, it in enumerate(v.get("items", [])):
            i = self.id("ct")
            x = [120, W - 120 - 520][k % 2]
            y = [130, 560][k // 2 % 2] if len(v["items"]) > 2 else 300
            self.html.append(f'<div id="{i}" class="ctcard" style="left:{x}px;top:{y}px">{self.media_el(it["src"], 0, self.T, float(it.get("in", 0)), "fill")}</div>')
            self.js.append(f"tl.fromTo('#{i}',{{opacity:0,y:80,rotation:{-8 if k % 2 == 0 else 8}}},{{opacity:.55,y:0,rotation:{-5 if k % 2 == 0 else 5},duration:.7,ease:'power3.out'}},{n3(0.1 + k * 0.15)});")
        body, toks = self.rich(v["text"])
        self.html.append(f'<div id="kin" class="kin lc ctak" style="font-size:{v.get("size", 120)}px">{body}</div>')
        self.reveal(toks, 0.2, 0.06)
        tc = self.t(v.get("t_click"), min(2.0, self.D * 0.4))
        self.html.append(f'''<div id="subbtn" class="subbtn"><span id="subtx">SUBSCRIBE</span></div>
<div id="bell" class="bell"><svg viewBox="0 0 100 100"><path d="M50 12c-15 0-26 12-26 28v18l-8 12h68l-8-12V40c0-16-11-28-26-28zM40 76a10 10 0 0 0 20 0" fill="#fff"/></svg></div>
<svg id="cursor" class="cursor" viewBox="0 0 40 40"><path d="M5 3L33 20L20 23L14 36Z" fill="#fff" stroke="#000" stroke-width="2.5" stroke-linejoin="round"/></svg>''')
        self.js.append(f"tl.fromTo('#subbtn',{{scale:0}},{{scale:1,duration:.45,ease:'back.out(2.2)'}},{n3(0.6)});")
        self.js.append(f"tl.fromTo('#bell',{{scale:0}},{{scale:1,duration:.4,ease:'back.out(2.2)'}},{n3(0.75)});")
        self.js.append(f"tl.fromTo('#cursor',{{x:500,y:300,opacity:0}},{{x:0,y:0,opacity:1,duration:.7,ease:'power3.inOut'}},{n3(tc - 0.7)});")
        self.js.append(f"tl.to('#cursor',{{scale:.8,duration:.08,yoyo:true,repeat:1}},{n3(tc)});")
        self.js.append(f"tl.to('#subbtn',{{scale:.92,duration:.08,yoyo:true,repeat:1}},{n3(tc)});")
        self.js.append(f"tl.to('#subbtn',{{backgroundColor:'#3f3f46',duration:.15}},{n3(tc + 0.1)});")
        self.js.append(f"tl.set('#subtx',{{textContent:'SUBSCRIBED ✓'}},{n3(tc + 0.1)});")
        self.js.append(f"tl.fromTo('#bell',{{rotation:-22}},{{immediateRender:false,rotation:22,duration:.09,repeat:7,yoyo:true,ease:'sine.inOut'}},{n3(tc + 0.35)});tl.set('#bell',{{rotation:0}},{n3(tc + 1.0)});")
        self.sfx += [(tc, "blip", -8), (tc + 0.35, "notification", -12)]
        if v.get("sub"):
            self.html.append(f'<div id="sub" class="sub ctasub">{esc(v["sub"])}</div>')
            self.js.append(f"tl.fromTo('#sub',{{opacity:0,y:20}},{{opacity:1,y:0,duration:.4}},{n3(0.9)});")

    # ---------- repo listicle layouts ("N GitHub repos that ...")
    def bg_media(self, src, media_in=0.0, blur=18, dim=0.55):
        """Blurred, darkened showcase clip behind a card (falls back to the gradient background)."""
        if not src:
            self.background()
            return
        el = self.media_el(src, 0, self.T, float(media_in), "fill", f"filter:blur({blur}px) saturate(1.2);transform:scale(1.12)")
        self.html.insert(0, f'<div id="bgm" class="abs full">{el}<div class="abs full" style="background:rgba(4,4,12,{dim})"></div></div>')
        self.js.append(f"tl.fromTo('#bgm',{{scale:1.04}},{{scale:1.14,duration:{n3(self.T)},ease:'sine.inOut'}},0);")

    def typer(self, text, t0, cps=26):
        """Typewriter spans + blinking caret. Returns (html, end_time)."""
        spans = []
        for k, ch in enumerate(text):
            i = self.id("ch")
            spans.append(f'<span id="{i}" style="opacity:0">{esc(ch) if ch != " " else "&nbsp;"}</span>')
            self.js.append(f"tl.set('#{i}',{{opacity:1}},{n3(t0 + k / cps)});")
        ci = self.id("cr")
        t1 = t0 + len(text) / cps
        reps = max(1, int((self.T - t1) / 0.5))
        self.js.append(f"tl.fromTo('#{ci}',{{opacity:1}},{{immediateRender:false,opacity:0,duration:.01,repeat:{reps},yoyo:true,repeatDelay:.5,ease:'none'}},{n3(t1)});")
        self.sfx.append((t0, "tick", -15))
        return "".join(spans) + f'<span id="{ci}" class="caret"></span>', t1

    def L_repo(self):
        v = self.v
        self.bg_media(v.get("bg"), v.get("bg_in", 0))
        n = str(v.get("n", ""))
        if n:
            self.html.append(f'<div id="rnum" class="rnum">{esc(n)}</div>')
        chips = "".join(f'<span class="rchip"><i style="background:{c.get("color", self.acc)}"></i>{esc(c["text"])}</span>'
                        for c in v.get("chips", []))
        cmd_html = ""
        if v.get("cmd"):
            tt = self.t(v.get("t_cmd"), 1.6)
            body, _ = self.typer(v["cmd"], tt + 0.35)
            cmd_html = f'<div id="rcmd" class="rcmd"><span class="pr">$</span>{body}</div>'
            self.js.append(f"tl.fromTo('#rcmd',{{opacity:0,y:30}},{{opacity:1,y:0,duration:.35,ease:'power3.out'}},{n3(tt)});")
        self.html.append('<div id="rcard" class="rcard"><div class="rhead">' + GH_SVG +
                         f'<span class="rown">{esc(v.get("owner", ""))} /</span></div><div id="rname" class="rname">{esc(v["repo"])}</div>'
                         f'<div id="rdesc" class="rdesc">{esc(v.get("desc", ""))}</div><div id="rchips" class="rchips">{chips}</div>{cmd_html}</div>')
        if n:
            self.js.append("tl.fromTo('#rnum',{scale:2.6,opacity:0,rotation:-12},{scale:1,opacity:1,rotation:-4,duration:.38,ease:'power4.in'},0.05);")
            self.js.append("tl.fromTo('#shk',{x:-16,y:10},{immediateRender:false,x:16,y:-10,duration:.04,repeat:7,yoyo:true,ease:'none'},0.43);tl.set('#shk',{x:0,y:0},0.75);")
            self.sfx.append((0.35, "impact", -6))
        self.js.append("tl.fromTo('#rcard',{opacity:0,x:260,rotationY:-28},{opacity:1,x:0,rotationY:-6,duration:.75,ease:'power3.out'},0.3);")
        self.js.append(f"tl.to('#rcard',{{rotationY:4,y:-14,duration:{n3(max(1, self.T - 1.05))},ease:'sine.inOut'}},1.05);")
        self.js.append("tl.fromTo('#rname',{opacity:0,y:40},{opacity:1,y:0,duration:.45,ease:'power3.out'},0.55);")
        self.js.append("tl.fromTo('#rdesc',{opacity:0,y:30},{opacity:1,y:0,duration:.45,ease:'power3.out'},0.8);")
        self.js.append("tl.fromTo('#rchips .rchip',{opacity:0,scale:.6},{opacity:1,scale:1,duration:.35,stagger:.12,ease:'back.out(2.4)'},1.05);")
        self.sfx.append((0.3, "whoosh", -10))

    def L_term(self):
        v = self.v
        self.bg_media(v.get("bg"), v.get("bg_in", 0), blur=v.get("blur", 22))
        if v.get("title"):
            body, toks = self.rich(v["title"])
            self.html.append(f'<div id="ttitle" class="ltitle wt">{body}</div>')
            self.reveal(toks, 0.1, 0.05)
        lines = v.get("lines") or [{"cmd": v["cmd"], "t": v.get("t_cmd")}]
        rows = []
        for k, ln in enumerate(lines):
            tt = self.t(ln.get("t"), 0.5 + k * 1.6)
            if "cmd" in ln:
                body, t1 = self.typer(ln["cmd"], tt, ln.get("cps", 24))
                ri = self.id("tr")
                rows.append(f'<div id="{ri}" class="trow"><span class="pr">$</span>{body}</div>')
                self.js.append(f"tl.fromTo('#{ri}',{{opacity:0}},{{opacity:1,duration:.12}},{n3(max(0, tt - 0.15))});")
            else:
                i = self.id("to")
                rows.append(f'<div id="{i}" class="trow tout">{esc(ln["out"])}</div>')
                self.js.append(f"tl.fromTo('#{i}',{{opacity:0,x:-20}},{{opacity:1,x:0,duration:.25}},{n3(tt)});")
        self.html.append(f'<div id="term" class="term"><div class="tbar"><i></i><i></i><i></i><span>{esc(v.get("bar", "terminal"))}</span></div>'
                         f'<div class="tbody" style="font-size:{int(v.get("size", 52))}px">{"".join(rows)}</div></div>')
        self.js.append("tl.fromTo('#term',{opacity:0,y:80,scale:.92,rotationX:18},{opacity:1,y:0,scale:1,rotationX:0,duration:.6,ease:'power3.out'},0.05);")
        self.js.append(f"tl.to('#term',{{scale:1.04,duration:{n3(max(1, self.T - 0.65))},ease:'sine.inOut'}},0.65);")
        self.sfx.append((0.05, "whoosh", -12))

    # ---------- extra layer helpers (light sweep, embers, synced reveal)
    def sweep(self, every=2.6):
        i = self.id("sw")
        self.html.append(f'<div id="{i}" class="sweep"></div>')
        n = max(1, int(self.T / every) + 1)
        self.js.append(f"tl.fromTo('#{i}',{{xPercent:-160}},{{xPercent:260,duration:{n3(every)},repeat:{n - 1},ease:'sine.inOut'}},0.1);")

    def embers(self, n=34, color="#ff5a3c"):
        import random
        rnd = random.Random(len(json.dumps(self.v, default=str)))
        for k in range(n):
            i = self.id("em")
            x, s = rnd.uniform(0, W), rnd.uniform(3, 9)
            self.html.append(f'<i id="{i}" class="ember" style="left:{x:.0f}px;top:{H + 20}px;width:{s:.1f}px;height:{s:.1f}px;background:{color}"></i>')
            d0, dur = rnd.uniform(-3, self.T), rnd.uniform(2.5, 5)
            self.js.append(f"tl.fromTo('#{i}',{{y:0,x:0,opacity:0}},{{y:{-rnd.uniform(500, 1200):.0f},x:{rnd.uniform(-160, 160):.0f},opacity:.9,duration:{n3(dur)},ease:'none',repeat:3}},{n3(max(0, d0))});")

    def synced_times(self, toks, t0=0.15):
        """Reveal time per token = when the narrator says it (sequential match), else 0.12 s after the previous."""
        out, after, prev = [], 0.0, t0 - 0.12
        for i, w, acc in toks:
            ts = self.spoken(w, after)
            if ts is None or ts - prev > 3.0:
                ts = prev + 0.12
            ts = max(ts, prev + 0.06, t0)
            if not out:
                ts = min(ts, t0)  # never open on an empty background: the first word lands at once
            out.append(ts)
            prev, after = ts, ts + 0.01
        return out

    def reveal_at(self, toks, times, style="pop"):
        for (i, w, acc), tt in zip(toks, times):
            tt = max(0.0, tt - 0.08)
            if style == "type":
                self.js.append(f"tl.fromTo('#{i}',{{opacity:0}},{{opacity:1,duration:.01}},{n3(tt)});")
            elif style == "pop":
                self.js.append(f"tl.fromTo('#{i}',{{scale:1.9,opacity:0,y:-20,filter:'blur(8px)'}},{{scale:1,opacity:1,y:0,filter:'blur(0px)',duration:.28,ease:'back.out(2.2)'}},{n3(tt)});")
            else:
                self.js.append(f"tl.fromTo('#{i}',{{y:80,opacity:0}},{{y:0,opacity:1,duration:.32,ease:'power3.out'}},{n3(tt)});")
            if acc:
                self.js.append(f"tl.fromTo('#{i}b',{{scaleX:0}},{{scaleX:1,duration:.26,ease:'power2.inOut'}},{n3(tt + (0.35 if self.v.get('style') == 'strike' else 0.12))});")
                self.js.append(f"tl.to('#{i}',{{scale:1.12,duration:.1,yoyo:true,repeat:1}},{n3(tt + 0.12)});")
        return times[-1] + 0.4 if times else 0

    # ---------- browser: a real page in a browser window; scroll, zoom into the quote, highlighter, cursor
    def L_browser(self):
        v = self.v
        self.background()
        src = v["src"]
        jp = next(c for c in (os.path.join(self.P, src), os.path.join(ROOT, src)) if os.path.exists(c))
        meta = json.load(open(jp[:-4] + ".json"))
        PW, PH, finds = meta["width"], meta["height"], meta["finds"]
        BW, BH, BAR = 1660, 930, 66
        VW, VH = BW, BH - BAR
        bl, bt = (W - BW) / 2, (H - BH) / 2 + 12
        url = v.get("url") or meta["url"].split("://", 1)[-1].split("?")[0]

        def box(key):
            bs = finds[key]
            x0, y0 = min(b[0] for b in bs), min(b[1] for b in bs)
            x1, y1 = max(b[0] + b[2] for b in bs), max(b[1] + b[3] for b in bs)
            return x0, y0, x1 - x0, y1 - y0

        def view(cx, cy, s):
            x, y = VW / 2 - cx * s, VH / 2 - cy * s
            x = min(0, max(VW - PW * s, x)) if PW * s >= VW else (VW - PW * s) / 2
            y = min(0, max(VH - PH * s, y)) if PH * s >= VH else (VH - PH * s) / 2
            return x, y

        steps = v.get("steps") or [{"find": next(iter(finds))}]
        hl_html, spot_html = [], []
        for si, st in enumerate(steps):
            for li, b in enumerate(finds[st["find"]]):
                hl_html.append(f'<div id="hl{si}_{li}" class="bhl" style="left:{b[0] - 4}px;top:{b[1] - 2}px;width:{b[2] + 8}px;height:{b[3] + 4}px"></div>')
            x, y, w, h = box(st["find"])
            spot_html.append(f'<div id="spot{si}" class="bspot" style="left:{x - 14}px;top:{y - 12}px;width:{w + 28}px;height:{h + 24}px"></div>')
        cur = ('<svg id="bcur" class="bcur" viewBox="0 0 24 24"><path d="M3 2l17 9-7.5 1.8L9 20z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>'
               '<div id="brip" class="brip"></div>')
        self.html.append(
            f'<div id="bwin" class="bwin" style="left:{bl:.0f}px;top:{bt:.0f}px;width:{BW}px;height:{BH}px">'
            f'<div class="bbar"><i></i><i></i><i></i><div class="burl"><span class="block"></span>{esc(url)}</div></div>'
            f'<div class="bview" style="width:{VW}px;height:{VH}px"><div id="bpage" class="bpage" style="width:{PW}px;height:{PH}px">'
            f'<img src="{self.asset(src)}" style="width:{PW}px;height:{PH}px;display:block">{"".join(hl_html)}{"".join(spot_html)}{cur}</div></div></div>')
        # entrance: tilted window rises in, page starts above the first quote
        x0, y0b, w0, h0 = box(steps[0]["find"])
        s0 = float(v.get("s0", min(VW / 1100, VW / PW * 1.6)))
        cx0 = x0 + w0 / 2
        sx, sy = view(cx0, max(VH / 2 / s0, y0b - float(v.get("scroll", 650))), s0)
        self.js.append(f"tl.set('#bpage',{{x:{sx:.1f},y:{sy:.1f},scale:{s0:.4f},transformOrigin:'0 0'}},0);")
        self.js.append("tl.fromTo('#bwin',{y:260,rotationX:16,rotationY:-14,scale:.82,opacity:0,transformPerspective:2200},"
                       "{y:0,rotationX:7,rotationY:-9,scale:.9,opacity:1,duration:.7,ease:'power3.out'},0);")
        self.sfx.append((0.05, "whoosh", -12))
        t_scroll = 0.35
        t_land = self.t(v.get("t_zoom"), min(1.9, self.D * 0.35))
        fx_, fy_ = view(cx0, y0b + h0 / 2, s0)
        self.js.append(f"tl.to('#bpage',{{x:{fx_:.1f},y:{fy_:.1f},duration:{n3(max(.5, t_land - t_scroll))},ease:'power2.inOut'}},{n3(t_scroll)});")
        self.js.append(f"tl.to('#bwin',{{rotationX:0,rotationY:0,scale:1,duration:{n3(max(.6, t_land - 0.2))},ease:'power2.inOut'}},0.5);")
        self.sfx.append((t_scroll, "slide_down", -16))
        prev_t = t_land
        for si, st in enumerate(steps):
            x, y, w, h = box(st["find"])
            tz = self.t(st.get("t"), prev_t) if si else t_land
            tz = max(tz, prev_t if si == 0 else prev_t + 0.4)
            s1 = float(st.get("zoom", min(VW * 0.86 / w, 3.1)))
            zx, zy = view(x + w / 2, y + h / 2, s1)
            self.js.append(f"tl.to('#bpage',{{x:{zx:.1f},y:{zy:.1f},scale:{s1:.4f},duration:.95,ease:'power3.inOut'}},{n3(tz)});")
            self.sfx.append((tz, "whoosh", -14))
            if si:
                self.js.append(f"tl.to('#spot{si - 1}',{{opacity:0,duration:.3}},{n3(tz)});")
            self.js.append(f"tl.fromTo('#spot{si}',{{opacity:0}},{{opacity:1,duration:.5}},{n3(tz + 0.5)});")
            th = self.t(st.get("t_hl"), tz + 0.75) if st.get("t_hl") else tz + 0.75
            for li, b in enumerate(finds[st["find"]]):
                d = max(0.25, min(0.7, b[2] / 900))
                self.js.append(f"tl.fromTo('#hl{si}_{li}',{{scaleX:0}},{{scaleX:1,duration:{n3(d)},ease:'power1.inOut'}},{n3(th)});")
                th += d
            self.sfx.append((tz + 0.75, "swish", -15))
            # slow drift along the quote while it is read (keeps the frame alive)
            dx = -min(80, w * s1 * 0.04)
            self.js.append(f"tl.to('#bpage',{{x:'+={dx:.1f}',y:'-=10',duration:2.6,ease:'sine.inOut'}},{n3(tz + 0.95)});")
            if si == 0 and v.get("cursor", True):
                cx, cy = x + min(w * 0.35, 120), y + h + 6
                cs = 26 / s1
                self.js.append(f"tl.set('#bcur',{{width:{cs:.2f},height:{cs:.2f},x:{cx + 220 / s1:.1f},y:{cy + 160 / s1:.1f},opacity:0}},0);")
                self.js.append(f"tl.to('#bcur',{{x:{cx:.1f},y:{cy:.1f},opacity:1,duration:.55,ease:'power2.out'}},{n3(tz + 0.55)});")
                self.js.append(f"tl.set('#brip',{{left:{cx - 18 / s1:.1f},top:{cy - 18 / s1:.1f},width:{36 / s1:.2f},height:{36 / s1:.2f}}},0);")
                self.js.append(f"tl.fromTo('#brip',{{scale:.2,opacity:.9}},{{scale:2.4,opacity:0,duration:.45,ease:'power2.out'}},{n3(tz + 1.1)});")
                self.js.append(f"tl.to('#bcur',{{opacity:0,duration:.3}},{n3(tz + 2.2)});")
                self.sfx.append((tz + 1.1, "tick", -10))
            prev_t = tz
        self.js.append(f"tl.to('#bwin',{{scale:1.025,duration:{n3(max(.5, self.T - prev_t - 1))},ease:'none'}},{n3(prev_t + 1)});")

    # ---------- bars: big before/after columns with counters and a slam stamp
    def L_bars(self):
        v = self.v
        self.background()
        bars = v["bars"]
        n = len(bars)
        top = 250
        if v.get("title"):
            body, toks = self.rich(v["title"])
            self.html.append(f'<div class="ltitle">{body}</div>')
            self.reveal(toks, 0.05, 0.04)
        self.pill_label(v.get("label"), 0.05, 150, 60 if v.get("title") else 90, center=False)
        vmax = float(v.get("max", max(b["value"] for b in bars)))
        area_l, area_r, base, maxh = 300, W - 300, 930, 540
        bw = min(420, (area_r - area_l) / n - 120)
        gap = ((area_r - area_l) - n * bw) / max(1, n - 1) if n > 1 else 0
        tops = []
        for k, b in enumerate(bars):
            i = self.id("bar")
            x = area_l + k * (bw + gap) if n > 1 else (W - bw) / 2
            h = maxh * b["value"] / vmax
            col = TONES.get(b.get("tone", "red"), b.get("tone"))
            t0 = self.t(b.get("t"), 0.4 + k * 0.6) if b.get("t") is not None else 0.4 + k * 0.6
            self.html.append(
                f'<div id="{i}" class="bcol" style="left:{x:.0f}px;top:{base - h:.0f}px;width:{bw:.0f}px;height:{h:.0f}px;'
                f'background:linear-gradient(180deg,{col},{col}88);box-shadow:0 0 60px {col}55"></div>'
                f'<div id="{i}v" class="bval" style="left:{x - 60:.0f}px;width:{bw + 120:.0f}px;top:{base - h - 130:.0f}px">'
                f'<span id="{i}c">0</span><span class="bsuf">{esc(b.get("suffix", ""))}</span></div>'
                f'<div id="{i}l" class="blab" style="left:{x - 60:.0f}px;width:{bw + 120:.0f}px;top:{base + 22}px">{esc(b["label"])}'
                + (f'<div class="bsub">{esc(b["sub"])}</div>' if b.get("sub") else "") + "</div>")
            self.js.append(f"tl.fromTo('#{i}',{{scaleY:0,transformOrigin:'50% 100%'}},{{scaleY:1,duration:.9,ease:'power3.out'}},{n3(t0)});")
            self.js.append(f"tl.fromTo('#{i}v',{{opacity:0,y:{h:.0f}}},{{opacity:1,y:0,duration:.9,ease:'power3.out'}},{n3(t0)});")
            self.js.append(f"tl.fromTo('#{i}l',{{opacity:0,y:30}},{{opacity:1,y:0,duration:.4}},{n3(t0)});")
            self.js.append(f"(()=>{{const p={{v:0}};tl.to(p,{{v:{b['value']},duration:.9,ease:'power3.out',onUpdate:()=>{{document.getElementById('{i}c').textContent=Math.round(p.v).toLocaleString('en-US');}}}},{n3(t0)});}})();")
            self.sfx += [(t0, "slide_up", -12), (t0 + 0.85, "pop", -12)]
            tops.append((x + bw / 2, base - h - 150))
        st = v.get("stamp")
        if st:
            ts = self.t(st.get("t"), self.D * 0.6)
            if len(tops) >= 2:
                (ax, ay), (bx, by) = tops[0], tops[-1]
                self.html.append(f'<svg id="barr" class="abs full" viewBox="0 0 {W} {H}"><path d="M{ax:.0f} {ay:.0f} Q{(ax + bx) / 2:.0f} {min(ay, by) - 220:.0f} {bx - 40:.0f} {by - 10:.0f}" '
                                 f'stroke="{self.acc}" stroke-width="12" stroke-dasharray="1 26" stroke-linecap="round" fill="none"/></svg>')
                self.js.append(f"tl.fromTo('#barr',{{opacity:0,clipPath:'inset(0 100% 0 0)'}},{{opacity:1,clipPath:'inset(0 0% 0 0)',duration:.5,ease:'power2.out'}},{n3(ts - 0.5)});")
            sx, sy = tops[-1] if tops else (W / 2, H / 2)
            self.html.append(f'<div id="bstamp" class="bstamp" style="left:{min(W - 230, sx + 330):.0f}px;top:{max(300, sy + 120):.0f}px">{esc(st["text"])}</div>')
            self.js.append(f"tl.fromTo('#bstamp',{{xPercent:-50,yPercent:-50,scale:3.4,rotation:-26,opacity:0}},{{xPercent:-50,yPercent:-50,scale:1,rotation:-10,opacity:1,duration:.3,ease:'power4.in'}},{n3(ts)});")
            self.js.append(f"tl.fromTo('#shk',{{x:-20,y:12}},{{immediateRender:false,x:20,y:-12,duration:.04,repeat:9,yoyo:true,ease:'none'}},{n3(ts + 0.3)});tl.set('#shk',{{x:0,y:0}},{n3(ts + 0.7)});")
            self.sfx.append((ts + 0.25, "impact", -5))

    # ---------- timeline: a line that draws itself; each event pops on its spoken date
    def L_timeline(self):
        v = self.v
        self.background()
        ev = v["events"]
        n = len(ev)
        if v.get("title"):
            body, toks = self.rich(v["title"])
            self.html.append(f'<div class="ltitle wt">{body}</div>')
            self.reveal(toks, 0.05, 0.04)
        x0, x1, ly = 190, W - 190, 585
        self.html.append(f'<div class="tline" style="left:{x0}px;top:{ly - 4}px;width:{x1 - x0}px"></div>'
                         f'<div id="tfill" class="tline tfill" style="left:{x0}px;top:{ly - 4}px;width:{x1 - x0}px"></div><div id="tpulse" class="tpulse" style="top:{ly - 14}px"></div>')
        self.js.append("tl.set('#tfill',{scaleX:0,transformOrigin:'0 50%'},0);")
        xs = [x0 + (x1 - x0) * (k + 0.5) / n for k in range(n)]
        prev = 0.2
        for k, e in enumerate(ev):
            i = self.id("te")
            t0 = self.t(e.get("t"), 0.5 + k * 0.9) if e.get("t") is not None else 0.5 + k * 0.9
            t0 = max(t0, prev + 0.3)
            col = TONES.get(e.get("tone", "red"), e.get("tone"))
            up = k % 2 == 0
            cw = min(400, (x1 - x0) / n - 30)
            cy = ly - 330 if up else ly + 70
            self.html.append(f'<div id="{i}n" class="tnode" style="left:{xs[k] - 26:.0f}px;top:{ly - 26}px;border-color:{col}"></div>'
                             f'<div id="{i}s" class="tstem" style="left:{xs[k] - 2:.0f}px;top:{(cy + 260) if up else (ly + 26):.0f}px;height:{(ly - 26 - cy - 260) if up else (cy - ly - 26):.0f}px;background:{col}"></div>'
                             f'<div id="{i}" class="tcard" style="left:{xs[k] - cw / 2:.0f}px;top:{cy:.0f}px;width:{cw:.0f}px;border-color:{col}">'
                             f'<div class="tdate" style="background:{col}">{esc(e["date"])}</div><div class="ttext">{esc(e["text"])}</div></div>')
            frac = (xs[k] - x0) / (x1 - x0)
            self.js.append(f"tl.to('#tfill',{{scaleX:{frac:.4f},duration:{n3(min(0.8, max(0.3, t0 - prev)))},ease:'power2.inOut'}},{n3(max(prev, t0 - 0.6))});")
            self.js.append(f"tl.fromTo('#{i}n',{{scale:0}},{{scale:1,duration:.35,ease:'back.out(3)'}},{n3(t0)});")
            self.js.append(f"tl.fromTo('#{i}s',{{scaleY:0,transformOrigin:'50% {'100%' if up else '0%'}'}},{{scaleY:1,duration:.25}},{n3(t0 + 0.1)});")
            self.js.append(f"tl.fromTo('#{i}',{{y:{40 if up else -40},opacity:0,scale:.85}},{{y:0,opacity:1,scale:1,duration:.45,ease:'back.out(1.8)'}},{n3(t0 + 0.2)});")
            self.js.append(f"tl.to('#{i}',{{boxShadow:'0 0 60px {col}aa',duration:.3,yoyo:true,repeat:1}},{n3(t0 + 0.6)});")
            self.sfx.append((t0, "pop", -11))
            prev = t0
        self.js.append(f"tl.to('#tfill',{{scaleX:1,duration:.8,ease:'power2.inOut'}},{n3(prev + 0.6)});")
        self.js.append(f"tl.fromTo('#tpulse',{{x:{x0}}},{{x:{x1},duration:2.2,repeat:{int(self.T / 2.2)},ease:'none'}},0.3);")
        self.js.append(f"tl.fromTo('#cam',{{x:40}},{{x:-40,duration:{n3(self.T)},ease:'none'}},0);")

    # ---------- camera helper for full-frame images: centre point (fx, fy) at scale s
    @staticmethod
    def cam_state(fx, fy, s):
        return f"{{scale:{s:.3f},x:{-(fx - 0.5) * W * s:.1f},y:{-(fy - 0.5) * H * s:.1f}}}"

    def count_js(self, el, v0, v1, t0, dur, decimals=0, fmt=None, ease="power3.out"):
        f = fmt or (f"p.v.toFixed({decimals})" if decimals else "Math.round(p.v).toLocaleString('en-US')")
        self.js.append(f"(()=>{{const p={{v:{v0}}};tl.to(p,{{v:{v1},duration:{n3(dur)},ease:'{ease}',onUpdate:()=>{{document.getElementById('{el}').textContent={f};}}}},{n3(t0)});}})();")

    # ---------- split: 2-4 panels in ONE frame; each panel lands when its fact is spoken
    def L_split(self):
        v = self.v
        self.background()
        panels = v["panels"]
        n = len(panels)
        style = v.get("style", "cols")
        gap = 16
        top = 0
        if v.get("logo"):
            top = 230
            self.html.append(f'<img id="slogo" class="slogo" src="{self.asset(v["logo"])}">')
            self.js.append("tl.fromTo('#slogo',{xPercent:-50,y:-60,opacity:0,scale:.7},{xPercent:-50,y:0,opacity:1,scale:1,duration:.6,ease:'back.out(1.7)'},0.05);")
        if v.get("header"):
            top = max(top, 190)
            body, toks = self.rich(v["header"]["text"])
            self.html.append(f'<div class="shead">{body}</div>')
            self.reveal(toks, self.t(v["header"].get("t"), 0.1), 0.05)
        boxes = []
        if style == "rows":
            ph = (H - top - gap * (n + 1)) / n
            boxes = [(gap * 2, top + gap + k * (ph + gap), W - gap * 4, ph) for k in range(n)]
        elif style == "angle":
            boxes = [(0, 0, W, H)] * n
        else:
            pw = (W - gap * (n + 1)) / n
            boxes = [(gap + k * (pw + gap), top + gap, pw, H - top - gap * 2) for k in range(n)]
        for k, p in enumerate(panels):
            i = self.id("sp")
            x, y, w, h = boxes[k]
            t0 = self.t(p.get("t"), 0.15 + k * 0.3) if p.get("t") is not None else 0.15 + k * 0.3
            t_in = max(0.0, t0 - 0.25) if v.get("enter") == "ontime" else min(max(0.0, t0 - 0.25), 0.05 + k * 0.18)
            tone = TONES.get(p.get("tone", "white"), p.get("tone", "#fff"))
            clip = ""
            cx0, cw0 = 0, w
            if style == "angle":
                clip = ("clip-path:polygon(0 0,57% 0,43% 100%,0 100%);" if k == 0 else "clip-path:polygon(57% 0,100% 0,100% 100%,43% 100%);")
                cx0, cw0 = (60, 820) if k == 0 else (W - 880, 820)
            bg = ""
            if p.get("src"):
                fit = p.get("fit", "cover")
                bg = (f'<div class="spbg" id="{i}bg"><img src="{self.asset(p["src"])}" style="object-fit:{fit};object-position:{p.get("pos", "50% 30%")}"></div>'
                      f'<div class="spdim" style="background:linear-gradient(180deg,rgba(0,0,0,{p.get("dim", .35)}) 0%,rgba(0,0,0,{min(.92, p.get("dim", .35) + .45)}) 100%)"></div>')
            num = ""
            if "value" in p:
                num = (f'<div class="spnum" style="color:{tone}"><span class="pre">{esc(p.get("prefix", ""))}</span><span id="{i}n">{esc(p.get("from_text", "0"))}</span>'
                       f'<span class="suf">{esc(p.get("suffix", ""))}</span></div>')
            if p.get("big"):
                num = f'<div class="spbig" id="{i}g" style="color:{tone};font-size:{int(p.get("big_size", 420))}px">{esc(p["big"])}</div>'
            old = ""
            if p.get("to"):
                old = f'<div class="spold" id="{i}o"><span>{esc(p.get("prefix", ""))}{esc(p["to"].get("old_text", ""))}{esc(p.get("suffix", ""))}</span><i id="{i}os"></i></div>'
            lab = f'<div class="splab">{self.rich(p["label"], "stok")[0]}</div>' if p.get("label") else ""
            sub = f'<div class="spsub">{esc(p["sub"])}</div>' if p.get("sub") else ""
            stamp = ""
            if p.get("stamp"):
                sc = TONES.get(p["stamp"].get("tone", "green"), "#22c55e")
                stamp = f'<div class="spstamp" id="{i}s" style="color:{sc};border-color:{sc}">{esc(p["stamp"]["text"])}</div>'
            badge = ""
            if p.get("to") and p["to"].get("badge"):
                badge = f'<div class="spbadge" id="{i}b">{esc(p["to"]["badge"])}</div>'
            chip = f'<img class="splogo" src="{self.asset(p["logo"])}">' if p.get("logo") else ""
            content = f'<div class="spc" style="left:{cx0}px;width:{cw0}px">{chip}{old}{num}{lab}{sub}{stamp}</div>{badge}'
            self.html.append(f'<div id="{i}" class="spanel{" spa" if style == "angle" else ""}" style="left:{x:.0f}px;top:{y:.0f}px;width:{w:.0f}px;height:{h:.0f}px;{clip}border-color:{tone}55">{bg}{content}</div>')
            # entrance
            if style == "angle":
                dx = -1 if k == 0 else 1
                self.js.append(f"tl.fromTo('#{i}',{{x:{dx * 700},opacity:0}},{{x:0,opacity:1,duration:.6,ease:'power3.out'}},{n3(t_in)});")
            elif style == "rows":
                self.js.append(f"tl.fromTo('#{i}',{{xPercent:{-100 if k % 2 == 0 else 100},opacity:0}},{{xPercent:0,opacity:1,duration:.55,ease:'power3.out'}},{n3(t_in)});")
            else:
                self.js.append(f"tl.fromTo('#{i}',{{yPercent:110,opacity:0}},{{yPercent:0,opacity:1,duration:.55,ease:'power3.out'}},{n3(t_in)});")
            if t_in < t0 - 0.3:
                self.js.append(f"tl.fromTo('#{i} .spc',{{opacity:0,y:40}},{{opacity:1,y:0,duration:.35,ease:'power3.out'}},{n3(t0 - 0.05)});")
            if p.get("src"):
                self.js.append(f"tl.fromTo('#{i}bg',{{scale:1.04}},{{scale:1.18,duration:{n3(self.T)},ease:'none'}},0);")
            if "value" in p:
                self.count_js(f"{i}n", float(p.get("from", 0)), float(p["value"]), t0, float(p.get("count", 1.1)), int(p.get("decimals", 0)))
            if p.get("big"):
                self.js.append(f"tl.fromTo('#{i}g',{{scale:2.4,opacity:0}},{{scale:1,opacity:1,duration:.4,ease:'power4.out'}},{n3(t0)});")
            if p.get("to"):
                tt = self.t(p["to"].get("t"), t0 + 1.5)
                self.js.append(f"tl.set('#{i}o',{{opacity:0}},0);tl.to('#{i}o',{{opacity:1,duration:.01}},{n3(tt - 0.02)});")
                self.js.append(f"tl.fromTo('#{i}os',{{scaleX:0}},{{scaleX:1,duration:.25,ease:'power2.out'}},{n3(tt)});")
                self.count_js(f"{i}n", float(p["value"]), float(p["to"]["value"]), tt, 0.7, int(p.get("decimals", 0)))
                self.js.append(f"tl.to('#{i} .spnum',{{color:'{TONES['red']}',scale:1.12,duration:.25,yoyo:true,repeat:1}},{n3(tt)});tl.set('#{i} .spnum',{{color:'{TONES['red']}'}},{n3(tt + 0.5)});")
                if p["to"].get("badge"):
                    self.js.append(f"tl.fromTo('#{i}b',{{scale:3,rotation:-30,opacity:0}},{{scale:1,rotation:-10,opacity:1,duration:.3,ease:'power4.in'}},{n3(tt + 0.45)});")
                    self.sfx.append((tt + 0.7, "impact", -9))
            if p.get("stamp"):
                ts = self.t(p["stamp"].get("t"), t0 + 0.5)
                self.js.append(f"tl.fromTo('#{i}s',{{scale:2.6,rotation:-18,opacity:0}},{{scale:1,rotation:-6,opacity:1,duration:.28,ease:'power4.in'}},{n3(ts)});")
        if style == "angle":
            self.html.append('<div id="sdiv" class="sdiv"></div>')
            self.js.append("tl.fromTo('#sdiv',{scaleY:0},{scaleY:1,duration:.5,ease:'power3.out'},0.1);")
        b = v.get("badge")
        if b:
            tb = self.t(b.get("t"), self.D * 0.4)
            self.html.append(f'<div id="sbadge" class="sbadge"><div class="sbv">{esc(b["text"])}</div><div class="sbs">{esc(b.get("sub", ""))}</div></div>')
            self.js.append(f"tl.fromTo('#sbadge',{{xPercent:-50,yPercent:-50,scale:0,rotation:-12}},{{xPercent:-50,yPercent:-50,scale:1,rotation:-4,duration:.45,ease:'back.out(2.2)'}},{n3(tb)});")
            self.js.append(f"tl.to('.spbg',{{filter:'brightness(.45) saturate(.6)',duration:.4}},{n3(tb)});")

    # ---------- calendar: wall | desk | tearoff | strip
    def month_grid(self, year, month, mark=()):
        import calendar as _cal
        cal = _cal.Calendar(firstweekday=6)
        cells = []
        for d in cal.itermonthdays(year, month):
            cls = "cd" + (" cmk" if d in mark else "") + ("" if d else " ce")
            cells.append(f'<div class="{cls}">{d if d else ""}</div>')
        heads = "".join(f'<div class="ch">{x}</div>' for x in "SMTWTFS")
        return f'<div class="cgrid">{heads}{"".join(cells)}</div>'

    def L_calendar(self):
        import calendar as _cal
        import datetime as _dt
        v = self.v
        self.background()
        st = v.get("style", "wall")
        MN = [m.upper() for m in _cal.month_name]
        if st == "wall":
            y, m = int(v["year"]), int(v["month"])
            self.html.append(f'<div id="cal" class="cwall"><div class="crings"><i></i><i></i></div><div class="chead"><span>{MN[m]}</span><b>{y}</b></div>{self.month_grid(y, m, v.get("mark", []))}</div>')
            self.js.append("tl.fromTo('#cal',{xPercent:-50,yPercent:-50,rotationX:-95,transformPerspective:1800,transformOrigin:'50% 0%',opacity:0},{xPercent:-50,yPercent:-50,rotationX:0,opacity:1,duration:.8,ease:'back.out(1.3)'},0.05);")
            self.js.append(f"tl.fromTo('#cal .cd',{{opacity:0,scale:.5}},{{opacity:1,scale:1,duration:.3,stagger:.012,ease:'back.out(2)'}},0.5);")
            self.js.append(f"tl.to('#cal',{{rotation:-2,scale:1.06,duration:{n3(self.T - 0.9)},ease:'sine.inOut'}},0.9);")
            if v.get("stamp"):
                ts = self.t(v["stamp"].get("t"), 1.4)
                self.html.append(f'<div id="cstamp" class="cstamp">{esc(v["stamp"]["text"])}</div>')
                self.js.append(f"tl.fromTo('#cstamp',{{xPercent:-50,yPercent:-50,scale:3,rotation:-28,opacity:0}},{{xPercent:-50,yPercent:-50,scale:1,rotation:-12,opacity:1,duration:.3,ease:'power4.in'}},{n3(ts)});")
                self.js.append(f"tl.fromTo('#shk',{{x:-16,y:9}},{{immediateRender:false,x:16,y:-9,duration:.04,repeat:7,yoyo:true,ease:'none'}},{n3(ts + 0.3)});tl.set('#shk',{{x:0,y:0}},{n3(ts + 0.62)});")
                self.sfx.append((ts + 0.25, "impact", -8))
        elif st == "desk":
            y, m = int(v["year"]), int(v["month"])
            py, pm = (y, m - 1) if m > 1 else (y - 1, 12)
            tf = self.t(v.get("t_flip"), 0.5)
            self.html.append('<div id="desk" class="cdesk">'
                             f'<div class="cdpage" id="cdn"><div class="cdm">{MN[m][:3]}</div><div class="cdy">{y}</div>{self.month_grid(y, m, v.get("mark", []))}</div>'
                             f'<div class="cdpage cdold" id="cdo"><div class="cdm">{MN[pm][:3]}</div><div class="cdy">{py}</div>{self.month_grid(py, pm)}</div>'
                             '<div class="cdbind"></div></div>')
            self.js.append("tl.fromTo('#desk',{y:500,rotation:8,opacity:0},{y:0,rotation:-3,opacity:1,duration:.5,ease:'power3.out'},0);")
            self.js.append(f"tl.to('#cdo',{{rotationX:105,transformPerspective:1600,transformOrigin:'50% 0%',opacity:0,duration:.55,ease:'power2.in'}},{n3(tf)});")
            self.js.append(f"tl.to('#desk',{{rotation:2,scale:1.1,duration:{n3(max(.5, self.T - tf))},ease:'sine.inOut'}},{n3(tf)});")
            self.sfx.append((tf, "swish", -12))
            if v.get("label"):
                self.pill_label(v["label"], tf + 0.4, 150, 110, center=False)
        elif st == "tearoff":
            d0 = _dt.date.fromisoformat(v["from"])
            d1 = _dt.date.fromisoformat(v["to"])
            days = (d1 - d0).days
            n = int(v.get("pages", 14))
            dates = [d0 + _dt.timedelta(days=round(days * k / n)) for k in range(n)] + [d1]
            t0 = self.t(v.get("t"), 0.4)
            t1 = self.t(v.get("t_end"), self.D * 0.6)
            pages = []
            for k, d in enumerate(reversed(dates)):
                last = k == 0
                pages.append(f'<div class="tpg{" tlast" if last else ""}" id="tp{len(dates) - 1 - k}"><div class="tpm">{MN[d.month][:3]} {d.year}</div>'
                             f'<div class="tpd">{d.day}</div><div class="tpw">{_cal.day_name[d.weekday()].upper()}</div>'
                             + ('<svg class="tcirc" viewBox="0 0 300 300"><path id="tcp" d="M150 20 C240 18 285 80 280 155 C275 235 210 285 140 280 C60 275 18 215 22 140 C26 70 90 28 175 30" fill="none" stroke="#ff2a2a" stroke-width="14" stroke-linecap="round"/></svg>' if last else "")
                             + "</div>")
            self.html.append(f'<div id="pad" class="tpad"><div class="tpadtop"></div>{"".join(pages)}</div>'
                             f'<div id="tcount" class="tcount"><span id="tcn">{days}</span><small>DAYS LEFT</small></div>')
            self.js.append("tl.fromTo('#pad',{y:400,opacity:0},{y:0,opacity:1,duration:.5,ease:'power3.out'},0);")
            self.js.append("tl.fromTo('#tcount',{x:200,opacity:0},{x:0,opacity:1,duration:.5,ease:'power3.out'},0.2);")
            step = (t1 - t0) / max(1, len(dates) - 1)
            for k in range(len(dates) - 1):
                tk = t0 + k * step
                self.js.append(f"tl.to('#tp{k}',{{y:-260,x:{(-1) ** k * 220},rotation:{(-1) ** k * 35},opacity:0,duration:.35,ease:'power2.in'}},{n3(tk)});")
            # page k leaves at t0+k*step and date k+1 shows ~0.35 s later: count linearly from date 1 to the last date
            nflip = len(dates) - 1
            self.count_js("tcn", (d1 - dates[1]).days, 0, t0 + 0.35, max(0.1, (nflip - 1) * step), ease="none")
            self.sfx += [(t0 + k * step, "swish", -20) for k in range(0, len(dates) - 1, 3)]
            self.js.append("tl.set('#tcp',{strokeDasharray:1000,strokeDashoffset:1000},0);")
            self.js.append(f"tl.to('#tcp',{{strokeDashoffset:0,duration:.6,ease:'power2.out'}},{n3(t1 + 0.25)});")
            self.js.append(f"tl.to('#pad',{{scale:1.12,duration:{n3(max(.4, self.T - t1))},ease:'power2.out'}},{n3(t1 + 0.2)});")
            self.sfx.append((t1 + 0.25, "clock", -14))
        elif st == "strip":
            items = v["items"]
            n = len(items)
            cw, gap = 360, 60
            x0 = (W - n * cw - (n - 1) * gap) / 2
            self.html.append(f'<div id="sline" class="sline" style="left:{x0 + cw / 2:.0f}px;width:{(n - 1) * (cw + gap):.0f}px"></div>')
            self.js.append("tl.set('#sline',{scaleX:0,transformOrigin:'0 50%'},0);")
            for k, it in enumerate(items):
                i = self.id("cs")
                t0 = self.t(it.get("t"), 0.2 + k * 0.35) if it.get("t") is not None else 0.2 + k * 0.35
                y, m = int(it["year"]), int(it["month"])
                col = TONES.get(it.get("tone", "red"), "#ef4444")
                self.html.append(f'<div id="{i}" class="cmini" style="left:{x0 + k * (cw + gap):.0f}px"><div class="cmh" style="background:{col}">{MN[m][:3]}</div>'
                                 f'<div class="cmy">{y}</div>{self.month_grid(y, m)}<div class="cmt">{esc(it.get("text", ""))}</div></div>')
                self.js.append(f"tl.fromTo('#{i}',{{y:120,rotation:{(-1) ** k * 8},opacity:0}},{{y:0,rotation:{(-1) ** k * 2},opacity:1,duration:.5,ease:'back.out(1.6)'}},{n3(t0)});")
                if k:
                    self.js.append(f"tl.to('#sline',{{scaleX:{k / (n - 1):.3f},duration:.35}},{n3(t0)});")
            self.js.append(f"tl.fromTo('#cam',{{x:30}},{{x:-30,duration:{n3(self.T)},ease:'none'}},0);")
        if v.get("title"):
            body, toks = self.rich(v["title"])
            self.html.append(f'<div class="ltitle wt">{body}</div>')
            self.reveal(toks, 0.1, 0.05)

    # ---------- photo: real person photo, name lower third, optional second card
    def L_photo(self):
        v = self.v
        src = self.asset(v["src"])
        self.html.append(f'<div id="phbg" class="abs full phbg"><img src="{src}"></div><div class="abs full phshade"></div>'
                         f'<div id="phf" class="phframe"><img src="{src}" style="object-position:{v.get("pos", "50% 20%")}"></div>')
        self.js.append(f"tl.fromTo('#phbg',{{scale:1.25}},{{scale:1.4,duration:{n3(self.T)},ease:'none'}},0);")
        self.js.append("tl.fromTo('#phf',{x:300,rotation:6,opacity:0},{x:0,rotation:2,opacity:1,duration:.7,ease:'power3.out'},0.05);")
        self.js.append(f"tl.fromTo('#phf img',{{scale:1.02}},{{scale:1.14,duration:{n3(self.T)},ease:'none'}},0);")
        tn = self.t(v.get("t_name"), 0.6)
        self.html.append(f'<div id="phn" class="phname"><div class="phbar"></div><div class="phnm">{esc(v["name"])}</div><div id="phr" class="phrole">{esc(v.get("role", ""))}</div></div>')
        self.js.append(f"tl.fromTo('#phn .phbar',{{scaleY:0}},{{scaleY:1,duration:.3,ease:'power3.out'}},{n3(tn)});")
        self.js.append(f"tl.fromTo('#phn .phnm',{{x:-60,opacity:0}},{{x:0,opacity:1,duration:.45,ease:'power3.out'}},{n3(tn + 0.1)});")
        self.js.append(f"tl.fromTo('#phr',{{x:-60,opacity:0}},{{x:0,opacity:1,duration:.45,ease:'power3.out'}},{n3(tn + 0.25)});")
        c = v.get("card")
        if c:
            tc = self.t(c.get("t"), self.D * 0.5)
            self.html.append(f'<div id="phc" class="phcard"><img src="{self.asset(c["src"])}"><div class="phcl">{esc(c.get("label", ""))}</div></div>')
            self.js.append(f"tl.fromTo('#phc',{{x:-900,rotation:-14}},{{x:0,rotation:-4,duration:.6,ease:'back.out(1.4)'}},{n3(tc)});")
            self.js.append(f"tl.to('#phn',{{opacity:0,y:40,duration:.3}},{n3(tc)});")

    # ---------- progress: a six-month grind bar that fails
    def L_progress(self):
        v = self.v
        self.background()
        months = v.get("months", [])
        t_fail = self.t(v.get("t_fail"), self.D * 0.7)
        if v.get("title"):
            body, toks = self.rich(v["title"])
            self.html.append(f'<div class="ltitle">{body}</div>')
            self.reveal(toks, 0.05, 0.04)
        ticks = "".join(f'<div class="pgt" style="left:{k / max(1, len(months) - 1) * 100:.1f}%"><i></i><span>{esc(m)}</span></div>' for k, m in enumerate(months))
        self.html.append(f'<div id="pg" class="pgwrap"><div class="pgbar"><div id="pgf" class="pgfill"></div></div>{ticks}'
                         f'<div class="pgnum"><span id="pgn">0</span><small>{esc(v.get("unit", ""))}</small></div></div>'
                         f'<div id="pgfail" class="pgfail">{esc(v.get("fail_text", "WRONG FORMAT"))}</div>')
        self.js.append("tl.fromTo('#pg',{opacity:0,y:80},{opacity:1,y:0,duration:.5,ease:'power3.out'},0.1);")
        self.js.append(f"tl.fromTo('#pgf',{{scaleX:0,transformOrigin:'0 50%'}},{{scaleX:{v.get('fill', 0.86)},duration:{n3(max(.5, t_fail - 0.4))},ease:'power1.inOut'}},0.4);")
        self.count_js("pgn", 0, float(v["value"]) * v.get("fill", 0.86), 0.4, max(.5, t_fail - 0.4))
        self.js.append(f"tl.to('#pgf',{{background:'#ef4444',boxShadow:'0 0 50px #ef4444',duration:.15}},{n3(t_fail)});")
        self.js.append(f"tl.fromTo('#cam',{{x:-30,filter:'hue-rotate(80deg) saturate(3)'}},{{immediateRender:false,x:0,filter:'hue-rotate(0deg) saturate(1)',duration:.35,ease:'steps(6)'}},{n3(t_fail)});")
        self.js.append(f"tl.fromTo('#pgfail',{{xPercent:-50,scale:2.6,rotation:-16,opacity:0}},{{xPercent:-50,scale:1,rotation:-5,opacity:1,duration:.3,ease:'power4.in'}},{n3(t_fail + 0.1)});")
        self.sfx.append((t_fail, "glitch", -9))

    # ---------- build
    def build(self):
        self.pre_js = []
        self.need_lottie = False
        getattr(self, "L_" + self.v.get("layout", "kinetic"))()
        self.callouts()
        self.fx()
        self.js.append(f"tl.fromTo('#cam',{{scale:1}},{{scale:1.025,duration:{n3(self.T)},ease:'none'}},0);")
        sx = self.v.get("sfx", True)
        if sx is False:
            self.sfx = []
        elif isinstance(sx, list):  # keep only these effect names
            self.sfx = [c for c in self.sfx if c[1] in sx]
        return self.page()

    def page(self):
        acc = self.acc
        fonts = "".join(f"@font-face{{font-family:'{n}';src:url(assets/{f})}}" for n, f in
                        (("Anton", "Anton-Regular.ttf"), ("PopX", "Poppins-ExtraBold.ttf"), ("PopS", "Poppins-SemiBold.ttf")))
        css = CSS.replace("$ACC", acc).replace("$W", str(W)).replace("$H", str(H))
        libs = '<script src="assets/gsap.min.js"></script>' + ('<script src="assets/lottie.min.js"></script>' if self.need_lottie else "")
        return f"""<!doctype html><html><head><meta charset="utf-8"><style>{fonts}{css}</style></head><body>
<div id="root" class="{"light" if self.v.get("palette") == "paper" else ""}" data-composition-id="root" data-width="{W}" data-height="{H}" data-start="0" data-duration="{n3(self.T)}">
<div id="shk" class="abs full"><div id="cam" class="abs full">
{chr(10).join(self.html)}
</div></div><div id="flash" class="abs full flash"></div>
{libs}
<script>
{chr(10).join(self.pre_js)}
const tl=gsap.timeline({{paused:true}});
{chr(10).join(self.js)}
tl.set({{}},{{}},{n3(self.T)});
window.__timelines={{root:tl}};
</script></div></body></html>"""


CSS = r"""
html,body{margin:0;background:#000}
#root{position:relative;width:$Wpx;height:$Hpx;overflow:hidden;background:#000;font-family:PopX,sans-serif;color:#fff}
.abs{position:absolute}.full{left:0;top:0;width:100%;height:100%}
#cam{transform-origin:50% 50%}
.flash{background:#fff;opacity:0;pointer-events:none}
.blob{position:absolute;width:1300px;height:1300px;border-radius:50%}
.grid{position:absolute;left:-20%;right:-20%;bottom:-10%;height:70%;transform:perspective(700px) rotateX(62deg);transform-origin:50% 100%;
 background-image:linear-gradient(rgba(255,255,255,.07) 2px,transparent 2px),linear-gradient(90deg,rgba(255,255,255,.07) 2px,transparent 2px);
 background-size:90px 90px;-webkit-mask-image:linear-gradient(to top,#000 10%,transparent 85%)}
.dust{position:absolute;border-radius:50%;background:#fff}
.label{position:absolute;display:inline-flex;align-items:center;gap:14px;padding:12px 30px 12px 22px;border-radius:999px;background:$ACC;color:#000;
 font:28px/1 PopX;letter-spacing:3px;text-transform:uppercase;box-shadow:0 10px 30px rgba(0,0,0,.4)}
.label.lc{left:50%;top:170px;margin-left:0;transform-origin:50% 50%;translate:-50% 0}
.ldot{width:14px;height:14px;border-radius:50%;background:#000}
.kin{position:absolute;font-family:Anton;line-height:1.08;text-transform:uppercase;letter-spacing:1px;text-shadow:0 10px 40px rgba(0,0,0,.55)}
.kin.lc{left:120px;right:120px;top:50%;translate:0 -50%;text-align:center}
.kin.ll{left:150px;right:200px;top:50%;translate:0 -42%;text-align:left}
.kin .icon{margin:0 auto 26px}
.kin.ll .icon{margin:0 0 26px}
.ln{white-space:nowrap}
.tok,.itok,.ctok,.stok{display:inline-block;position:relative;margin:0 .05em}
.acc{color:#000;padding:0 .12em}
.acc .bar{position:absolute;left:0;right:0;top:.06em;bottom:.02em;background:$ACC;border-radius:.08em;transform-origin:0 50%;z-index:0;box-shadow:0 8px 30px rgba(0,0,0,.35)}
.acc .tx{position:relative;z-index:1}
.sub{font:44px/1.3 PopS;text-transform:none;color:#e5e7eb;margin-top:34px;letter-spacing:0;text-shadow:0 4px 20px rgba(0,0,0,.6)}
.icon{display:block}.icon svg{width:100%;height:100%;overflow:visible}
.bigq{position:absolute;right:-60px;top:-160px;font:1300px/1 Anton;color:#fff;opacity:0}
.qn{font:40px/1 PopX;letter-spacing:12px;color:$ACC;margin-bottom:34px}
.stat{position:absolute;left:50%;top:47%;width:760px;height:760px;margin:-380px 0 0 -380px;display:flex;flex-direction:column;align-items:center;justify-content:center}
.ring{position:absolute;inset:0}
.num{font:190px/1 Anton;color:#fff;text-shadow:0 10px 50px rgba(0,0,0,.6)}.num .suf,.num .pre{color:$ACC}
.unit{font:46px/1 PopX;letter-spacing:10px;margin-top:6px;color:#fff}
.statsub{position:absolute;left:0;right:0;bottom:60px;text-align:center;margin:0}
.tw{position:absolute;inset:0}
.tblk{position:absolute;display:flex;align-items:center;gap:26px;padding:0 30px;border-radius:22px;border:3px solid #fff;background:linear-gradient(180deg,rgba(255,255,255,.14),rgba(255,255,255,.05));box-shadow:0 18px 40px rgba(0,0,0,.45);color:#fff;backdrop-filter:none}
.tnum{flex:none;width:78px;height:78px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:900 46px/1 Anton;color:#0b0d12}
.ttx{flex:1;font-family:Anton;text-transform:uppercase;letter-spacing:.5px;line-height:1.02}
.tsub{font:600 26px/1.2 PopS,PopX,sans-serif;text-transform:none;opacity:.8;margin-top:6px;letter-spacing:0}
.tlogos{display:flex;gap:14px;align-items:center}
.tlogo{height:100%;border-radius:14px;box-shadow:0 6px 18px rgba(0,0,0,.35)}
.tcrown{background:linear-gradient(180deg,#FFD400,#F59E0B);color:#111;border-color:#FFE680;justify-content:center;text-align:center}
.tcrown .ttx{color:#111}
.ltitle{position:absolute;left:150px;right:150px;top:70px;font:84px/1.1 Anton;text-transform:uppercase;text-shadow:0 8px 30px rgba(0,0,0,.5)}
.ltitle.wt{text-align:center;top:46px;font-size:78px}
.item{position:absolute;display:flex;align-items:center;gap:34px;padding:0 40px;box-sizing:border-box;border-radius:28px;
 background:linear-gradient(100deg,rgba(255,255,255,.12),rgba(255,255,255,.04));border:2px solid rgba(255,255,255,.14);font-family:PopX;backdrop-filter:blur(6px)}
.numb{flex:none;width:1.6em;height:1.6em;border-radius:50%;background:$ACC;color:#000;display:flex;align-items:center;justify-content:center;font:1.1em/1 Anton}
.item .icon{flex:none}
.itx{line-height:1.15}
.vs{position:absolute;left:50%;top:50%;width:150px;height:150px;margin:-75px;border-radius:50%;background:#fff;color:#000;font:64px/150px Anton;text-align:center;z-index:3;box-shadow:0 20px 60px rgba(0,0,0,.6)}
.cpanel{position:absolute;top:130px;width:780px;height:820px;border-radius:36px;border:4px solid;background:rgba(10,10,20,.72);overflow:hidden}
.cphead{display:flex;align-items:center;gap:24px;padding:30px 38px;font:76px/1 Anton;color:#fff;text-transform:uppercase}
.cphead .icon{flex:none;background:#fff;border-radius:50%}
.cpbody{padding:56px 50px}
.crow{display:flex;align-items:center;gap:26px;font:58px/1.15 PopX;margin:0 0 46px}
.cdot{flex:none;width:20px;height:20px;border-radius:50%}
.mwrap img,.mwrap video,.fill{width:100%;height:100%;object-fit:cover;display:block}
.shade{background:linear-gradient(180deg,rgba(0,0,0,.35) 0%,rgba(0,0,0,0) 30%,rgba(0,0,0,0) 55%,rgba(0,0,0,.7) 100%)}
.lower{position:absolute;left:110px;bottom:200px;padding-left:34px;font:92px/1.05 Anton;text-transform:uppercase;text-shadow:0 8px 30px rgba(0,0,0,.7);max-width:1500px}
.lbar{position:absolute;left:0;top:4px;bottom:4px;width:12px;background:$ACC;border-radius:6px;transform-origin:50% 0}
.scan{position:absolute;left:0;right:0;top:0;height:9%;background:linear-gradient(180deg,rgba(255,40,40,0),rgba(255,40,40,.55) 50%,rgba(255,40,40,0));mix-blend-mode:screen}
.scangrid{background-image:linear-gradient(rgba(255,60,60,.18) 1px,transparent 1px),linear-gradient(90deg,rgba(255,60,60,.18) 1px,transparent 1px);background-size:60px 60px}
.stamp{position:absolute;left:50%;top:46%;translate:-50% -50%;z-index:6}
.stin{border:16px solid #ff2a2a;border-radius:24px;padding:10px 50px 18px;background:rgba(255,42,42,.12);box-shadow:0 0 0 6px rgba(255,42,42,.35) inset,0 0 80px rgba(255,0,0,.45)}
.stin span{font:200px/1 Anton;color:#ff2a2a;letter-spacing:6px;text-shadow:5px 0 0 rgba(0,255,255,.35),-5px 0 0 rgba(255,0,80,.5)}
.tile{position:absolute;border-radius:16px;overflow:hidden;box-shadow:0 14px 40px rgba(0,0,0,.6);border:3px solid rgba(255,255,255,.85);background:#111}
.tile img{width:100%;height:100%;object-fit:cover;display:block}
.copy{position:absolute;right:10px;top:10px;font:18px/1 PopX;letter-spacing:2px;padding:6px 12px;border-radius:8px;background:#ef4444;color:#fff}
.fan{perspective:1800px}
.fcard{position:absolute;border-radius:28px;overflow:hidden;border:6px solid #fff;box-shadow:0 40px 90px rgba(0,0,0,.65);background:#111;transform-style:preserve-3d}
.flabel{position:absolute;left:18px;top:18px;padding:10px 20px;border-radius:999px;background:#fff;color:#000;font:28px/1 PopX}
.doc{position:absolute;left:50%;top:50%;width:1380px;margin-left:-690px;padding-bottom:40px;border-radius:26px;background:#fbfbf7;color:#111;box-shadow:0 50px 120px rgba(0,0,0,.6);overflow:hidden}
.dhead{display:flex;align-items:center;gap:20px;padding:30px 50px;background:#111;color:#fff;font:40px/1 PopX;letter-spacing:3px}
.dlogo{width:60px;height:42px;border-radius:12px;background:#ff0033;position:relative}
.dlogo:after{content:"";position:absolute;left:24px;top:11px;border-left:18px solid #fff;border-top:10px solid transparent;border-bottom:10px solid transparent}
.dnote{margin-left:auto;font:24px/1 PopS;letter-spacing:1px;color:#aaa;text-transform:none}
.dname{padding:56px 64px 24px;font:138px/1.05 Anton;text-transform:uppercase;display:flex;flex-direction:column;gap:10px;align-items:flex-start}
.dfrom{position:relative;color:#111}
#dstrike{position:absolute;left:-2%;right:-2%;top:52%;height:12px;background:#e11d48;transform-origin:0 50%;border-radius:6px}
.dto{color:#e11d48;display:inline-block}
.dlines{padding:10px 64px;overflow:hidden}
.dline{position:relative;font:52px/1.25 PopX;margin:0 0 26px;display:inline-block;clear:both;float:left}
.dhl{position:absolute;left:-10px;right:-10px;top:12%;bottom:4%;background:#fde047;transform-origin:0 50%;border-radius:6px;z-index:0}
.dtx{position:relative;z-index:1}
.co{position:absolute;z-index:8;white-space:nowrap}
.co-pill{padding:16px 34px 18px;border-radius:999px;background:#fff;color:#111;font:44px/1 PopX;box-shadow:0 16px 40px rgba(0,0,0,.45)}
.co-tag{padding:14px 26px;border-radius:14px;background:#111;color:#fff;font:38px/1 PopX;border:3px solid $ACC;box-shadow:0 16px 40px rgba(0,0,0,.45)}
.co-big{font:120px/1 Anton;text-transform:uppercase;color:#fff;-webkit-text-stroke:10px #000;paint-order:stroke fill;text-shadow:0 12px 40px rgba(0,0,0,.6)}
.co-big .acc{color:#000;-webkit-text-stroke:0}
.ctcard{position:absolute;width:520px;height:292px;border-radius:22px;overflow:hidden;border:5px solid #fff;filter:blur(1.5px)}
.ctak{top:38%}
.subbtn{position:absolute;left:50%;top:68%;translate:-50% -50%;padding:26px 70px;border-radius:16px;background:#ff0033;color:#fff;font:56px/1 PopX;letter-spacing:2px;box-shadow:0 20px 60px rgba(255,0,51,.45)}
.bell{position:absolute;left:calc(50% + 330px);top:68%;width:110px;height:110px;margin-top:-55px;transform-origin:50% 10%}
.cursor{position:absolute;left:calc(50% + 120px);top:calc(68% + 10px);width:80px;height:80px;filter:drop-shadow(0 6px 10px rgba(0,0,0,.6))}
.ctasub{position:absolute;left:0;right:0;top:82%;text-align:center}
.rnum{position:absolute;left:90px;top:50%;margin-top:-330px;font:560px/1 Anton;color:transparent;-webkit-text-stroke:8px $ACC;text-shadow:0 30px 80px rgba(0,0,0,.5);z-index:2}
.rcard{position:absolute;left:640px;top:50%;width:1120px;margin-top:-300px;padding:56px 64px 60px;box-sizing:border-box;border-radius:34px;
 background:linear-gradient(160deg,rgba(22,27,34,.96),rgba(13,17,23,.96));border:2px solid rgba(255,255,255,.14);box-shadow:0 60px 140px rgba(0,0,0,.7);transform:perspective(1600px);z-index:3}
.rhead{display:flex;align-items:center;gap:22px;font:44px/1 PopS;color:#8b949e}
.gh{width:64px;height:64px}
.rname{font:110px/1.05 PopX;color:#fff;margin:18px 0 22px;letter-spacing:-2px;white-space:nowrap}
.rdesc{font:46px/1.3 PopS;color:#c9d1d9}
.rchips{display:flex;flex-wrap:wrap;gap:18px;margin-top:36px}
.rchip{display:inline-flex;align-items:center;gap:14px;padding:12px 26px;border-radius:999px;background:rgba(255,255,255,.08);border:2px solid rgba(255,255,255,.16);font:34px/1 PopS;color:#e6edf3}
.rchip i{width:20px;height:20px;border-radius:50%}
.rcmd{margin-top:40px;padding:24px 30px;border-radius:18px;background:#010409;border:2px solid rgba(255,255,255,.12);font:42px/1.2 "DejaVu Sans Mono",monospace;color:#e6edf3;white-space:nowrap}
.pr{color:$ACC;margin-right:22px}
.caret{display:inline-block;width:.55em;height:1em;vertical-align:-.15em;background:$ACC;margin-left:4px}
.term{position:absolute;left:50%;top:56%;width:1480px;margin-left:-740px;margin-top:-170px;border-radius:26px;overflow:hidden;background:rgba(1,4,9,.94);
 border:2px solid rgba(255,255,255,.16);box-shadow:0 60px 140px rgba(0,0,0,.75);transform:perspective(1600px)}
.tbar{display:flex;align-items:center;gap:14px;padding:22px 28px;background:rgba(255,255,255,.06);font:28px/1 PopS;color:#8b949e}
.tbar i{width:22px;height:22px;border-radius:50%;background:#ff5f57}.tbar i:nth-child(2){background:#febc2e}.tbar i:nth-child(3){background:#28c840}
.tbar span{margin-left:18px}
.tbody{padding:40px 48px 50px;font:52px/1.5 "DejaVu Sans Mono",monospace;color:#e6edf3}
.trow{white-space:nowrap}.tout{color:#7ee787;font-size:42px}
.slogo{position:absolute;left:50%;top:60px;height:120px}
.shead{position:absolute;left:0;right:0;top:46px;text-align:center;font:84px/1.1 Anton;text-transform:uppercase;text-shadow:0 8px 30px rgba(0,0,0,.5);z-index:5}
.spanel{position:absolute;overflow:hidden;border-radius:30px;border:3px solid;background:rgba(12,16,28,.9);box-shadow:0 40px 90px rgba(0,0,0,.55)}
.spanel.spa{border:none;border-radius:0;background:#0b0f1a}
.spbg{position:absolute;inset:0}.spbg img{width:100%;height:100%;display:block}
.spdim{position:absolute;inset:0}
.spc{position:absolute;top:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 30px;box-sizing:border-box}
.spnum{font:170px/1 Anton;text-shadow:0 10px 40px rgba(0,0,0,.6)}.spnum .suf,.spnum .pre{font-size:.62em;margin:0 6px}
.spbig{font:420px/0.9 Anton;text-shadow:0 20px 60px rgba(0,0,0,.6)}
.spold{position:relative;font:70px/1 Anton;color:#94a3b8;margin-bottom:10px}
.spold i{position:absolute;left:-6%;right:-6%;top:48%;height:10px;background:#ef4444;transform-origin:0 50%;border-radius:5px}
.splogo{width:min(86%,560px);height:auto;border-radius:22px;box-shadow:0 18px 50px rgba(0,0,0,.55);margin-bottom:34px}
.splab{font:54px/1.1 PopX;color:#fff;margin-top:14px;text-transform:uppercase;letter-spacing:1px}
.splab .acc{color:#000}
.spsub{font:32px/1.25 PopS;color:#cbd5e1;margin-top:12px}
.spstamp{margin-top:30px;padding:10px 34px 14px;border:10px solid;border-radius:18px;font:86px/1 Anton;letter-spacing:3px;background:rgba(0,0,0,.25)}
.spbadge{position:absolute;right:40px;top:40px;padding:6px 28px 10px;border:9px solid #ff2a2a;border-radius:16px;color:#ff2a2a;font:110px/1 Anton;background:rgba(255,42,42,.12);box-shadow:0 0 50px rgba(255,0,0,.45);z-index:4}
.sdiv{position:absolute;left:50%;top:-5%;width:14px;height:110%;margin-left:-7px;background:$ACC;transform:rotate(8.5deg);box-shadow:0 0 50px $ACC;z-index:6}
.sbadge{position:absolute;left:50%;top:50%;z-index:9;padding:30px 70px 36px;border-radius:36px;background:#ff2a2a;text-align:center;box-shadow:0 40px 120px rgba(0,0,0,.7)}
.sbv{font:240px/1 Anton;color:#fff}.sbs{font:40px/1.1 PopX;color:#fff;margin-top:6px}
.cwall{position:absolute;left:50%;top:52%;width:1040px;padding-bottom:40px;border-radius:26px;background:#fbfaf7;color:#111;box-shadow:0 60px 140px rgba(0,0,0,.7);overflow:visible}
.crings{position:absolute;left:0;right:0;top:-26px;display:flex;justify-content:space-around}.crings i{width:26px;height:64px;border-radius:13px;background:#9ca3af;box-shadow:inset 0 -6px 0 #6b7280}
.chead{display:flex;justify-content:space-between;align-items:baseline;padding:44px 64px 24px;background:#dc2626;color:#fff;border-radius:26px 26px 0 0}
.chead span{font:110px/1 Anton;letter-spacing:4px}.chead b{font:70px/1 Anton;opacity:.85}
.cgrid{display:grid;grid-template-columns:repeat(7,1fr);gap:8px;padding:22px 50px 0}
.ch{font:28px/1 PopX;color:#9ca3af;text-align:center;padding-bottom:8px}
.cd{font:46px/1.6 PopX;text-align:center;border-radius:14px;color:#111}.ce{visibility:hidden}
.cmk{background:#dc2626;color:#fff}
.cstamp{position:absolute;left:50%;top:58%;padding:14px 50px 20px;border:16px solid #ff2a2a;border-radius:24px;font:130px/1 Anton;color:#ff2a2a;background:rgba(255,255,255,.65);white-space:nowrap;z-index:7;box-shadow:0 0 60px rgba(255,0,0,.35)}
.cdesk{position:absolute;left:50%;top:50%;width:760px;height:820px;margin:-410px 0 0 -380px}
.cdpage{position:absolute;inset:0;border-radius:20px;background:#111827;color:#fff;box-shadow:0 50px 120px rgba(0,0,0,.6);overflow:hidden;border:3px solid #374151}
.cdpage .cgrid{padding:10px 40px}.cdpage .cd{color:#e5e7eb;font-size:36px}.cdpage .ch{color:#6b7280}
.cdold{background:#1f2937}
.cdm{font:190px/1 Anton;color:$ACC;text-align:center;padding-top:60px;letter-spacing:6px}
.cdy{font:60px/1 PopX;text-align:center;color:#fff;margin:4px 0 20px;letter-spacing:12px}
.cdbind{position:absolute;left:30px;right:30px;top:-14px;height:28px;border-radius:14px;background:#6b7280}
.tpad{position:absolute;left:50%;top:50%;width:640px;height:760px;margin:-380px 0 0 -460px}
.tpadtop{position:absolute;left:-10px;right:-10px;top:-40px;height:80px;border-radius:16px;background:#1f2937;z-index:50;box-shadow:0 10px 30px rgba(0,0,0,.5)}
.tpg{position:absolute;inset:0;border-radius:0 0 22px 22px;background:#fff;color:#111;text-align:center;box-shadow:0 30px 80px rgba(0,0,0,.5);border-top:10px dashed #d1d5db}
.tpm{font:58px/1 PopX;color:#dc2626;padding-top:70px;letter-spacing:4px}
.tpd{font:380px/1 Anton;margin-top:20px}
.tpw{font:40px/1 PopS;color:#6b7280;letter-spacing:8px}
.tlast .tpd{color:#dc2626}
.tcirc{position:absolute;left:50%;top:150px;width:470px;height:470px;margin-left:-235px}
.tcount{position:absolute;left:calc(50% + 260px);top:50%;margin-top:-130px;text-align:left}
.tcount span{display:block;font:230px/1 Anton;color:#fff;text-shadow:0 10px 40px rgba(0,0,0,.6)}
.tcount small{font:44px/1 PopX;letter-spacing:8px;color:$ACC}
.sline{position:absolute;top:540px;height:8px;background:$ACC;border-radius:4px;box-shadow:0 0 30px $ACC}
.cmini{position:absolute;top:300px;width:360px;padding-bottom:20px;border-radius:22px;background:#fbfaf7;color:#111;box-shadow:0 40px 90px rgba(0,0,0,.6);overflow:hidden}
.cmh{font:78px/1.25 Anton;color:#fff;text-align:center;letter-spacing:6px}
.cmy{font:34px/1 PopX;text-align:center;margin:12px 0 4px;letter-spacing:6px}
.cmini .cgrid{padding:6px 18px;gap:2px}.cmini .cd{font-size:20px;line-height:1.5}.cmini .ch{font-size:16px}
.cmt{font:24px/1.2 PopS;padding:10px 20px 0;text-align:center;color:#374151}
.phbg img{width:100%;height:100%;object-fit:cover;filter:blur(40px) brightness(.35) saturate(1.2)}
.phshade{background:radial-gradient(80% 90% at 70% 50%,rgba(0,0,0,0),rgba(0,0,0,.6))}
.phframe{position:absolute;right:170px;top:80px;width:620px;height:900px;border-radius:30px;overflow:hidden;border:8px solid #fff;box-shadow:0 60px 140px rgba(0,0,0,.7)}
.phframe img{width:100%;height:100%;object-fit:cover}
.phname{position:absolute;left:150px;top:600px;padding-left:40px}
.phbar{position:absolute;left:0;top:6px;bottom:6px;width:14px;background:#ff0033;border-radius:7px;transform-origin:50% 0}
.phnm{font:140px/1 Anton;text-transform:uppercase;color:#fff;text-shadow:0 10px 40px rgba(0,0,0,.6)}
.phrole{font:48px/1.2 PopX;color:#e5e7eb;margin-top:12px}
.phcard{position:absolute;left:110px;top:250px;width:860px;border-radius:24px;overflow:hidden;border:6px solid #fff;box-shadow:0 50px 120px rgba(0,0,0,.7);background:#fff}
.phcard img{width:100%;display:block}.phcl{font:30px/1 PopX;color:#111;padding:18px 24px}
.pgwrap{position:absolute;left:200px;right:200px;top:520px}
.pgbar{height:70px;border-radius:35px;background:rgba(255,255,255,.12);overflow:hidden;border:3px solid rgba(255,255,255,.25)}
.pgfill{height:100%;background:linear-gradient(90deg,#2563eb,#22d3ee);border-radius:35px}
.pgt{position:absolute;top:84px;width:0}.pgt i{position:absolute;left:-2px;top:0;width:4px;height:22px;background:rgba(255,255,255,.5)}
.pgt span{position:absolute;left:-60px;width:120px;top:32px;text-align:center;font:30px/1 PopX;color:#cbd5e1;letter-spacing:2px}
.pgnum{position:absolute;right:0;top:-190px;font:150px/1 Anton;color:#fff}.pgnum small{font:36px/1 PopX;letter-spacing:6px;color:$ACC;margin-left:16px}
.pgfail{position:absolute;left:50%;top:760px;padding:10px 46px 16px;border:12px solid #ff2a2a;border-radius:20px;font:100px/1 Anton;color:#ff2a2a;background:rgba(255,42,42,.12);white-space:nowrap}
.light .kin,.light .ltitle,.light .shead{color:#111;text-shadow:none}
.light .sub{color:#374151;text-shadow:none}
.light .grid{background-image:linear-gradient(rgba(0,0,0,.06) 2px,transparent 2px),linear-gradient(90deg,rgba(0,0,0,.06) 2px,transparent 2px)}
.light .dust{background:#111}
.strike .acc{color:inherit}.strike .acc .bar{top:44%;bottom:auto;height:.13em;background:#ff2a2a;box-shadow:none;z-index:2}
.kimg{display:block;margin:0 auto 34px;height:180px}
.ic-pause{display:block}
.sweep{position:absolute;top:-20%;left:0;width:38%;height:140%;background:linear-gradient(100deg,rgba(255,255,255,0) 0%,rgba(255,255,255,.16) 50%,rgba(255,255,255,0) 100%);transform:skewX(-18deg);mix-blend-mode:screen;pointer-events:none;z-index:4}
.ember{position:absolute;border-radius:50%;filter:blur(1px);box-shadow:0 0 12px currentColor;z-index:4}
.bwin{position:absolute;border-radius:22px;overflow:hidden;background:#fff;box-shadow:0 70px 160px rgba(0,0,0,.75),0 0 0 2px rgba(255,255,255,.18);transform-style:preserve-3d}
.bbar{height:66px;display:flex;align-items:center;gap:12px;padding:0 24px;background:#e8eaed;border-bottom:1px solid #d0d3d8}
.bbar i{width:18px;height:18px;border-radius:50%;background:#ff5f57}.bbar i:nth-child(2){background:#febc2e}.bbar i:nth-child(3){background:#28c840}
.burl{margin-left:26px;flex:1;height:40px;border-radius:20px;background:#fff;display:flex;align-items:center;gap:12px;padding:0 22px;font:24px/1 PopS;color:#3c4043}
.block{width:14px;height:16px;border-radius:3px;background:#5f6368}
.bview{position:relative;overflow:hidden;background:#fff}
.bpage{position:absolute;left:0;top:0;transform-origin:0 0}
.bhl{position:absolute;background:#ffe14a;mix-blend-mode:multiply;border-radius:3px;transform-origin:0 50%;transform:scaleX(0)}
.bspot{position:absolute;border-radius:8px;box-shadow:0 0 0 4000px rgba(15,18,30,.42);opacity:0;pointer-events:none}
.bcur{position:absolute;left:0;top:0;opacity:0;overflow:visible;filter:drop-shadow(0 2px 2px rgba(0,0,0,.4))}
.brip{position:absolute;border-radius:50%;border:2px solid #2563eb;opacity:0}
.bcol{position:absolute;border-radius:22px 22px 6px 6px}
.bval{position:absolute;text-align:center;font:120px/1 Anton;color:#fff;text-shadow:0 10px 40px rgba(0,0,0,.6)}
.bsuf{color:$ACC;margin-left:8px;font-size:.6em}
.blab{position:absolute;text-align:center;font:40px/1.1 PopX;letter-spacing:2px;text-transform:uppercase;color:#fff}
.bsub{font:28px/1.2 PopS;letter-spacing:0;text-transform:none;color:#cbd5e1;margin-top:8px}
.bstamp{position:absolute;padding:8px 40px 14px;border:12px solid #ff2a2a;border-radius:20px;font:130px/1 Anton;color:#ff2a2a;background:rgba(255,42,42,.12);box-shadow:0 0 70px rgba(255,0,0,.45);z-index:6;white-space:nowrap}
.tline{position:absolute;height:8px;border-radius:4px;background:rgba(255,255,255,.14)}
.tfill{background:linear-gradient(90deg,$ACC,#ff3b3b);box-shadow:0 0 30px rgba(255,80,60,.6)}
.tpulse{position:absolute;left:0;width:28px;height:28px;margin-left:-14px;border-radius:50%;background:#fff;box-shadow:0 0 40px 12px rgba(255,255,255,.5);opacity:.55}
.tnode{position:absolute;width:44px;height:44px;border-radius:50%;background:#0b0f1a;border:8px solid;box-sizing:border-box;z-index:3}
.tstem{position:absolute;width:4px}
.tcard{position:absolute;box-sizing:border-box;padding:24px 26px 28px;height:260px;border-radius:24px;border:3px solid;background:rgba(10,14,26,.88);box-shadow:0 30px 70px rgba(0,0,0,.5)}
.tdate{display:inline-block;padding:10px 20px;border-radius:12px;font:30px/1 PopX;color:#000;letter-spacing:2px;margin-bottom:18px}
.ttext{font:36px/1.2 PopX;color:#fff}
.bigic{position:absolute;z-index:7;filter:drop-shadow(0 20px 40px rgba(0,0,0,.6))}
.statchips{position:absolute;left:0;right:0;bottom:70px;display:flex;justify-content:center;gap:30px}
.schip{padding:20px 36px;border-radius:20px;background:rgba(10,14,26,.8);border:3px solid $ACC;font:44px/1 Anton;color:#fff;letter-spacing:1px;text-align:center}
.schip small{display:block;font:20px/1 PopS;letter-spacing:2px;color:#cbd5e1;margin-top:8px}
"""


# ---------------------------------------------------------------- media prep + render
def dense_keyframes(src, bdir):
    """HyperFrames seeks video per frame: give it an all-30fps, keyframe-every-second copy."""
    key = hashlib.md5((src + str(os.path.getmtime(src))).encode()).hexdigest()[:10]
    out = os.path.join(bdir, "hfmedia", f"{os.path.splitext(os.path.basename(src))[0]}_{key}.mp4")
    if not os.path.exists(out):
        os.makedirs(os.path.dirname(out), exist_ok=True)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src, "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "17",
                        "-r", str(FPS), "-g", str(FPS), "-keyint_min", str(FPS), "-pix_fmt", "yuv420p", "-movflags", "+faststart", out], check=True)
    return out


def anim_webm(src, P, bdir):
    path = next((c for c in (os.path.join(P, src), os.path.join(ROOT, src)) if os.path.exists(c)), None)
    if not path:
        raise FileNotFoundError(src)
    if path.endswith(".webm"):
        return path
    key = hashlib.md5((path + str(os.path.getmtime(path))).encode()).hexdigest()[:10]
    out = os.path.join(bdir, "anim", f"{os.path.splitext(os.path.basename(path))[0]}_{key}")
    if not os.path.exists(out + ".webm"):
        os.makedirs(os.path.dirname(out), exist_ok=True)
        subprocess.run(["node", os.path.join(ROOT, "tools", "anim_render.mjs"), "--in", path, "--out", out + ".mov"], check=True)
    return out + ".webm"


def render_motion(v, D, tail, words, brand, P, bdir, tval, out):
    """Build the HyperFrames page for visual v and render it to out (mp4 with a silent stereo track). Returns sfx cues."""
    sc = Scene(v, D, tail, words, brand, P, bdir, tval)
    page = sc.build()
    d = out[:-4] + "_hf"
    if os.path.exists(d):
        shutil.rmtree(d)
    os.makedirs(os.path.join(d, "assets"))
    nm = os.path.join(ROOT, "node_modules")
    shutil.copy(os.path.join(nm, "gsap", "dist", "gsap.min.js"), os.path.join(d, "assets"))
    if sc.need_lottie:
        shutil.copy(os.path.join(nm, "lottie-web", "build", "player", "lottie.min.js"), os.path.join(d, "assets"))
    for f in ("Anton-Regular.ttf", "Poppins-ExtraBold.ttf", "Poppins-SemiBold.ttf"):
        shutil.copy(os.path.join(FONTS, f), os.path.join(d, "assets", f))
    for k, src in sc.assets.items():
        os.symlink(src, os.path.join(d, "assets", k))
    with open(os.path.join(d, "index.html"), "w") as f:
        f.write(page)
    raw = out[:-4] + ".raw.mp4"
    env = dict(os.environ)
    env.setdefault("CHROME_PATH", "/opt/pw-browsers/chromium")
    r = subprocess.run([NODE_BIN, "render", d, "-o", raw, "--quiet", "-q", "looks", "--workers", "2"], env=env,
                       stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    if r.returncode != 0 or not os.path.exists(raw):
        print(r.stdout[-3000:])
        raise RuntimeError(f"hyperframes render failed for {out}")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", raw, "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo",
                    "-map", "0:v", "-map", "1:a", "-t", f"{D + tail:.3f}", "-c:v", "libx264", "-preset", "veryfast", "-crf", "17",
                    "-pix_fmt", "yuv420p", "-r", str(FPS), "-c:a", "pcm_s16le", out], check=True)
    os.remove(raw)
    return sc.sfx


def motion_sfx(v, D, words, brand, P, bdir, tval):
    """Recompute sfx cues for a cached segment without rendering."""
    sc = Scene(v, D, 0, words, brand, P, bdir, tval)
    try:
        sc.build()
    except Exception:
        return []
    return sc.sfx
