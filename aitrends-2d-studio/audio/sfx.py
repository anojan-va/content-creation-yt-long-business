"""audio/sfx.py — procedural sound-effects library (no downloads, no API keys).

  python audio/sfx.py --list                      names + descriptions
  python audio/sfx.py --demo build/sfx_demo       render every effect to WAV for auditioning
  python audio/sfx.py --make whoosh --out w.wav [--dur 0.8] [--seed 3]

Every effect returns stereo float32 at 48 kHz, peak-normalised to about -1 dBFS.
In story/shots.json a cue looks like {"at": 0.25, "name": "whoosh", "gain": -8, "dur": 0.7, "seed": 2}
("at" is seconds from the shot start; "gain" in dB; dur/seed/pitch are optional).
"""
import argparse, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from dsp import (SR, secs, t_axis, noise, lp, hp, bp, sweep_filter, env_adsr, expdec, sine, osc, stereo, as_stereo,
                 reverb, delay, fade, normalize, midi_hz, rng, write_wav)

LIB = {}
def sfx(desc, dur=1.0):
    def deco(fn):
        LIB[fn.__name__] = {"fn": fn, "desc": desc, "dur": dur}; return fn
    return deco


def _thump(n, f0=150, f1=42, tau=0.25, click=0.3, seed=0):
    t = t_axis(n); f = f1 + (f0 - f1) * np.exp(-t / 0.04)
    x = sine(f, n) * expdec(n, tau)
    x[: secs(0.004)] += noise(secs(0.004), seed) * click
    return x


@sfx("air whoosh past camera / quick movement", 0.7)
def whoosh(dur=0.7, seed=1, pitch=1.0, **_):
    n = secs(dur); x = noise(n, seed)
    y = sweep_filter(x, 300 * pitch, 3500 * pitch, q=1.6, curve=0.8) * np.sin(np.pi * np.linspace(0, 1, n)) ** 1.6
    y += sweep_filter(noise(n, seed + 1), 120 * pitch, 900 * pitch, q=0.9) * np.sin(np.pi * np.linspace(0, 1, n)) ** 2 * 0.6
    return normalize(fade(stereo(y, 0, 0.6)), -2)


@sfx("short sharp swish (arm swing, card flick, whip pan)", 0.3)
def swish(dur=0.3, seed=2, pitch=1.0, **_):
    n = secs(dur); y = sweep_filter(noise(n, seed), 1200 * pitch, 6000 * pitch, q=2.0, curve=0.6) * np.sin(np.pi * np.linspace(0, 1, n) ** 0.7) ** 2
    return normalize(fade(stereo(y, 0, 0.3)), -3)


@sfx("deep cinematic boom / impact with tail", 2.5)
def impact(dur=2.5, seed=3, pitch=1.0, **_):
    n = secs(dur); x = _thump(n, 120 * pitch, 32 * pitch, 0.6, 0.8, seed) * 1.2
    x += lp(noise(n, seed), 900) * expdec(n, 0.25) * 0.9 + hp(noise(n, seed + 1), 3000) * expdec(n, 0.04) * 0.5
    return normalize(reverb(fade(x, 0, 0.3), 2.6, 0.35, seed), -1)


@sfx("punchy short hit (body hit, ball strike, door slam)", 0.6)
def hit(dur=0.6, seed=4, pitch=1.0, **_):
    n = secs(dur); x = _thump(n, 180 * pitch, 55 * pitch, 0.12, 0.6, seed) + bp(noise(n, seed), 800, 4000) * expdec(n, 0.03) * 0.8
    return normalize(reverb(x, 0.8, 0.15, seed), -1)


@sfx("rising tension sweep into a moment (use 1-3 s before a cut)", 2.0)
def riser(dur=2.0, seed=5, pitch=1.0, **_):
    n = secs(dur); u = np.linspace(0, 1, n)
    y = sweep_filter(noise(n, seed), 300 * pitch, 7000 * pitch, q=2.5, curve=1.5) * u ** 2.2
    y += sine(110 * pitch * 2 ** (u * 2.5), n) * u ** 3 * 0.35 + sine(165 * pitch * 2 ** (u * 2.5), n) * u ** 3 * 0.2
    return normalize(fade(reverb(stereo(y, 0, 0.7), 1.5, 0.25, seed), 0.01, 0.02), -2)


@sfx("downward whoosh + low groan: time slowing down / slow motion begins", 2.2)
def slowmo(dur=2.2, seed=6, **_):
    n = secs(dur); u = np.linspace(0, 1, n)
    y = sweep_filter(noise(n, seed), 4000, 150, q=1.8, curve=0.7) * np.sin(np.pi * u) ** 0.8
    y += sine(220 * 2 ** (-u * 2.2), n) * (1 - u) ** 0.5 * 0.4 * np.minimum(1, u * 10)
    y += sine(55, n) * np.sin(np.pi * u) * 0.5
    return normalize(reverb(stereo(y, 0, 0.6), 3.0, 0.4, seed), -2)


@sfx("time-freeze: reverse swell that snaps into a shimmering high tone", 2.5)
def freeze(dur=2.5, seed=7, **_):
    n = secs(dur); k = int(n * 0.45); u = np.linspace(0, 1, k)
    sw = hp(noise(k, seed), 2500) * u ** 3
    tail_n = n - k; tt = t_axis(tail_n)
    tail = sum(sine(midi_hz(m), tail_n) * a for m, a in [(88, 0.3), (95, 0.2), (100, 0.15), (76, 0.25)]) * np.exp(-tt / 0.9)
    tail += _thump(tail_n, 90, 40, 0.5, 0.2, seed) * 0.8
    return normalize(reverb(np.concatenate([sw, tail]), 3.2, 0.45, seed), -2)


