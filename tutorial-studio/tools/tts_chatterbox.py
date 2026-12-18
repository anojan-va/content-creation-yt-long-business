# Chatterbox TTS (Modal) voiceover: one take per "id|text" line, re-generated until Whisper matches the script.
# Usage: python tools/tts_chatterbox.py <script.txt> <outdir> [id1,id2]   (key injected by the proxy for the Chatterbox host)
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
def norm(t):
    t = re.sub(r"\[[^\]]*\]", " ", t).lower().replace("$", "").replace("%", " percent").replace("4.7", "47").replace(",", "").replace("-", " ")
    w = re.sub(r"[^a-z0-9' ]", " ", t).split()
    return " ".join(NUM.get(x, x) for x in w).split()
def clean(path):
    """Silence breath/sigh noise in pauses between words (house rule: no sighs); cap long pauses at 0.6 s."""
    import soundfile as sf, numpy as np
    a, sr = sf.read(str(path)); a = a if a.ndim == 1 else a.mean(1)
    ws = [w for s in m.transcribe(str(path), word_timestamps=True)[0] for w in s.words]
    sp = np.sqrt(np.mean(a ** 2)) + 1e-9; cuts = []
    for x, y in zip(ws, ws[1:]):
        i, j = int((x.end + .18) * sr), int((y.start - .18) * sr)  # wide margins: Whisper word edges are loose
        if j - i > int(.2 * sr) and np.sqrt(np.mean(a[i:j] ** 2)) / sp > 0.25:
            fd = int(.02 * sr); a[i - fd:i] *= np.linspace(1, 0, fd); a[j:j + fd] *= np.linspace(0, 1, fd); a[i:j] = 0
            print(f"  cleaned pause after '{x.word.strip()}'", flush=True)
        if j - i > int(.6 * sr): cuts.append((i + int(.6 * sr), j))
    for i, j in reversed(cuts):
        if not np.any(np.abs(a[i:j]) > 0.02): a = np.concatenate([a[:i], a[j:]])
    sf.write(str(path), a, sr)

for line in open(src):
    if "|" not in line: continue
    sid, text = line.rstrip("\n").split("|", 1)
    text = re.sub(r"\s*\[(sigh|groan|crying|sniff)\]", "", text)  # house rule: never sigh-type tags
    if only and sid not in only: continue
    want = norm(text); best = (-1, None)
    for k in range(4):
        req = outdir / f"{sid}.json"; req.write_text(json.dumps({"text": text, "voice": "mev", "model": "turbo", "temperature": 0.7, "pause": 0.3}))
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
