"""tools/sounds.py — the SOUND LIBRARY: find, preview and add sound effects / music stings.

  python tools/sounds.py --list [--tag hospital]          every sound (built-in + yours) with id, tags, length
  python tools/sounds.py --find "kiss"                    search ids, tags and descriptions
  python tools/sounds.py --add path/to/laugh.mp3 --id laugh_crowd --tags laugh,funny,crowd --desc "studio audience laughing"
                         [--trim]  (cut leading/trailing silence)  [--start 1.2 --dur 3]  (take a part of the file)
  python tools/sounds.py --previews                       (re)render MP3 previews of the built-in sounds

Library layout (aitrends-2d-studio/library/sounds/):
  index.json        built-in sounds (synthesised by audio/sfx.py; previews in preview/)       — plugin-owned
  pack_index.json   bundled real-recorded sounds (files in pack/)                               — plugin-owned
  my_index.json     YOUR sounds (files in my/)                                                  — never overwritten
Use any id in story/shots.json: shot "sfx": [{"at": 1.2, "name": "kiss", "gain": -6}] or ambience "amb": {"name": "hospital"}.
Add sounds only if the user owns them or they are licensed for reuse (record it in "source").
"""
import argparse, json, os, re, shutil, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIB = os.path.join(ROOT, "library", "sounds")
sys.path.insert(0, os.path.join(ROOT, "audio"))

# category + tags for the built-in synthesised sounds
TAGS = {
    "whoosh": ("movement", "air,whoosh,fast,swipe,wind"), "swish": ("movement", "swish,swing,whip,fast"), "zip_away": ("movement", "zip,exit,run away,fast,cartoon"),
    "impact": ("hit", "impact,boom,reveal,drop"), "hit": ("hit", "hit,thud,contact"), "punch": ("hit", "punch,slap,hit,fight"), "kick": ("hit", "kick,thump,drum"),
    "glass_break": ("hit", "glass,break,shatter,crash"), "boing": ("cartoon", "boing,spring,bounce,funny,surprise"), "slide_up": ("cartoon", "slide whistle,up,rise,funny"),
    "slide_down": ("cartoon", "slide whistle,down,fall,fail,funny"), "gulp": ("cartoon", "gulp,swallow,nervous,fear"), "pop": ("cartoon", "pop,appear,bubble"),
    "blip": ("cartoon", "blip,ui,beep"), "kiss": ("people", "kiss,smooch,love,romance,mwah"), "snore": ("people", "snore,sleep,zzz,tired"),
    "footstep": ("people", "footstep,walk,step"), "cheer": ("people", "cheer,crowd,celebrate,win"), "applause": ("people", "applause,clap,crowd,success"),
    "murmur": ("ambience", "crowd,murmur,cafe,restaurant,people talking"), "rimshot": ("comedy", "rimshot,ba dum tss,joke,punchline,drum"),
    "sad_trombone": ("comedy", "sad trombone,fail,wah wah,loser,funny"), "record_scratch": ("comedy", "record scratch,stop,wait what,freeze"),
    "crickets": ("comedy", "crickets,awkward,silence,night"), "dun_dun": ("comedy", "dun dun dun,dramatic,shock,reveal,twist"),
    "angelic": ("comedy", "angel,choir,heaven,realisation,aaah"), "sneak": ("comedy", "sneak,tiptoe,sneaky,plan"), "idea": ("comedy", "idea,lightbulb,ding,eureka"),
    "thinking": ("comedy", "thinking,pondering,hmm,wait,clock"), "stinger": ("music", "stinger,dramatic,title,reveal"), "riser": ("music", "riser,build up,tension"),
    "music_funny": ("music", "music,funny,comedy,happy,silly"), "music_sad": ("music", "music,sad,emotional,cry"), "music_tension": ("music", "music,tension,suspense,danger"),
    "music_romantic": ("music", "music,romantic,love,tender,date"), "music_victory": ("music", "music,victory,win,triumph,success"), "music_mystery": ("music", "music,mystery,creepy,spooky"),
    "ding": ("ui", "ding,bell,correct"), "shimmer": ("ui", "shimmer,magic,sparkle"), "counter": ("ui", "counter,numbers,ticking"), "notification": ("phone", "notification,message,ping,text"),
    "phonebuzz": ("phone", "phone,vibrate,buzz"), "phonering": ("phone", "phone,ring,call"), "doorbell": ("home", "doorbell,ding dong,visitor"), "knock": ("home", "knock,door,visitor"),
    "tick": ("time", "tick,clock"), "clock": ("time", "clock,ticking,waiting,time"), "heartbeat": ("body", "heartbeat,fear,tension,love"),
    "hospital": ("ambience", "hospital,heart monitor,beep,ward,doctor"), "flatline": ("hospital", "flatline,death,heart monitor,dead"),
    "car_horn": ("vehicle", "car,horn,honk,traffic"), "car_drive": ("vehicle", "car,engine,drive,start,leave"), "car_brake": ("vehicle", "car,brake,screech,tyre,crash"),
    "carpass": ("vehicle", "car,pass,traffic,street"), "rain": ("ambience", "rain,storm,weather"), "thunder": ("ambience", "thunder,storm,lightning"),
    "wind": ("ambience", "wind,air,outside"), "roomtone": ("ambience", "room,quiet,indoor"), "city": ("ambience", "city,street,traffic,outside"), "hum": ("ambience", "hum,machine,lab"),
    "powerup": ("fx", "power up,charge,machine"), "glitch": ("fx", "glitch,error,digital"), "flash": ("fx", "camera,flash,photo,shutter"), "buzz": ("fx", "fly,insect,buzz"),
    "slowmo": ("fx", "slow motion,time"), "freeze": ("fx", "freeze,time stop"), "whistle": ("people", "whistle,referee,sport"), "fire_crackle": ("ambience", "fire,burning,flames,crackle,house fire"), "siren": ("vehicle", "siren,fire truck,ambulance,police,emergency"), "dental_drill": ("hospital", "dentist,drill,teeth,whine"), "splash": ("water", "splash,water,pool,jump,swim"), "detector_beep": ("fx", "alarm,beep,metal detector,security,airport"), "poof": ("fx", "poof,magic,genie,appear,disappear,smoke"), "whistle_tune": ("people", "whistling,happy,carefree,tune,walk"), "crack": ("hit", "crack,glass,crystal,break"), "cash": ("money", "cash,money,ka-ching,pay,price"),
}


