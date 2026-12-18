"""edit.json for "The 4 Cold Email Stacks That Still Work in 2027".

Every visual starts on a spoken word (cue = word[#n], counted from the section start), so a re-recorded voice keeps the
cuts in sync. Channel rule: real assets only. Real captured pages (Google / Yahoo / Microsoft sender rules, live
pricing pages), real logos taken from each tool's own site, and motion scenes that restate what the voice says.
No AI images, no invented numbers. The 5-layer tower is the video's recurring framework graphic.
Run from this folder: python3 build_edit.py
"""
import json
import re

PG, LG, GX = "assets/pages/", "assets/logos/chips/", "assets/gfx/"
M = lambda **k: dict(type="motion", **k)
CUT = {"tr": "cut"}
L = lambda *names: [LG + n + ".png" for n in names]

# exact quotes on the captured pages (must match the --find strings used for the captures)
Q = dict(
    g_reject="Messages that aren’t authenticated with these methods might be marked as spam or rejected with a 5.7.26 error.",
    g_bulk="Bulk senders: SPF, DKIM, and DMARC",
    g_unsub="Important: If you send more than 5,000 message per day, your marketing and subscribed messages must support one-click unsubscribe.",
    ms_reject="we have made a decision to reject messages that don't pass the required authentication requirements detailed above",
    ms_code="550; 5.7.515 Access denied",
    ms_req="For domains sending over 5,000 emails per day, Outlook will soon require compliance with SPF, DKIM, DMARC.",
    y_spam="Keep your spam rate below 0.3%",
    pv="PlusVibe costs $37 a month for 25,000 emails, $77 for 150,000 and from $497 for 500,000+.",
)
SRC = lambda text: {"text": text, "t": 0.2, "pos": "bottom-left", "dur": 99, "style": "tag", "sfx": ""}

TOWER5 = lambda t=None, logos=None: [
    {"n": 1, "text": "Inboxes", "sub": "domains + mailboxes you send from", "tone": "blue", "t": (t or [0.1] * 5)[0], "logos": (logos or [[]] * 5)[0]},
    {"n": 2, "text": "Data", "sub": "who you're emailing", "tone": "green", "t": (t or [0.2] * 5)[1], "logos": (logos or [[]] * 5)[1]},
    {"n": 3, "text": "Verification", "sub": "do those addresses exist?", "tone": "amber", "t": (t or [0.3] * 5)[2], "logos": (logos or [[]] * 5)[2]},
    {"n": 4, "text": "Sender", "sub": "sends · rotates · follows up", "tone": "white", "t": (t or [0.4] * 5)[3], "logos": (logos or [[]] * 5)[3]},
    {"n": 5, "text": "Brain", "sub": "signals · enrichment · personalization", "tone": "red", "t": (t or [0.5] * 5)[4], "logos": (logos or [[]] * 5)[4]},
]

