"""Narration: script.md sections -> voice/<id>.wav + word timings -> voice/sections.json

  python tools/voice.py --project projects/<slug>                       # Kokoro (free, local) per edit.json voice
  python tools/voice.py --project projects/<slug> --provider espeak     # instant robotic draft
  python tools/voice.py --project projects/<slug> --recorded my_vo.wav  # your own mic recording of the whole script
  python tools/voice.py --project projects/<slug> --only step2          # regenerate one section

Your own recording is transcribed with Whisper and split into sections by matching the script text,
so read the script in order (ad-libs are fine; matching is fuzzy). Per-section recordings also work:
drop voice/rec_<id>.wav files in and they are used instead of TTS.
"""
import argparse
import difflib
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from common import REPO, ffprobe_duration, load_json, run, save_json  # noqa: E402

HF_DIR = os.path.join(REPO, "whatif-3d-studio")
_MODEL = None


def parse_script(path):
    txt = open(path, encoding="utf-8").read()
    txt = re.sub(r"<!--.*?-->", "", txt, flags=re.S)
    secs, cur = [], None
    for line in txt.splitlines():
        m = re.match(r"^##\s+([\w\-]+)\s*(?:\|\s*(.+))?$", line.strip())
        if m:
            cur = {"id": m.group(1), "title": (m.group(2) or m.group(1)).strip(), "text": ""}
            secs.append(cur)
        elif cur is not None and line.strip() and not line.startswith("#"):
            cur["text"] += " " + line.strip()
    for s in secs:
        s["text"] = re.sub(r"[*_`>]", "", s["text"]).strip()
    return [s for s in secs if s["text"]]


def model():
    global _MODEL
    if _MODEL is None:
        from faster_whisper import WhisperModel
        _MODEL = WhisperModel(os.environ.get("WHISPER_MODEL", "small"), device="cpu", compute_type="int8")
    return _MODEL


