#!/usr/bin/env bash
# Clones and installs the third-party motion-graphics engines used for showcase clips
# (the "7 GitHub repos that make Claude insane at motion graphics" lineup). Safe to re-run.
# Clones go to $EXT (default tutorial-studio/showcase/ext, git-ignored). They are NOT vendored:
# Lemo-Opuscar's docs/style prompts are CC BY-NC 4.0 (its code is MIT; films you render are yours).
set -e
cd "$(dirname "$0")"
EXT=${EXT:-$PWD/ext}; mkdir -p "$EXT"
clone() { [ -d "$EXT/$2/.git" ] || git clone --depth 1 "https://github.com/$1" "$EXT/$2"; (cd "$EXT/$2" && git fetch -q --depth 1 origin "$3" && git checkout -q "$3") || echo "warn: could not pin $2 to $3, using default branch"; }
clone lemomo-ai/lemo-opuscar     lemo-opuscar       439b98af08b04400f8fd8a8dd19cd773c0c96532
clone patch-gg/pixelfx           pixelfx            5294518ce7c72e48b6100a744596e0acf57f2826
clone pmndrs/react-three-rapier  react-three-rapier ae5c3fede5ca489fd7eaa8271e9d9c5eabc88e98
clone ahujasid/mcp-for-blender   mcp-for-blender    7bb410676253997ff174edc08a460f7e49baeeea
(cd "$EXT/lemo-opuscar" && npm install --no-audit --no-fund --silent && python3 -m venv .venv && .venv/bin/pip install -q -r requirements.txt)
(cd "$EXT/pixelfx" && npm install --no-audit --no-fund --silent)
(cd physics && npm install --no-audit --no-fund --silent)
# Manim in its own venv (system pip fails building srt); no LaTeX here, so use Text, not MathTex
[ -x "$EXT/manim-venv/bin/manim" ] || (python3 -m venv "$EXT/manim-venv" && "$EXT/manim-venv/bin/pip" install -q manim)
python3 -m pip install -q --break-system-packages librosa 2>/dev/null || python3 -m pip install -q librosa
echo "engines ready in $EXT. Lemo-Opuscar/pixelfx renders need PLAYWRIGHT_CHROME=/opt/pw-browsers/chromium"
