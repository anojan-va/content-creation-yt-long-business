"""Competitor research: find outlier videos (views far above a channel's median).

  python tools/research.py                                   # scan channels in research/channels.txt
  python tools/research.py --channels <@handle or channel URL> ... --limit 30
  python tools/research.py --search "claude skill viral faceless" --limit 25
  python tools/research.py --week                                   # what's working THIS WEEK across the niche
  python tools/research.py --week "cold email" "lead scraping"   # custom queries

Writes research/<date>_report.md and .json. Uses yt-dlp flat listings (no login, no video download).
Outlier score = views / channel median views. >= 3x is a proven topic worth remaking with your own angle.
"""
import argparse
import datetime
import json
import os
import statistics
import subprocess
import sys
import urllib.parse

sys.path.insert(0, os.path.dirname(__file__))
from common import ROOT, save_json  # noqa: E402

RESEARCH = os.path.join(ROOT, "research")


def flat(url, limit):
    cmd = [sys.executable, "-m", "yt_dlp", "--flat-playlist", "--playlist-end", str(limit), "-J", url]
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
    if r.returncode != 0:
        print(f"  ! {url}: {r.stderr.strip().splitlines()[-1] if r.stderr.strip() else 'failed'}")
        return []
    data = json.loads(r.stdout)
    out = []
    for e in data.get("entries") or []:
        out.append({
            "id": e.get("id"), "title": e.get("title"), "views": e.get("view_count"),
            "duration": e.get("duration"), "channel": e.get("channel") or data.get("channel") or data.get("title"),
            "url": f"https://www.youtube.com/watch?v={e.get('id')}",
        })
    return out


WEEK_QUERIES = [
    "cold email 2026", "cold email deliverability", "lead generation agency", "b2b lead generation ai",
    "claude code automation business", "n8n ai automation agency", "clay lead enrichment", "linkedin outreach automation",
    "scrape leads free", "ai sales agent", "instantly smartlead cold email", "sell ai automation to businesses",
]
WEEK_SP = "EgIIAw%253D%253D"  # YouTube search filter: uploaded this week
_rss = {}


def rss(channel_id):
    """Latest ~15 uploads with publish dates + views (YouTube channel feed)."""
    import urllib.request, xml.etree.ElementTree as ET
    if channel_id in _rss:
        return _rss[channel_id]
    out = []
    try:
        with urllib.request.urlopen(f"https://www.youtube.com/feeds/videos.xml?channel_id={channel_id}", timeout=30) as r:
            root = ET.fromstring(r.read())
        ns = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015", "m": "http://search.yahoo.com/mrss/"}
        for e in root.findall("a:entry", ns):
            st = e.find("m:group/m:community/m:statistics", ns)
            out.append({"id": e.find("yt:videoId", ns).text, "title": e.find("a:title", ns).text,
                        "published": e.find("a:published", ns).text,
                        "views": int(st.get("views")) if st is not None else None})
    except Exception as ex:  # noqa: BLE001
        print(f"  ! rss {channel_id}: {ex}")
    _rss[channel_id] = out
    return out


def week(queries, limit, min_len):
    now = datetime.datetime.now(datetime.timezone.utc)
    seen, rows = set(), []
    for q in queries:
        url = f"https://www.youtube.com/results?search_query={urllib.parse.quote_plus(q)}&sp={WEEK_SP}"
        print(f"searching this week: {q}")
        cmd = [sys.executable, "-m", "yt_dlp", "--flat-playlist", "--playlist-end", str(limit), "-J", url]
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
        if r.returncode != 0:
            continue
        for e in json.loads(r.stdout).get("entries") or []:
            if not e or e.get("id") in seen or not e.get("view_count") or (e.get("duration") or 0) < min_len:
                continue
            seen.add(e["id"])
            rows.append({"id": e["id"], "title": e.get("title"), "views": e["view_count"], "duration": e.get("duration"),
                         "channel": e.get("channel"), "channel_id": e.get("channel_id"), "query": q,
                         "url": f"https://www.youtube.com/watch?v={e['id']}"})
    for v in rows:
        feed = rss(v["channel_id"]) if v.get("channel_id") else []
        hit = next((f for f in feed if f["id"] == v["id"]), None)
        others = [f["views"] for f in feed if f["views"] is not None and f["id"] != v["id"]]
        med = statistics.median(others) if others else None
        v["channel_median"] = med
        v["score"] = round(v["views"] / med, 1) if med else None
        if hit:
            age = max(0.25, (now - datetime.datetime.fromisoformat(hit["published"])).total_seconds() / 86400)
            v["days"] = round(age, 1)
            v["per_day"] = int(v["views"] / age)
        else:
            v["days"], v["per_day"] = None, None
    rows.sort(key=lambda v: -(v["per_day"] or v["views"] / 7))
    return rows


