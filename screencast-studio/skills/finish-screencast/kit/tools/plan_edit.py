#!/usr/bin/env python3
"""Plan the edit: cut dead air and retakes, speed up silent screen work, place auto-zooms.

  python tools/plan_edit.py --project P [--dry-run] [--no-zoom] [--keep-segments]

Reads timeline/words.json (+ activity.json, cursor.json if present) and edit.json "plan" settings.
Writes edit.json "segments" (source in/out + speed) and the "auto": true zooms. Manual zooms
(no "auto" key) are never touched. Prints a report and writes timeline/plan_report.txt.

Rules:
  * Speech is kept with a little padding. Pauses longer than plan.min_cut are removed...
  * ...unless the screen is busy during the pause (clicking, page loading, typing): then that stretch
    is SPED UP (up to plan.speedup_max) instead of cut, so the viewer still sees what happened.
  * Retakes: a marker phrase ("scratch that", "cut that"...) removes itself and the phrase before it.
    A phrase that restarts with the same first 3 words as the previous phrase replaces it (false start).
  * Isolated fillers (um, uh) are cut when plan.remove_fillers is true.
"""
import argparse, os
import _path  # noqa
from sc.common import load_json, save_json, project_paths, project_file, probe, norm_word

FILLERS = {"um", "uh", "erm", "er", "uhm", "hmm", "mm", "ah"}


def phrases(words, gap=0.5):
    out, cur = [], []
    for i, w in enumerate(words):
        if cur and w["start"] - words[cur[-1]]["end"] >= gap:
            out.append(cur)
            cur = []
        cur.append(i)
    if cur:
        out.append(cur)
    return out


def find_retakes(words, markers, auto=True):
    drop, notes = set(), []
    norm = [norm_word(w["word"]) for w in words]
    for m in markers:
        toks = [norm_word(x) for x in m.split()]
        for i in range(len(norm) - len(toks) + 1):
            if norm[i:i + len(toks)] == toks:
                j = i + len(toks) - 1
                s = i - 1
                while s > 0 and words[s]["start"] - words[s - 1]["end"] < 0.5:
                    s -= 1
                s = max(0, s)
                drop.update(range(s, j + 1))
                notes.append((words[s]["start"], f"retake marker '{m}': cut \"{' '.join(w['word'] for w in words[s:j + 1])}\""))
    if auto:
        ph = phrases(words)
        for a, b in zip(ph, ph[1:]):
            if len(a) >= 3 and len(b) >= 3 and [norm[k] for k in a[:3]] == [norm[k] for k in b[:3]] and not (set(a) & drop):
                drop.update(a)
                notes.append((words[a[0]]["start"], f"false start: cut \"{' '.join(words[k]['word'] for k in a)}\""))
    return drop, notes


def busy_span(samples, fps, a, b):
    """(busy seconds, first busy t, last busy t) for activity samples in [a, b].
    Busy time counts changes plus the short holes between them (typing is detected in bursts)."""
    ts = [s["t"] for s in samples if a <= s["t"] <= b and s["bbox"]]
    if not ts:
        return 0.0, None, None
    busy = 1 / fps
    for x, y in zip(ts, ts[1:]):
        busy += (y - x) if y - x <= 1.2 else 1 / fps
    return busy, ts[0], ts[-1]


