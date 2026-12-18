"""Builds edit.json for part1 v4 from the director's shot plan (director.md).
Each visual is (start-in-section, spec); durations come from the next start. Real sources first; no AI images."""
import json

PG, RL = "assets/pages/", "assets/real/"
Q_YPP1 = "Starting February 1, 2027, we are introducing updates to the YouTube Partner Program (YPP)"
Q_YPP2 = "8,000 qualified watch hours in the last 365 days, or 20M qualified Shorts views in the last 90 days"
Q_RENAME = "We are also renaming this policy from “repetitious content” to “inauthentic content.”"
Q_WHOLE = "Our automated systems and human reviewers will review your channel as a whole"
Q_LETTER = "To reduce the spread of low quality AI content"
Q_IBT = "Is YouTube Finally Cracking Down on AI? 16 Channels With 35 Million Subs Just Got Wiped Out"
Q_WRAP = "YouTube Terminates 2 Channels Over Fake AI Movie Trailers"
Q_KAP = "AI Slop Report: The Global Rise of Low-Quality AI Videos"
S1 = "New YouTube's Algorithm ENDS Faceless AI YouTube Channels"
S2 = "YouTube's New AI Purge: Why Everyone Is Getting Demonetized"
S3 = "AI Channels Are Getting Demonetized Again"
BANDAR = [RL + f"slop_{i}.jpg" for i in ("3DGRgFBl1qs", "Tnh5p1rIwBk", "HT49iue0_4w", "cHEnZV7p0OQ", "ooOakLk0BHI")]
OTHER = [RL + f"slop_{i}.jpg" for i in ("ci1WpXXaKZk", "t6A9i9PEs_w", "WYKzUb8sSj0", "3Rs7K6U8m40", "25wOWF_vyjU")]
SLOP = [x for pair in zip(BANDAR, OTHER) for x in pair]
M = lambda **k: dict(type="motion", **k)
CUT = {"tr": "cut"}

