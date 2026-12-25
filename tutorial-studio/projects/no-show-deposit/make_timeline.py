"""timeline.json: every spoken word at its time in the finished voiceover (0.45 s between paragraphs, 0.9 s between
sections, same as the joined mp3). Words come from script text aligned with the recording. python3 make_timeline.py [words.json]"""
import json, os, sys, shutil, pathlib, soundfile as sf
os.chdir(os.path.dirname(os.path.abspath(__file__))); V = pathlib.Path("voice/vs")
if len(sys.argv) > 1: shutil.copy(sys.argv[1], V / "words.json")
W = json.load(open(V / "words.json")); t = 0; out = []; secs = {}
for k, s in enumerate(open(V / "order.txt").read().split()):
    t += .9 if k else 0; secs[s] = round(t, 2)
    for i, p in enumerate(sorted((V / "clean" / s).glob("p*_final.wav"))):
        t += .45 if i else 0
        out += [[round(t + a, 2), round(t + b, 2), w.strip(), f"{s}{i}"] for a, b, w in W[f"{s}/{p.name}"]]
        f = sf.info(str(p)); t += f.frames / f.samplerate
json.dump({"dur": round(t, 2), "sections": secs, "words": out}, open("voice/timeline.json", "w"))
print(t, secs)
cur = None
for a, b, w, p in out:
    if p != cur: print(f"\n[{p} {a:.1f}]", end=" "); cur = p
    print(w + (f"@{a:.1f}" if w[-1] in ".,?" else ""), end=" ")
