# Join Chatterbox takes into per-section files and a preview mp3.
# Usage: python tools/chatterbox_join.py <partN.txt> <takes_dir> <preview.mp3> [tempo=1.06]
import sys, subprocess, pathlib, soundfile as sf, numpy as np
src, d, mp3 = sys.argv[1], pathlib.Path(sys.argv[2]), sys.argv[3]; tempo = sys.argv[4] if len(sys.argv) > 4 else "1.06"
ids = [l.split("|", 1)[0] for l in open(src) if "|" in l]
secs = list(dict.fromkeys(i.rsplit("_", 1)[0] for i in ids))
def trim(a, sr, th=0.004):
    k = np.where(np.abs(a) > th)[0]; return a[max(0, k[0] - int(.12 * sr)):k[-1] + int(.15 * sr)]
outs = []
for sec in secs:
    parts = []
    for i in [x for x in ids if x.rsplit("_", 1)[0] == sec]:
        a, sr = sf.read(str(d / f"{i}.wav")); a = trim(a if a.ndim == 1 else a.mean(1), sr)
        if parts: parts.append(np.zeros(int(.3 * sr)))
        parts.append(a)
    sf.write(str(d / f"sec_{sec}_raw.wav"), np.concatenate(parts), sr)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(d / f"sec_{sec}_raw.wav"), "-af", f"atempo={tempo}", str(d / f"sec_{sec}.wav")], check=True)
    outs.append(str(d / f"sec_{sec}.wav"))
    print(sec, round(sf.info(outs[-1]).duration, 1), "s")
args = []; fl = []
for k, o in enumerate(outs):
    args += ["-i", o]; fl.append(f"[{k}]apad=pad_dur=0.75[a{k}]")
fl.append("".join(f"[a{k}]" for k in range(len(outs))) + f"concat=n={len(outs)}:v=0:a=1,loudnorm=I=-16:TP=-1.5")
subprocess.run(["ffmpeg", "-v", "error", "-y", *args, "-filter_complex", ";".join(fl), "-ar", "44100", "-b:a", "192k", mp3], check=True)
