"""tools/verify_kit.py — confirm every studio file was written exactly (run right after installing).

  python tools/verify_kit.py
Prints MISMATCH/MISSING for any file that differs from the tested version; copy those files again from the plugin kit folder.
(Line endings and leading/trailing blank lines are ignored. Files you customise later, e.g. engine/styles.js, will of course differ.)
"""
import hashlib, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXPECTED = {
    "audio/dsp.py": "589d305d94d8acc3",
    "audio/mix.py": "5aca479160bd0027",
    "audio/music.py": "2fb3ce1df2fe5c7d",
    "audio/sfx.py": "03f9cbd819a8b6ed",
    "compose/hyperframes/build.mjs": "6bd025db071fb96e",
    "compose/reel-spec.mjs": "aa4991c66e3b9dad",
    "compose/remotion/package.json": "500a25be8c3b7aa7",
    "compose/remotion/remotion.config.js": "755a5da59aa1a645",
    "compose/remotion/src/Root.jsx": "70df33c69c64e5ae",
    "compose/remotion/src/WhatIfReel.jsx": "dee1ba23a012792f",
    "compose/remotion/src/index.jsx": "9b14e8cbf4c1dcf1",
    "engine/core.js": "508fd50043212410",
    "engine/fx2d.js": "d09f93f6d44366fa",
    "engine/mograph.js": "0e791fe13cf34592",
    "engine/player.js": "1907b8974611c78d",
    "engine/rig2d.js": "ec2a665e0aa8ffed",
    "engine/styles.js": "96ea131a435744e0",
    "engine/three-kit.js": "02e249e302b95420",
    "engine/ui2d.js": "28c01bfa2f1a6d3f",
    "engine/world3d.js": "bb0ecab2e922dfbb",
    "examples/what-if-moon/config.json": "83cf4664d838d48d",
    "examples/what-if-moon/input/script.txt": "e15e33f84edcc8d2",
    "examples/what-if-moon/input/voices_espeak.json": "1046320fe6b79fc5",
    "examples/what-if-moon/scenes/sets/beach.js": "06099477991b90c9",
    "examples/what-if-moon/scenes/shots/01_space.js": "7ffdf8ceb909b218",
    "examples/what-if-moon/scenes/shots/02_earth.js": "e2cb4038defb7b1a",
    "examples/what-if-moon/story/shots.json": "fe4d55640517ec90",
    "examples/what-if-moon/timeline/lines.json": "903214ea58fac8ab",
    "examples/what-if-moon/timeline/sentences.json": "4ee741e233c0af24",
    "examples/what-if-moon/timeline/transcript.txt": "1d107a95d8d35d05",
    "examples/what-if-moon/timeline/words.json": "94b593a9c6a680d9",
    "package.json": "749b15bbaeb1f672",
    "player.html": "5ffdd7da4a48cd4b",
    "render.mjs": "ba9779c796616616",
    "tools/beats.py": "eb42a8aef4d87584",
    "tools/common.py": "e237321f2f12416e",
    "tools/compose.mjs": "ab8c152a5fb24c12",
    "tools/dialogue.py": "3c19fbca51540c06",
    "tools/doctor.py": "7998c939531ad95d",
    "tools/new_project.py": "f40e570c6e8be179",
    "tools/parse_script.py": "5163cf3162b2579b",
    "tools/sounds.py": "4dca8a6fbfa515f2",
    "tools/transcribe.py": "ef4b64e780ddf246",
    "tools/tts.py": "a3e82315ec1cd5f4",
}
bad = 0
for rel, want in EXPECTED.items():
    p = os.path.join(ROOT, *rel.split("/"))
    if not os.path.exists(p):
        print(f"MISSING   {rel}"); bad += 1; continue
    got = hashlib.sha256(open(p, "rb").read().replace(b"\r\n", b"\n").strip()).hexdigest()[:16]
    if got != want:
        print(f"MISMATCH  {rel}"); bad += 1
print(f"{len(EXPECTED) - bad}/{len(EXPECTED)} files verified." + ("" if not bad else "  Copy the files listed above again from the plugin's kit folder, then run this again."))
sys.exit(1 if bad else 0)
