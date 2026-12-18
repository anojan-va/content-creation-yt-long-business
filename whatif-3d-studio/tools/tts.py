"""tools/tts.py — generate the character voices from a dialogue script with a TTS API, and build the timeline.

  python tools/tts.py --project projects/<slug> [--provider elevenlabs|openai|google|kokoro|espeak] [--script path] [--gap 0.25]

Script: the project's input/script.txt in dialogue format ("GIRL (crying): Before I die..."; see tools/dialogue.py).
Voices: projects/<slug>/input/voices.json maps each speaker to a voice (written with defaults on the first run):
    {"GIRL": "21m00Tcm4TlvDq8ikWAM", "BOY": {"voice": "pNInz6obpgDQGcFmaJgB", "stability": 0.4}}
API key: ELEVENLABS_API_KEY, OPENAI_API_KEY or GOOGLE_TTS_API_KEY in the environment (or --key). The key is never written to disk.
google: Google Cloud Text-to-Speech (an API key with the "Cloud Text-to-Speech API" allowed). Voice = a voice name such as
"en-US-Chirp3-HD-Charon" (premium, most natural; default) or "en-US-Neural2-D" (language is taken from the name).
Neural2/WaveNet voices give exact word timings (SSML marks); Chirp 3 HD voices give exact line timings and estimated word
timings inside each line (run tools/transcribe.py afterwards for Whisper-exact word timings if needed).
kokoro: free, natural local voices (Kokoro-82M through `npx hyperframes tts`; the model downloads once from huggingface.co).
Voices: am_michael, am_adam, bm_george (male), af_heart, af_nova, bf_emma (female). Good enough to publish.
espeak: free, offline, robotic DRAFT voices (needs espeak-ng installed) for testing timing and previews before paying for TTS;
replace them with real voices (ElevenLabs/OpenAI or recorded) before publishing.

ElevenLabs returns character timings, so word timings are exact (no Whisper needed).
OpenAI returns audio only; word timings are spread over each line's voiced span (good for lip sync);
run tools/transcribe.py afterwards for Whisper-exact timings if you like.
Writes input/voiceover.wav, timeline/{words,sentences,lines}.json + transcript.txt, and updates config.json.
"""
import argparse, base64, json, os, re, subprocess, sys, tempfile, urllib.error, urllib.request
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from common import load_audio, load_json, save_json, sentences_from_words, write_timeline
from dialogue import parse_dialogue

SR = 44100
ELEVEN_DEFAULT = ["21m00Tcm4TlvDq8ikWAM", "pNInz6obpgDQGcFmaJgB", "EXAVITQu4vr4xnSDxMaL", "ErXwobaYiN019PkySvjV",
                  "MF3mGyEYCl7XYWbV9V6O", "TxGEqnHWrfWFTfGW9XjX", "AZnzlk1XvdvUeBnXmlld", "VR6AewLTigWG4xSOukaG"]
OPENAI_DEFAULT = ["coral", "ash", "nova", "onyx", "shimmer", "echo", "sage", "fable"]
KOKORO_DEFAULT = ["am_michael", "af_heart", "bm_george", "af_nova", "am_adam", "bf_emma"]
ESPEAK_DEFAULT = ["en-us+f3", "en-us+m3", "en-gb+f4", "en-gb+m4", "en-us+f2", "en-us+m1", "en+f5", "en+m7"]
# premium Chirp 3 HD voices first (most natural); Neural2 voices support exact SSML-mark timings
GOOGLE_DEFAULT = ["en-US-Chirp3-HD-Kore", "en-US-Chirp3-HD-Puck", "en-US-Chirp3-HD-Aoede", "en-US-Chirp3-HD-Charon", "en-US-Chirp3-HD-Leda", "en-US-Chirp3-HD-Fenrir", "en-US-Chirp3-HD-Zephyr", "en-US-Chirp3-HD-Orus"]
GOOGLE_EMO = {"crying": (-2.0, 0.88), "sad": (-2.5, 0.9), "shocked": (3.0, 1.12), "scream": (4.0, 1.15), "angry": (1.0, 1.1), "happy": (2.0, 1.06),
              "excited": (3.0, 1.12), "flat": (-1.5, 0.95), "deadpan": (-2.0, 0.92), "nervous": (2.0, 1.1), "whisper": (-1.0, 0.9), "smirk": (-1.0, 0.95)}
ESPEAK_EMO = {"crying": (-12, 120), "sad": (-10, 130), "shocked": (25, 175), "scream": (35, 180), "angry": (5, 175), "happy": (12, 170),
              "excited": (18, 185), "flat": (-6, 150), "deadpan": (-6, 145), "nervous": (10, 175), "whisper": (0, 140)}