@sfx("clock tick (single)", 0.12)
def tick(dur=0.12, seed=8, pitch=1.0, **_):
    n = secs(dur); x = bp(noise(n, seed), 1800 * pitch, 5000 * pitch) * expdec(n, 0.008) + sine(2400 * pitch, n) * expdec(n, 0.01) * 0.3
    return normalize(stereo(x, 0.1), -6)


@sfx("ticking clock loop (tick-tock every 0.5 s)", 4.0)
def clock(dur=4.0, seed=9, rate=2.0, **_):
    n = secs(dur); out = np.zeros((n, 2), np.float32)
    for i, at in enumerate(np.arange(0, dur, 1 / rate)):
        s = tick(pitch=1.0 if i % 2 == 0 else 0.8, seed=seed + i); a = secs(at); m = min(len(s), n - a)
        out[a:a + m] += s[:m]
    return normalize(out, -6)


@sfx("heartbeat lub-dub (loops cleanly at 1 beat/s)", 1.0)
def heartbeat(dur=1.0, seed=10, bpm=60, **_):
    n = secs(dur); out = np.zeros(n, np.float32); beat = 60 / bpm
    for at in np.arange(0, dur, beat):
        for off, g in [(0, 1.0), (0.17, 0.7)]:
            s = _thump(secs(0.25), 70, 38, 0.07, 0.05, seed) * g; a = secs(at + off); m = min(len(s), n - a)
            if m > 0: out[a:a + m] += s[:m]
    return normalize(stereo(lp(out, 300)), -3)


@sfx("UI pop: graphic / label appears", 0.15)
def pop(dur=0.15, seed=11, pitch=1.0, **_):
    n = secs(dur); t = t_axis(n); x = sine(500 * pitch * (1 + 1.2 * (1 - np.exp(-t / 0.02))), n) * expdec(n, 0.035)
    return normalize(stereo(x), -4)


@sfx("soft UI blip / data beep", 0.12)
def blip(dur=0.12, seed=12, pitch=1.0, **_):
    n = secs(dur); x = (osc("square", 1320 * pitch, n) * 0.4 + sine(1320 * pitch, n)) * env_adsr(n, 0.003, 0.03, 0.4, 0.04)
    return normalize(stereo(lp(x, 6000)), -8)


@sfx("number counter ticking up (rapid blips)", 1.5)
def counter(dur=1.5, seed=13, **_):
    n = secs(dur); out = np.zeros((n, 2), np.float32); at = 0.0; i = 0
    while at < dur - 0.06:
        s = blip(pitch=1 + 0.02 * i, seed=seed); a = secs(at); m = min(len(s), n - a); out[a:a + m] += s[:m] * 0.6; at += 0.07; i += 1
    return normalize(out, -8)


@sfx("bright bell ding / realisation / correct", 2.0)
def ding(dur=2.0, seed=14, pitch=1.0, **_):
    n = secs(dur); t = t_axis(n); f = 1046 * pitch
    x = sum(sine(f * r, n) * a * np.exp(-t / d) for r, a, d in [(1, 1, 0.9), (2.76, 0.4, 0.4), (5.4, 0.2, 0.2), (8.9, 0.1, 0.1)])
    return normalize(reverb(stereo(x), 2.0, 0.3, seed), -4)


@sfx("magical shimmer / sparkle / superpower reveal", 2.5)
def shimmer(dur=2.5, seed=15, **_):
    n = secs(dur); out = np.zeros(n, np.float32); r = rng(seed)
    for i, m in enumerate([84, 88, 91, 96, 100, 103, 108]):
        a = secs(i * 0.07 + r.random() * 0.03); k = n - a; out[a:] += sine(midi_hz(m), k) * np.exp(-t_axis(k) / 0.6) * 0.3
    out += hp(noise(n, seed), 6000) * np.sin(np.pi * np.linspace(0, 1, n)) * 0.15
    return normalize(reverb(delay(stereo(out), 0.18, 0.4, 0.3)[:n], 2.5, 0.4, seed), -4)


@sfx("dramatic stinger: big low chord hit for reveals / cliffhangers", 3.0)
def stinger(dur=3.0, seed=16, minor=True, **_):
    n = secs(dur); t = t_axis(n); notes = [38, 45, 50, 53 if minor else 54, 57, 62]
    x = sum(osc("saw", midi_hz(m), n) * 0.18 for m in notes); x = lp(x, 1800) * np.exp(-t / 1.1)
    x += _thump(n, 110, 35, 0.7, 0.6, seed) * 0.9
    return normalize(reverb(stereo(x, 0, 0.5), 3.0, 0.4, seed), -1)


@sfx("footstep (single)", 0.3)
def footstep(dur=0.3, seed=17, **_):
    n = secs(dur); x = _thump(n, 120, 60, 0.04, 0.1, seed) * 0.8 + bp(noise(n, seed), 400, 2500) * expdec(n, 0.02) * 0.5
    return normalize(stereo(x, 0.05), -6)


@sfx("ball kick / thud", 0.5)
def kick(dur=0.5, seed=18, **_):
    n = secs(dur); x = _thump(n, 220, 70, 0.08, 0.7, seed) + bp(noise(n, seed), 1500, 6000) * expdec(n, 0.012)
    return normalize(reverb(x, 1.0, 0.15, seed), -2)


