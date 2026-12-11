"""Soundtrack: the cut voice track, inserts' audio, subtle UI SFX, music with ducking. Loudness is set at mux."""
import os, subprocess, wave
import numpy as np
from .common import SR, load_audio, project_file

VOICE_FX = "highpass=f=80,afftdn=nf=-25,acompressor=threshold=-20dB:ratio=3:attack=5:release=120:makeup=2"


def db(x):
    return 10 ** (x / 20.0)


def fade(x, n):
    n = min(n, len(x) // 2)
    if n > 0:
        r = np.linspace(0, 1, n, dtype=np.float32)
        x[:n] *= r
        x[-n:] *= r[::-1]
    return x


# ---- synthesized UI sounds (quiet, short, no files needed) -----------------------
def sfx_whoosh(dur=0.45, up=True, seed=1):
    rng = np.random.default_rng(seed)
    n = int(SR * dur)
    noise = rng.standard_normal(n).astype(np.float32)
    t = np.linspace(0, 1, n, dtype=np.float32)
    # moving one-pole low-pass = sweep
    cut = (0.02 + 0.25 * t) if up else (0.27 - 0.25 * t)
    out = np.zeros(n, dtype=np.float32)
    y = 0.0
    for i in range(n):
        y += cut[i] * (noise[i] - y)
        out[i] = y
    env = np.sin(np.pi * t) ** 2
    out *= env
    return out / (np.abs(out).max() + 1e-9) * 0.6


def sfx_pop(freq=880, dur=0.09):
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    f = freq * (1 + 0.6 * np.exp(-t * 60))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 45)
    return (x * 0.5).astype(np.float32)


def sfx_tick(dur=0.03):
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    return (np.random.default_rng(3).standard_normal(n) * np.exp(-t * 300) * 0.4).astype(np.float32)


def sfx_low(dur=0.35):
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    return (np.sin(2 * np.pi * 150 * t) * np.exp(-t * 9) * 0.6).astype(np.float32)


OVERLAY_SFX = {"callout": ("pop", 1.0), "text": ("pop", 0.9), "chapter": ("whoosh", 1.0), "counter": ("pop", 1.0),
               "checklist": ("pop", 0.8), "warning": ("low", 1.0), "keys": ("tick", 1.0), "lower_third": ("whoosh", 0.7),
               "highlight": ("pop", 0.6), "arrow": ("whoosh", 0.6), "box": ("pop", 0.7)}


def add_at(buf, x, t, gain):
    i = int(t * SR)
    if i < 0 or i >= len(buf):
        return
    j = min(len(buf), i + len(x))
    buf[i:j] += x[: j - i] * gain


def build_voice(edit, tl, project, src_video):
    src = edit.get("source", {})
    apath = project_file(project, src.get("audio")) or src_video
    off = float(src.get("audio_offset", 0.0))
    filters = VOICE_FX if src.get("voice_fx", True) else None
    full = load_audio(apath, filters=filters)
    total = int(np.ceil(tl.duration * SR)) + SR
    voice = np.zeros(total, dtype=np.float32)
    beds = np.zeros(total, dtype=np.float32)  # inserts' own audio (not ducking music)
    for it in tl.items:
        o = int(it["o0"] * SR)
        n = int(round((it["o1"] - it["o0"]) * SR))
        if it["kind"] == "seg":
            if it["speed"] > 1.01:
                continue  # sped-up screen action plays under music only
            a = int((it["in"] + off) * SR)
            chunk = full[max(0, a): max(0, a) + n].copy()
            if len(chunk):
                voice[o:o + len(chunk)] += fade(chunk, int(0.008 * SR))
        elif it.get("audio", True):
            x = load_audio(it["file"], dur=it["dur"])
            if len(x):
                beds[o:o + min(n, len(x))] += fade(x[:n].copy(), int(0.01 * SR)) * db(it.get("gain_db", 0))
    return voice, beds


def ducking_env(voice, music_db, duck_db, att=0.06, rel=0.5):
    hop = int(SR * 0.02)
    m = len(voice) // hop + 1
    pad = np.zeros(m * hop, dtype=np.float32)
    pad[: len(voice)] = voice
    rms = np.sqrt((pad.reshape(m, hop) ** 2).mean(1) + 1e-12)
    active = (rms > 0.01).astype(np.float32)
    g = np.zeros(m, dtype=np.float32)
    y = 0.0
    ka, kr = 1 - np.exp(-0.02 / att), 1 - np.exp(-0.02 / rel)
    for i in range(m):
        y += (ka if active[i] > y else kr) * (active[i] - y)
        g[i] = y
    gain_db = music_db + duck_db * g
    return np.repeat(db(gain_db), hop)[: len(voice)].astype(np.float32)


def build_mix(edit, tl, project, src_video, out_wav, overlays=(), zoom_moves=(), shorts_mode=False):
    voice, beds = build_voice(edit, tl, project, src_video)
    total = len(voice)
    mix = voice + beds
    # SFX
    sfx_cfg = edit.get("sfx", {})
    if sfx_cfg.get("enabled", True):
        g = db(sfx_cfg.get("gain_db", -16))
        bank = {"pop": sfx_pop(), "tick": sfx_tick(), "low": sfx_low(),
                "whoosh": sfx_whoosh(up=True), "whoosh_out": sfx_whoosh(up=False, seed=2)}
        if sfx_cfg.get("zoom_whoosh", True):
            for t, zin in zoom_moves:
                add_at(mix, bank["whoosh" if zin else "whoosh_out"], t, g * 0.5)
        for o in overlays:
            kind = o.get("sfx", OVERLAY_SFX.get(o["type"], (None, 0))[0])
            if kind and kind in bank:
                add_at(mix, bank[kind], o["_t0"], g * OVERLAY_SFX.get(o["type"], (None, 1))[1])
            for ti in o.get("_item_t", []) if o["type"] == "checklist" else []:
                add_at(mix, bank["pop"], ti, g * 0.6)
    # music
    mus = edit.get("music", {}) or {}
    mfile = project_file(project, mus.get("file"))
    if mfile and os.path.exists(mfile):
        m = load_audio(mfile)
        if len(m):
            reps = int(np.ceil(total / len(m)))
            m = np.tile(m, reps)[:total]
            env = ducking_env(voice, mus.get("gain_db", -22 if not shorts_mode else -20), mus.get("duck_db", -10))
            m *= env
            fi, fo = int(SR * 1.0), int(SR * 2.5)
            m[:fi] *= np.linspace(0, 1, fi)
            end = int(tl.duration * SR)
            m[max(0, end - fo):end] *= np.linspace(1, 0, end - max(0, end - fo))
            m[end:] = 0
            mix += m
    mix = mix[: int(np.ceil(tl.duration * SR))]
    peak = np.abs(mix).max() if len(mix) else 0
    if peak > 0.98:
        mix *= 0.98 / peak
    write_wav(out_wav, mix)
    return out_wav


def write_wav(path, x):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    st = np.repeat(pcm[:, None], 2, axis=1)
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(st.tobytes())


def mux(video, wav, out, lufs=-14):
    os.makedirs(os.path.dirname(out), exist_ok=True)
    cmd = ["ffmpeg", "-y", "-v", "error", "-i", video, "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "copy",
           "-af", f"loudnorm=I={lufs}:TP=-1.5:LRA=11", "-ar", "48000", "-c:a", "aac", "-b:a", "192k",
           "-shortest", "-movflags", "+faststart", out]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError(r.stderr)
    return out
