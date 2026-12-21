# Remove breaths, whispery tails and mouth noise from the pauses of TTS takes, without touching words.
# Usage: python tools/voice_declick.py <words.json from faster-whisper word_timestamps> <in.wav> <out.wav> [--report]
# How: in every quiet run (< -30 dB for >= 250 ms, plus the start and end of the take) keep the word's own decay
# (to -40 dB, then 30 ms) and the next word's attack (back to -42 dB, then 20 ms). A final consonant (t, s, f burst after
# a short closure) is kept when the word ends in one, an initial s/f/h/t hiss when the next word starts with one.
# Everything else in the pause (breaths, whispery tails, murmurs) is turned down 40 dB with 10 ms ramps.
# A word whisper placed inside a run is kept, if it reaches -30 dB there (whisper often stretches word edges over breaths).
import sys, re, json, numpy as np, soundfile as sf
def env(a, sr):
    h = int(.01 * sr); n = len(a) // h
    d = np.array([20 * np.log10(np.sqrt(np.mean(a[i*h:(i+1)*h] ** 2)) + 1e-9) for i in range(n)])
    f = np.fft.rfftfreq(2 * h, 1 / sr); hf = np.zeros(n)
    for i in range(n):  # share of energy above 3 kHz: consonants (s, t, f, sh) are high, breaths and murmurs low
        X = np.abs(np.fft.rfft(a[max(0, i*h - h//2):i*h + h + h//2] * np.hanning(len(a[max(0, i*h - h//2):i*h + h + h//2])), 2 * h)) ** 2
        hf[i] = X[f > 3000].sum() / (X.sum() + 1e-12)
    return np.array([np.median(d[max(0, i - 1):i + 2]) for i in range(n)]), d, hf, h  # 3-frame median: one dip is not an end
def regions(db, raw, hf, words, h, sr):
    n = len(db); q = db < -30; runs = []; i = 0
    while i < n:
        if q[i]:
            j = i
            while j < n and q[j]: j += 1
            if j - i >= 25 or i == 0 or j == n: runs.append((i, j))
            i = j
        else: i += 1
    out = []
    W = [(int(ws * 100), int(we * 100), re.sub(r"[^a-z0-9%]", "", w.lower())) for ws, we, w in words]
    fin = lambda w: bool(re.search(r"([stdkpfxzgbcv%0-9]|[cstkpgzv]e|ch|sh|th)$", w))   # word ends in a consonant
    ini = lambda w: bool(re.match(r"(s|f|h|t|c|k|p|th|sh|ch|x|z)", w))                   # word starts with a hissy/burst consonant
    for s, e in runs:
        before = [w for a_, b_, w in W if a_ < s]; after = [w for a_, b_, w in W if b_ > e]
        cons = lambda k: raw[k] > -42 and hf[k] > .5      # consonant frame: a t/s/f burst or hiss (breaths are quieter)
        T = s
        if s > 0:  # keep the word's own decay (to -40 dB), and its final consonant after a short closure
            while T < e and db[T] > -40: T += 1
            if before and fin(before[-1]):
                lim = min(e, T + 22)  # closure up to 150 ms, then a consonant of ~70 ms; a longer hiss is a breath
                while True:
                    nxt = next((k for k in range(T, min(lim, T + 15)) if cons(k)), None)
                    if nxt is None: break
                    T = nxt
                    while T < lim and (raw[T] > -40 or cons(T)): T += 1
            T = min(e, T + 3)
        B = e
        if e < n:  # keep the next word's attack, and an initial s/f/h/t hiss
            while B > T and db[B - 1] > -42: B -= 1
            if after and ini(after[0]):
                lim = max(T, B - 16)
                while True:
                    prv = next((k for k in range(B - 1, max(lim, B - 10) - 1, -1) if cons(k)), None)
                    if prv is None: break
                    B = prv + 1
                    while B > lim and (raw[B - 1] > -42 or cons(B - 1)): B -= 1
            B = max(T, B - 2)
        if B - T < 12: continue
        segs = [(T, B)]
        for ws, we, w in words:  # protect any word whisper heard inside this run
            a_, b_ = int(ws * 100), int(we * 100)
            ov = max(0, min(b_, B) - max(a_, T))
            if b_ > a_ and ov / (b_ - a_) > .5 and raw[max(a_, T):min(b_, B)].max(initial=-200) > -30:  # a real (loud enough) word
                new = []
                for x, y in segs:
                    if b_ <= x or a_ >= y: new.append((x, y)); continue
                    if a_ - 3 - x >= 5: new.append((x, a_ - 3))
                    if y - (b_ + 3) >= 5: new.append((b_ + 3, y))
                segs = new
        out += segs
    return out
def clean(a, sr, words):
    db, raw, hf, h = env(a, sr); R = regions(db, raw, hf, words, h, sr)
    g = np.ones(len(a)); r = int(.01 * sr); lo = 10 ** (-40 / 20); rep = []
    for T, B in R:
        x, y = T * h, min(len(a), B * h)
        g[x:y] = lo
        if x > 0: g[x:x + r] = np.linspace(1, lo, r)[:len(g[x:x + r])]
        if y < len(a): g[max(0, y - r):y] = np.linspace(lo, 1, r)[-len(g[max(0, y - r):y]):]
        rep.append((round(T / 100, 2), round(B / 100, 2), round(float(db[T:B].max()), 1)))
    return a * g, rep
if __name__ == "__main__":
    W = json.load(open(sys.argv[1])); a, sr = sf.read(sys.argv[2])
    b, rep = clean(a, sr, W.get(sys.argv[2], []))
    sf.write(sys.argv[3], b, sr)
    if "--report" in sys.argv: print(sys.argv[2], [r for r in rep if r[2] > -55])