@sfx("referee whistle (trill)", 1.2)
def whistle(dur=1.2, seed=19, **_):
    n = secs(dur); t = t_axis(n); f = 2850 + 120 * np.sign(np.sin(2 * np.pi * 28 * t)) * 0.5
    x = (sine(f, n) + hp(noise(n, seed), 2000) * 0.08) * env_adsr(n, 0.02, 0.05, 0.9, 0.12)
    return normalize(reverb(stereo(x), 1.5, 0.2, seed), -6)


@sfx("car passing by (left to right)", 3.0)
def carpass(dur=3.0, seed=20, **_):
    n = secs(dur); u = np.linspace(0, 1, n); prox = np.exp(-((u - 0.5) ** 2) / 0.04)
    eng = osc("saw", 55 * (1.06 - 0.12 * (u > 0.5) * (u - 0.5) * 2), n) * 0.3
    x = (lp(noise(n, seed), 700) * 0.8 + lp(eng, 400)) * prox
    pan = np.clip((u - 0.5) * 2.2, -1, 1); l = np.cos((pan + 1) * np.pi / 4); r = np.sin((pan + 1) * np.pi / 4)
    return normalize(np.stack([x * l, x * r], 1).astype(np.float32), -3)


@sfx("phone vibrating buzz", 1.6)
def phonebuzz(dur=1.6, seed=21, **_):
    n = secs(dur); t = t_axis(n); gate = ((t % 0.8) < 0.45).astype(np.float32)
    x = lp(osc("square", 160, n), 900) * gate * (0.6 + 0.4 * np.sin(2 * np.pi * 12 * t))
    return normalize(stereo(x), -8)


@sfx("phone ringtone (two-tone)", 2.0)
def phonering(dur=2.0, seed=22, **_):
    n = secs(dur); t = t_axis(n); gate = ((t % 1.0) < 0.6).astype(np.float32) * ((t % 0.1) < 0.07)
    return normalize(stereo((sine(880, n) + sine(1100, n)) * gate * 0.5), -8)


@sfx("stadium crowd cheer / roar", 4.0)
def cheer(dur=4.0, seed=23, **_):
    n = secs(dur); u = np.linspace(0, 1, n); r = rng(seed)
    x = bp(noise(n, seed, "pink"), 300, 3500) * (0.6 + 0.4 * lp(noise(n, seed + 1), 3))
    for k in range(40):
        f0 = 300 + r.random() * 500; a = secs(r.random() * dur * 0.6); m = min(secs(0.6 + r.random()), n - a)
        if m > 0: x[a:a + m] += sweep_filter(noise(m, seed + k), f0, f0 * 1.6, q=6) * np.sin(np.pi * np.linspace(0, 1, m)) * 0.3
    x *= np.minimum(1, u * 6) * np.minimum(1, (1 - u) * 3)
    return normalize(reverb(stereo(x, 0, 1.0), 2.5, 0.4, seed), -3)


@sfx("applause / slow building clapping crowd", 4.0)
def applause(dur=4.0, seed=24, density=60, **_):
    n = secs(dur); out = np.zeros(n, np.float32); r = rng(seed); u = np.linspace(0, 1, n)
    for _k in range(int(density * dur)):
        a = secs(r.random() * dur); m = min(secs(0.03), n - a)
        if m > 0: out[a:a + m] += bp(noise(m, int(r.integers(1e6))), 800, 5000) * np.exp(-np.arange(m) / (SR * 0.006)) * r.random()
    out *= np.minimum(1, u * 2.5)
    return normalize(reverb(stereo(out, 0, 1.0), 2.0, 0.35, seed), -4)


@sfx("crowd murmur bed (loopable)", 6.0)
def murmur(dur=6.0, seed=25, **_):
    n = secs(dur); x = bp(noise(n, seed, "pink"), 200, 1800) * (0.7 + 0.3 * lp(noise(n, seed + 3), 2) * 4)
    return normalize(stereo(x, 0, 1.0), -10)


@sfx("rain ambience bed (loopable)", 6.0)
def rain(dur=6.0, seed=26, heavy=0.5, **_):
    n = secs(dur); x = hp(lp(noise(n, seed, "pink"), 7000), 300) * (0.5 + heavy * 0.5); r = rng(seed)
    for _k in range(int(dur * 120 * (0.5 + heavy))):
        a = int(r.integers(0, n - 200)); x[a:a + 120] += hp(noise(120, int(r.integers(1e6))), 2500) * np.exp(-np.arange(120) / 25) * r.random() * 0.6
    return normalize(stereo(x, 0, 1.0), -8)


@sfx("thunder crack + long rumble", 5.0)
def thunder(dur=5.0, seed=27, **_):
    n = secs(dur); t = t_axis(n)
    rumble = lp(noise(n, seed, "brown"), 180) * np.exp(-t / 1.8) * (0.6 + 0.4 * lp(noise(n, seed + 1), 4) * 5)
    crack = hp(noise(n, seed + 2), 1500) * np.exp(-t / 0.08) * 0.6
    return normalize(reverb(stereo(rumble * 2 + crack, 0, 0.8), 3.5, 0.4, seed), -1)


@sfx("wind ambience (loopable)", 6.0)
def wind(dur=6.0, seed=28, **_):
    n = secs(dur); x = sweep_filter(noise(n, seed), 250, 900, q=3) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.15 * t_axis(n)))
    return normalize(stereo(x, 0, 1.0), -10)


@sfx("quiet room tone / interior air (loopable)", 6.0)
def roomtone(dur=6.0, seed=29, **_):
    n = secs(dur); return normalize(stereo(lp(noise(n, seed, "brown"), 400) + lp(noise(n, seed + 1, "pink"), 2500) * 0.15, 0, 1.0), -18)