def post(url, headers, body):
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={**headers, "Content-Type": "application/json"}, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=180) as r:
            return r.read()
    except urllib.error.HTTPError as e:
        msg = e.read().decode(errors='replace')
        hint = ""
        if "API_KEY_SERVICE_BLOCKED" in msg or "SERVICE_DISABLED" in msg or "has not been used" in msg:
            hint = ("\nFix (Google): Cloud Console > APIs & Services > Library > 'Cloud Text-to-Speech API' > Enable; then Credentials > "
                    "your API key > API restrictions: add 'Cloud Text-to-Speech API' (or 'Don't restrict'); billing must be on for the project.")
        sys.exit(f"TTS request failed ({e.code}): {msg[:600]}{hint}")
    except urllib.error.URLError as e:
        sys.exit(f"TTS request failed: {e.reason} (check the internet connection / network allowlist)")


def decode(data, suffix):
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as f:
        f.write(data); p = f.name
    try:
        return load_audio(p, SR)
    finally:
        os.unlink(p)


def words_from_chars(text, chars, starts, ends):
    """ElevenLabs character alignment -> word list (relative seconds)."""
    out, cur, s0, e0 = [], "", None, None
    for c, s, e in zip(chars, starts, ends):
        if c.isspace():
            if cur.strip(): out.append({"word": cur.strip(), "start": s0, "end": e0})
            cur, s0 = "", None; continue
        if s0 is None: s0 = s
        cur += c; e0 = e
    if cur.strip(): out.append({"word": cur.strip(), "start": s0, "end": e0})
    return out


def eleven(line, voice, key, model):
    v = voice if isinstance(voice, dict) else {"voice": voice}
    text = line["text"]
    if model.startswith("eleven_v3") and line["emotion"]:
        text = f"[{line['emotion']}] {text}"            # v3 understands audio tags like [crying], [whispers], [laughs]
    body = {"text": text, "model_id": model,
            "voice_settings": {"stability": v.get("stability", 0.45), "similarity_boost": v.get("similarity", 0.8), "style": v.get("style", 0.35), "use_speaker_boost": True}}
    raw = post(f"https://api.elevenlabs.io/v1/text-to-speech/{v['voice']}/with-timestamps?output_format=mp3_44100_128", {"xi-api-key": key}, body)
    js = json.loads(raw)
    audio = decode(base64.b64decode(js["audio_base64"]), ".mp3")
    al = js.get("normalized_alignment") or js.get("alignment") or {}
    words = words_from_chars(text, al.get("characters", []), al.get("character_start_times_seconds", []), al.get("character_end_times_seconds", []))
    if text != line["text"]:                              # drop the [emotion] tag's own "words"
        words = [w for w in words if not re.match(r"^\[.*\]$", w["word"]) and not w["word"].startswith("[") and not w["word"].endswith("]")]
    return audio, words


def openai(line, voice, key, model):
    v = voice if isinstance(voice, dict) else {"voice": voice}
    body = {"model": model, "voice": v["voice"], "input": line["text"], "response_format": "wav"}
    if line["emotion"] or v.get("instructions"):
        body["instructions"] = v.get("instructions") or f"Speak in a {line['emotion']} way, like a character in a short animated comedy skit."
    audio = decode(post("https://api.openai.com/v1/audio/speech", {"Authorization": f"Bearer {key}"}, body), ".wav")
    return audio, None


def google(line, voice, key, model):
    """Google Cloud TTS (v1beta1 for word timepoints via <mark>)."""
    import html
    v = voice if isinstance(voice, dict) else {"voice": voice}
    name = v["voice"]; lang = v.get("language") or "-".join(name.split("-")[:2])
    dp, rate = GOOGLE_EMO.get(line["emotion"], (0.0, 1.0))
    toks = re.findall(r"\S+", line["text"])
    ssml = "<speak>" + " ".join(f'<mark name="w{i}"/>{html.escape(t)}' for i, t in enumerate(toks)) + '<mark name="end"/></speak>'
    body = {"input": {"ssml": ssml}, "voice": {"languageCode": lang, "name": name},
            "audioConfig": {"audioEncoding": "LINEAR16", "sampleRateHertz": SR, "speakingRate": v.get("rate", rate), "pitch": v.get("pitch", 0.0) + dp},
            "enableTimePointing": ["SSML_MARK"]}
    if "Chirp" in name or "Journey" in name:         # premium voices: plain text only, no pitch, no SSML marks
        body = {"input": {"text": line["text"]}, "voice": {"languageCode": lang, "name": name},
                "audioConfig": {"audioEncoding": "LINEAR16", "sampleRateHertz": SR, **({"speakingRate": v["rate"]} if "rate" in v else {})}}
    elif "Studio" in name:
        body["audioConfig"].pop("pitch", None)
    js = json.loads(post("https://texttospeech.googleapis.com/v1beta1/text:synthesize", {"X-Goog-Api-Key": key}, body))
    audio = decode(base64.b64decode(js["audioContent"]), ".wav")
    tp = {t["markName"]: t["timeSeconds"] for t in js.get("timepoints", [])}
    if len(tp) < len(toks):
        return audio, None                                    # voice without mark support -> spread_words
    ends = [tp.get(f"w{i + 1}", tp.get("end", len(audio) / SR)) for i in range(len(toks))]
    words = [{"word": t, "start": tp[f"w{i}"], "end": max(tp[f"w{i}"] + 0.08, ends[i] - 0.04)} for i, t in enumerate(toks)]
    return audio, words


