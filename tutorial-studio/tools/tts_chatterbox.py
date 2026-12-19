# Chatterbox TTS (Modal) voiceover: one take per "id|text" line, re-generated until Whisper matches the script.
# Usage: python tools/tts_chatterbox.py <script.txt> <outdir> [id1,id2]   (key injected by the proxy for the Chatterbox host)
# Lines: "id|text" or "id|text|pause" or "id|text|pause|k=v,k=v" (pause = seconds of silence after the line, used by
# chatterbox_join.py). Per-line acting in the 4th field: model, exag, cfg, temp (sent to Chatterbox) and pitch (semitones),
# tempo (applied by chatterbox_join.py). Turbo also reads paralinguistic tags in the text: [chuckle] [laugh] (no sighs).
# Delivery (env vars): CB_VOICE (server voice name, default mev), CB_MODEL turbo|standard, CB_TEMP, CB_EXAG (exaggeration, standard model), CB_CFG (cfg_weight,
# lower = slower and more expressive), CB_PAUSE (in-line sentence pause), CB_MAXPAUSE (longest pause kept inside a take).
# generate each chunk until its transcript matches the script (no repeats/misreads); keeps best attempt
import json, sys, subprocess, pathlib, re, difflib
from faster_whisper import WhisperModel
src, outdir = sys.argv[1], pathlib.Path(sys.argv[2]); only = set(sys.argv[3].split(",")) if len(sys.argv) > 3 and sys.argv[3] else None
URL = "https://v-anojan1991--chatterbox-tts-chatterbox-web.us-east.modal.run/tts"
m = WhisperModel("small.en", device="cpu", compute_type="int8")
NUM = {"16th":"sixteenth","18000":"eighteen thousand","2027":"twenty twenty seven","2026":"twenty twenty six","16":"sixteen","35":"thirty five",
       "47":"four point seven","500":"five hundred","21":"twenty one","65":"sixty five","neil":"neal",
       "1":"one","2":"two","3":"three","4":"four","5":"five","10":"ten","15th":"fifteenth","2025":"twenty twenty five","30":"thirty",
       "8000":"eight thousand","20":"twenty","31st":"thirty first","1st":"first","halperin":"halprin","halpern":"halprin"}
ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()
def spell(n):
    """Spoken form of a whole number (years 2000-2099 as 'twenty twenty seven')."""
    if 2010 <= n <= 2099: return "twenty " + spell(n - 2000)
    if n < 20: return ONES[n]
    if n < 100: return TENS[n // 10] + ("" if n % 10 == 0 else " " + ONES[n % 10])
    if n < 1000: return ONES[n // 100] + " hundred" + ("" if n % 100 == 0 else " and " + spell(n % 100))
    if n < 1000000: return spell(n // 1000) + " thousand" + ("" if n % 1000 == 0 else " " + spell(n % 1000))
    return str(n)
ACR = {"spf": "s p f", "dkim": "d kim", "dmarc": "d marc", "sdrs": "s d rs", "sdr": "s d r", "crm": "c r m", "api": "a p i", "llc": "l l c", "b2b": "b to b"}
def norm(t):
    t = re.sub(r"\$(\d[\d,]*)", r"\1 dollars", re.sub(r"\[[^\]]*\]", " ", t)).lower().replace("$", "").replace("%", " percent").replace("4.7", "47").replace(",", "").replace("-", " ")
    w = re.sub(r"[^a-z0-9' ]", " ", t).split()
    def say(x):  # any number not in NUM: spell it out, so "150" from Whisper matches "a hundred and fifty" in the script
        if x in NUM: return NUM[x]
        if x.isdigit(): return spell(int(x))
        return ACR.get(x, x)
    s = " " + " ".join(say(x) for x in w).replace("a hundred", "one hundred") + " "
    return s.replace(" i t ", " it ").split()  # "I T" in the TTS text is said as "IT"
def clean(path):
    """Silence breath/sigh noise in pauses between words (house rule: no sighs); cap long pauses at CB_MAXPAUSE (0.6 s)."""
    import soundfile as sf, numpy as np
    a, sr = sf.read(str(path)); a = a if a.ndim == 1 else a.mean(1)
    ws = [w for s in m.transcribe(str(path), word_timestamps=True)[0] for w in s.words]
    sp = np.sqrt(np.mean(a ** 2)) + 1e-9; cuts = []
    for x, y in zip(ws, ws[1:]):
        i, j = int((x.end + .18) * sr), int((y.start - .18) * sr)  # wide margins: Whisper word edges are loose
        if j - i > int(.2 * sr) and np.sqrt(np.mean(a[i:j] ** 2)) / sp > 0.25:
            fd = int(.02 * sr); a[i - fd:i] *= np.linspace(1, 0, fd); a[j:j + fd] *= np.linspace(0, 1, fd); a[i:j] = 0
            print(f"  cleaned pause after '{x.word.strip()}'", flush=True)
        if j - i > int(MAXP * sr): cuts.append((i + int(MAXP * sr), j))
    for i, j in reversed(cuts):
        if not np.any(np.abs(a[i:j]) > 0.02): a = np.concatenate([a[:i], a[j:]])
    sf.write(str(path), a, sr)

import os
MAXP = float(os.environ.get("CB_MAXPAUSE", "0.6"))
CFG = {"voice": os.environ.get("CB_VOICE", "mev"), "model": os.environ.get("CB_MODEL", "turbo"), "temperature": float(os.environ.get("CB_TEMP", "0.7")),
       "pause": float(os.environ.get("CB_PAUSE", "0.3"))}
if "CB_EXAG" in os.environ: CFG["exaggeration"] = float(os.environ["CB_EXAG"])
if "CB_CFG" in os.environ: CFG["cfg_weight"] = float(os.environ["CB_CFG"])
for line in open(src):
    if "|" not in line: continue
    sid, text = line.rstrip("\n").split("|", 1)
    f = text.split("|"); text = f[0]
    kv = dict(x.split("=", 1) for x in f[2].split(",") if "=" in x) if len(f) > 2 else {}
    cfg = dict(CFG)
    for k, n in (("model", "model"), ("exag", "exaggeration"), ("cfg", "cfg_weight"), ("temp", "temperature")):
        if k in kv: cfg[n] = kv[k] if k == "model" else float(kv[k])
    text = re.sub(r"\s*\[(sigh|groan|crying|sniff)\]", "", text)  # house rule: never sigh-type tags
    if only and sid not in only: continue
    want = norm(text); best = (-1, None)
    for k in range(4):
        req = outdir / f"{sid}.json"; req.write_text(json.dumps({"text": text, **cfg}))
        tmp = outdir / f"{sid}.try{k}.wav"
        r = subprocess.run(["curl", "-sS", "-f", "-X", "POST", URL, "-H", "Content-Type: application/json", "-H", "x-api-key: proxy-injected",
                            "--max-time", "900", "-o", str(tmp), "--data-binary", f"@{req}"], capture_output=True, text=True)
        if r.returncode: print(sid, "FAIL", r.stderr.strip(), flush=True); continue
        got = " ".join(s.text for s in m.transcribe(str(tmp))[0])
        sc = difflib.SequenceMatcher(None, want, norm(got)).ratio() - 0.05 * max(0, len(norm(got)) - len(want))
        print(f"{sid} try{k} {sc:.3f} | {got.strip()}", flush=True)
        if sc > best[0]: best = (sc, tmp)
        if sc >= 0.95: break
    final = outdir / f"{sid}.wav"; best[1].rename(final)
    import shutil; shutil.copy(final, outdir / f"{sid}.orig.wav"); clean(final)
    after = difflib.SequenceMatcher(None, want, norm(" ".join(s.text for s in m.transcribe(str(final))[0]))).ratio()
    if after < best[0] - 0.01:  # cleaning clipped a word: keep the uncleaned take
        shutil.copy(outdir / f"{sid}.orig.wav", final); print(f"  clean reverted ({after:.3f} < {best[0]:.3f})", flush=True)
    (outdir / f"{sid}.orig.wav").unlink()
    for f in outdir.glob(f"{sid}.try*.wav"): f.unlink()
