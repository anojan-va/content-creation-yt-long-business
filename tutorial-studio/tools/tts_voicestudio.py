# Usage: [VS_ONLY=2,5] [VS_REUSE=1] [VS_EXTRA=k=v,...] python tools/tts_voicestudio.py <text.txt: paragraphs split by blank lines> <ref.wav> <ref.txt> <out.mp3> [gap_s=0.45]
# Auth: the proxy injects the VoiceStudio Bearer key for the Modal host. Reference: 6-10 s, must not start with "and"/"so" (it leaks).
# Generate one take per paragraph on VoiceStudio/OmniVoice, verify strictly (pause-split chunk ASR),
# trim leaked syllables at the edges, retry other seeds on any mid-paragraph extra/missing word, join.
import sys, re, json, subprocess, difflib, numpy as np, soundfile as sf, pathlib
from faster_whisper import WhisperModel
sys.path.insert(0, "/home/user/content-creation-yt-long-business/tutorial-studio/tools")
src = open("/home/user/content-creation-yt-long-business/tutorial-studio/tools/tts_chatterbox.py").read()
ns = {}; exec("import re\n" + src.split("m = WhisperModel")[1].split("\n", 1)[1].split("def clean(")[0], ns); norm = ns["norm"]
B = "https://v-anojan1991--voicestudio-studio.us-east.modal.run"
import os
# extra generation fields, e.g. VS_EXTRA="class_temperature=0.7,guidance_scale=1.6" (0 = greedy = flat read)
EXTRA = [x for kv in os.environ.get("VS_EXTRA", "").split(",") if "=" in kv for x in ("-F", kv.strip())]
textfile, ref, reftxt, out = sys.argv[1:5]; gap = float(sys.argv[5]) if len(sys.argv) > 5 else 0.45
D = pathlib.Path(out).with_suffix(""); D.mkdir(exist_ok=True)
m = WhisperModel("medium.en", compute_type="int8")
paras = [p.strip() for p in re.split(r"\n\s*\n", open(textfile).read()) if p.strip()]

def chunks(a, sr):
    f = int(.02 * sr); e = np.array([20 * np.log10(np.sqrt(np.mean(a[i:i + f] ** 2)) + 1e-9) for i in range(0, len(a) - f, f)])
    cuts = [0]; run = 0
    for k, v in enumerate(e < -42):
        run = run + 1 if v else 0
        if run == 12: cuts.append((k - 6) * f)
    cuts.append(len(a)); return [(i, j) for i, j in zip(cuts, cuts[1:]) if j - i > int(.12 * sr)]

def asr(a, sr):
    p = str(D / "_tmp.wav"); sf.write(p, a, sr)
    return " ".join(s.text.strip() for s in m.transcribe(p, beam_size=5, condition_on_previous_text=False, without_timestamps=True)[0])

# VS_ONLY="2,5": regenerate only those paragraph numbers, reuse every other paragraph's saved pNN_final.wav
ONLY = {int(x) for x in os.environ.get("VS_ONLY", "").split(",") if x.strip()}
final = []
for n, para in enumerate(paras):
    want = norm(para); best = None
    keepf = D / f"p{n:02d}_final.wav"
    if keepf.exists() and (ONLY and n not in ONLY or not ONLY and os.environ.get("VS_REUSE") == "1"):
        s_, sr_ = sf.read(str(keepf)); final += [s_, np.zeros(int(gap * sr_))]; best = (0, s_, sr_, "saved", [])
        print(f"== p{n} reused saved take", flush=True); continue
    for seed in (7, 11, 23, 42, 99):
        wav = D / f"p{n:02d}_s{seed}.wav"
        for _wait in range(40):  # 503 = server cold-starting (scaled to zero): wait, same seed
            r = subprocess.run(["curl", "-sS", "-L", "-m", "1500", "-H", "Authorization: Bearer proxy-injected", f"{B}/generate",
                                "-F", f"text={para}", "-F", "engine=omnivoice", "-F", "language=English", "-F", "num_step=64",
                                "-F", "effect_preset=raw", "-F", "denoise=false", "-F", "postprocess_output=false", "-F", f"seed={seed}",
                                "-F", f"ref_audio=@{ref}", "-F", f"ref_text=<{reftxt}", *EXTRA, "-o", str(wav), "-w", "%{http_code}"], capture_output=True, text=True)
            if r.stdout != "503": break
            import time; print(f"p{n}: server starting (503), waiting...", flush=True); time.sleep(20)
        if r.stdout != "200": print(f"p{n} seed {seed}: HTTP {r.stdout} {r.stderr[:80]}", flush=True); continue
        a, sr = sf.read(str(wav)); C = chunks(a, sr); T = [norm(asr(a[i:j], sr)) for i, j in C]
        # drop edge chunks that are not part of the paragraph (leaked "and"/"when")
        keep = list(range(len(C)))
        while keep and not set(T[keep[0]]) & set(want[:4]) and len(T[keep[0]]) <= 2: keep.pop(0)
        while keep and not set(T[keep[-1]]) & set(want[-4:]) and len(T[keep[-1]]) <= 2: keep.pop()
        heard = [w for k in keep for w in T[k]]
        ops = [o for o in difflib.SequenceMatcher(None, want, heard, autojunk=False).get_opcodes() if o[0] != "equal"]
        diffs = [(o[0], want[o[1]:o[2]], heard[o[3]:o[4]]) for o in ops]
        print(f"p{n} seed {seed}: chunks {len(C)} kept {len(keep)} diffs {diffs}", flush=True)
        seg = a[C[keep[0]][0]:C[keep[-1]][1]] if keep else a
        score = sum(len(d[1]) + len(d[2]) for d in diffs)
        if best is None or score < best[0]: best = (score, seg, sr, seed, diffs)
        if score == 0: break
    if best is None: sys.exit(f"p{n}: no take generated (server errors above)")
    print(f"== p{n} using seed {best[3]} (diffs {best[4]})", flush=True)
    s = best[1]; fd = int(.01 * best[2]); s[:fd] *= np.linspace(0, 1, fd); s[-fd:] *= np.linspace(1, 0, fd)
    sf.write(str(keepf), s, best[2]); (D / f"p{n:02d}_final.txt").write_text(para + "\n")
    if best[4]: print(f"!! p{n} still differs after all seeds: {best[4]}", flush=True)
    final += [s, np.zeros(int(gap * best[2]))]
sr = best[2]; full = np.concatenate(final[:-1]); sf.write(str(D / "joined.wav"), full, sr)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(D / "joined.wav"), "-ar", "48000", "-b:a", "192k", "-af", "loudnorm=I=-16:TP=-1.5", out], check=True)
print("done", round(len(full) / sr, 1), "s")