def load_index():
    out = []
    for f, mine in [("index.json", False), ("pack_index.json", False), ("my_index.json", True)]:
        p = os.path.join(LIB, f)
        if os.path.exists(p):
            for s in json.load(open(p, encoding="utf-8")): out.append({**s, "mine": mine})
    return out


def build_index():
    import sfx as SFX
    idx = []
    for name, v in SFX.LIB.items():
        cat, tags = TAGS.get(name) or ("other", name)
        idx.append({"id": name, "synth": name, "category": cat, "tags": tags.split(","), "desc": v["desc"], "dur": v["dur"], "preview": f"preview/{name}.mp3", "source": "synthesised (audio/sfx.py), free to use"})
    os.makedirs(LIB, exist_ok=True)
    json.dump(idx, open(os.path.join(LIB, "index.json"), "w", encoding="utf-8"), indent=1)
    return idx


def previews():
    import sfx as SFX
    from dsp import write_wav
    os.makedirs(os.path.join(LIB, "preview"), exist_ok=True)
    for name in SFX.LIB:
        wav = os.path.join(LIB, "preview", f"{name}.wav"); write_wav(wav, SFX.make(name))
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav, "-ac", "1", "-b:a", "64k", wav[:-4] + ".mp3"], check=True); os.remove(wav)
    print(f"previews: {len(SFX.LIB)} -> {os.path.join(LIB, 'preview')}")


def add(a):
    if not re.fullmatch(r"[a-z0-9_]+", a.id or ""):
        sys.exit("--id must be lowercase letters, digits and _ (e.g. laugh_crowd)")
    if any(s["id"] == a.id for s in load_index()):
        sys.exit(f"id '{a.id}' already exists; pick another")
    folder = "pack" if a.pack else "my"
    os.makedirs(os.path.join(LIB, folder), exist_ok=True)
    dst = os.path.join(LIB, folder, f"{a.id}.wav")
    af = ["loudnorm=I=-16:TP=-1.5", "alimiter=limit=0.89"]
    if a.trim: af.insert(0, "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse")
    cmd = ["ffmpeg", "-v", "error", "-y", *(["-ss", str(a.start)] if a.start else []), "-i", a.add, *(["-t", str(a.dur)] if a.dur else []),
           "-vn", "-ac", "2", "-ar", "48000", "-af", ",".join(af), dst]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode: sys.exit(f"could not convert {a.add}: {r.stderr[-400:]}")
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", dst], capture_output=True, text=True).stdout.strip() or 0)
    p = os.path.join(LIB, f"{folder}_index.json"); mine = json.load(open(p, encoding="utf-8")) if os.path.exists(p) else []
    mine.append({"id": a.id, "file": f"{folder}/{a.id}.wav", "category": a.category or "mine", "tags": [t.strip() for t in (a.tags or a.id).split(",") if t.strip()],
                 "desc": a.desc or a.id, "dur": round(dur, 2), "source": a.source or "added by the user"})
    json.dump(mine, open(p, "w", encoding="utf-8"), indent=1)
    print(f"added '{a.id}' ({dur:.1f}s) -> {dst}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--list", action="store_true"); ap.add_argument("--tag"); ap.add_argument("--find")
    ap.add_argument("--add"); ap.add_argument("--id"); ap.add_argument("--tags"); ap.add_argument("--desc"); ap.add_argument("--category"); ap.add_argument("--source")
    ap.add_argument("--trim", action="store_true"); ap.add_argument("--pack", action="store_true", help="plugin maintainers: add to the bundled pack instead of my/"); ap.add_argument("--start", type=float); ap.add_argument("--dur", type=float)
    ap.add_argument("--previews", action="store_true"); ap.add_argument("--build-index", action="store_true")
    a = ap.parse_args()
    if a.build_index: print(f"index: {len(build_index())} built-in sounds")
    if a.previews: previews()
    if a.add: add(a)
    if a.list or a.find or a.tag or not (a.add or a.previews or a.build_index):
        q = (a.find or "").lower()
        rows = [s for s in load_index() if (not a.tag or a.tag in s["tags"] or a.tag == s.get("category")) and (not q or q in s["id"] or q in s["desc"].lower() or any(q in t for t in s["tags"]))]
        for s in sorted(rows, key=lambda s: (s.get("category", ""), s["id"])):
            print(f"{'*' if s['mine'] else ' '} {s['id']:16s} {s.get('category', ''):9s} {s.get('dur', 0):>4.1f}s  {s['desc'][:60]}   [{', '.join(s['tags'][:5])}]")
        print(f"{len(rows)} sound(s)  (* = yours, in library/sounds/my/)")


if __name__ == "__main__":
    main()