def words_of(wav, prompt=None):
    segs, _ = model().transcribe(wav, word_timestamps=True, language="en", initial_prompt=prompt)
    out = []
    for s in segs:
        for w in s.words or []:
            out.append({"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)})
    return out


def best_words(wav, text):
    """Whisper without a prompt first (a prompt can make it drop whole sentences); retry with one if words are missing."""
    expect = len(text.split())
    ws = words_of(wav)
    if len(ws) < 0.85 * expect:
        alt = words_of(wav, prompt=text[:200])
        if len(alt) > len(ws):
            ws = alt
    if len(ws) < 0.85 * expect:
        print(f"  ! only {len(ws)}/{expect} words timed; word-synced callouts in this section may be off")
    return ws


def align_to_script(ws, text):
    """TTS read the script verbatim, so keep Whisper's timings but the script's spelling (names Whisper mishears:
    Claude -> 'clawed', repo names, numbers). Equal runs map 1:1; mismatched runs spread the script words over the
    time span Whisper heard there."""
    import difflib
    sw = text.split()
    if not ws or not sw:
        return ws
    a, b = [norm(w["w"]) for w in ws], [norm(w) for w in sw]
    out = []
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if op == "equal":
            out += [{**ws[i1 + k], "w": sw[j1 + k]} for k in range(i2 - i1)]
        elif op in ("replace", "insert") and j2 > j1:
            if i2 > i1:
                t0, t1 = ws[i1]["s"], ws[i2 - 1]["e"]
            else:  # words Whisper dropped: squeeze them between the neighbours
                t0 = ws[i1 - 1]["e"] if i1 > 0 else 0.0
                t1 = ws[i1]["s"] if i1 < len(ws) else t0 + 0.3 * (j2 - j1)
            n = j2 - j1; step = max(0.05, (t1 - t0) / n)
            out += [{"w": sw[j1 + k], "s": round(t0 + k * step, 3), "e": round(t0 + (k + 1) * step, 3)} for k in range(n)]
    return out


def tts(provider, text, voice, speed, out):
    if provider == "kokoro":
        r = subprocess.run(["npx", "hyperframes", "tts", text, "-v", voice, "-s", str(speed), "-o", out],
                           cwd=HF_DIR, capture_output=True, text=True)
        if r.returncode != 0 or not os.path.exists(out):
            sys.exit("kokoro failed: " + (r.stderr or r.stdout)[-800:])
    elif provider == "espeak":
        run(["espeak-ng", "-v", "en-us+m3", "-s", str(int(165 * speed)), "-w", out, text])
    else:
        sys.exit(f"unknown provider {provider}")
    # normalise: 48k mono, trim edges, small tail
    tmp = out + ".tmp.wav"
    run(["ffmpeg", "-y", "-v", "error", "-i", out, "-af",
         "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,apad=pad_dur=0.25",
         "-ar", "48000", "-ac", "1", tmp])
    os.replace(tmp, out)


def norm(w):
    return re.sub(r"[^a-z0-9]", "", w.lower())


def split_recording(rec, sections, vdir):
    print("transcribing your recording (Whisper)...")
    words = words_of(rec)
    rw = [norm(w["w"]) for w in words]
    sw, owner = [], []
    for i, s in enumerate(sections):
        for w in s["text"].split():
            if norm(w):
                sw.append(norm(w)); owner.append(i)
    sm = difflib.SequenceMatcher(a=sw, b=rw, autojunk=False)
    first = {}
    for a0, b0, n in sm.get_matching_blocks():
        for k in range(n):
            first.setdefault(owner[a0 + k], b0 + k)
    starts = []
    for i in range(len(sections)):
        starts.append(first.get(i))
    # fill gaps monotonically
    for i in range(len(starts)):
        if starts[i] is None:
            starts[i] = starts[i - 1] if i else 0
    dur = ffprobe_duration(rec)
    for i, s in enumerate(sections):
        b = starts[i]
        t0 = 0.0 if i == 0 else max(0.0, words[b]["s"] - 0.15)
        t1 = dur if i == len(sections) - 1 else max(t0 + 0.3, words[starts[i + 1]]["s"] - 0.15)
        out = os.path.join(vdir, f"{s['id']}.wav")
        run(["ffmpeg", "-y", "-v", "error", "-ss", f"{t0:.3f}", "-to", f"{t1:.3f}", "-i", rec, "-ar", "48000", "-ac", "1", out])
        s["source"] = "recording"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True)
    ap.add_argument("--provider", choices=["kokoro", "espeak"])
    ap.add_argument("--recorded", help="your full voiceover recording")
    ap.add_argument("--only", help="comma list of section ids to (re)generate")
    a = ap.parse_args()
    P = os.path.abspath(a.project)
    cfg = load_json(os.path.join(P, "edit.json"))
    vc = cfg.get("voice", {})
    provider = a.provider or vc.get("provider", "kokoro")
    sections = parse_script(os.path.join(P, "script.md"))
    vdir = os.path.join(P, "voice")
    os.makedirs(vdir, exist_ok=True)
    only = set(a.only.split(",")) if a.only else None
    old = {}
    sj = os.path.join(vdir, "sections.json")
    if os.path.exists(sj):
        old = {s["id"]: s for s in load_json(sj)}

    if a.recorded:
        split_recording(a.recorded, sections, vdir)
    for s in sections:
        out = os.path.join(vdir, f"{s['id']}.wav")
        rec = os.path.join(vdir, f"rec_{s['id']}.wav")
        if only and s["id"] not in only and s["id"] in old:
            s.update({k: old[s["id"]][k] for k in ("words", "dur", "source") if k in old[s["id"]]})
            continue
        if a.recorded:
            pass
        elif os.path.exists(rec):
            run(["ffmpeg", "-y", "-v", "error", "-i", rec, "-ar", "48000", "-ac", "1", out])
            s["source"] = "rec_file"
        else:
            print(f"[{s['id']}] {provider}: {s['text'][:70]}...")
            tts(provider, s["text"], vc.get("voice", "am_michael"), vc.get("speed", 1.0), out)
            s["source"] = provider
        s["dur"] = round(ffprobe_duration(out), 3)
        s["words"] = best_words(out, s["text"])
        if s.get("source") not in ("rec_file", "recorded") and not a.recorded:
            s["words"] = align_to_script(s["words"], s["text"])
    t = 0.0
    for s in sections:
        s["wav"] = f"voice/{s['id']}.wav"
        if "dur" not in s:
            s["dur"] = round(ffprobe_duration(os.path.join(P, s["wav"])), 3)
        t += s["dur"]
    save_json(sj, sections)
    print(f"{len(sections)} sections, {t:.1f}s of narration -> {sj}")


if __name__ == "__main__":
    main()