def plan_segments(words, act, dur, cfg):
    fps = act["fps"] if act else 5
    samples = act["samples"] if act else []
    drop, notes = find_retakes(words, cfg.get("retake_markers", []), cfg.get("auto_retakes", True))
    if cfg.get("remove_fillers", True):
        for i, w in enumerate(words):
            if norm_word(w["word"]) in FILLERS:
                drop.add(i)
    kept = [w for i, w in enumerate(words) if i not in drop]
    # speech regions
    regions = []
    pb, pa, mg = cfg.get("pad_before", 0.12), cfg.get("pad_after", 0.3), cfg.get("max_gap", 0.7)
    prev_i = None
    for i, w in enumerate(words):
        if i in drop:
            continue
        broke = prev_i is None or (w["start"] - words[prev_i]["end"] > mg) or any(k in drop for k in range(prev_i + 1, i))
        if broke:
            regions.append([w["start"] - pb, w["end"] + pa])
        else:
            regions[-1][1] = w["end"] + pa
        prev_i = i
    # clamp + merge, but never re-include a dropped word
    dropped_spans = [(words[i]["start"], words[i]["end"]) for i in sorted(drop)]
    merged = []
    for r in regions:
        r[0], r[1] = max(0.0, r[0]), min(dur, r[1])
        if merged and r[0] <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], r[1])
        else:
            merged.append(r)
    for r in merged:
        for a, b in dropped_spans:
            if r[0] < b <= r[1] and a < r[0] + 0.25:
                r[0] = b + 0.02
            if r[0] <= a < r[1] and b > r[1] - 0.35:
                r[1] = a - 0.02
    merged = [r for r in merged if r[1] - r[0] > 0.1]
    if not merged:
        merged = [[0.0, dur]]
    # gaps
    segs = []
    min_cut, smax = cfg.get("min_cut", 0.45), cfg.get("speedup_max", 6.0)
    edges = [(0.0, merged[0][0])] + [(merged[k][1], merged[k + 1][0]) for k in range(len(merged) - 1)] + [(merged[-1][1], dur)]
    stats = {"cut": 0.0, "sped": 0.0, "sped_out": 0.0}
    for k in range(len(merged) + 1):
        a, b = edges[k]
        g = b - a
        if g > 0:
            in_drop = any(a - 0.05 <= x0 and x1 <= b + 0.05 for x0, x1 in dropped_spans)
            busy, fb, lb = busy_span(samples, fps, a, b)
            if g < min_cut and not in_drop:
                segs.append({"in": a, "out": b, "speed": 1.0})
            elif busy >= 0.6 and samples and not in_drop:
                s0, s1 = max(a, fb - 0.3), min(b, lb + 0.4)
                L = s1 - s0
                out_len = min(L, 1.0 + 0.12 * L)
                sp = min(smax, max(1.0, L / out_len))
                if sp < 1.3:
                    segs.append({"in": s0, "out": s1, "speed": 1.0})
                else:
                    segs.append({"in": s0, "out": s1, "speed": round(sp, 2)})
                    stats["sped"] += L
                    stats["sped_out"] += L / sp
                stats["cut"] += g - L
            else:
                stats["cut"] += g
        if k < len(merged):
            segs.append({"in": merged[k][0], "out": merged[k][1], "speed": 1.0})
    # merge touching same-speed pieces
    out = []
    for s in segs:
        if s["out"] - s["in"] < 0.04:
            continue
        if out and abs(out[-1]["out"] - s["in"]) < 0.02 and out[-1]["speed"] == s["speed"]:
            out[-1]["out"] = s["out"]
        else:
            out.append(dict(s))
    for s in out:
        s["in"], s["out"] = round(s["in"], 3), round(s["out"], 3)
    return out, notes, stats, kept


def kept_overlap(segs, a, b):
    return sum(max(0, min(b, s["out"]) - max(a, s["in"])) for s in segs if s["speed"] == 1.0)


def plan_zooms(act, cursor, segs, cfg, max_zoom):
    zooms = []
    if cursor and cursor.get("clicks"):
        groups = []
        for c in sorted(cursor["clicks"], key=lambda c: c["t"]):
            if groups and c["t"] - groups[-1][-1]["t"] < 2.5 and abs(c["x"] - groups[-1][-1]["x"]) < 0.25 and abs(c["y"] - groups[-1][-1]["y"]) < 0.25:
                groups[-1].append(c)
            else:
                groups.append([c])
        for g in groups:
            xs, ys = [c["x"] for c in g], [c["y"] for c in g]
            sx, sy = max(xs) - min(xs), max(ys) - min(ys)
            s = min(1.9, max(1.35, 0.5 / max(sx + 0.2, sy + 0.2)))
            zooms.append({"start": g[0]["t"] - 0.6, "end": g[-1]["t"] + 2.0, "x": sum(xs) / len(xs), "y": sum(ys) / len(ys),
                          "scale": s, "why": f"{len(g)} click(s)"})
    elif act:
        fps, S = act["fps"], act["samples"]
        runs, cur, uni = [], [], None
        for s in S:
            b = s["bbox"]
            local = b and b[2] * b[3] < 0.1 and b[2] < 0.45 and b[3] < 0.45 and s["frac"] < 0.05
            if local:
                if cur:
                    u = [min(uni[0], b[0]), min(uni[1], b[1]), max(uni[2], b[0] + b[2]), max(uni[3], b[1] + b[3])]
                    if u[2] - u[0] > 0.4 or u[3] - u[1] > 0.3 or s["t"] - cur[-1][0] > 1.2:
                        runs.append(cur)
                        cur, uni = [], None
                    else:
                        uni = u
                if not cur:
                    uni = [b[0], b[1], b[0] + b[2], b[1] + b[3]]
                cur.append((s["t"], 0, 0, b))
            elif b and cur and (s["frac"] >= 0.2 or b[2] * b[3] >= 0.1):  # page change / big redraw ends a run
                runs.append(cur)
                cur, uni = [], None
        if cur:
            runs.append(cur)
        for r in runs:
            if r[-1][0] - r[0][0] < 1.2:
                continue
            x0 = min(c[3][0] for c in r); y0 = min(c[3][1] for c in r)
            x1 = max(c[3][0] + c[3][2] for c in r); y1 = max(c[3][1] + c[3][3] for c in r)
            uw, uh = max(x1 - x0, 0.05), max(y1 - y0, 0.05)
            s = min(max_zoom, max(1.3, min(0.6 / uw, 0.6 / uh)))
            zooms.append({"start": r[0][0] - 0.4, "end": r[-1][0] + 1.0, "x": (x0 + x1) / 2, "y": (y0 + y1) / 2, "scale": s,
                          "why": "localized screen change"})
    # keep zooms that will actually be seen, merge overlaps
    zooms = [z for z in zooms if kept_overlap(segs, z["start"], z["end"]) >= 0.8 or
             any(s["speed"] > 1 and s["in"] < z["end"] and z["start"] < s["out"] for s in segs)]
    zooms.sort(key=lambda z: z["start"])
    out = []
    for z in zooms:
        if out and z["start"] < out[-1]["end"]:
            p = out[-1]
            if abs(z["x"] - p["x"]) < 0.15 and abs(z["y"] - p["y"]) < 0.15:
                p["end"] = max(p["end"], z["end"])
                continue
            p["end"] = z["start"]
        out.append(z)
    res = []
    for z in out:
        if z["end"] - z["start"] < 0.8:
            continue
        res.append({"start": round(max(0, z["start"]), 2), "end": round(z["end"], 2), "x": round(z["x"], 3), "y": round(z["y"], 3),
                    "scale": round(z["scale"], 2), "auto": True, "why": z["why"]})
    return res


