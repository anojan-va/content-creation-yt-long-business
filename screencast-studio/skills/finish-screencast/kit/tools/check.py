#!/usr/bin/env python3
"""Validate edit.json and make a contact sheet of the moments that matter.

  python tools/check.py --project P [--short NAME] [--max 24] [--times 12,40.5]

Checks: overlay types/fields, word anchors, overlays landing in cuts, overlays crowding each other,
blur coverage, zoom sanity, inserts exist. Then renders half-size stills at every overlay, every zoom
and evenly spaced points into build/contact.png (look at it before the full render).
"""
import argparse, os
import cv2
import numpy as np
import _path  # noqa
from sc.common import load_json, project_paths, project_file, resolve_time
import render as R

REQUIRED = {"callout": ["at", "text"], "highlight": ["rect"], "box": ["rect"], "arrow": ["at"], "text": ["text"],
            "chapter": ["title"], "lower_third": ["title"], "counter": ["to"], "warning": ["text"], "keys": ["keys"],
            "checklist": ["items"], "image": ["file"]}


def validate(project, short=None):
    P = project_paths(project)
    edit = load_json(P["edit"])
    words = load_json(P["words"], default=[])
    issues = []
    r = R.Renderer(project, short=short, scale=0.5)
    for i, o in enumerate(edit.get("overlays", [])):
        tag = f"overlay[{i}] {o.get('type')} @ {o.get('t')}"
        if o.get("type") not in REQUIRED:
            issues.append(f"{tag}: unknown type"); continue
        for k in REQUIRED[o["type"]] + ["t"]:
            if k not in o:
                issues.append(f"{tag}: missing '{k}'")
        try:
            ts = resolve_time(o["t"], words)
            if not r.tl.is_kept(ts) and not short:
                issues.append(f"{tag}: lands in a cut (snapped to the next kept moment)")
        except SystemExit:
            issues.append(f"{tag}: anchor not found")
        for key in ("at", "rect"):
            if key in o and any(not (0 <= v <= 1) for v in o[key]):
                issues.append(f"{tag}: '{key}' must be normalized 0..1 source coordinates")
        if o.get("type") == "image" and not os.path.exists(project_file(project, o.get("file", ""))):
            issues.append(f"{tag}: image file missing")
    ovs = sorted(r.overlays, key=lambda o: o["_t0"])
    for a, b in zip(ovs, ovs[1:]):
        if a["type"] != "click" and b["type"] != "click" and b["_t0"] < a["_t0"] + a["dur"] - 0.3 and a["type"] in ("text", "counter", "checklist") and b["type"] in ("text", "counter", "checklist"):
            issues.append(f"{a['type']} at {a['_t0']:.1f}s and {b['type']} at {b['_t0']:.1f}s overlap on screen")
    dense = [o for o in ovs if o["type"] != "click"]
    if r.tl.duration > 60 and len(dense) / (r.tl.duration / 60) > 8:
        issues.append(f"{len(dense)} overlays in {r.tl.duration/60:.1f} min is busy (>8/min): keep the ones that explain something")
    for z in edit.get("zooms", []):
        if z["scale"] > float(edit.get("style", {}).get("max_zoom", 2.2)) + 1e-6:
            issues.append(f"zoom at {z['start']}: scale {z['scale']} above style.max_zoom")
        if not (0 <= z["x"] <= 1 and 0 <= z["y"] <= 1):
            issues.append(f"zoom at {z['start']}: x/y must be 0..1")
    for ins in edit.get("inserts", []):
        if not os.path.exists(project_file(project, ins["file"])):
            issues.append(f"insert {ins['file']} missing")
    if not edit.get("blurs"):
        issues.append("no blur boxes: run tools/privacy_scan.py and look at the stills for emails, keys, client names")
    return r, issues


def contact(r, times, path, cols=4):
    ims = []
    tmp = os.path.join(r.P["build"], "stills")
    os.makedirs(tmp, exist_ok=True)
    for label, t in times:
        p = r.still(t, os.path.join(tmp, f"c_{t:08.2f}.png"))
        im = cv2.imread(p)
        cv2.rectangle(im, (0, 0), (im.shape[1], 34), (0, 0, 0), -1)
        cv2.putText(im, f"{int(t//60):02d}:{t%60:05.2f}  {label}"[:70], (8, 24), cv2.FONT_HERSHEY_SIMPLEX, 0.65, (255, 255, 255), 1, cv2.LINE_AA)
        ims.append(im)
    h, w = ims[0].shape[:2]
    rows = (len(ims) + cols - 1) // cols
    sheet = np.full((rows * (h + 8), cols * (w + 8), 3), 30, np.uint8)
    for i, im in enumerate(ims):
        y, x = (i // cols) * (h + 8), (i % cols) * (w + 8)
        sheet[y:y + h, x:x + w] = im
    if sheet.shape[1] > 2400:
        f = 2400 / sheet.shape[1]
        sheet = cv2.resize(sheet, None, fx=f, fy=f, interpolation=cv2.INTER_AREA)
    cv2.imwrite(path, sheet)
    return path


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True)
    ap.add_argument("--short")
    ap.add_argument("--max", type=int, default=24)
    ap.add_argument("--times")
    a = ap.parse_args()
    edit = load_json(project_paths(a.project)["edit"])
    sh = next((s for s in edit.get("shorts", []) if s["name"] == a.short), None) if a.short else None
    r, issues = validate(a.project, sh)
    print(f"output {r.tl.duration/60:.2f} min, {len(r.tl.items)} pieces, {len(r.overlays)} overlays, {len(edit.get('zooms', []))} zooms, {len(edit.get('blurs', []))} blurs")
    for i in issues:
        print("  ! " + i)
    if not issues:
        print("  no issues")
    if a.times:
        times = [("", float(x)) for x in a.times.split(",")]
    else:
        times = [(o["type"] + ": " + str(o.get("text") or o.get("title") or o.get("label") or ""), o["_t0"] + min(1.2, o["dur"] * 0.6))
                 for o in r.overlays if o["type"] != "click"]
        for z in edit.get("zooms", []):
            mid = r.tl.src_to_out((z["start"] + z["end"]) / 2)
            if mid is not None:
                times.append((f"zoom x{z['scale']}", mid))
        n_even = max(4, a.max - len(times))
        times += [("", r.tl.duration * (i + 0.5) / n_even) for i in range(n_even)]
        times = sorted(times, key=lambda x: x[1])
        if len(times) > a.max:
            step = len(times) / a.max
            times = [times[int(i * step)] for i in range(a.max)]
    out = os.path.join(r.P["build"], f"contact{'-' + a.short if a.short else ''}.png")
    print(contact(r, times, out, cols=4 if not sh else 6))


if __name__ == "__main__":
    main()