S = {
 "hook": [
  (0, M(layout="kinetic", text="Most cold emailers\nhaven't *noticed* this", palette="dark", sync=True, style="type", sfx=False, fx={"punch": ["w:noticed"]})),
  ("for", M(layout="kinetic", text="Bad email → *spam*", sub="Annoying. Survivable.", palette="blue", sync=True, style="up", sfx=False, **CUT)),
  ("tweak", M(layout="kinetic", text="Tweak the subject line.\nTry *again.*", palette="paper", sync=True, style="type", sfx=False, **CUT)),
  ("that", M(layout="kinetic", text="That era is *over.*", palette="red", sync=True, style="strike", sfx=["impact"], **CUT, fx={"punch": ["w:over"]})),
  ("deliverability", M(layout="browser", src=PG + "google_guide.png", palette="dark", t_zoom=0.4, cursor=False, sfx=False, **CUT,
        steps=[{"find": Q["g_reject"], "t_hl": "w:reject", "zoom": 1.7}],
        callouts=[SRC("Google · Email sender guidelines")])),
  ("not", M(layout="split", style="cols", palette="dark", sfx=["impact"], **CUT, enter="ontime", panels=[
      {"big": "SPAM", "big_size": 200, "label": "What used to happen", "t": "w:spam", "tone": "amber"},
      {"big": "REJECTED", "big_size": 170, "label": "What happens now", "t": "w:rejected", "tone": "red"}],
        fx={"punch": ["w:rejected"], "flash": ["w:rejected"]})),
  ("your", M(layout="browser", src=PG + "msft.png", palette="red", t_zoom=0.3, cursor=False, sfx=False, **CUT,
        steps=[{"find": Q["ms_code"], "t_hl": "w:ignored", "zoom": 2.6}],
        callouts=[SRC("Microsoft · Outlook sender requirements")])),
  ("so", M(layout="wall", srcs=L("instantly", "smartlead", "apollo", "clay", "emailbison", "plusvibe", "millionverifier",
                                 "hubspot", "pipedrive", "workspace", "outlook", "gmail"),
        tile_aspect=3.2, cols=4, rows=3, intro="grid", copy=False, palette="blue", title="The best cold email *tool?*",
        captions=False, sfx=["whoosh"], **CUT,
        callouts=[{"text": "Wrong *question*", "t": "w:wrong", "pos": "center", "dur": 1.6, "style": "big", "sfx": "buzz"}])),
  ("real", M(layout="kinetic", text="What's the best *stack?*", palette="dark", sync=True, style="pop", sfx=False, **CUT, fx={"punch": ["w:stack"]})),
  ("one", M(layout="kinetic", text="One tool won't save you.\nThe wrong *combination* will.", palette="red", sync=True, style="up", sfx=False, **CUT,
        fx={"shake": ["w:kill"]})),
  ("in", M(layout="split", style="cols", palette="dark", sfx=False, **CUT, header={"text": "*4* complete stacks", "t": 0.1}, panels=[
      {"big": "01", "big_size": 190, "label": "Starter", "sub": "≈ a gym membership", "t": "w:gym", "tone": "blue"},
      {"big": "02", "big_size": 190, "label": "Signal", "sub": "more replies", "t": "w:another", "tone": "green"},
      {"big": "03", "big_size": 190, "label": "Agency Machine", "sub": "10,000 emails a day", "t": "w:machine", "tone": "amber"},
      {"big": "04", "big_size": 190, "label": "Autopilot", "sub": "with a warning", "t": "w:day", "tone": "red"}])),
  ("stay", M(layout="tower", title="Stay for the *missing layer*", palette="dark", sfx=False, **CUT, width=1100, blocks=TOWER5(),
        crown={"text": "? ? ?", "sub": "costs nothing", "t": "w:missing"},
        callouts=[{"text": "Why great tools book *zero calls*", "t": "w:zero", "pos": "top-right", "dur": 2.0, "style": "pill", "sfx": ""}])),
 ],
 "layers": [
  (0, M(layout="kinetic", text="Think in *layers*", sub="10 seconds · every tool choice gets obvious", palette="paper", sync=True, style="type", sfx=False)),
  ("every#2", M(layout="tower", title="Every stack has *5 layers*", palette="blue", sfx=False, **CUT,
        blocks=TOWER5(t=["w:inboxes", "w:data", "w:verification", "w:sender", "w:brain"]),
        callouts=[{"text": "Why this person? *Why now?*", "t": "w:why", "pos": "top-right", "dur": 3.0, "style": "pill", "sfx": "pop"}])),
  ("most", M(layout="tower", title="How most people *build it*", palette="red", sfx=False, **CUT, width=1100,
        blocks=[dict(b, t=0.15 + k * 0.12) for k, b in enumerate([TOWER5()[i] for i in (3, 4, 2, 1, 0)])],
        fall={"t": "w:lands"},
        callouts=[{"text": "Layer 4 *first*", "t": "w:layer", "pos": "top-right", "dur": 2.0, "style": "pill", "sfx": ""},
                  {"text": "Shiny *dashboard*", "t": "w:shiny", "pos": "top-left", "dur": 2.0, "style": "tag", "sfx": ""}])),
  ("that's", M(layout="kinetic", text="Build from the *bottom up.*", sub="Inboxes first. Always.", palette="green", sync=True, style="up", sfx=False, **CUT,
        fx={"punch": ["w:always"]})),
 ],
 "rules": [
  (0, M(layout="kinetic", text="2027 *ground rules*", sub="screenshot this part", palette="paper", sync=True, style="type", sfx=["flash"],
        fx={"flash": ["w:screenshot"]})),
  ("never", M(layout="split", style="cols", palette="dark", sfx=False, **CUT, enter="ontime", panels=[
      {"big": "MAIN DOMAIN", "big_size": 120, "label": "your invoices · your team", "t": "w:main", "tone": "red",
       "stamp": {"text": "NEVER", "t": "w:domain", "tone": "red"}},
      {"big": "LOOK-ALIKES", "big_size": 120, "label": "separate sending domains", "sub": "e.g. tryacme.com · getacme.io", "t": "w:separate", "tone": "green",
       "stamp": {"text": "COLD EMAIL", "t": "w:burned", "tone": "green"}}])),
  ("authenticate", M(layout="browser", src=PG + "google_guide.png", palette="blue", t_zoom=0.3, cursor=False, sfx=False, **CUT,
        steps=[{"find": Q["g_bulk"], "t_hl": "w:dmarc", "zoom": 2.6}], callouts=[SRC("Google · Email sender guidelines")])),
  ("outlook", M(layout="browser", src=PG + "msft.png", palette="dark", t_zoom=0.3, cursor=False, sfx=False, **CUT,
        steps=[{"find": Q["ms_req"], "t_hl": "w:yahoo", "zoom": 1.7}],
        callouts=[SRC("Microsoft · April 2025 announcement")])),
  ("add", M(layout="browser", src=PG + "google_guide.png", palette="dark", t_zoom=0.3, cursor=False, sfx=False, **CUT,
        steps=[{"find": Q["g_unsub"], "t_hl": "w:header", "zoom": 1.6}],
        callouts=[{"text": "\"Reply STOP\" isn't *enough*", "t": "w:stop", "pos": "top-right", "dur": 2.4, "style": "pill", "sfx": "pop"}])),
  ("keep", M(layout="stat", value=30, prefix="20–", unit="PER INBOX / DAY", sub="the safe number", palette="green", sfx=False, **CUT,
        callouts=[{"text": "Google's ceiling is *far higher*", "t": "w:far", "pos": "top-right", "dur": 2.0, "style": "pill", "sfx": ""},
                  {"text": "That's the *trap*", "t": "w:trap", "pos": "bottom", "dur": 2.2, "style": "big", "sfx": "dun_dun"}])),
  ("keep#2", M(layout="browser", src=PG + "yahoo.png", palette="red", t_zoom=0.3, cursor=False, sfx=False, **CUT,
        steps=[{"find": Q["y_spam"], "t_hl": "w:complaints", "zoom": 2.8}], callouts=[SRC("Yahoo Sender Hub · best practices")])),
  ("verify", M(layout="kinetic", text="Verify *every list.*\nEvery time.", sub="people change jobs constantly", palette="blue", sync=True, style="up", sfx=False, **CUT)),
  ("okay", M(layout="kinetic", text="STACKS.", palette="dark", sync=True, style="pop", sfx=["impact"], **CUT, fx={"punch": ["w:stacks"]})),
 ],
 "starter": [
  (0, M(layout="kinetic", text="Stack *#1*\nThe Starter Stack", sub="solo founder · freelancer · small team", palette="blue", sync=True, style="up", sfx=["whoosh"],
        callouts=[{"text": "Meetings. *Not volume.*", "t": "w:not", "pos": "bottom", "dur": 2.0, "style": "pill", "sfx": ""}])),
  ("inboxes", M(layout="split", style="cols", palette="dark", sfx=False, **CUT, enter="ontime", header={"text": "Layer 1 · *Inboxes*", "t": 0.05}, panels=[
      {"src": LG + "workspace.png", "fit": "contain", "pos": "50% 40%", "dim": 0, "label": "3 domains", "sub": "2–3 inboxes on each", "t": "w:google", "tone": "blue"},
      {"src": LG + "outlook.png", "fit": "contain", "pos": "50% 40%", "dim": 0, "label": "or Microsoft", "sub": "2–3 inboxes on each", "t": "w:microsoft", "tone": "blue"}])),
  ("buy", M(layout="media", src=PG + "workspace.png", move="push", fit="cover", captions=False, sfx=False, **CUT,
        callouts=[SRC("Google Workspace · retail pricing"),
                  {"text": "Reseller: *a few dollars* per inbox", "t": "w:few", "pos": "top-right", "dur": 3.0, "style": "pill", "sfx": "pop"}])),
  ("once", M(layout="stat", value=200, prefix="150–", unit="EMAILS / DAY", sub="once warmed up · more than enough", palette="green", sfx=False, **CUT)),
  ("data", M(layout="browser", src=PG + "apollo.png", palette="dark", t_zoom=0.3, cursor=False, sfx=False, **CUT,
        steps=[{"find": "$49", "t": "w:paid", "zoom": 2.4}, {"find": "Advanced Filters", "t": "w:filters", "zoom": 2.2}],
        callouts=[{"text": "Layer 2 · *Data*", "t": 0.2, "pos": "top-left", "dur": 2.4, "style": "tag", "sfx": ""},
                  {"text": "Title · industry · *company size*", "t": "w:title", "pos": "top-right", "dur": 3.0, "style": "pill", "sfx": ""}])),
  ("verification", M(layout="media", src=PG + "millionverifier.png", move="pull", fit="cover", captions=False, sfx=False, **CUT,
        callouts=[{"text": "Layer 3 · *Verification*", "t": 0.2, "pos": "top-left", "dur": 2.6, "style": "tag", "sfx": ""},
                  {"text": "Pay as you go", "t": "w:pays", "pos": "top-right", "dur": 1.8, "style": "pill", "sfx": ""},
                  {"text": "*Not* optional", "t": "w:optional", "pos": "center", "dur": 1.2, "style": "big", "sfx": "hit"}])),
  ("sender", M(layout="split", style="angle", palette="dark", sfx=False, **CUT, panels=[
      {"src": PG + "instantly.png", "pos": "50% 8%", "dim": .15, "label": "Instantly", "t": "w:instantly", "tone": "blue"},
      {"src": PG + "smartlead.png", "pos": "50% 8%", "dim": .15, "label": "Smartlead", "t": "w:smart", "tone": "green"}],
        callouts=[{"text": "Warmup · rotation · *no per-inbox fees*", "t": "w:warm", "pos": "bottom", "dur": 3.6, "style": "pill", "sfx": ""}])),
  ("total", M(layout="tower", title="Starter Stack · *≈ $150–250 / mo*", palette="blue", sfx=["cash"], **CUT, width=1300,
        blocks=TOWER5(t=[0.1, 0.25, 0.4, 0.55, 0.7], logos=[L("workspace", "outlook"), L("apollo"), L("millionverifier"), L("instantly", "smartlead"), []])[:4],
        callouts=[{"text": "Live prices · *in the description*", "t": "w:depending", "pos": "top-right", "dur": 2.0, "style": "pill", "sfx": ""}])),
  ("now", M(layout="compare", palette="dark", sfx=False, **CUT,
        left={"title": "Instantly", "tone": "blue", "icon": "check", "items": [
            {"text": "The easier one", "t": "w:easier"}, {"text": "Fast to set up", "t": "w:fast"},
            {"text": "Deliverability testing built in", "t": "w:testing"}]},
        right={"title": "Smartlead", "tone": "green", "icon": "check", "items": [
            {"text": "More control", "t": "w:control"}, {"text": "For tinkerers", "t": "w:tinkering"},
            {"text": "Lots of clients", "t": "w:clients"}]},
        callouts=[{"text": "My *frank* take", "t": 0.2, "pos": "top", "dur": 2.2, "style": "tag", "sfx": ""}])),
  ("neither", M(layout="kinetic", text="Pick the one you'll\nactually *log into.*", palette="paper", sync=True, style="type", sfx=False, **CUT)),
  ("what", M(layout="list", title="Skip at this level", palette="red", sfx=False, **CUT, items=[
      {"text": "Lifetime deals", "t": "w:lifetime", "icon": "x"}, {"text": "$9 senders", "t": "w:senders", "icon": "x"}],
        callouts=[{"text": "Cheap infrastructure → *you* pay", "t": "w:pays", "pos": "bottom", "dur": 2.2, "style": "pill", "sfx": ""}])),
 ],
 "interrupt": [
  (0, M(layout="kinetic", text="Reply rate\nunder *1%?*", palette="dark", sync=True, style="pop", sfx=["dun_dun"], tr="cut", fx={"punch": ["w:1"]})),
  ("better#2", M(layout="compare", palette="dark", sfx=False, **CUT,
        left={"title": "Better tool", "tone": "red", "icon": "x", "items": [{"text": "Almost never fixes it", "t": 0.1}]},
        right={"title": "Better targeting", "tone": "green", "icon": "check", "items": [{"text": "Does", "t": "w:does"}]})),
 ],
 "signal": [
  (0, M(layout="kinetic", text="Stack *#2*\nThe Signal Stack", sub="replies, not just sends", palette="green", sync=True, style="up", sfx=["whoosh"])),
  ("idea", M(layout="compare", palette="dark", sfx=False, **CUT,
        left={"title": "Matches a filter", "tone": "red", "icon": "x", "items": [{"text": "Title · industry · size", "t": "w:filter"}]},
        right={"title": "Something *happened*", "tone": "green", "icon": "check", "items": [{"text": "A trigger event", "t": "w:happened"}]})),
  ("they#2", M(layout="list", title="Signals that give you a *reason*", palette="blue", sfx=False, **CUT, cols=2, items=[
      {"text": "Raised money", "t": "w:raised", "icon": "check"}, {"text": "Hiring salespeople", "t": "w:hiring", "icon": "check"},
      {"text": "New sales leader", "t": "w:leader", "icon": "check"}, {"text": "Switched tools", "t": "w:switched", "icon": "check"}])),
  ("trigger", M(layout="kinetic", text="A real *reason*\nto reach out", sub="the email almost writes itself", palette="paper", sync=True, style="up", sfx=False, **CUT)),
  ("inboxes", M(layout="tower", title="Signal Stack · *same base, 2× size*", palette="green", sfx=False, **CUT, width=1300,
        blocks=TOWER5(t=[0.1, 0.25, "w:verifier", 0.55, 0.7], logos=[L("workspace", "outlook"), [], L("millionverifier"), [], []])[:3])),
  ("those", M(layout="doc", title="CATCH-ALL ADDRESSES", palette="paper", sfx=False, **CUT, note="Use a verifier that handles them",
        lines=[{"text": "The server won't confirm either way", "t": "w:confirm", "hl": False},
               {"text": "Most people throw them out", "t": "w:throw", "hl": False},
               {"text": "= a real chunk of a good list", "t": "w:chunk", "hl": True}])),
  ("data", M(layout="media", src=PG + "clay.png", move="push", fit="cover", captions=False, sfx=False, **CUT,
        callouts=[{"text": "Data + Brain = *Clay*", "t": "w:clay", "pos": "top-left", "dur": 3.0, "style": "tag", "sfx": "pop"},
                  {"text": "Enrich from *several sources*", "t": "w:enrich", "pos": "top-right", "dur": 2.6, "style": "pill", "sfx": ""},
                  {"text": "Detect *signals*", "t": "w:detect", "pos": "bottom-left", "dur": 1.8, "style": "pill", "sfx": ""},
                  {"text": "AI writes *one relevant line*", "t": "w:write", "pos": "bottom-right", "dur": 2.4, "style": "pill", "sfx": ""}])),
  ("clay#2", M(layout="split", style="cols", palette="dark", sfx=False, **CUT, enter="ontime", header={"text": "Clay sends · or *push to a sender*", "t": 0.05}, panels=[
      {"src": LG + "clay.png", "fit": "contain", "dim": 0, "label": "Clay sequencer", "t": 0.15, "tone": "white"},
      {"src": LG + "instantly.png", "fit": "contain", "dim": 0, "label": "Instantly", "t": "w:instantly", "tone": "blue"},
      {"src": LG + "smartlead.png", "fit": "contain", "dim": 0, "label": "Smartlead", "t": "w:smart", "tone": "green"}])),
  ("crm", M(layout="split", style="cols", palette="dark", sfx=False, **CUT, enter="ontime", header={"text": "CRM · so replies *don't die*", "t": 0.05}, panels=[
      {"src": LG + "pipedrive.png", "fit": "contain", "dim": 0, "label": "Pipedrive", "t": "w:pipe", "tone": "green"},
      {"src": LG + "hubspot.png", "fit": "contain", "dim": 0, "label": "HubSpot", "t": "w:hub", "tone": "amber"}])),
  ("cost", M(layout="browser", src=PG + "clay.png", palette="green", t_zoom=0.3, cursor=False, sfx=False, **CUT,
        steps=[{"find": "500 data credits/mo", "t_hl": "w:credits", "zoom": 2.4}],
        callouts=[{"text": "≈ *$300–700* / mo", "t": "w:300", "pos": "top-left", "dur": 3.0, "style": "pill", "sfx": "cash"},
                  {"text": "Credits add up *fast*", "t": "w:fast", "pos": "top-right", "dur": 2.2, "style": "pill", "sfx": ""}])),
  ("number", M(layout="kinetic", text="Not emails sent.\nEmails with a *real reason.*", palette="gold", sync=True, style="up", sfx=False, **CUT)),
 ],
 "agency": [
  (0, M(layout="kinetic", text="Stack *#3*\nThe Agency Machine", sub="volume · many clients", palette="red", sync=True, style="up", sfx=["whoosh"])),
  ("math", M(layout="kinetic", text="The math changes\n*everything.*", sub="watch", palette="paper", sync=True, style="type", sfx=False, **CUT)),
  ("say", M(layout="stat", value=10000, unit="EMAILS / DAY", sub="the goal", palette="dark", sfx=False, **CUT)),
  ("25", M(layout="stat", value=400, unit="INBOXES", sub="10,000 ÷ 25 per inbox", palette="blue", sfx=False, **CUT, fx={"punch": ["w:400"]})),
  ("around", M(layout="stat", value=1400, prefix="$", unit="PER MONTH", sub="400 × ~$3.50 · just for inboxes", palette="red", sfx=["cash"], **CUT,
        callouts=[{"text": "Before *software*", "t": "w:software", "pos": "top-left", "dur": 1.8, "style": "pill", "sfx": ""},
                  {"text": "Before *data*", "t": "w:data", "pos": "top-right", "dur": 1.4, "style": "pill", "sfx": ""}])),
  ("so", M(layout="kinetic", text="Choose your sender by\n*sub-accounts* & *cost per email*", palette="dark", sync=True, style="up", sfx=False, **CUT)),
  ("tools", M(layout="browser", src=PG + "bison.png", palette="blue", t_zoom=0.3, cursor=False, sfx=False, **CUT,
        steps=[{"find": "$599", "t": "w:bison", "zoom": 2.4}],
        callouts=[{"text": "Unlimited *client workspaces*", "t": "w:unlimited", "pos": "top-right", "dur": 2.6, "style": "pill", "sfx": ""}])),
  ("they", M(layout="browser", src=PG + "plusvibe.png", palette="dark", t_zoom=0.3, cursor=False, sfx=False, **CUT,
        steps=[{"find": Q["pv"], "t_hl": "w:600", "zoom": 1.8}],
        callouts=[{"text": "Pricey solo · *cheap per email*", "t": "w:cheap", "pos": "top-right", "dur": 2.0, "style": "pill", "sfx": ""}])),
  ("data#2", M(layout="list", title="Agency *data* mix", palette="green", sfx=False, **CUT, items=[
      {"text": "Several databases", "t": "w:databases", "icon": "num"},
      {"text": "Clay · API lead sources", "t": "w:api", "icon": "num"},
      {"text": "Own lists (local businesses from maps)", "t": "w:build", "icon": "num"}],
        callouts=[{"text": "Fewer cold emails than the *LinkedIn crowd*", "t": "w:linkedin", "pos": "bottom", "dur": 2.4, "style": "pill", "sfx": ""}])),
  ("verification", M(layout="stat", value=3, suffix="%", unit="BOUNCE RATE", sub="at this volume: not a stat", palette="red", embers=True, sfx=False, **CUT,
        fx={"flash": ["w:fire"], "shake": ["w:fire"]},
        callouts=[{"text": "It's a *fire*", "t": "w:fire", "pos": "bottom", "dur": 1.4, "style": "big", "sfx": "fire_crackle"}])),
  ("risk", M(layout="kinetic", text="One sloppy client\nburns *shared infrastructure*", palette="red", sync=True, style="strike", sfx=False, **CUT, embers=True)),
  ("give", M(layout="split", style="cols", palette="dark", sfx=["impact"], **CUT, enter="ontime", panels=[
      {"big": "CLIENT A", "big_size": 110, "label": "own domains", "t": "w:every", "tone": "blue"},
      {"big": "CLIENT B", "big_size": 110, "label": "own domains", "t": "w:client", "tone": "green"},
      {"big": "CLIENT C", "big_size": 110, "label": "own domains", "t": "w:separate", "tone": "amber",
       "stamp": {"text": "ALWAYS", "t": "w:always", "tone": "green"}}])),
 ],
 "autopilot": [
  (0, M(layout="kinetic", text="Stack *#4*\nThe Autopilot Stack", sub="AI sales reps", palette="purple", sync=True, style="up", sfx=["whoosh"])),
  ("agents", M(layout="list", title="The *pitch*", palette="purple", sfx=False, **CUT, cols=2, items=[
      {"text": "Find leads", "t": "w:find", "icon": "check"}, {"text": "Write emails", "t": "w:write", "icon": "check"},
      {"text": "Handle replies", "t": "w:handle", "icon": "check"}, {"text": "Book calls", "t": "w:book", "icon": "check"}],
        callouts=[{"text": "…go to the *beach*", "t": "w:beach", "pos": "bottom", "dur": 1.4, "style": "big", "sfx": "record_scratch"}])),
  ("straight", M(layout="kinetic", text="AI everywhere.\nExcept *judgment.*", palette="dark", sync=True, style="up", sfx=False, **CUT, fx={"punch": ["w:judgment"]})),
  ("incredible", M(layout="compare", palette="dark", sfx=False, **CUT,
        left={"title": "AI: let it do", "tone": "green", "icon": "check", "items": [
            {"text": "Clean names (no \"Hi JOHN\")", "t": "w:cleans"}, {"text": "Sort replies", "t": "w:sorts"},
            {"text": "Draft first lines · score leads", "t": "w:drafts"}]},
        right={"title": "Human jobs", "tone": "amber", "icon": "warn", "items": [
            {"text": "Who to target", "t": "w:target"}, {"text": "What to offer", "t": "w:deciding"},
            {"text": "Reading \"maybe next quarter\"", "t": "w:quarter"}]})),
  ("when", M(layout="wall", src=GX + "opener.png", cols=6, rows=4, t_clone=0.6, intro="clone", tile_aspect=16 / 9, palette="red",
        title="Sounds like *everyone else*", captions=False, sfx=False, **CUT,
        callouts=[{"text": "Buyers can *smell it*", "t": "w:smell", "pos": "top-right", "dur": 1.6, "style": "pill", "sfx": ""},
                  {"text": "Seen *40×* this week", "t": "w:40", "pos": "center", "dur": 1.6, "style": "big", "sfx": "hit"}])),
  ("autopilot#2", M(layout="kinetic", text="AI = the *assistant.*\nNot the boss.", palette="green", sync=True, style="up", sfx=False, **CUT, fx={"punch": ["w:boss"]})),
 ],
 "missing": [
  (0, M(layout="tower", title="The *missing* layer", palette="dark", sfx=False, width=1100, blocks=TOWER5(),
        crown={"text": "The offer + the follow-up", "t": "w:offer"})),
  ("perfect", M(layout="kinetic", text="Perfect inboxes. Verified data.\nBeautiful *signals.*", palette="blue", sync=True, style="up", sfx=False, **CUT)),
  ("hop", M(layout="doc", title="YOUR OFFER", palette="paper", sfx=False, **CUT, note="",
        **{"from": "\"Want to hop on a quick call to learn about our services?\"", "to": "A free audit with a specific result", "t_to": "w:audit"},
        lines=[{"text": "Makes yes easy & low-risk", "t": "w:easy", "hl": True},
               {"text": "A teardown of their actual funnel", "t": "w:teardown", "hl": False},
               {"text": "Worth it even if they never buy", "t": "w:never", "hl": True}],
        callouts=[{"text": "Nobody *cares*", "t": "w:nobody", "pos": "top-right", "dur": 1.2, "style": "big", "sfx": "buzz"}])),
  ("part", M(layout="split", style="cols", palette="dark", sfx=False, **CUT, enter="ontime", header={"text": "Part two · *speed*", "t": 0.05}, panels=[
      {"value": 5, "suffix": " MIN", "label": "Reply answered", "sub": "one conversation", "t": "w:five", "tone": "green"},
      {"big": "NEXT DAY", "big_size": 140, "label": "Reply answered", "sub": "a different one", "t": "w:next", "tone": "red"}],
        callouts=[{"text": "Most stacks just *sit there*", "t": "w:sit", "pos": "top-right", "dur": 2.0, "style": "pill", "sfx": ""}])),
  ("some", M(layout="kinetic", text="Email opens the door.\nA *human* walks through it.", palette="gold", sync=True, style="up", sfx=False, **CUT,
        callouts=[{"text": "+ a quick *phone call*", "t": "w:phone", "pos": "top-right", "dur": 2.0, "style": "pill", "sfx": "phonering"}])),
  ("this", M(layout="kinetic", text="Costs *$0.*", sub="beats any tool upgrade", palette="green", sync=True, style="pop", sfx=["cash"], **CUT, fx={"punch": ["w:0"]})),
 ],
 "recap": [
  (0, M(layout="split", style="cols", palette="dark", sfx=False, enter="ontime", header={"text": "Which stack are *you?*", "t": 0.05}, panels=[
      {"big": "STARTER", "big_size": 84, "label": "Lean · protect your domains", "t": "w:starter", "tone": "blue"},
      {"big": "SIGNAL", "big_size": 84, "label": "Fewer, smarter emails", "t": "w:signal", "tone": "green"},
      {"big": "AGENCY", "big_size": 84, "label": "Do the inbox math first", "t": "w:agency", "tone": "amber"},
      {"big": "AUTOPILOT", "big_size": 84, "label": "AI assists · humans judge", "t": "w:autopilot", "tone": "red"}])),
  ("whichever", M(layout="kinetic", text="Fix the *offer*\nbefore you blame the tool.", palette="red", sync=True, style="up", sfx=False, **CUT)),
  ("prices", M(layout="fan", title="Current prices · *in the description*", palette="blue", aspect="16:10", stagger=0.2, sfx=False, captions=False, **CUT,
        items=[{"src": PG + "instantly.png", "label": "Instantly"}, {"src": PG + "smartlead.png", "label": "Smartlead"},
               {"src": PG + "apollo.png", "label": "Apollo"}, {"src": PG + "clay.png", "label": "Clay"}, {"src": PG + "bison.png", "label": "Email Bison"}])),
  ("drop", M(layout="cta", text="Which stack are you *running?*", sub="Starter · Signal · Agency · Autopilot", t_click="w:comment", sfx=False, **CUT,
        items=[{"src": LG + "instantly.png"}, {"src": LG + "clay.png"}, {"src": LG + "apollo.png"}])),
  ("next", M(layout="kinetic", text="Next: the *5-email sequence*\nfor the Starter Stack", sub="on screen now", palette="blue", sync=True, style="up", sfx=False, **CUT)),
 ],
}


