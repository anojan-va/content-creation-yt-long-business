#!/usr/bin/env python3
"""
mix_part1_v5_audio.py
Selective, restrained documentary sound design for Part 1 V5:
  - Voiceover: hook.wav + 0.20s silence + proof.wav + 0.20s pad
  - ONLY ~15 high-impact intentional SFX hits defined in part1_v5_spec.json (no noisy SFX on every cut/text!)
  - Subtle ducked tension BGM (-27.5 dB under narration)
  - Two-pass EBU R128 loudness normalization to -14.5 LUFS
"""
import json
import os
import subprocess
import tempfile
import numpy as np
import soundfile as sf

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SPEC_PATH = f"{REPO}/tutorial-studio/shotlab/src/custom/part1_v5_spec.json"
PROJ = f"{REPO}/tutorial-studio/projects/yt-2027-ai-demonetization-rules"
SFX_PREV = f"{REPO}/aitrends-2d-studio/library/sounds/preview"
SFX_PACK = f"{REPO}/aitrends-2d-studio/library/sounds/pack"
OUT_WAV = f"{PROJ}/build/part1_v5_master_audio.wav"
SR = 48000

SFX_MAP = {
    "boom":        (f"{SFX_PACK}/boom_real.wav",   -16.5, 1.35),
    "impact":      (f"{SFX_PREV}/impact.mp3",      -17.5, 0.85),
    "hit":         (f"{SFX_PREV}/hit.mp3",         -18.0, 0.65),
    "whoosh":      (f"{SFX_PREV}/whoosh.mp3",      -19.5, 0.70),
    "pop":         (f"{SFX_PREV}/pop.mp3",         -19.0, 0.40),
    "shimmer":     (f"{SFX_PREV}/shimmer.mp3",     -19.0, 1.25),
    "glass_break": (f"{SFX_PREV}/glass_break.mp3", -17.5, 1.05),
    "riser":       (f"{SFX_PREV}/riser.mp3",       -19.0, 1.80),
}


def load_48k(path: str, max_dur: float | None = None) -> np.ndarray:
    cmd = ["ffmpeg", "-v", "error", "-i", path]
    if max_dur is not None:
        cmd += ["-t", f"{max_dur:.3f}"]
    cmd += ["-ac", "2", "-ar", str(SR), "-f", "f32le", "-"]
    return np.frombuffer(subprocess.check_output(cmd), dtype=np.float32).reshape(-1, 2).copy()


def db(g: float) -> float:
    return float(10.0 ** (g / 20.0))


def peak_norm(x: np.ndarray, target_db: float = -1.0) -> np.ndarray:
    return x * (db(target_db) / (float(np.max(np.abs(x))) + 1e-9))


def main():
    spec = json.load(open(SPEC_PATH))
    total_dur = float(spec["totalDur"])
    n_tot = int(round(total_dur * SR))

    hook = load_48k(f"{PROJ}/voice/hook.wav")
    proof = load_48k(f"{PROJ}/voice/proof.wav")
    gap = np.zeros((int(round(0.20 * SR)), 2), dtype=np.float32)

    voice = np.zeros((n_tot, 2), dtype=np.float32)
    vcat = np.concatenate([hook, gap, proof], axis=0)
    voice[: min(len(vcat), n_tot)] = vcat[: min(len(vcat), n_tot)]
    voice = peak_norm(voice, -2.0)

    cache = {}
    for name, (fpath, gain_db, max_d) in SFX_MAP.items():
        clip = peak_norm(load_48k(fpath, max_dur=max_d), 0.0) * db(gain_db)
        fi = min(int(0.015 * SR), len(clip) // 4)
        fo = min(int(0.070 * SR), len(clip) // 2)
        if fi > 0:
            clip[:fi] *= np.linspace(0, 1, fi, dtype=np.float32)[:, None]
        if fo > 0:
            clip[-fo:] *= np.linspace(1, 0, fo, dtype=np.float32)[:, None]
        cache[name] = clip

    sfx_bus = np.zeros((n_tot, 2), dtype=np.float32)
    placed = []
    for s in spec["shots"]:
        t0 = float(s["start"])
        for key in ("sfx", "sfx2"):
            cue = s.get(key)
            if isinstance(cue, dict) and cue.get("sound") in cache:
                t_hit = t0 + float(cue.get("at", 0.0))
                clip = cache[cue["sound"]]
                idx = int(round(t_hit * SR))
                end = min(n_tot, idx + len(clip))
                if end > idx:
                    sfx_bus[idx:end] += clip[: end - idx]
                    placed.append((round(t_hit, 2), cue["sound"], s["id"]))

    print(f"[audio V5] Placed ONLY {len(placed)} intentional SFX cues:")
    for t, snd, sid in placed:
        print(f"   @{t:6.2f}s  {snd:12s} ({sid})")

    bgm = load_48k(f"{PROJ}/build/music_tension_190.wav", max_dur=total_dur)
    bgm_bus = np.zeros((n_tot, 2), dtype=np.float32)
    nb = min(len(bgm), n_tot)
    bgm_bus[:nb] = peak_norm(bgm[:nb], 0.0) * db(-27.5)
    bgm_bus[: int(1.2 * SR)] *= np.linspace(0, 1, int(1.2 * SR), dtype=np.float32)[:, None]
    bgm_bus[-int(2.5 * SR) :] *= np.linspace(1, 0, int(2.5 * SR), dtype=np.float32)[:, None]

    mix = np.tanh((voice + sfx_bus + bgm_bus) * 0.92) / 0.92
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
        tmp = tf.name
    sf.write(tmp, mix, SR, subtype="PCM_24")

    p1 = subprocess.run(
        ["ffmpeg", "-y", "-i", tmp, "-af", "loudnorm=I=-14.5:TP=-1.2:LRA=9:print_format=json", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    )
    stats = json.loads(p1.stderr[p1.stderr.rfind("{") : p1.stderr.rfind("}") + 1])
    af = (
        f"loudnorm=I=-14.5:TP=-1.2:LRA=9:linear=true:"
        f"measured_I={stats['input_i']}:measured_TP={stats['input_tp']}:"
        f"measured_LRA={stats['input_lra']}:measured_thresh={stats['input_thresh']}:"
        f"offset={stats['target_offset']}"
    )
    subprocess.run(["ffmpeg", "-y", "-i", tmp, "-af", af, "-ar", str(SR), "-ac", "2", OUT_WAV], check=True, capture_output=True)
    os.remove(tmp)

    chk = subprocess.run(["ffmpeg", "-i", OUT_WAV, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True)
    for line in chk.stderr.splitlines():
        if line.strip().startswith("I:"):
            print("[audio V5] Final Loudness ->", line.strip())
    print("[audio V5] Saved ->", OUT_WAV)


if __name__ == "__main__":
    main()
