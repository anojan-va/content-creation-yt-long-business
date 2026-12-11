"""Free lead list: businesses from OpenStreetMap + emails from their own websites.

  python leads.py dentist "Austin, TX" 30.10,-97.94,30.52,-97.56
Data: (c) OpenStreetMap contributors, ODbL.
"""
import csv, re, sys, json, time, concurrent.futures as cf
import urllib.request, urllib.parse

OVERPASS = "https://maps.mail.ru/osm/tools/overpass/api/interpreter"
EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[a-z]{2,}", re.I)
SKIP = ("example.", "sentry", "wixpress", ".png", ".jpg", "domain.com")


def fetch(url, data=None, timeout=12):
    req = urllib.request.Request(url, data=data, headers={"User-Agent": "lead-list-demo/1.0"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", "ignore")


def businesses(kind, bbox):
    q = f'[out:json][timeout:50];nwr["amenity"="{kind}"]({bbox});out center tags;'
    for attempt in range(4):  # public servers are busy sometimes: retry
        try:
            els = json.loads(fetch(OVERPASS, urllib.parse.urlencode({"data": q}).encode(), 90))["elements"]
            break
        except Exception as err:
            print(f"  map server busy ({err}), retrying...")
            time.sleep(5 * (attempt + 1))
    else:
        sys.exit("map server unavailable, try again later")
    for e in els:
        t = e.get("tags", {})
        g = lambda k: t.get(k) or t.get("contact:" + k) or ""
        if not t.get("name"):
            continue
        yield {"name": t["name"], "website": g("website"), "phone": g("phone"), "email": g("email"),
               "address": " ".join(x for x in (t.get("addr:housenumber"), t.get("addr:street"), t.get("addr:postcode")) if x)}


def find_email(site):
    if not site:
        return ""
    site = site if site.startswith("http") else "https://" + site
    for path in ("", "/contact", "/contact-us"):
        try:
            html = fetch(site.rstrip("/") + path)
        except Exception:
            continue
        hits = [m for m in EMAIL.findall(html) if not any(s in m.lower() for s in SKIP)]
        if hits:
            return hits[0].lower()
    return ""


def main():
    kind, city, bbox = sys.argv[1], sys.argv[2], sys.argv[3]
    rows = list(businesses(kind, bbox))
    print(f"found {len(rows)} {kind} businesses in {city}")
    todo = [r for r in rows if r["website"] and not r["email"]]
    print(f"checking {len(todo)} websites for an email...")
    with cf.ThreadPoolExecutor(16) as ex:
        for i, (r, email) in enumerate(zip(todo, ex.map(lambda r: find_email(r["website"]), todo)), 1):
            r["email"] = email
            if email or i % 10 == 0:
                print(f"  [{i}/{len(todo)}] {r['name'][:32]:32s} {'email found' if email else '-'}", flush=True)
    seen, out = set(), []
    for r in rows:
        key = (r["name"].lower(), r["phone"])
        if key not in seen:
            seen.add(key)
            out.append(r)
    out.sort(key=lambda r: (not r["email"], not r["phone"], not r["website"]))  # most complete first
    with open("leads.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["name", "email", "phone", "website", "address"])
        w.writeheader()
        w.writerows(out)
    print(f"saved {len(out)} leads to leads.csv: {sum(1 for r in out if r['email'])} with email, "
          f"{sum(1 for r in out if r['phone'])} with phone, {sum(1 for r in out if r['website'])} with website")


if __name__ == "__main__":
    main()