def fmt_dur(d):
    if not d:
        return "?"
    d = int(d)
    return f"{d // 60}:{d % 60:02d}"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--channels", nargs="*", help="@handles or channel URLs")
    ap.add_argument("--search", help="YouTube search query (ytsearch)")
    ap.add_argument("--limit", type=int, default=30)
    ap.add_argument("--min-score", type=float, default=0)
    ap.add_argument("--week", nargs="*", help="this-week search across the niche (default query set if empty)")
    ap.add_argument("--min-len", type=int, default=180, help="--week: ignore videos shorter than this (s); 0 keeps Shorts")
    a = ap.parse_args()

    rows, lines = [], []
    if a.week is not None:
        rows = week(a.week or WEEK_QUERIES, a.limit, a.min_len)
        lines.append("## Uploaded this week, ranked by views/day\n\n"
                     "score = views / channel's median of its other recent uploads\n\n"
                     "| views/day | views | age (d) | score | len | channel | title |\n|---|---|---|---|---|---|---|")
        for v in rows:
            lines.append(f"| {v['per_day'] or '?':,} | {v['views']:,} | {v['days'] if v['days'] is not None else '?'} | "
                         f"{str(v['score']) + 'x' if v['score'] else '?'} | {fmt_dur(v['duration'])} | {v['channel']} | [{v['title']}]({v['url']}) |"
                         if v['per_day'] else
                         f"| ? | {v['views']:,} | ? | {str(v['score']) + 'x' if v['score'] else '?'} | {fmt_dur(v['duration'])} | {v['channel']} | [{v['title']}]({v['url']}) |")
    elif a.search:
        vids = flat(f"ytsearch{a.limit}:{a.search}", a.limit)
        vids = [v for v in vids if v["views"]]
        vids.sort(key=lambda v: -v["views"])
        lines.append(f"## Search: {a.search}\n\n| views | len | channel | title |\n|---|---|---|---|")
        for v in vids:
            lines.append(f"| {v['views']:,} | {fmt_dur(v['duration'])} | {v['channel']} | [{v['title']}]({v['url']}) |")
            rows.append(v)
    else:
        chans = a.channels
        if not chans:
            p = os.path.join(RESEARCH, "channels.txt")
            chans = [l.strip() for l in open(p) if l.strip() and not l.startswith("#")]
        allv = []
        for c in chans:
            url = c if c.startswith("http") else f"https://www.youtube.com/{c if c.startswith('@') else '@' + c}/videos"
            print(f"scanning {url}")
            vids = [v for v in flat(url, a.limit) if v["views"]]
            if not vids:
                continue
            med = statistics.median(v["views"] for v in vids) or 1
            for v in vids:
                v["score"] = round(v["views"] / med, 2)
                v["handle"] = c
            allv += vids
        allv = [v for v in allv if v["score"] >= a.min_score]
        allv.sort(key=lambda v: -v["score"])
        lines.append("## Outliers across channels (score = views / channel median)\n\n| score | views | len | channel | title |\n|---|---|---|---|---|")
        for v in allv:
            lines.append(f"| {v['score']}x | {v['views']:,} | {fmt_dur(v['duration'])} | {v['handle']} | [{v['title']}]({v['url']}) |")
        rows = allv

    day = datetime.date.today().isoformat()
    os.makedirs(RESEARCH, exist_ok=True)
    md = os.path.join(RESEARCH, f"{day}_{'week' if a.week is not None else 'report'}.md")
    with open(md, "w", encoding="utf-8") as f:
        f.write(f"# Research {day}\n\n" + "\n".join(lines) + "\n")
    save_json(md[:-3] + ".json", rows)
    print("\n".join(lines[:45]))
    print(f"\nSaved {md}")


if __name__ == "__main__":
    main()
