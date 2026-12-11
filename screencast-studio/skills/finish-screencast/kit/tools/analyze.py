#!/usr/bin/env python3
"""Find where things happen on screen (for auto-zoom and speed-ups), and sync an optional cursor log.

  python tools/analyze.py --project P [--fps 5] [--cursor input/cursor.csv] [--region X,Y,W,H]

Writes timeline/activity.json: samples {t, frac, bbox} where frac = share of the screen that changed since
the previous sample and bbox = normalized box around the change (null when nothing changed).
With --cursor (from tools/cursor_log.py) also writes timeline/cursor.json with clicks in source time,
auto-synced to the video by correlating cursor motion with screen motion.
"""
import argparse, csv, subprocess
import numpy as np
import cv2
import _path  # noqa
from sc.common import load_json, save_json, probe, project_paths, project_file


def sample_activity(video, fps, width=640):
    info = probe(video)
    h = int(round(info["height"] * width / info["width"] / 2) * 2)
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", video, "-an", "-vf", f"fps={fps},scale={width}:{h}:flags=area,format=gray",
                          "-f", "rawvideo", "-"], stdout=subprocess.PIPE)
    size = width * h
    prev = None
    out = []
    i = 0
    kernel = np.ones((2, 2), np.uint8)  # removes 1-px lines: blinking carets, hairline noise
    while True:
        buf = p.stdout.read(size)
        if len(buf) < size:
            break
        g = np.frombuffer(buf, np.uint8).reshape(h, width)
        t = i / fps
        if prev is not None:
            d = cv2.absdiff(g, prev)
            m = (d > 14).astype(np.uint8)
            m = cv2.morphologyEx(m, cv2.MORPH_OPEN, kernel)
            frac = float(m.mean())
            bbox = None
            if frac > 0:
                n, lab, stats, _ = cv2.connectedComponentsWithStats(m, 8)
                keep = [s for s in stats[1:] if s[4] >= 4]
                if keep:
                    x0 = min(s[0] for s in keep); y0 = min(s[1] for s in keep)
                    x1 = max(s[0] + s[2] for s in keep); y1 = max(s[1] + s[3] for s in keep)
                    bbox = [round(x0 / width, 4), round(y0 / h, 4), round((x1 - x0) / width, 4), round((y1 - y0) / h, 4)]
            out.append({"t": round(t, 3), "frac": round(frac, 5), "bbox": bbox})
        else:
            out.append({"t": 0.0, "frac": 0.0, "bbox": None})
        prev = g
        i += 1
        if i % (fps * 30) == 0:
            print(f"\r  {t/60:5.1f} min", end="", flush=True)
    p.wait()
    print()
    return out, info


def load_cursor(path, region):
    rows, W, H = [], None, None
    with open(path) as f:
        for line in f:
            if line.startswith("# screen"):
                _, _, W, H = line.split()[:4]
                W, H = float(W), float(H)
                continue
            if line.startswith("#") or not line.strip():
                continue
            t, x, y, ev = next(csv.reader([line]))
            rows.append((float(t), float(x), float(y), ev))
    if not rows:
        return None
    t0 = rows[0][0]
    if region:
        rx, ry, rw, rh = region
    else:
        rx, ry, rw, rh = 0, 0, W or max(r[1] for r in rows), H or max(r[2] for r in rows)
    return [(t - t0, (x - rx) / rw, (y - ry) / rh, ev) for t, x, y, ev in rows], t0


def sync_cursor(rows, act, fps, max_lag):
    n = len(act)
    speed = np.zeros(n)
    last = None
    for t, x, y, ev in rows:
        i = int(t * fps)
        if last and 0 <= i < n:
            speed[i] += abs(x - last[0]) + abs(y - last[1])
        last = (x, y)
    a = np.array([s["frac"] for s in act])
    a = (a - a.mean()) / (a.std() + 1e-9)
    s = (speed - speed.mean()) / (speed.std() + 1e-9)
    best, best_lag = -1, 0
    L = int(max_lag * fps)
    for lag in range(-L, L + 1):  # cursor time + lag/fps = video time
        if lag >= 0:
            c = np.dot(s[: n - lag], a[lag:]) / max(1, n - lag)
        else:
            c = np.dot(s[-lag:], a[: n + lag]) / max(1, n + lag)
        if c > best:
            best, best_lag = c, lag
    return best_lag / fps, float(best)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True)
    ap.add_argument("--fps", type=int, default=5)
    ap.add_argument("--cursor")
    ap.add_argument("--region", help="recorded screen area in the cursor log's pixels: X,Y,W,H")
    ap.add_argument("--max-lag", type=float, default=20.0)
    ap.add_argument("--offset", type=float, help="skip auto-sync: video time = cursor time + OFFSET")
    a = ap.parse_args()
    P = project_paths(a.project)
    edit = load_json(P["edit"])
    video = project_file(a.project, edit["source"]["video"])
    print("analysing screen activity ...")
    act, info = sample_activity(video, a.fps)
    save_json(P["activity"], {"fps": a.fps, "duration": info["duration"], "samples": act})
    busy = sum(1 for s in act if s["frac"] > 0.002) / max(1, len(act))
    print(f"{len(act)} samples, screen changing {busy*100:.0f}% of the time -> {P['activity']}")
    if a.cursor:
        region = [float(v) for v in a.region.split(",")] if a.region else None
        rows, _ = load_cursor(project_file(a.project, a.cursor), region)
        if a.offset is not None:
            off, conf = a.offset, 1.0
        else:
            off, conf = sync_cursor(rows, act, a.fps, a.max_lag)
        clicks = [{"t": round(t + off, 3), "x": round(x, 4), "y": round(y, 4)} for t, x, y, ev in rows
                  if ev.startswith("click") and 0 <= x <= 1 and 0 <= y <= 1]
        moves = [{"t": round(t + off, 3), "x": round(x, 4), "y": round(y, 4)} for t, x, y, ev in rows[::3]]
        save_json(P["cursor"], {"offset": off, "confidence": conf, "clicks": clicks, "moves": moves})
        warn = "" if conf > 0.25 else "  (low confidence: check a click ring in a still, or pass --offset)"
        print(f"cursor log synced: offset {off:+.2f} s, confidence {conf:.2f}, {len(clicks)} clicks{warn}")


if __name__ == "__main__":
    main()
