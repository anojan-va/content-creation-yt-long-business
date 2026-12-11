#!/usr/bin/env python3
"""Find private data on screen with OCR and add blur boxes to edit.json.

  python tools/privacy_scan.py --project P [--every 2] [--terms "Acme Corp,john@,+44"] [--dry-run]

Looks for e-mail addresses, API keys / tokens, phone numbers, card/IBAN-like numbers and any --terms
(client names, your home address...). Each hit becomes a blur {start, end, rect, auto: true}.
Needs the tesseract binary. OCR misses things: ALWAYS also look at the stills (check.py) yourself.
"""
import argparse, re, shutil, subprocess, os
import _path  # noqa
from sc.common import load_json, save_json, project_paths, project_file, probe, die

PATTERNS = {
    "email": re.compile(r"[\w.+-]+@[\w-]+\.[\w.]{2,}"),
    "api key": re.compile(r"\b(sk|pk|rk|xox[bap]|ghp|gho|github_pat|AKIA|AIza|ya29|eyJ)[-_][\w\-]{3,}.*$", re.I),
    "secret": re.compile(r"(?:token|api[ _-]?key|secret|password|passwd|bearer)\s*[:=]\s*(\S.*)$", re.I),
    # long random strings: letters AND digits, 20+ chars (OCR often splits a 32-char key in two)
    "token": re.compile(r"\b(?=[\w\-]*\d)(?=[\w\-]*[A-Za-z])[\w\-]{20,}\b.*$"),
    "phone": re.compile(r"(?<![\d.])\+?\(?\d{1,4}\)?(?:[\s-]\(?\d{2,5}\)?){2,4}(?![\d.])"),
    "card/iban": re.compile(r"\b(?:\d[ -]?){13,19}\b|\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b"),
}


def ocr(img_path):
    r = subprocess.run(["tesseract", img_path, "-", "--psm", "11", "tsv"], capture_output=True, text=True)
    rows = []
    for line in r.stdout.splitlines()[1:]:
        p = line.split("\t")
        if len(p) == 12 and p[11].strip() and float(p[10]) > 10:
            rows.append({"x": int(p[6]), "y": int(p[7]), "w": int(p[8]), "h": int(p[9]), "text": p[11], "line": (p[2], p[3], p[4])})
    return rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True)
    ap.add_argument("--every", type=float, default=2.0)
    ap.add_argument("--terms", default="")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    if not shutil.which("tesseract"):
        die("tesseract not installed (apt install tesseract-ocr / brew install tesseract)")
    P = project_paths(a.project)
    edit = load_json(P["edit"])
    video = project_file(a.project, edit["source"]["video"])
    info = probe(video)
    tmp = os.path.join(P["build"], "ocr")
    os.makedirs(tmp, exist_ok=True)
    for f in os.listdir(tmp):
        os.remove(os.path.join(tmp, f))
    W = min(3840, info["width"] * 2) if info["width"] < 2200 else min(3840, info["width"])  # upscale small text for OCR
    subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-vf", f"fps=1/{a.every},scale={W}:-2", os.path.join(tmp, "f%06d.png")], check=True)
    H = int(info["height"] * W / info["width"])
    terms = [t.strip().lower() for t in a.terms.split(",") if t.strip()]
    hits = []  # (t, kind, rect)
    frames = sorted(os.listdir(tmp))
    for n, f in enumerate(frames):
        t = n * a.every
        rows = ocr(os.path.join(tmp, f))
        # join words per OCR line so "john @ acme.com" style splits still match
        lines = {}
        for r in rows:
            lines.setdefault(r["line"], []).append(r)
        for ws in lines.values():
            text = " ".join(w["text"] for w in ws)
            for kind, rx in PATTERNS.items():
                for m in rx.finditer(text):
                    span = (m.start(1), m.end(1)) if kind == "secret" else (m.start(), m.end())
                    # words covering the match
                    pos, cover = 0, []
                    for w in ws:
                        s, e = pos, pos + len(w["text"])
                        if s < span[1] and span[0] < e:
                            cover.append(w)
                        pos = e + 1
                    if cover:
                        hits.append((t, kind, cover))
            for term in terms:
                for w in ws:
                    if term in w["text"].lower():
                        hits.append((t, f"term '{term}'", [w]))
        print(f"\r  OCR {n + 1}/{len(frames)}", end="", flush=True)
    print()
    blurs = [b for b in edit.get("blurs", []) if not b.get("auto")]
    new = []
    for t, kind, cover in hits:
        x0 = min(w["x"] for w in cover) - 6; y0 = min(w["y"] for w in cover) - 4
        x1 = max(w["x"] + w["w"] for w in cover) + 6; y1 = max(w["y"] + w["h"] for w in cover) + 4
        if kind in ("api key", "secret"):  # OCR often can't read the random tail: cover ~40 characters
            x1 = min(W, max(x1, x0 + int(40 * 0.62 * (y1 - y0))))
        rect = [round(max(0, x0) / W, 4), round(max(0, y0) / H, 4), round((x1 - x0) / W, 4), round((y1 - y0) / H, 4)]
        for b in new:  # extend an existing box seen in the previous sample at the same place
            if b["why"] == kind and abs(b["rect"][0] - rect[0]) < 0.01 and abs(b["rect"][1] - rect[1]) < 0.01 and t - b["_last"] <= a.every + 0.01:
                b["end"] = round(t + a.every, 2)
                b["_last"] = t
                b["rect"] = [min(b["rect"][0], rect[0]), min(b["rect"][1], rect[1]), max(b["rect"][2], rect[2]), max(b["rect"][3], rect[3])]
                break
        else:
            new.append({"start": round(max(0, t - a.every), 2), "end": round(t + a.every, 2), "rect": rect, "mode": "blur",
                        "auto": True, "why": kind, "_last": t})
    for b in new:
        b.pop("_last")
        print(f"  {b['start']:7.1f}-{b['end']:7.1f}s  {b['why']:12s} rect={b['rect']}")
    print(f"{len(new)} blur boxes from {len(hits)} OCR hits")
    if not a.dry_run:
        edit["blurs"] = blurs + new
        save_json(P["edit"], edit)


if __name__ == "__main__":
    main()