@sfx("night city ambience: distant traffic hum (loopable)", 6.0)
def city(dur=6.0, seed=30, **_):
    n = secs(dur); x = lp(noise(n, seed, "brown"), 250) * 1.5 + bp(noise(n, seed + 1, "pink"), 400, 1500) * 0.2 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.1 * t_axis(n)))
    return normalize(stereo(x, 0, 1.0), -12)


@sfx("electric hum / lab machine / power-up drone", 3.0)
def hum(dur=3.0, seed=31, **_):
    n = secs(dur); x = sum(sine(60 * h, n) * a for h, a in [(1, 0.5), (2, 0.3), (3, 0.2), (5, 0.08)]) * (0.85 + 0.15 * np.sin(2 * np.pi * 3 * t_axis(n)))
    return normalize(fade(stereo(lp(x, 900)), 0.2, 0.3), -8)


@sfx("power-up: rising electric charge (gadget / machine start)", 2.0)
def powerup(dur=2.0, seed=32, **_):
    n = secs(dur); u = np.linspace(0, 1, n); x = osc("saw", 80 * 2 ** (u * 3), n) * 0.3 + sine(160 * 2 ** (u * 3), n) * 0.3
    return normalize(reverb(stereo(sweep_filter(x, 300, 6500, q=0.8, kind='lp', curve=2.0) * u ** 1.2), 1.5, 0.2, seed), -3)


@sfx("glitch / digital stutter", 0.6)
def glitch(dur=0.6, seed=33, **_):
    n = secs(dur); r = rng(seed); x = np.zeros(n, np.float32); a = 0
    while a < n - 600:
        m = int(r.integers(300, 3000)); m = min(m, n - a); x[a:a + m] = (osc("square", float(r.integers(200, 2000)), m) * 0.5 if r.random() < 0.6 else noise(m, a) * 0.5); a += m + int(r.integers(0, 1500))
    return normalize(stereo(x, 0, 0.5), -6)


@sfx("camera flash / shutter + light pop", 0.5)
def flash(dur=0.5, seed=34, **_):
    n = secs(dur); x = hp(noise(n, seed), 2000) * expdec(n, 0.03) + sine(3000, n) * expdec(n, 0.08) * 0.2
    return normalize(reverb(stereo(x), 1.2, 0.3, seed), -6)


@sfx("insect / fly buzzing past (pans left to right)", 1.5)
def buzz(dur=1.5, seed=35, **_):
    n = secs(dur); t = t_axis(n); u = np.linspace(0, 1, n)
    f = 210 + 25 * np.sin(2 * np.pi * 7 * t) + 15 * np.sin(2 * np.pi * 13 * t)
    x = lp(osc("saw", f, n), 2500) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 3 * t))) * np.sin(np.pi * u) ** 0.8
    pan = np.clip(u * 2 - 1, -1, 1); l = np.cos((pan + 1) * np.pi / 4); r = np.sin((pan + 1) * np.pi / 4)
    return normalize(np.stack([x * l, x * r], 1).astype(np.float32), -6)


# ---------------- comedy / skit sounds (0.5) ----------------
def _tone(f, n, kind="sine"):
    return osc(kind, f, n) if kind != "sine" else sine(f, n)

def _glide(f0, f1, n, kind="sine", curve=1.0):
    u = np.linspace(0, 1, n) ** curve; f = f0 * (f1 / f0) ** u
    ph = 2 * np.pi * np.cumsum(f) / SR
    if kind == "sine": return np.sin(ph).astype(np.float32)
    if kind == "square": return np.sign(np.sin(ph)).astype(np.float32) * 0.6
    return (2 * ((ph / (2 * np.pi)) % 1) - 1).astype(np.float32)          # saw


@sfx("cartoon kiss / smooch (mwah)", 0.5)
def kiss(dur=0.5, seed=40, pitch=1.0, **_):
    n = secs(dur); a = secs(0.06)
    x = bp(noise(n, seed), 900 * pitch, 3200 * pitch) * expdec(n, 0.05)
    s = _glide(500 * pitch, 1400 * pitch, secs(0.12)) * np.hanning(secs(0.12)) * 0.6
    y = np.zeros(n, np.float32); y[:len(x)] += x; y[a:a + len(s)] += s
    y[secs(0.18):secs(0.18) + secs(0.05)] += bp(noise(secs(0.05), seed + 1), 1500, 5000) * np.hanning(secs(0.05)) * 0.8
    return normalize(fade(reverb(stereo(y), 0.4, 0.12)), -3)


@sfx("thinking / pondering: soft marimba tick-tock loop", 3.0)
def thinking(dur=3.0, seed=41, **_):
    n = secs(dur); y = np.zeros(n, np.float32); notes = [72, 76, 74, 79, 72, 76, 74, 71]
    step = secs(0.36)
    for i in range(int(n / step)):
        m = notes[i % len(notes)]; k = secs(0.5); t = t_axis(k)
        tone = (np.sin(2 * np.pi * midi_hz(m) * t) + 0.3 * np.sin(2 * np.pi * midi_hz(m) * 4 * t) * np.exp(-t / 0.03)) * np.exp(-t / 0.18)
        place_mono = min(k, n - i * step)
        y[i * step:i * step + place_mono] += tone[:place_mono].astype(np.float32) * (0.9 if i % 2 == 0 else 0.6)
    return normalize(fade(reverb(stereo(y, 0, 0.3), 1.2, 0.2), 0.01, 0.3), -4)