def fmt(t):
    return f"{int(t // 60):02d}:{t % 60:05.2f}"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True)
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--no-zoom", action="store_true")
    ap.add_argument("--keep-segments", action="store_true", help="only re-plan zooms")
    a = ap.parse_args()
    P = project_paths(a.project)
    edit = load_json(P["edit"])
    cfg = edit.get("plan", {})
    video = project_file(a.project, edit["source"]["video"])
    dur = probe(video)["duration"]
    words = load_json(P["words"], default=[])
    act = load_json(P["activity"], default={}) or None
    cursor = load_json(P["cursor"], default={}) or None
    if not words:
        print("warning: no timeline/words.json (run tools/transcribe.py): keeping the whole recording")
    if not act:
        print("warning: no timeline/activity.json (run tools/analyze.py): pauses will be cut, never sped up; no auto-zoom")

    if a.keep_segments and edit.get("segments"):
        segs, notes, stats, kept = edit["segments"], [], {"cut": 0, "sped": 0, "sped_out": 0}, words
    elif words:
        segs, notes, stats, kept = plan_segments(words, act, dur, cfg)
    else:
        segs, notes, stats, kept = [{"in": 0.0, "out": dur, "speed": 1.0}], [], {"cut": 0, "sped": 0, "sped_out": 0}, []
    zooms = [z for z in edit.get("zooms", []) if not z.get("auto")]
    if cfg.get("auto_zoom", True) and not a.no_zoom:
        auto = plan_zooms(act, cursor, segs, cfg, float(edit.get("style", {}).get("max_zoom", 2.2)))
        manual_spans = [(z["start"], z["end"]) for z in zooms]
        auto = [z for z in auto if not any(z["start"] < b and a_ < z["end"] for a_, b in manual_spans)]
        zooms = sorted(zooms + auto, key=lambda z: z["start"])

    out_dur = sum((s["out"] - s["in"]) / s["speed"] for s in segs)
    lines = [f"source  {fmt(dur)}  ->  output {fmt(out_dur)}  ({(1 - out_dur / dur) * 100 if dur else 0:.0f}% shorter)",
             f"cut {stats['cut']:.1f} s of dead air, sped up {stats['sped']:.1f} s of silent screen work into {stats['sped_out']:.1f} s",
             f"{len(segs)} segments ({sum(1 for s in segs if s['speed'] > 1)} sped up), {len(zooms)} zooms ({sum(1 for z in zooms if z.get('auto'))} auto)"]
    for t, n in sorted(notes):
        lines.append(f"  {fmt(t)}  {n}")
    for z in zooms:
        lines.append(f"  zoom {fmt(z['start'])}-{fmt(z['end'])}  x{z['scale']:.2f} at ({z['x']:.2f},{z['y']:.2f})  {z.get('why', 'manual')}")
    report = "\n".join(lines)
    print(report)
    if a.dry_run:
        return
    edit["segments"] = segs
    edit["zooms"] = zooms
    save_json(P["edit"], edit)
    with open(os.path.join(P["root"], "timeline", "plan_report.txt"), "w") as f:
        f.write(report + "\n")
    # outline with output times, for writing overlays
    from sc.timeline import Timeline
    tl = Timeline(segs, [], a.project, dur)
    ol, cur, cur_t = [], [], None
    for w in kept:
        o = tl.src_to_out(w["start"], snap=False)
        if o is None:
            continue
        if cur and (w["start"] - cur[-1]["end"] > 0.6 or cur[-1]["word"].endswith((".", "?", "!"))):
            ol.append(f"[out {fmt(cur_t)} | src {cur[0]['start']:8.2f}] {' '.join(x['word'] for x in cur)}")
            cur = []
        if not cur:
            cur_t = o
        cur.append(w)
    if cur:
        ol.append(f"[out {fmt(cur_t)} | src {cur[0]['start']:8.2f}] {' '.join(x['word'] for x in cur)}")
    with open(os.path.join(P["root"], "timeline", "outline.txt"), "w") as f:
        f.write("\n".join(ol) + "\n")
    print(f"edit.json updated; outline -> timeline/outline.txt")


if __name__ == "__main__":
    main()
