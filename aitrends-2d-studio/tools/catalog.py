"""tools/catalog.py — render the numbered library catalog (people, roles, locations) as PNG sheets.

  python tools/catalog.py            # -> library/catalog/people.png, roles.png, locations_01.png, locations_02.png …

Run it after adding a person, role or location preset so the pictures stay in sync with the library.
The user can then cast by number: "man #3 as the doctor in location #2".
"""
import glob, json, os, re, shutil, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = os.path.join(ROOT, "projects", "_catalog")
OUT = os.path.join(ROOT, "library", "catalog")

src = "".join(open(f, encoding="utf-8").read() for f in [os.path.join(ROOT, "library", "sets", "catalog.js"), os.path.join(ROOT, "library", "sets", "my_locations.js")] if os.path.exists(f))
locs = re.findall(r"\{\s*n:\s*(\d+),\s*id:\s*'([\w-]+)'", src)
shutil.rmtree(P, ignore_errors=True)
for d in ["story", "scenes/shots", "timeline"]:
    os.makedirs(os.path.join(P, d), exist_ok=True)
shots = [{"id": "people", "start": 0, "end": 1}, {"id": "roles", "start": 1, "end": 2}]
for i, (n, lid) in enumerate(locs):
    shots.append({"id": f"loc_{int(n):02d}", "start": 2 + i, "end": 3 + i, "params": {"loc": lid}})
for s in shots:
    s.update({"line": "", "scene": s["id"], "bars": "none", "in": {"type": "cut"}})
dur = shots[-1]["end"]
json.dump({"title": "catalog", "duration": dur, "shots": shots}, open(os.path.join(P, "story", "shots.json"), "w"))
json.dump({"title": "catalog", "aspect": "9:16", "resolution": "1080p", "fps": 30, "style": "cartoon", "duration": dur, "captions": False,
           "bars": "none", "fadeIn": 0, "fadeOut": 0, "music": {"enabled": False}, "sfx": {"enabled": False}}, open(os.path.join(P, "config.json"), "w"))
json.dump({"words": []}, open(os.path.join(P, "timeline", "words.json"), "w"))
open(os.path.join(P, "scenes", "shots", "catalog.js"), "w").write(r"""
import { E, registerShot, backdrop, layer } from '/engine/core.js';
import { drawToon } from '/engine/toon2d.js';
import { person, PEOPLE, ROLES } from '/library/cast/index.js';
import { LOCATIONS, loc } from '/library/sets/catalog.js';
const label = (g, s, x, y, size = 26) => { g.save(); g.font = `900 ${size}px Nunito`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 6; g.strokeStyle = '#fff'; g.strokeText(s, x, y); g.fillStyle = '#16141a'; g.fillText(s, x, y); g.restore(); };
function grid(g, items, title) {
  backdrop(g, ['#f4f1e8', '#e8e2d2']); label(g, title, E.W / 2, 50, 44);
  const cols = 5, rows = Math.ceil(items.length / cols), ch = (E.H - 110) / rows, cw = E.W / cols;
  items.forEach((it, i) => { const x = cw * (i % cols) + cw / 2, y = 110 + ch * Math.floor(i / cols) + ch - 46;
    drawToon(g, { x, y, s: Math.min(0.62, ch / 560), ch: it.ch, pose: 'stand', expr: 'smile', t: 0.4 }); label(g, it.label, x, y + 26, 20); });
}
const BASES = ['man', 'woman', 'man_beard', 'woman_young', 'man_curly', 'woman_bun'];
registerShot('people', { draw(g) { grid(g, Object.entries(PEOPLE).sort((a, b) => a[1].n - b[1].n).map(([id, p]) => ({ ch: person(id), label: `#${p.n} ${id}` })), 'PEOPLE  (person("id"))'); } });
registerShot('roles', { draw(g) { grid(g, Object.entries(ROLES).sort((a, b) => a[1].n - b[1].n).map(([id, r], i) => ({ ch: person(BASES[i % BASES.length], id), label: `R${r.n} ${id}` })), 'ROLES  (person("man", "role"))'); } });
for (const L of LOCATIONS) registerShot(`loc_${String(L.n).padStart(2, '0')}`, { draw(g, t) {
  const res = loc(L.id)(g, 1.5, { z: 1 }); if (res && res.front) res.front(g); g.save(); g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(0, 0, E.W, 120); g.restore(); label(g, `#${L.n}  ${L.id}`, E.W / 2, 44, 46); label(g, L.label, E.W / 2, 92, 30); } });
""")
r = subprocess.run(["node", "render.mjs", "--project", P, "--sheet", "--scale", "0.5"], cwd=ROOT, capture_output=True, text=True)
errs = [l for l in (r.stdout + r.stderr).splitlines() if "error" in l.lower()]
if r.returncode or errs:
    print("\n".join(errs[:20]) or r.stderr[-2000:]); sys.exit(1)
os.makedirs(OUT, exist_ok=True)
for f in glob.glob(os.path.join(OUT, "*.png")):
    os.remove(f)
sheets = os.path.join(P, "build", "sheets")
stills = {os.path.basename(f): f for f in glob.glob(os.path.join(sheets, "*.png"))}
def find(prefix):
    return next((f for n, f in sorted(stills.items()) if n.startswith(prefix)), None)
shutil.copy(find("people"), os.path.join(OUT, "people.png"))
shutil.copy(find("roles"), os.path.join(OUT, "roles.png"))
# location sheets: 8 per page, 4 x 2
loc_files = [find(f"loc_{int(n):02d}") for n, _ in locs]
for page in range(0, len(loc_files), 8):
    chunk = [f for f in loc_files[page:page + 8] if f]
    args = sum((["-i", f] for f in chunk), [])
    n = len(chunk); pad = 8 - n
    filt = "".join(f"[{i}:v]scale=270:480[s{i}];" for i in range(n)) + "".join(f"color=c=#111111:s=270x480:d=1[p{k}];" for k in range(pad))
    filt += "".join(f"[s{i}]" for i in range(n)) + "".join(f"[p{k}]" for k in range(pad)) + "xstack=inputs=8:layout=0_0|270_0|540_0|810_0|0_480|270_480|540_480|810_480[o]"
    dst = os.path.join(OUT, f"locations_{page // 8 + 1:02d}.png")
    subprocess.run(["ffmpeg", "-v", "error", "-y", *args, "-filter_complex", filt, "-map", "[o]", "-frames:v", "1", dst], check=True)
shutil.rmtree(P, ignore_errors=True)
print(f"catalog: {len(locs)} locations -> {OUT}")
for f in sorted(os.listdir(OUT)):
    print("  ", f)