def espeak(line, voice, key, model):
    import shutil
    exe = shutil.which("espeak-ng") or shutil.which("espeak")
    if not exe:
        sys.exit("espeak-ng is not installed (Linux: sudo apt-get install espeak-ng; macOS: brew install espeak-ng)")
    v = voice if isinstance(voice, dict) else {"voice": voice}
    dp, spd = ESPEAK_EMO.get(line["emotion"], (0, 160))
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
        p = f.name
    try:
        r = subprocess.run([exe, "-v", v["voice"], "-s", str(v.get("speed", spd)), "-p", str(max(0, min(99, 50 + v.get("pitch", 0) + dp))), "-w", p, line["text"]], capture_output=True)
        if r.returncode:
            sys.exit(f"espeak failed: {r.stderr.decode()[-300:]}")
        return load_audio(p, SR), None
    finally:
        os.unlink(p)


def kokoro(line, voice, key, model):
    """local Kokoro-82M voice through the HyperFrames CLI (installed with the studio's npm packages)."""
    v = voice if isinstance(voice, dict) else {"voice": voice}
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
        p = f.name
    try:
        cmd = ["npx", "--no-install", "hyperframes", "tts", line["text"], "-v", v["voice"], "-s", str(v.get("speed", 1.0)), "-o", p]
        r = subprocess.run(cmd, capture_output=True, cwd=root, shell=os.name == "nt")
        if r.returncode or not os.path.exists(p) or os.path.getsize(p) < 1000:
            sys.exit(f"kokoro (hyperframes tts) failed: {(r.stderr or r.stdout).decode()[-400:]}")
        return load_audio(p, SR), None
    finally:
        if os.path.exists(p): os.unlink(p)


