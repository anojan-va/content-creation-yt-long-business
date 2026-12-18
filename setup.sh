#!/usr/bin/env bash
# One-time (per container) install for every studio in this repo. Safe to re-run.
set -e
cd "$(dirname "$0")"
git submodule update --init vendor/video-shotcraft            # shotcraft cards (.claude/skills/video-shotcraft links here)
command -v espeak-ng >/dev/null && command -v ffmpeg >/dev/null && command -v tesseract >/dev/null \
  || (apt-get update -qq && apt-get install -y -qq espeak-ng ffmpeg tesseract-ocr >/dev/null)
PIP="numpy scipy faster-whisper av<16 soundfile pillow kokoro-onnx yt-dlp opencv-python-headless"   # pynput: only on the recording PC (cursor_log.py)
python3 -m pip install -q --break-system-packages $PIP 2>/dev/null || python3 -m pip install -q $PIP
(cd aitrends-2d-studio && npm install --no-audit --no-fund --silent)
(cd whatif-3d-studio && npm install --no-audit --no-fund --silent)
(cd tutorial-studio && npm install --no-audit --no-fund --silent)          # hyperframes, gsap, lottie-web
(cd tutorial-studio/shotlab && npm install --no-audit --no-fund --silent)  # Remotion for shotcraft shots in tutorial-studio
(cd motion && npm install --no-audit --no-fund --silent)                   # Remotion shots in channel style
# optional, for "GitHub repos" showcase clips: tutorial-studio/showcase/install_engines.sh
echo "setup done. In cloud sessions: export CHROME_PATH=/opt/pw-browsers/chromium"