def norm(w):
    return re.sub(r"[^a-z0-9]", "", w.lower())


secs = {s["id"]: s for s in json.load(open("voice/sections.json"))}


def at(sid, cue):
    if isinstance(cue, (int, float)):
        return float(cue)
    word, _, n = cue.partition("#")
    n, k = int(n or 1), 0
    for w in secs[sid]["words"]:
        if norm(w["w"]) == norm(word):
            k += 1
            if k == n:
                return max(0.0, w["s"] - 0.15)
    raise SystemExit(f"[{sid}] cue '{cue}' not found")


def check_words(sid, v):
    """every "w:word" used inside a visual must exist in its section (else it silently lands at 0)"""
    have = {norm(w["w"]) for w in secs[sid]["words"]}
    for m in re.finditer(r'"w:([^"#]+)', json.dumps(v)):
        if norm(m.group(1)) not in have:
            raise SystemExit(f"[{sid}] word cue 'w:{m.group(1)}' not in section")


tl = []
for sid, vis in S.items():
    starts = [at(sid, c) for c, _ in vis]
    ws = secs[sid]["words"]
    for (c, v), s0 in zip(vis, starts):
        check_words(sid, v)
        i = min(range(len(ws)), key=lambda j: abs(ws[j]["s"] - 0.15 - s0)) if c else 0
        print(f"  {sid:10} {s0:6.2f} {str(c):14} {v.get('layout', v['type']):8} | " + " ".join(w["w"] for w in ws[i:i + 7]))
    assert starts == sorted(starts), (sid, starts)
    out = []
    for k, (_, v) in enumerate(vis):
        if k + 1 < len(vis):
            v["dur"] = round(starts[k + 1] - starts[k], 3)
            assert v["dur"] >= 1.2, (sid, k, v["dur"])
        out.append(v)
    tl.append({"section": sid, "pad": 0.35, "visuals": out})