@sfx("cartoon boing (spring, bounce, surprise)", 0.8)
def boing(dur=0.8, seed=42, pitch=1.0, **_):
    n = secs(dur); t = t_axis(n)
    f = 180 * pitch * (1 + 0.6 * np.sin(2 * np.pi * 9 * t) * np.exp(-t / 0.25)) + 120 * pitch * t
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.3)
    return normalize(fade(stereo(y.astype(np.float32))), -3)


@sfx("slide whistle going UP (rising, sneaking up, surprise)", 0.9)
def slide_up(dur=0.9, seed=43, **_):
    n = secs(dur); y = _glide(400, 1800, n, curve=0.8) * (1 + 0.05 * np.sin(2 * np.pi * 6 * t_axis(n))) * np.sin(np.pi * np.linspace(0, 1, n)) ** 0.4
    return normalize(fade(stereo(y.astype(np.float32))), -4)


@sfx("slide whistle going DOWN (falling, failure)", 0.9)
def slide_down(dur=0.9, seed=44, **_):
    n = secs(dur); y = _glide(1800, 300, n, curve=1.3) * np.sin(np.pi * np.linspace(0, 1, n)) ** 0.4
    return normalize(fade(stereo(y.astype(np.float32))), -4)


@sfx("ba-dum-tss rimshot (joke punchline)", 1.6)
def rimshot(dur=1.6, seed=45, **_):
    n = secs(dur); y = np.zeros(n, np.float32)
    def tom(f, at, g):
        k = secs(0.3); t = t_axis(k); x = np.sin(2 * np.pi * (f * (1 + 0.5 * np.exp(-t / 0.02))) * t) * np.exp(-t / 0.12)
        x += bp(noise(k, seed), 200, 2000) * np.exp(-t / 0.02) * 0.4; y[secs(at):secs(at) + k] += x.astype(np.float32) * g
    tom(180, 0.0, 0.9); tom(130, 0.17, 0.9)
    c = n - secs(0.42); cym = hp(noise(c, seed + 3), 6000) * expdec(c, 0.35) * 0.6; y[secs(0.42):] += cym
    k = secs(0.15); y[secs(0.42):secs(0.42) + k] += _thump(k, 120, 50, 0.08) * 0.9
    return normalize(fade(reverb(stereo(y), 0.8, 0.1)), -2)


@sfx("sad trombone: wah wah wah waaah (failure)", 2.8)
def sad_trombone(dur=2.8, seed=46, **_):
    n = secs(dur); y = np.zeros(n, np.float32)
    for i, (m, d) in enumerate([(62, 0.45), (61, 0.45), (60, 0.45), (59, 1.3)]):
        k = secs(d); t = t_axis(k); f = midi_hz(m - 12) * (1 + (0.02 * np.sin(2 * np.pi * 5 * t) if i == 3 else 0))
        x = osc("saw", f, k) * np.minimum(1, t / 0.04) * np.minimum(1, (d - t) / 0.08)
        x = lp(x * (0.6 + 0.4 * np.sin(np.pi * np.minimum(1, t / (d * 0.7)))), 1400)
        st = secs(sum(dd for _, dd in [(62, 0.45), (61, 0.45), (60, 0.45)][:i])); y[st:st + k] += x[:n - st]
    return normalize(fade(reverb(stereo(y), 1.0, 0.15)), -3)


@sfx("record scratch (stop! wait, what?)", 0.6)
def record_scratch(dur=0.6, seed=47, **_):
    n = secs(dur); t = t_axis(n); x = noise(n, seed)
    y = sweep_filter(x, 3000, 300, q=4, curve=0.5) * np.exp(-t / 0.25) + sweep_filter(noise(n, seed + 1), 600, 2400, q=5) * np.exp(-((t - 0.25) / 0.08) ** 2)
    return normalize(fade(stereo(y)), -3)


@sfx("crickets (awkward silence)", 3.0)
def crickets(dur=3.0, seed=48, **_):
    n = secs(dur); y = np.zeros(n, np.float32); r = rng(seed)
    for c in range(2):
        f = 4200 + c * 500; period = 0.55 + c * 0.17
        for k in range(int(dur / period)):
            st = secs(k * period + r.uniform(0, 0.05)); ln = secs(0.12); t = t_axis(ln)
            ch = np.sin(2 * np.pi * f * t) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 45 * t))) * np.hanning(ln)
            y[st:st + ln] += ch[:max(0, n - st)].astype(np.float32) * 0.5
    return normalize(fade(reverb(stereo(y, 0, 0.6), 1.5, 0.3)), -8)


@sfx("cartoon gulp / nervous swallow", 0.5)
def gulp(dur=0.5, seed=49, **_):
    n = secs(dur); t = t_axis(n)
    y = _glide(260, 90, n, curve=0.6) * np.exp(-((t - 0.12) / 0.07) ** 2) + bp(noise(n, seed), 300, 1200) * np.exp(-((t - 0.1) / 0.03) ** 2) * 0.4
    return normalize(fade(stereo(y.astype(np.float32))), -3)


@sfx("cartoon punch / slap hit", 0.4)
def punch(dur=0.4, seed=50, **_):
    n = secs(dur); y = _thump(n, 160, 50, 0.08, click=0.9, seed=seed) + bp(noise(n, seed), 800, 5000) * expdec(n, 0.02) * 0.9
    return normalize(fade(stereo(y)), -1)


@sfx("glass breaking / shatter", 1.6)
def glass_break(dur=1.6, seed=51, **_):
    n = secs(dur); y = hp(noise(n, seed), 3000) * expdec(n, 0.12); r = rng(seed)
    for _ in range(26):
        st = secs(r.uniform(0.02, 0.9)); k = secs(0.12); t = t_axis(k); f = r.uniform(2500, 7000)
        y[st:st + k] += (np.sin(2 * np.pi * f * t) * np.exp(-t / 0.03) * r.uniform(0.2, 0.5))[:max(0, n - st)].astype(np.float32)
    y[:secs(0.02)] += noise(secs(0.02), seed + 2)
    return normalize(fade(reverb(stereo(y, 0, 0.5), 0.8, 0.2)), -2)


