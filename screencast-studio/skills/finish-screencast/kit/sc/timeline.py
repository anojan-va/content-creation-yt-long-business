"""Output timeline (kept segments, speed-ups, inserts) and the zoom camera track.

Everything in edit.json that points at the screen (zooms, blurs, overlays) is in SOURCE time,
so it stays attached to the recording when cuts change. The timeline maps source time to output time.
"""
import math
from .common import probe, project_file


def ease_in_out(u):
    u = min(1.0, max(0.0, u))
    return 4 * u ** 3 if u < 0.5 else 1 - (-2 * u + 2) ** 3 / 2


def ease_out_back(u, k=1.6):
    u = min(1.0, max(0.0, u))
    return 1 + (k + 1) * (u - 1) ** 3 + k * (u - 1) ** 2


class Timeline:
    def __init__(self, segments, inserts=(), project=".", src_duration=None):
        segs = sorted([dict(s) for s in segments if s["out"] - s["in"] > 1e-3], key=lambda s: s["in"])
        for s in segs:
            s.setdefault("speed", 1.0)
            if src_duration:
                s["out"] = min(s["out"], src_duration)
        # split segments at insert points and weave inserts in
        pieces = [("seg", s) for s in segs]
        for ins in sorted(inserts, key=lambda i: i["at"]):
            a = float(ins["at"])
            path = project_file(project, ins["file"])
            dur = ins.get("dur") or probe(path)["duration"]
            item = ("insert", {"file": path, "dur": float(dur), "audio": ins.get("audio", True),
                               "gain_db": ins.get("gain_db", 0.0), "fit": ins.get("fit", "contain")})
            placed = False
            for k, (kind, s) in enumerate(pieces):
                if kind != "seg":
                    continue
                if a <= s["in"] + 1e-3:
                    pieces.insert(k, item)
                    placed = True
                    break
                if s["in"] < a < s["out"]:
                    left = dict(s, out=a)
                    right = dict(s, **{"in": a})
                    pieces[k:k + 1] = [("seg", left), item, ("seg", right)]
                    placed = True
                    break
            if not placed:
                pieces.append(item)
        self.items = []
        t = 0.0
        for kind, s in pieces:
            d = (s["out"] - s["in"]) / s["speed"] if kind == "seg" else s["dur"]
            it = dict(s, kind=kind, o0=t, o1=t + d)
            self.items.append(it)
            t += d
        self.duration = t

    def locate(self, t_out):
        for it in self.items:
            if it["o0"] <= t_out < it["o1"]:
                return it, t_out - it["o0"]
        it = self.items[-1]
        return it, it["o1"] - it["o0"] - 1e-6

    def src_at(self, t_out):
        it, local = self.locate(t_out)
        if it["kind"] != "seg":
            return None
        return it["in"] + local * it["speed"]

    def src_to_out(self, ts, snap=True):
        """Output time for source time ts. In a cut, snaps to the next kept moment (or None)."""
        for it in self.items:
            if it["kind"] == "seg" and it["in"] <= ts < it["out"]:
                return it["o0"] + (ts - it["in"]) / it["speed"]
        if not snap:
            return None
        for it in self.items:
            if it["kind"] == "seg" and it["in"] >= ts:
                return it["o0"]
        return None

    def is_kept(self, ts):
        return any(it["kind"] == "seg" and it["in"] <= ts < it["out"] for it in self.items)

    def speed_at_src(self, ts):
        for it in self.items:
            if it["kind"] == "seg" and it["in"] <= ts < it["out"]:
                return it["speed"]
        return None


def clip_segments(segments, start, end):
    """Segments restricted to [start, end] in source time (for Shorts)."""
    out = []
    for s in segments:
        a, b = max(s["in"], start), min(s["out"], end)
        if b - a > 0.05:
            out.append(dict(s, **{"in": a, "out": b}))
    return out


class ZoomTrack:
    """Camera track: scale + normalized centre, eased between keyframes. Times are source seconds."""

    def __init__(self, zooms, ease=0.7, max_zoom=2.4):
        base = (1.0, 0.5, 0.5)
        zs = sorted([z for z in zooms if z.get("enabled", True)], key=lambda z: z["start"])
        keys = [(-1e9, base)]
        cur = base
        for i, z in enumerate(zs):
            e = float(z.get("ease", ease))
            tgt = (min(max_zoom, max(1.0, float(z["scale"]))), float(z["x"]), float(z["y"]))
            t_in = max(float(z["start"]), keys[-1][0] + 1e-3)
            keys.append((t_in, cur))
            keys.append((t_in + e, tgt))
            cur = tgt
            nxt = zs[i + 1] if i + 1 < len(zs) else None
            end = max(float(z["end"]), t_in + e + 0.05)
            if nxt and float(nxt["start"]) - end < e * 1.5:
                continue  # pan straight to the next zoom
            keys.append((end, tgt))
            keys.append((end + e, base))
            cur = base
        keys.append((1e12, cur))
        self.keys = keys

    def at(self, ts):
        ks = self.keys
        lo, hi = 0, len(ks) - 1
        while hi - lo > 1:
            mid = (lo + hi) // 2
            if ks[mid][0] <= ts:
                lo = mid
            else:
                hi = mid
        (t0, a), (t1, b) = ks[lo], ks[hi]
        if a == b or t1 - t0 <= 0:
            return a
        u = ease_in_out((ts - t0) / (t1 - t0))
        s = math.exp(math.log(a[0]) + (math.log(b[0]) - math.log(a[0])) * u)
        return (s, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u)

    def transitions(self):
        """Source times where the camera starts moving (for whoosh SFX)."""
        out = []
        for (t0, a), (t1, b) in zip(self.keys, self.keys[1:]):
            if a != b and -1e8 < t0 < 1e11:
                out.append((t0, b[0] > a[0]))
        return out


def crop_rect(state, W, H, aspect):
    """Source-pixel crop (x, y, w, h) for a zoom state, matching the screen area's aspect."""
    s, cx, cy = state
    if W / H > aspect:
        bh = H
        bw = H * aspect
    else:
        bw = W
        bh = W / aspect
    w, h = bw / s, bh / s
    x = min(max(cx * W - w / 2, 0), W - w)
    y = min(max(cy * H - h / 2, 0), H - h)
    return x, y, w, h