# end screen: 10 s for YouTube's end-screen elements
tl.append({"dur": 10, "chapter": False, "visuals": [M(layout="kinetic", text="Watch *next*", sub="the 5-email sequence for the Starter Stack",
                                                       palette="dark", style="up", sfx=False, captions=False)]})

cfg = json.load(open("edit.json"))
cfg.update({
    "title": "The 4 Cold Email Stacks That Still Work in 2027",
    "captions": {"enabled": True, "size": 60},
    "music": {"mood": "calm", "intensity": 0.35, "volume_db": -24,
              "sections": {"hook": {"mood": "tension", "intensity": 0.45}, "layers": {"mood": "mystery", "intensity": 0.4},
                           "rules": {"mood": "dark", "intensity": 0.35}, "starter": {"mood": "hopeful", "intensity": 0.4},
                           "interrupt": {"mood": "tension", "intensity": 0.4}, "signal": {"mood": "wonder", "intensity": 0.4},
                           "agency": {"mood": "action", "intensity": 0.4}, "autopilot": {"mood": "playful", "intensity": 0.35},
                           "missing": {"mood": "epic", "intensity": 0.4}, "recap": {"mood": "triumph", "intensity": 0.4}},
              # music drops out for the hook's first line and right before "It's not software"
              "drops": [{"section": "hook", "at": 0, "lead": 0, "dur": 3.6},
                        {"section": "missing", "at": "w:not", "lead": 0.5, "dur": 1.6}]},
    "sfx": True, "brand": {"accent": "#4F8CFF", "accent2": "#22D3A6", "channel": ""},
    "grade": {"grain": 3, "vignette": True}, "timeline": tl})
cfg["voice"]["provider"] = "recorded"
json.dump(cfg, open("edit.json", "w"), indent=1, ensure_ascii=False)
print(sum(len(v) for v in S.values()), "visuals")