@sfx("snoring (zzz, sleeping)", 3.0)
def snore(dur=3.0, seed=52, **_):
    n = secs(dur); t = t_axis(n); breath = np.maximum(0, np.sin(2 * np.pi * t / 1.5)) ** 2
    y = lp(noise(n, seed), 500) * breath * (1 + 0.8 * np.sin(2 * np.pi * 32 * t)) * 0.8 + lp(noise(n, seed + 1), 2500) * np.maximum(0, -np.sin(2 * np.pi * t / 1.5)) ** 3 * 0.2
    return normalize(fade(stereo(y.astype(np.float32)), 0.05, 0.3), -4)


@sfx("cash register ka-ching (money)", 1.4)
def cash(dur=1.4, seed=53, **_):
    n = secs(dur); y = np.zeros(n, np.float32); k = secs(0.08); y[:k] += bp(noise(k, seed), 1000, 6000) * expdec(k, 0.02) * 0.8
    for f in [2637, 3136, 3951]:
        st = secs(0.1); ln = n - st; t = t_axis(ln); y[st:] += (np.sin(2 * np.pi * f * t) * np.exp(-t / 0.35) * 0.35).astype(np.float32)
    return normalize(fade(reverb(stereo(y), 0.6, 0.15)), -3)


@sfx("doorbell ding-dong", 2.0)
def doorbell(dur=2.0, seed=54, **_):
    n = secs(dur); y = np.zeros(n, np.float32)
    for at, m in [(0.0, 76), (0.55, 72)]:
        st = secs(at); ln = n - st; t = t_axis(ln); f = midi_hz(m)
        y[st:] += ((np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t)) * np.exp(-t / 0.6) * 0.5).astype(np.float32)
    return normalize(fade(reverb(stereo(y), 1.0, 0.2)), -3)


@sfx("knock knock on a door", 1.0)
def knock(dur=1.0, seed=55, **_):
    n = secs(dur); y = np.zeros(n, np.float32)
    for at in [0.0, 0.2, 0.55]:
        k = secs(0.12); st = secs(at); y[st:st + k] += (_thump(k, 220, 90, 0.04, click=0.6, seed=seed) + bp(noise(k, seed), 400, 2500) * expdec(k, 0.015) * 0.5)
    return normalize(fade(reverb(stereo(y), 0.5, 0.15)), -2)


@sfx("car horn honk (beep beep)", 1.0)
def car_horn(dur=1.0, seed=56, **_):
    n = secs(dur); y = np.zeros(n, np.float32)
    for at, ln in [(0.0, 0.18), (0.28, 0.45)]:
        k = secs(ln); st = secs(at); t = t_axis(k); x = (osc("square", 415, k) + osc("square", 330, k)) * np.minimum(1, t / 0.01) * np.minimum(1, (ln - t) / 0.02)
        y[st:st + k] += lp(x, 2500) * 0.4
    return normalize(fade(stereo(y)), -3)


@sfx("car engine start + drive off", 3.0)
def car_drive(dur=3.0, seed=57, **_):
    n = secs(dur); t = t_axis(n); rpm = 30 + 50 * np.clip((t - 0.6) / 1.5, 0, 1) ** 1.5
    eng = np.sign(np.sin(2 * np.pi * np.cumsum(rpm) / SR)) * 0.5 + lp(noise(n, seed), 300) * 0.6
    eng = lp(eng, 900) * np.minimum(1, t / 0.3) * np.clip(1.3 - t / dur, 0, 1)
    eng[:secs(0.5)] += (bp(noise(secs(0.5), seed + 1), 200, 1500) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 14 * t_axis(secs(0.5)))))) * 0.6
    return normalize(fade(stereo(eng.astype(np.float32), 0, 0.3), 0.01, 0.4), -3)


@sfx("tyre screech / car brakes", 1.4)
def car_brake(dur=1.4, seed=58, **_):
    n = secs(dur); t = t_axis(n); y = bp(noise(n, seed), 1800, 3200) * (1 + 0.5 * np.sin(2 * np.pi * 7 * t)) + _glide(1400, 900, n) * 0.3
    return normalize(fade(stereo(y * np.minimum(1, t / 0.05) * np.clip(1.2 - t / dur, 0, 1)), 0.01, 0.2), -3)


@sfx("hospital ambience: heart monitor beeps + quiet room (use as amb)", 6.0)
def hospital(dur=6.0, seed=59, bpm=72, **_):
    n = secs(dur); y = lp(noise(n, seed, "pink"), 600) * 0.12; per = 60 / bpm
    for k in range(int(dur / per) + 1):
        st = secs(k * per); ln = secs(0.09); t = t_axis(ln)
        y[st:st + ln] += (np.sin(2 * np.pi * 1000 * t) * np.hanning(ln) * 0.5)[:max(0, n - st)].astype(np.float32)
    return normalize(fade(reverb(stereo(y, 0, 0.4), 0.6, 0.1)), -10)


@sfx("heart monitor flatline (long beep)", 3.0)
def flatline(dur=3.0, seed=60, **_):
    n = secs(dur); t = t_axis(n); y = np.sin(2 * np.pi * 1000 * t) * np.minimum(1, t / 0.02) * 0.5
    return normalize(fade(stereo(y.astype(np.float32)), 0.01, 0.2), -6)


