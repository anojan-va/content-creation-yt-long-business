"""tools/plan_shots.py — turn a short per-line shot plan into story/shots.json, timed from timeline/lines.json.

  python tools/plan_shots.py --project projects/<slug> --plan projects/<slug>/story/plan.json

plan.json = {"title": "...", "shots": [
   {"line": 0, "view": "wide", "params": {...}, "sfx": [...], "scene": "..."},     # starts 0.15 s before line 0
   {"line": 1, "view": "B"},
   {"after": 2, "view": "faceB", "params": {"punch": true}, "sfx": [...]},        # starts 0.05 s after line 2 ends
   {"at": 7.5, "view": "A"},                                                     # absolute start (s)
   {"word": [5, 6], "view": "B", "place": "hospital"},                          # cut on word 6 of line 5
   {"line": 3, "in": {"type": "dip", "dur": 0.6}} ]}
Shots are contiguous (each ends where the next starts; the last ends at the voice length). "view" and any keys
other than line/after/at/in/sfx/scene/captions/hook go into "params" for library/templates/skit.js.
"sfx" "at" may be a number (s from the shot start) or "word:<n>" (the n-th word of the shot's line, 0-based).
"""
import argparse, json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from common import load_json, save_json

ap = argparse.ArgumentParser()
ap.add_argument("--project", required=True)
ap.add_argument("--plan", required=True)
ap.add_argument("--lead", type=float, default=0.15)
a = ap.parse_args()
P = a.project
cfg = load_json(os.path.join(P, "config.json"))
lines = load_json(os.path.join(P, "timeline", "lines.json"))
words = load_json(os.path.join(P, "timeline", "words.json"))["words"]
plan = load_json(a.plan)
dur = cfg["duration"]
starts = []
for i, s in enumerate(plan["shots"]):
    if i == 0: t = 0.0
    elif "at" in s: t = float(s["at"])
    elif "after" in s: t = lines[s["after"]]["end"] + 0.05
    elif "word" in s:                                    # [line, n]: cut on the n-th word of a line
        ws = [w for w in words if w.get("line") == s["word"][0]]; t = ws[min(s["word"][1], len(ws) - 1)]["start"] - 0.08
    else: t = max(0.0, lines[s["line"]]["start"] - a.lead)
    starts.append(round(t, 3))
shots = []
for i, s in enumerate(plan["shots"]):
    st, en = starts[i], (starts[i + 1] if i + 1 < len(starts) else dur)
    if en - st < 0.3: sys.exit(f"shot {i + 1} is only {en - st:.2f}s long — check the plan order")
    li = s.get("line", s["word"][0] if "word" in s else None)
    text = lines[li]["text"] if li is not None else ""
    params = {k: v for k, v in s.items() if k not in ("line", "after", "at", "word", "in", "sfx", "scene", "captions", "hook")}
    sfx = []
    for c in s.get("sfx", []):
        c = dict(c)
        if isinstance(c.get("at"), str) and c["at"].startswith("word:") and li is not None:
            ws = [w for w in words if w.get("line") == li]; n = int(c["at"][5:])
            c["at"] = round(ws[min(n, len(ws) - 1)]["start"] - st, 3)
        sfx.append(c)
    shot = {"id": f"s{i + 1:03d}", "start": st, "end": round(en, 3), "line": text, "scene": s.get("scene", s.get("view", "")),
            "in": s.get("in", {"type": "cut"}), "sfx": sfx, "params": params}
    for k in ("captions", "hook"):
        if k in s: shot[k] = s[k]
    shots.append(shot)
save_json(os.path.join(P, "story", "shots.json"), {"title": plan.get("title", cfg.get("title")), "duration": dur, "shots": shots, "music": []})
print(f"{len(shots)} shots, {dur:.1f}s")
for s in shots:
    print(f"  {s['id']} {s['start']:6.2f}-{s['end']:6.2f}  {s['params'].get('view', ''):6s} {s['line'][:50]}")
