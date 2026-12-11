#!/usr/bin/env python3
"""Build a test recording: Playwright screen capture + espeak narration with pauses and a retake.

  python example/make_sample.py OUT_DIR     -> OUT_DIR/sample.mp4 (needs node+playwright, espeak-ng, ffmpeg)
"""
import os, subprocess, sys, wave
import numpy as np
here = os.path.dirname(os.path.abspath(__file__))
out = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else "sample")
os.makedirs(out, exist_ok=True)
LINES = [
    (1.0, "In this video, I'll set up the SPF record for a brand new cold email domain."),
    (8.0, "First, open the DNS settings, and click add record."),
    (14.2, "Set the type to TXT, and the host to the at sign."),
    (24.5, "The value starts with v equals S P F 1, include google... scratch that."),
    (31.0, "The value starts with v equals S P F 1, then include underscore S P F dot google dot com."),
    (44.6, "Now hit save. Done. Propagation can take up to an hour, so test it tomorrow."),
]
SR = 48000
subprocess.run(["node", os.path.join(here, "make_sample.mjs"), out], check=True, cwd=here)
total = np.zeros(SR * 60, np.float32)
for i, (t, text) in enumerate(LINES):
    w = os.path.join(out, f"l{i}.wav")
    subprocess.run(["espeak-ng", "-v", "en-us", "-s", "165", "-w", w, text], check=True)
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", w, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True)
    x = np.frombuffer(r.stdout, np.float32)
    a = int(t * SR)
    total[a:a + len(x)] += x[: len(total) - a]
    os.remove(w)
total += np.random.default_rng(0).standard_normal(len(total)).astype(np.float32) * 0.002  # room tone
pcm = (np.clip(total, -1, 1) * 32767).astype(np.int16)
with wave.open(os.path.join(out, "vo.wav"), "wb") as f:
    f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes(pcm.tobytes())
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", os.path.join(out, "screen.webm"), "-i", os.path.join(out, "vo.wav"),
                "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-r", "30", "-c:a", "aac", "-shortest", os.path.join(out, "sample.mp4")], check=True)
print(os.path.join(out, "sample.mp4"))