@sfx("phone notification / message ping", 0.5)
def notification(dur=0.5, seed=61, **_):
    n = secs(dur); y = np.zeros(n, np.float32)
    for at, m in [(0, 88), (0.11, 93)]:
        st = secs(at); ln = n - st; t = t_axis(ln); y[st:] += (np.sin(2 * np.pi * midi_hz(m) * t) * np.exp(-t / 0.12) * 0.5).astype(np.float32)
    return normalize(fade(stereo(y)), -4)


@sfx("dramatic dun-dun-DUUUN (shock reveal)", 2.6)
def dun_dun(dur=2.6, seed=62, **_):
    n = secs(dur); y = np.zeros(n, np.float32)
    for at, m, ln in [(0, 43, 0.35), (0.42, 42, 0.35), (0.85, 38, 1.7)]:
        st = secs(at); k = secs(ln); t = t_axis(k)
        x = sum(osc("saw", midi_hz(mm), k) for mm in (m, m + 12, m + 7)) * np.minimum(1, t / 0.01) * np.exp(-t / (ln * 0.8))
        y[st:st + k] += lp(x, 1800)[:max(0, n - st)] * 0.4
    k = secs(0.6); y[secs(0.85):secs(0.85) + k] += _thump(k, 90, 35, 0.3) * 0.8
    return normalize(fade(reverb(stereo(y), 1.5, 0.2)), -2)


@sfx("angelic 'aaah' / heavenly realisation (choir pad)", 2.5)
def angelic(dur=2.5, seed=63, **_):
    n = secs(dur); t = t_axis(n); y = np.zeros(n, np.float32)
    for m in (72, 76, 79, 84):
        y += (sum(np.sin(2 * np.pi * midi_hz(m) * h * t) / h for h in (1, 2, 3)) * (1 + 0.004 * np.sin(2 * np.pi * 5 * t))).astype(np.float32)
    y = bp(y, 300, 4000) * np.minimum(1, t / 0.4) * np.minimum(1, (dur - t) / 0.6)
    return normalize(fade(reverb(stereo(y, 0, 0.5), 2.5, 0.4)), -5)


@sfx("cartoon tiptoe / sneaking plucks", 2.4)
def sneak(dur=2.4, seed=64, **_):
    n = secs(dur); y = np.zeros(n, np.float32); seq = [55, None, 58, None, 55, None, 62, 61]
    for i in range(int(dur / 0.3)):
        m = seq[i % len(seq)]
        if m is None: continue
        st = secs(i * 0.3); k = secs(0.25); t = t_axis(k); y[st:st + k] += (osc("tri", midi_hz(m), k) * np.exp(-t / 0.06))[:max(0, n - st)].astype(np.float32) * 0.7
    return normalize(fade(reverb(stereo(y), 0.6, 0.15)), -4)


@sfx("cartoon zip / quick exit (zoom away)", 0.5)
def zip_away(dur=0.5, seed=65, **_):
    n = secs(dur); y = _glide(300, 2400, n, "square", 0.7) * np.linspace(1, 0.2, n) * 0.5 + sweep_filter(noise(n, seed), 500, 6000) * 0.4
    return normalize(fade(stereo(lp(y, 6000), 0, 0.5)), -4)


@sfx("short ding of an idea / lightbulb moment", 1.0)
def idea(dur=1.0, seed=66, **_):
    n = secs(dur); y = np.zeros(n, np.float32)
    for at, m in [(0, 84), (0.07, 88), (0.14, 91)]:
        st = secs(at); ln = n - st; t = t_axis(ln); y[st:] += (np.sin(2 * np.pi * midi_hz(m) * t) * np.exp(-t / 0.25) * 0.4).astype(np.float32)
    return normalize(fade(reverb(stereo(y), 0.8, 0.2)), -4)


