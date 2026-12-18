"""Expressive narration with Gemini TTS (Google AI Studio), the same voice as the Anomiz science channel.

Writes projects/<slug>/voice/rec_<id>.wav per script.md section; then `python tools/voice.py --project ...`
picks those up (source "rec_file") and makes Whisper word timings.

  python tools/tts_gemini.py --project projects/<slug> [--only hook,proof] [--voice Algenib] [--max-calls 12]

Keys: $GEMINI_API_KEYS (several, comma/space separated, each with its own free quota: ~3 requests/min, 10/day),
else $GEMINI_API_KEY. Keys are never written to disk.
Style: edit.json → voice.style (default HOST below) and voice.styles {section_id: style} for per-section moods.
Long sections (> --max-words) are recorded as two takes split at a paragraph and joined with a short breath gap,
because long Gemini takes fail more often (HTTP 500/502) and drift in tone.
"""
import argparse
import base64
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request

sys.path.insert(0, os.path.dirname(__file__))
from voice import parse_script  # noqa: E402

MODEL = "gemini-2.5-flash-preview-tts"
VOICE = "Algenib"        # Anomiz long-form narrator
HOST = ("as yourself, a YouTube channel host, speaking honestly and personally to one viewer, relaxed and warm, "
        "conversational, natural pace, real pauses between thoughts, a little smile in the voice, never robotic")


def keys():
    ks = [k for k in re.split(r"[,;\s]+", os.environ.get("GEMINI_API_KEYS", "")) if k]
    one = os.environ.get("GEMINI_API_KEY")
    return ks + ([one] if one and one not in ks else []) or [""]


KEYS = keys()
KI = [int(os.environ.get("GEMINI_KEY_START", "0")) % len(KEYS)]


def speak(text, out, voice, style):
    body = {"contents": [{"parts": [{"text": f"Say {style}:\n\n{text}"}]}],
            "generationConfig": {"responseModalities": ["AUDIO"],
                                 "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}}}}
    last = ""
    for _ in range(len(KEYS)):
        k = KEYS[KI[0]]
        req = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent",
                                     data=json.dumps(body).encode(), method="POST",
                                     headers={"content-type": "application/json", **({"x-goog-api-key": k} if k else {})})
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                data = json.loads(r.read())
            break
        except urllib.error.HTTPError as e:
            last = f"HTTP {e.code}: {e.read().decode('utf-8', 'replace')[:160]}"
            if e.code in (402, 403, 429):              # this key is out of quota: next key
                print(f"  key #{KI[0] + 1}: {last.splitlines()[0][:90]} -> next key", flush=True)
                KI[0] = (KI[0] + 1) % len(KEYS)
                continue
            raise RuntimeError(last)
    else:
        raise RuntimeError("all keys refused: " + last)
    part = next(p for p in data["candidates"][0]["content"]["parts"] if "inlineData" in p)["inlineData"]
    rate = part.get("mimeType", "").split("rate=")[-1] if "rate=" in part.get("mimeType", "") else "24000"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", rate, "-ac", "1", "-i", "-",
                    "-af", "highpass=f=80,loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "48000", "-ac", "1", out],
                   input=base64.b64decode(part["data"]), check=True)
    KI[0] = (KI[0] + 1) % len(KEYS)               # spread calls over the keys (3/min each)


def paragraphs(raw):
    return [p.strip() for p in re.split(r"\n\s*\n", raw) if p.strip()]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True)
    ap.add_argument("--only")
    ap.add_argument("--voice")
    ap.add_argument("--max-words", type=int, default=130)
    ap.add_argument("--max-calls", type=int, default=40)
    ap.add_argument("--wait", type=float, default=22, help="seconds between calls (keys rotate)")
    a = ap.parse_args()
    P = os.path.abspath(a.project)
    cfg = json.load(open(os.path.join(P, "edit.json")))
    vc = cfg.get("voice", {})
    voice = a.voice or vc.get("gemini_voice", VOICE)
    vdir = os.path.join(P, "voice")
    tdir = os.path.join(vdir, "takes")
    os.makedirs(tdir, exist_ok=True)
    only = set(a.only.split(",")) if a.only else None
    # raw section text keeps the paragraph breaks (parse_script joins them)
    raw = re.sub(r"<!--.*?-->", "", open(os.path.join(P, "script.md"), encoding="utf-8").read(), flags=re.S)
    blocks = {m.group(1): m.group(2) for m in re.finditer(r"^##\s+([\w\-]+)[^\n]*\n(.*?)(?=^##\s|\Z)", raw, flags=re.S | re.M)}
    calls = 0
    for s in parse_script(os.path.join(P, "script.md")):
        sid = s["id"]
        out = os.path.join(vdir, f"rec_{sid}.wav")
        if (only and sid not in only) or (os.path.exists(out) and not only):
            continue
        style = vc.get("styles", {}).get(sid, vc.get("style", HOST))
        paras = [re.sub(r"[*_`>]", "", p) for p in paragraphs(blocks[sid])]
        words = sum(len(p.split()) for p in paras)
        takes = [paras]
        if words > a.max_words and len(paras) > 1:       # split near the middle at a paragraph
            acc, k = 0, 0
            while k < len(paras) - 1 and acc + len(paras[k].split()) / 2 < words / 2:
                acc += len(paras[k].split()); k += 1
            k = max(1, k)
            takes = [paras[:k], paras[k:]]
        files = []
        for i, tp in enumerate(takes):
            tf = os.path.join(tdir, f"{sid}_{i}.wav")
            files.append(tf)
            if os.path.exists(tf) and not only:
                continue
            for attempt in range(3):
                if calls >= a.max_calls:
                    sys.exit(f"stopped: --max-calls {a.max_calls} reached")
                calls += 1
                try:
                    print(f"[{sid} take {i + 1}/{len(takes)}] {sum(len(p.split()) for p in tp)} words, key #{KI[0] + 1}", flush=True)
                    speak("\n\n".join(tp), tf, voice, style)
                    break
                except Exception as e:                      # noqa: BLE001
                    print(f"  failed: {str(e)[:120]}", flush=True)
                    if "all keys refused" in str(e):
                        sys.exit("quota used up on every key; try again tomorrow or add keys")
                    time.sleep(a.wait)
            else:
                sys.exit(f"{sid}: 3 failures")
            time.sleep(a.wait)
        if len(files) == 1:
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", files[0], out], check=True)
        else:   # join takes with a 0.35 s breath
            inp = sum((["-i", f] for f in files), [])
            fl = "".join(f"[{i}]apad=pad_dur=0.35[a{i}];" for i in range(len(files) - 1))
            cat = "".join(f"[a{i}]" for i in range(len(files) - 1)) + f"[{len(files) - 1}]"
            subprocess.run(["ffmpeg", "-v", "error", "-y", *inp, "-filter_complex",
                            f"{fl}{cat}concat=n={len(files)}:v=0:a=1", out], check=True)
        print(f"  -> {os.path.relpath(out, P)}", flush=True)
    print("done, calls:", calls)


if __name__ == "__main__":
    main()
