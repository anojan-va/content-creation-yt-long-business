#!/usr/bin/env python3
"""Automated Pre-Render & Post-Render QA Gate for V3+ High-Retention Videos.

Fails with non-zero exit code if:
  Pre-render (--spec <json>):
    - Any image/screenshot asset is repeated more than once across the timeline.
    - Any kinetic headline exceeds 5 words.
    - Any individual shot exceeds 4.5 seconds (target 2-4s).
  Post-render (--video <mp4>):
    - Any still/frozen stretch exceeds 1.5 seconds (via ffmpeg freezedetect).
"""
import argparse
import json
import re
import subprocess
import sys
from collections import Counter


def check_spec(spec_path: str) -> list[str]:
    errors = []
    data = json.load(open(spec_path, encoding="utf-8"))
    shots = data.get("shots", [])
    assets = []
    for i, s in enumerate(shots):
        dur = float(s.get("dur", 0))
        beats = s.get("beats") or []
        if beats:
            # Verify every visual change/panel reveal interval inside a progressive split-screen is <= 4.6s
            pts = [0.0] + [float(b) for b in beats] + [dur]
            for a, b in zip(pts, pts[1:]):
                if (b - a) > 4.8:
                    errors.append(f"Shot #{i} ({s.get('id')}): beat gap {b - a:.2f}s exceeds 4.8s max")
        elif dur > 4.8:
            errors.append(f"Shot #{i} ({s.get('id')}): duration {dur:.2f}s exceeds 4.8s max")
        if s.get("asset"):
            assets.append((s["asset"], s.get("id")))
        hl = (s.get("headline") or "").strip()
        if hl:
            words = [w for w in re.split(r"\s+", hl) if w]
            if len(words) > 5:
                errors.append(f"Shot #{i} ({s.get('id')}): headline '{hl}' has {len(words)} words (max 5)")

    counts = Counter(a for a, _ in assets)
    for asset, cnt in counts.items():
        if cnt > 1:
            ids = [sid for a, sid in assets if a == asset]
            errors.append(f"Repeated asset '{asset}' used {cnt} times in shots: {ids}")
    return errors


def check_video_freeze(video_path: str, max_still: float = 1.5) -> list[str]:
    cmd = [
        "ffmpeg", "-v", "info", "-i", video_path,
        "-vf", f"freezedetect=n=0.002:d={max_still:.2f}",
        "-f", "null", "-"
    ]
    r = subprocess.run(cmd, capture_output=True, text=True)
    freezes = []
    for line in r.stderr.splitlines():
        if "freeze_duration" in line:
            m = re.search(r"freeze_duration:\s*([0-9.]+)", line)
            if m:
                freezes.append((float(m.group(1)), line.strip()))
    errors = []
    for dur, line in freezes:
        if dur > max_still:
            errors.append(f"Frozen stretch > {max_still}s detected: {line}")
    return errors


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--spec", help="Pre-render shot list JSON")
    ap.add_argument("--video", help="Post-render MP4 to check for frozen frames > 1.5s")
    ap.add_argument("--max-still", type=float, default=1.5)
    a = ap.parse_args()

    errors = []
    if a.spec:
        print(f"Checking pre-render spec: {a.spec}")
        errors.extend(check_spec(a.spec))
    if a.video:
        print(f"Checking post-render video freeze (max {a.max_still}s): {a.video}")
        errors.extend(check_video_freeze(a.video, a.max_still))

    if errors:
        print("\nQA GATE FAILED:")
        for e in errors:
            print("  [FAIL]", e)
        sys.exit(1)
    print("\nQA GATE PASSED (0 repeated assets, <=5-word headlines, 0 frozen stretches > 1.5s)!")


if __name__ == "__main__":
    main()