# short music stings built from the music generator (only where a moment needs music)
def _sting(mood, intensity, dur, seed):
    import music as MUSIC
    x = MUSIC.render_section(mood, intensity, dur, seed=seed)
    x = as_stereo(np.asarray(x, np.float32))[:secs(dur)]; f = min(secs(0.5), len(x) // 3)
    x[-f:] *= np.linspace(1, 0, f)[:, None]; x[:secs(0.02)] *= np.linspace(0, 1, secs(0.02))[:, None]
    return normalize(x, -4)

@sfx("MUSIC sting: funny / comedic bounce (2–8 s)", 4.0)
def music_funny(dur=4.0, seed=70, **_): return _sting("playful", 0.7, dur, seed)
@sfx("MUSIC sting: sad / emotional (2–8 s)", 4.0)
def music_sad(dur=4.0, seed=71, **_): return _sting("sad", 0.4, dur, seed)
@sfx("MUSIC sting: tension / suspense (2–8 s)", 4.0)
def music_tension(dur=4.0, seed=72, **_): return _sting("tension", 0.6, dur, seed)
@sfx("MUSIC sting: romantic / tender (2–8 s)", 4.0)
def music_romantic(dur=4.0, seed=73, **_): return _sting("calm", 0.4, dur, seed)
@sfx("MUSIC sting: victory / triumph (2–8 s)", 4.0)
def music_victory(dur=4.0, seed=74, **_): return _sting("triumph", 0.8, dur, seed)
@sfx("MUSIC sting: mystery / creepy (2–8 s)", 4.0)
def music_mystery(dur=4.0, seed=75, **_): return _sting("mystery", 0.5, dur, seed)


# ---------------- batch 3 (0.8) ----------------
@sfx("fire crackling / burning house (loopable ambience)", 4.0)
def fire_crackle(dur=4.0, seed=80, **_):
    n = secs(dur); r = rng(seed); x = lp(noise(n, seed), 900) * 0.35
    for _ in range(int(dur * 38)):
        i = r.integers(0, n - secs(0.02)); k = secs(r.uniform(0.002, 0.012)); x[i:i + k] += hp(noise(k, int(r.integers(0, 99999))), 1500) * r.uniform(0.3, 1.0)
    return normalize(fade(reverb(stereo(x, 0, 0.5), 0.8, 0.2, seed), 0.3, 0.5), -4)

@sfx("fire-truck / ambulance siren wailing", 3.0)
def siren(dur=3.0, seed=81, **_):
    n = secs(dur); t = t_axis(n); f = 750 + 300 * np.sin(2 * np.pi * 0.7 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR; x = (np.sin(ph) + 0.3 * np.sin(2 * ph)).astype(np.float32) * 0.6
    return normalize(fade(reverb(stereo(lp(x, 4000)), 1.0, 0.3, seed), 0.2, 0.5), -5)

@sfx("dentist drill whine (high, wavering)", 2.5)
def dental_drill(dur=2.5, seed=82, **_):
    n = secs(dur); t = t_axis(n); f = 2600 + 180 * np.sin(2 * np.pi * 5 * t) + 120 * np.sin(2 * np.pi * 0.9 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR; x = (np.sin(ph) * 0.6 + np.sin(2 * ph) * 0.2).astype(np.float32) + bp(noise(n, seed), 2500, 3500) * 0.15
    return normalize(fade(stereo(x), 0.08, 0.15), -8)

@sfx("water splash (jump into a pool)", 1.4)
def splash(dur=1.4, seed=83, **_):
    n = secs(dur); x = sweep_filter(noise(n, seed), 4000, 600, q=0.8) * expdec(n, 0.35) + _thump(n, 120, 40, 0.15, 0.1, seed) * 0.6
    r = rng(seed)
    for _ in range(25):
        i = r.integers(secs(0.15), n - secs(0.05)); k = secs(0.03); x[i:i + k] += sine(r.uniform(700, 1800), k) * expdec(k, 0.01) * 0.3
    return normalize(reverb(stereo(x), 0.9, 0.25, seed), -3)

@sfx("security metal-detector alarm beeping", 1.6)
def detector_beep(dur=1.6, seed=84, **_):
    n = secs(dur); t = t_axis(n); on = ((t * 6) % 1 < 0.5).astype(np.float32)
    return normalize(fade(stereo(osc("square", 1000, n) * on * 0.4), 0.01, 0.05), -8)

@sfx("magic poof / genie appears (whoosh + sparkle)", 1.2)
def poof(dur=1.2, seed=85, **_):
    n = secs(dur); a = sweep_filter(noise(n, seed), 200, 3000, q=1.2, curve=0.4) * expdec(n, 0.25)
    t = t_axis(n); b = sum(sine(f, n) * expdec(n, 0.5) for f in (1568, 2093, 2637, 3136)) * 0.12 * (t > 0.08)
    return normalize(reverb(stereo(a + b), 1.6, 0.35, seed), -3)

@sfx("happy man whistling a carefree tune", 3.0)
def whistle_tune(dur=3.0, seed=86, **_):
    notes = [76, 79, 81, 79, 76, 74, 76, 0, 79, 81, 83, 81, 79]; step = dur / len(notes); out = np.zeros(secs(dur), np.float32)
    for i, m in enumerate(notes):
        if not m: continue
        k = secs(step * 0.92); t = t_axis(k); f = midi_hz(m) * (1 + 0.012 * np.sin(2 * np.pi * 6 * t))
        x = np.sin(2 * np.pi * np.cumsum(f) / SR).astype(np.float32) * env_adsr(k, 0.03, 0.05, 0.8, 0.06) + bp(noise(k, seed + i), midi_hz(m) * 0.9, midi_hz(m) * 1.1) * 0.05
        j = secs(i * step); out[j:j + k] += x[: len(out) - j]
    return normalize(reverb(stereo(out), 1.0, 0.25, seed), -6)

@sfx("crystal ball / glass cracking", 0.9)
def crack(dur=0.9, seed=87, **_):
    n = secs(dur); x = np.zeros(n, np.float32); r = rng(seed)
    for i in range(14):
        j = int(r.integers(0, secs(0.35))); k = secs(0.04); x[j:j + k] += hp(noise(k, seed + i), 2500) * expdec(k, 0.008) * r.uniform(0.4, 1)
    return normalize(reverb(stereo(x), 0.7, 0.2, seed), -4)


def make(name, **kw):
    if name not in LIB: raise KeyError(f"unknown sfx '{name}'. Available: {', '.join(LIB)}")
    k = {"dur": LIB[name]["dur"], **{a: b for a, b in kw.items() if b is not None}}
    return as_stereo(LIB[name]["fn"](**k)).astype(np.float32)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--list", action="store_true"); ap.add_argument("--demo"); ap.add_argument("--make"); ap.add_argument("--out", default="sfx.wav"); ap.add_argument("--dur", type=float); ap.add_argument("--seed", type=int)
    a = ap.parse_args()
    if a.list or not (a.demo or a.make):
        for k, v in LIB.items(): print(f"{k:11s} {v['dur']:>4.1f}s  {v['desc']}")
    if a.demo:
        os.makedirs(a.demo, exist_ok=True)
        for k in LIB: write_wav(os.path.join(a.demo, f"{k}.wav"), make(k)); print("wrote", k)
    if a.make:
        write_wav(a.out, make(a.make, dur=a.dur, seed=a.seed)); print("wrote", a.out)