S = {
 "hook": [
  (0.0, M(layout="calendar", style="wall", year=2026, month=1, palette="red", stamp={"text": "ENFORCEMENT WAVE", "t": "w:wave"}, sfx=["impact"])),
  (4.0, M(layout="browser", src=PG + "ibtimes.png", palette="dark", t_zoom=0.7, steps=[{"find": Q_IBT, "t_hl": "w:channels"}], cursor=False, sfx=False, **CUT)),
  (8.3, M(layout="split", style="cols", palette="dark", sfx=False, **CUT, panels=[
      {"src": BANDAR[2], "value": 35, "suffix": "M", "label": "Subscribers", "t": "w:35", "tone": "white"},
      {"src": BANDAR[0], "value": 4.7, "decimals": 1, "suffix": "B", "label": "Lifetime views", "t": "w:4", "tone": "white"},
      {"src": BANDAR[1], "value": 10, "prefix": "$", "suffix": "M", "label": "Ad revenue / year", "t": "w:10", "tone": "amber"}])),
  (19.9, M(layout="media", src=PG + "yt_khstudio.png", cam={"from": [0.5, 0.36, 1.5], "to": [0.5, 0.33, 2.3], "t": 0.1}, captions=False, **CUT,
           callouts=[{"text": "@KHStudio: *page gone*", "t": 0.3, "pos": "bottom-left", "dur": 5.0, "style": "tag", "sfx": ""},
                     {"text": "Copyright strikes? *No*", "t": "w:copyright", "pos": "top-left", "dur": 3.6, "style": "pill", "sfx": ""},
                     {"text": "Guideline breaks? *No*", "t": "w:community", "pos": "top-right", "dur": 2.4, "style": "pill", "sfx": ""}])),
  (25.2, M(layout="media", src=PG + "yt_bandar_shorts.png", cam={"from": [0.5, 0.5, 1.0], "to": [0.66, 0.56, 1.7], "t": 0.0}, captions=False, sfx=False, **CUT,
           callouts=[{"text": "For *how* they were made", "t": 0.25, "pos": "center", "dur": 2.0, "style": "big", "sfx": ""}])),
  (27.5, M(layout="calendar", style="tearoff", **{"from": "2026-12-15", "to": "2027-02-01"}, pages=14, t=0.6, t_end="w:nobody", palette="red", **CUT)),
 ],
 "bar": [
  (0.0, M(layout="browser", src=PG + "ypp_changes.png", palette="blue", t_zoom=1.3, steps=[{"find": Q_YPP1}, {"find": Q_YPP2, "t": 5.6}], sfx=False)),
  (8.6, M(layout="split", style="cols", palette="dark", header={"text": "To join *YPP*", "t": 0.1}, sfx=["impact"], **CUT, panels=[
      {"value": 4000, "label": "Watch hours", "sub": "last 365 days", "t": "w:4", "tone": "blue", "to": {"value": 8000, "t": "w:8", "badge": "2X", "old_text": "4,000"}},
      {"value": 10, "suffix": "M", "label": "Shorts views", "sub": "last 90 days", "t": "w:10", "tone": "blue", "to": {"value": 20, "t": "w:20", "badge": "2X", "old_text": "10"}}])),
  (17.2, M(layout="kinetic", text="Faceless AI channel?\n*Real problem.*", palette="paper", sync=True, style="up", sfx=False, **CUT)),
 ],
 "risk": [
  (0.0, M(layout="progress", title="The next *six months*", palette="blue", value=8000, unit="WATCH HRS",
          months=["DEC", "JAN", "FEB", "MAR", "APR", "MAY", "JUN"], t_fail="w:wrong", fail_text="WRONG FORMAT")),
  (5.6, M(layout="browser", src=PG + "ypp_overview.png", palette="dark", t_zoom=0.5, steps=[{"find": Q_WHOLE, "t_hl": "w:reject"}], cursor=False, sfx=False, **CUT,
          callouts=[{"text": "Decided in *60 seconds*", "t": "w:60", "pos": "top-right", "dur": 1.2, "style": "tag", "sfx": ""}])),
 ],
 "goodnews": [
  (0.0, M(layout="split", style="cols", palette="paper", logo=RL + "yt_logo.svg", sfx=False, enter="ontime", panels=[
      {"big": "AI", "big_size": 300, "tone": "white", "t": 1.75, "stamp": {"text": "NOT BANNED", "t": "w:ai", "tone": "green"}},
      {"big": "FACELESS", "big_size": 170, "tone": "white", "t": 1.95, "stamp": {"text": "NOT BANNED", "t": "w:faceless", "tone": "green"}}],
      callouts=[{"text": "The *good* news", "t": 0.2, "pos": "center", "dur": 1.45, "style": "big", "sfx": ""}])),
 ],
 "promise": [
  (0.0, M(layout="fan", title="The *official* pages, on screen", palette="blue", aspect="9:10", stagger=0.35, sfx=False, captions=False,
          items=[{"src": PG + "ypp_changes_card.jpg", "label": "YPP changes"}, {"src": PG + "monetization_policies_card.jpg", "label": "Monetization"},
                 {"src": PG + "ypp_overview_card.jpg", "label": "YPP review"}, {"src": PG + "ceo_letter_card.jpg", "label": "CEO letter"}])),
  (6.0, M(layout="split", style="cols", palette="dark", sfx=False, **CUT, panels=[
      {"src": OTHER[3], "dim": .55, "big": "5", "tone": "red", "label": "Faceless styles *getting hit*", "t": "w:five"},
      {"src": RL + "letter_hero.jpg", "dim": .5, "big": "4", "tone": "green", "label": "AI-assisted formats *still paid*", "t": "w:four",
       "stamp": {"text": "PAID IN 2027", "t": "w:paid", "tone": "green"}}])),
 ],
 "panic": [
  (0.0, M(layout="compare", palette="dark", sfx=False, left={"title": "Real data", "tone": "green", "icon": "check", "items": [{"text": "Official pages"}, {"text": "Dated changes"}]},
          right={"title": "Panic", "tone": "red", "icon": "x", "items": [{"text": "Clickbait thumbs"}, {"text": "No sources"}]})),
  (3.6, M(layout="browser", src=PG + "yt_search_panic.png", palette="dark", t_zoom=0.6, cursor=False, sfx=False, **CUT,
          steps=[{"find": S1, "zoom": 1.45}, {"find": S2, "t": 2.6, "zoom": 1.45}, {"find": S3, "t": 4.7, "zoom": 1.45}])),
  (10.9, M(layout="kinetic", text="Most never *read*\nthe policy.", palette="paper", sync=True, style="type", sfx=False, **CUT)),
  (14.9, M(layout="calendar", style="strip", title="What *actually* happened", palette="dark", sfx=False, **CUT, items=[
      {"year": 2025, "month": 7, "t": 0.3, "text": "Rule renamed", "tone": "amber"},
      {"year": 2025, "month": 11, "t": 0.7, "text": "Kapwing study", "tone": "amber"},
      {"year": 2025, "month": 12, "t": 1.1, "text": "Trailer channels cut", "tone": "red"},
      {"year": 2026, "month": 1, "t": 1.5, "text": "CEO letter + wipe", "tone": "red"}])),
 ],
 "timeline": [
  (0.0, M(layout="browser", src=PG + "monetization_policies.png", palette="blue", t_zoom=0.5, sfx=False,
          steps=[{"find": "July 15, 2025:", "zoom": 2.6}, {"find": Q_RENAME, "t": 2.4, "t_hl": "w:inauthentic"}])),
  (9.2, M(layout="browser", src=PG + "kapwing.png", palette="dark", t_zoom=0.5, cursor=False, sfx=False, **CUT,
          steps=[{"find": "28 Nov 2025", "zoom": 2.4}, {"find": Q_KAP, "t": "w:kapwing", "zoom": 1.9}],
          callouts=[{"text": "*15,000* trending channels", "t": "w:15", "pos": "bottom-left", "dur": 2.3, "style": "tag", "sfx": ""}])),
  (16.6, M(layout="split", style="cols", palette="dark", sfx=False, **CUT,
           panels=[{"src": BANDAR[k], "t": 0.05 + 0.15 * k, "tone": "white", "dim": 0.05} for k in range(4)],
           badge={"text": "21%", "sub": "of Shorts shown to new users", "t": "w:21"})),
  (23.4, M(layout="wall", srcs=SLOP + SLOP[:8], tile_aspect=9 / 16, cols=9, rows=2, intro="grid", copy=False, palette="dark", captions=False, sfx=False, **CUT,
           callouts=[{"text": "*278* slop channels", "t": "w:278", "pos": "center", "dur": 2.8, "style": "big", "sfx": ""},
                     {"text": "*63 billion* views", "t": "w:63", "pos": "center", "dur": 2.1, "style": "big", "sfx": ""}])),
  (29.2, M(layout="browser", src=PG + "thewrap.png", palette="dark", t_zoom=0.4, cursor=False, sfx=False, **CUT,
           steps=[{"find": "December 18, 2025", "zoom": 2.6}, {"find": Q_WRAP, "t": "w:terminated", "zoom": 1.5}])),
  (36.8, M(layout="split", style="angle", palette="dark", sfx=False, **CUT, panels=[
      {"src": PG + "yt_khstudio.png", "pos": "50% 40%", "dim": .45, "value": 2, "suffix": "M+", "label": "Subscribers", "t": "w:two#2", "tone": "white"},
      {"src": PG + "thewrap.png", "pos": "50% 96%", "dim": .45, "value": 1, "suffix": "B+", "label": "Combined views", "t": "w:billion", "tone": "amber"}])),
  (41.6, M(layout="calendar", style="desk", year=2026, month=1, t_flip="w:january", palette="dark", label="Annual CEO letter", sfx=["swish"], **CUT)),
  (44.2, M(layout="photo", src=RL + "neal_mohan.png", name="Neal Mohan", role="CEO, YouTube", t_name="w:neal", sfx=False, **CUT,
           card={"src": RL + "letter_video.jpg", "label": "Official: YouTube's 2026 priorities", "t": "w:letter"})),
  (48.0, M(layout="browser", src=PG + "ceo_letter.png", palette="dark", t_zoom=0.5, cursor=False, sfx=False, **CUT,
           steps=[{"find": Q_LETTER, "t_hl": "w:low#2", "zoom": 2.2}],
           callouts=[{"text": "blog.youtube · *2026 letter*", "t": 0.3, "pos": "bottom-left", "dur": 3.2, "style": "tag", "sfx": ""}])),
  (52.9, M(layout="wall", srcs=SLOP + SLOP[:6], tile_aspect=9 / 16, cols=8, rows=2, intro="grid", copy=False, palette="red", sfx=["glitch"], **CUT,
           title="16 channels · *4.7B* views", vanish={"t": "w:vanished", "dur": 0.6}, captions=False)),
 ],
 "why": [
  (0.0, M(layout="kinetic", text="Why that *matters*", icon="pause", palette="dark", sync=True, sfx=False)),
  (2.9, M(layout="split", style="rows", palette="dark", header={"text": "*Not* tiny spam accounts", "t": "w:tiny"}, sfx=False, **CUT, panels=[
      {"src": PG + "yt_bandar_shorts.png", "pos": "50% 8%", "dim": .5, "big": "MILLIONS", "big_size": 170, "label": "of subscribers", "t": "w:millions", "tone": "white"},
      {"src": PG + "yt_search_panic.png", "pos": "50% 12%", "dim": .55, "big": "BILLIONS", "big_size": 170, "label": "of views", "t": "w:billions", "tone": "amber"}])),
  (9.4, M(layout="kinetic", text="*Scale.*\n*High views.*", sub="Neither protected them", palette="red", sync=True, style="strike", sfx=False, **CUT)),
  (13.1, M(layout="wall", srcs=BANDAR + OTHER + BANDAR[:4] + OTHER[:4], tile_aspect=9 / 16, cols=9, rows=2, intro="zoomout", zoom_index=4, t_zoom=3.2, copy=False,
           palette="dark", captions=False, sfx=False, **CUT,
           callouts=[{"text": "*One* viral video?", "t": 0.3, "pos": "top-left", "dur": 2.8, "style": "tag", "sfx": ""},
                     {"text": "The *whole* channel", "t": 4.0, "pos": "center", "dur": 1.0, "style": "big", "sfx": ""}])),
  (18.0, M(layout="doc", title="YOUTUBE PARTNER PROGRAM", note="Google Help · YPP overview", palette="blue", sfx=False, **CUT,
           lines=[{"text": "“Our automated systems and human", "t": 0.6, "hl": False},
                  {"text": "reviewers will review your channel", "t": 1.0, "hl": False},
                  {"text": "as a whole.”", "t": "w:whole", "hl": True}])),
 ],
}

secs = {s["id"]: s for s in json.load(open("voice/sections.json"))}
tl = []
for sid, vis in S.items():
    out = []
    for k, (t0, v) in enumerate(vis):
        if k + 1 < len(vis):
            v["dur"] = round(vis[k + 1][0] - t0, 3)
        out.append(v)
    tl.append({"section": sid, "pad": 0, "visuals": out})
cfg = {"title": "AI channels demonetized: part 1 (v4, director pass)", "voice": {"provider": "recorded"},
       "captions": {"enabled": True, "size": 60}, "music": None, "sfx": True,
       "brand": {"accent": "#FFD400", "accent2": "#22C55E", "channel": ""}, "grade": {"grain": 3, "vignette": True}, "timeline": tl}
json.dump(cfg, open("edit.json", "w"), indent=1, ensure_ascii=False)
print(sum(len(v) for v in S.values()), "visuals")
