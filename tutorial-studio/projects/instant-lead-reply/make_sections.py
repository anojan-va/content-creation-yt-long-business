"""voice/sections.json + voice/<section>.wav from the cleaned paragraph takes (voice/vs/clean/<piece>/pNN_final.wav),
laid out exactly like the joined voiceover (0.45 s between paragraphs) and cut from the loudness-normalised mp3.
Pieces that are voiced after filming (trap2, rematch2) are held as silence of a planned length for now.
  python3 make_sections.py"""
import json, os, re, pathlib, subprocess, numpy as np, soundfile as sf
os.chdir(os.path.dirname(os.path.abspath(__file__)))
V = pathlib.Path("voice/vs")
SECTIONS = [("open", ["open"]), ("clock", ["clock"]), ("trap", ["trap1", "trap2", "trap3"]), ("form", ["form"]),
            ("message", ["message"]), ("script", ["script"]), ("alert", ["alert"]), ("nudge", ["nudge"]),
            ("rematch", ["rematch1", "rematch2"]), ("limits", ["limits"]), ("end", ["end"])]
PENDING = {"trap2": 3.6, "rematch2": 14.0}   # planned seconds until the real lines are voiced
words = json.load(open(V / "words.json"))
titles = {m.group(1): m.group(2).strip() for m in re.finditer(r"^## (\S+) \| (.+)$", open("script.md").read(), re.M)}
# rebuild the joined timeline (same as the delivered mp3): 0.9 s between pieces, 0.45 s between paragraphs
order = [l for l in open(V / "order.txt").read().split() if (V / "clean" / l).is_dir()]
full, sr = None, 24000
pos, t = {}, 0.0
for k, piece in enumerate(order):
    if k: t += .9
    paras = sorted((V / "clean" / piece).glob("p*_final.wav"))
    pos[piece] = []
    for i, p in enumerate(paras):
        if i: t += .45
        n = sf.info(str(p)).frames / sf.info(str(p)).samplerate
        pos[piece].append((t, n, f"{piece}/{p.name}")); t += n
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "voice/instant-lead-reply_voiceover_clean.mp3", "-ar", "48000", "-ac", "1", "/tmp/_ilr_full.wav"], check=True)
a, sr = sf.read("/tmp/_ilr_full.wav")
out = []
for sid, pieces in SECTIONS:
    parts, ws, gaps, t = [], [], [], 0.0
    for piece in pieces:
        if parts: parts.append(np.zeros(int(.45 * sr))); t += .45
        if piece in PENDING and piece not in pos:
            d = PENDING[piece]; parts.append(np.zeros(int(d * sr))); gaps.append({"piece": piece, "t": round(t, 3), "dur": d}); t += d
            continue
        for i, (s0, n, key) in enumerate(pos[piece]):
            if i: parts.append(np.zeros(int(.45 * sr))); t += .45
            parts.append(a[int(s0 * sr):int((s0 + n) * sr)])
            ws += [{"w": w.strip(), "s": round(t + s, 3), "e": round(t + e, 3)} for s, e, w in words[key]]
            t += n
    wav = f"voice/{sid}.wav"; sf.write(wav, np.concatenate(parts), sr)
    out.append({"id": sid, "title": titles[sid], "text": " ".join(w["w"] for w in ws), "source": "recording",
                "dur": round(t, 2), "words": ws, "wav": wav, "pending": gaps})
    print(f"{sid:8} {t:6.1f}s {len(ws):4} words {gaps or ''}")
json.dump(out, open("voice/sections.json", "w"), indent=1)
print("total", round(sum(s["dur"] for s in out), 1))
