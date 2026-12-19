# Join Chatterbox takes into per-section files and a preview mp3.
# Usage: python tools/chatterbox_join.py <partN.txt> <takes_dir> <preview.mp3> [tempo=1.06]
# A line "id|text|0.8" gets 0.8 s of silence after it (default 0.3 s); use 1.0 tempo for natural pacing.
import sys, subprocess, pathlib, soundfile as sf, numpy as np
src, d, mp3 = sys.argv[1], pathlib.Path(sys.argv[2]), sys.argv[3]; tempo = sys.argv[4] if len(sys.argv) > 4 else "1.06"
rows = [l.rstrip("\n").split("|") for l in open(src) if "|" in l]
ids = [r[0] for r in rows]
gap = {r[0]: float(r[2]) if len(r) > 2 and r[2].strip() else 0.3 for r in rows}
fx = {r[0]: dict(x.split("=", 1) for x in r[3].split(",") if "=" in x) if len(r) > 3 else {} for r in rows}
def act(a, sr, kv):
    """Per-line pitch (semitones) / tempo via rubberband, so lines don't all sit at the same pitch and pace."""
    if not ("pitch" in kv or "tempo" in kv): return a
    import tempfile, os
    t1, t2 = tempfile.mktemp(suffix=".wav"), tempfile.mktemp(suffix=".wav"); sf.write(t1, a, sr)
    ps = 2 ** (float(kv.get("pitch", 0)) / 12); tp = float(kv.get("tempo", 1))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", t1, "-af", f"rubberband=pitch={ps}:tempo={tp}:formant=preserved", t2], check=True)
    b, _ = sf.read(t2); os.unlink(t1); os.unlink(t2); return b
secs = list(dict.fromkeys(i.rsplit("_", 1)[0] for i in ids))
def trim(a, sr, th=0.004):
    k = np.where(np.abs(a) > th)[0]; return a[max(0, k[0] - int(.12 * sr)):k[-1] + int(.15 * sr)]
outs = []
for sec in secs:
    parts = []
    prev = None
    for i in [x for x in ids if x.rsplit("_", 1)[0] == sec]:
        a, sr = sf.read(str(d / f"{i}.wav")); a = act(trim(a if a.ndim == 1 else a.mean(1), sr), sr, fx[i])
        if parts: parts.append(np.zeros(int(gap[prev] * sr)))
        parts.append(a); prev = i
    sf.write(str(d / f"sec_{sec}_raw.wav"), np.concatenate(parts), sr)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(d / f"sec_{sec}_raw.wav"), "-af", f"atempo={tempo}", str(d / f"sec_{sec}.wav")], check=True)
    outs.append(str(d / f"sec_{sec}.wav"))
    print(sec, round(sf.info(outs[-1]).duration, 1), "s")
args = []; fl = []
for k, o in enumerate(outs):
    args += ["-i", o]; fl.append(f"[{k}]apad=pad_dur=0.75[a{k}]")
fl.append("".join(f"[a{k}]" for k in range(len(outs))) + f"concat=n={len(outs)}:v=0:a=1,loudnorm=I=-16:TP=-1.5")
subprocess.run(["ffmpeg", "-v", "error", "-y", *args, "-filter_complex", ";".join(fl), "-ar", "44100", "-b:a", "192k", mp3], check=True)