def spread_words(text, audio):
    """No timings from the API: spread the words over the voiced part of the clip, weighted by length."""
    env = np.abs(audio); hop = SR // 100
    fr = np.array([env[i:i + hop].mean() for i in range(0, len(env), hop)]) if len(env) else np.zeros(1)
    on = np.where(fr > max(1e-4, fr.max() * 0.08))[0]
    t0, t1 = (on[0] / 100, (on[-1] + 1) / 100) if len(on) else (0.0, len(audio) / SR)
    toks = re.findall(r"\S+", text); weights = [max(2, len(re.sub(r"\W", "", t))) + (3 if re.search(r"[,.!?…]$", t) else 0) for t in toks]
    tot, acc, out = sum(weights), 0.0, []
    for t, w in zip(toks, weights):
        s = t0 + (t1 - t0) * acc / tot; acc += w; e = t0 + (t1 - t0) * acc / tot
        out.append({"word": t, "start": s, "end": e - min(0.06, (e - s) * 0.25)})
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True)
    ap.add_argument("--script")
    ap.add_argument("--provider", choices=["elevenlabs", "openai", "google", "kokoro", "espeak"], default=None)
    ap.add_argument("--model", default=None, help="elevenlabs: eleven_multilingual_v2 (default) | eleven_v3 (emotion tags) ; openai: gpt-4o-mini-tts")
    ap.add_argument("--key", default=None)
    ap.add_argument("--gap", type=float, default=0.25, help="silence between lines (s)")
    ap.add_argument("--scene-gap", type=float, default=0.9, help="extra silence before a line after a --- scene break (s)")
    ap.add_argument("--lead", type=float, default=0.3, help="silence before the first line (s)")
    ap.add_argument("--tail", type=float, default=1.2, help="silence after the last line (s)")
    a = ap.parse_args()
    P = a.project
    cfg = load_json(os.path.join(P, "config.json"))
    script = a.script or (os.path.join(P, cfg["script"]) if cfg.get("script") else os.path.join(P, "input", "script.txt"))
    if not os.path.exists(script):
        sys.exit(f"script not found: {script}")
    lines = parse_dialogue(open(script, encoding="utf-8").read())
    if not lines:
        lines = [{"speaker": "NARRATOR", "emotion": "", "text": l.strip()} for l in open(script, encoding="utf-8") if l.strip() and not l.startswith("#")]
    provider = a.provider or ("elevenlabs" if os.environ.get("ELEVENLABS_API_KEY") else "openai" if os.environ.get("OPENAI_API_KEY") else "google" if os.environ.get("GOOGLE_TTS_API_KEY") else "kokoro")
    ENV = {"elevenlabs": "ELEVENLABS_API_KEY", "openai": "OPENAI_API_KEY", "google": "GOOGLE_TTS_API_KEY"}
    key = "-" if provider in ("espeak", "kokoro") else a.key or os.environ.get(ENV[provider])
    if not key:
        sys.exit(f"no API key: set {ENV[provider]} (or pass --key)")
    model = a.model or {"elevenlabs": "eleven_multilingual_v2", "openai": "gpt-4o-mini-tts", "google": "google-tts", "kokoro": "kokoro-82m", "espeak": "espeak-ng"}[provider]
    vpath = os.path.join(P, "input", {"espeak": "voices_espeak.json", "google": "voices_google.json", "kokoro": "voices_kokoro.json"}.get(provider, "voices.json"))
    voices = load_json(vpath) if os.path.exists(vpath) else {}
    pool = {"elevenlabs": ELEVEN_DEFAULT, "openai": OPENAI_DEFAULT, "google": GOOGLE_DEFAULT, "kokoro": KOKORO_DEFAULT, "espeak": ESPEAK_DEFAULT}[provider]
    if provider == "espeak":
        print("  draft voices (espeak): robotic; use ElevenLabs/OpenAI or recorded audio for the published video")
    speakers = list(dict.fromkeys(l["speaker"] for l in lines))
    for i, s in enumerate(speakers):
        if s not in voices:
            voices[s] = pool[i % len(pool)]; print(f"  {s}: no voice set, using default '{voices[s]}' (edit {os.path.relpath(vpath, P)} to choose)")
    save_json(vpath, voices)

    clips, words, out_lines, t = [], [], [], a.lead
    clips.append(np.zeros(int(a.lead * SR), np.float32))
    for i, l in enumerate(lines):
        print(f"  [{i + 1}/{len(lines)}] {l['speaker']}: {l['text'][:60]}")
        audio, ws = {"elevenlabs": eleven, "openai": openai, "google": google, "kokoro": kokoro, "espeak": espeak}[provider](l, voices[l["speaker"]], key, model)
        if not ws:                                    # no word timings: trim the clip's own leading/trailing silence first
            env = np.abs(audio); hop = SR // 100
            fr = np.array([env[j:j + hop].mean() for j in range(0, len(env), hop)]) if len(env) else np.zeros(1)
            on = np.where(fr > max(1e-4, fr.max() * 0.05))[0]
            if len(on): audio = audio[max(0, on[0] * hop - SR // 25): min(len(audio), (on[-1] + 1) * hop + SR // 12)]
        ws = ws or spread_words(l["text"], audio)
        for w in ws:
            words.append({"word": w["word"], "start": round(t + w["start"], 3), "end": round(t + w["end"], 3), "speaker": l["speaker"], "line": i})
        out_lines.append({"i": i, "speaker": l["speaker"], "emotion": l["emotion"], "text": l["text"], "start": round(t + ws[0]["start"], 3), "end": round(t + ws[-1]["end"], 3)})
        clips.append(audio.astype(np.float32)); t += len(audio) / SR
        gap = 0.0 if i == len(lines) - 1 else a.gap + (a.scene_gap if lines[i + 1].get("break") else 0)
        clips.append(np.zeros(int(gap * SR), np.float32)); t += gap
    clips.append(np.zeros(int(a.tail * SR), np.float32))
    voice = np.concatenate(clips)
    os.makedirs(os.path.join(P, "input"), exist_ok=True)
    wav = os.path.join(P, "input", "voiceover.wav")
    pcm = (np.clip(voice, -1, 1) * 32767).astype("<i2").tobytes()
    p = subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-", wav], input=pcm)
    if p.returncode:
        sys.exit("ffmpeg could not write the voiceover")
    tl = os.path.join(P, "timeline")
    write_timeline(tl, words, sentences_from_words(words), f"tts:{provider}:{model}")
    save_json(os.path.join(tl, "lines.json"), out_lines)
    cfg["voiceover"] = "input/voiceover.wav"; cfg["duration"] = round(len(voice) / SR, 3)
    save_json(os.path.join(P, "config.json"), cfg)
    print(f"voiceover: {cfg['duration']:.1f}s, {len(out_lines)} lines, speakers {', '.join(speakers)} -> {wav}")


if __name__ == "__main__":
    main()
