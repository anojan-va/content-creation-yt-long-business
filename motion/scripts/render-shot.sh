#!/usr/bin/env bash
# Render one channel shot to MP4 (or a still) for use as an insert in /finish-screencast.
#   scripts/render-shot.sh <CompositionId> <out.mp4> [props.json]
#   scripts/render-shot.sh <CompositionId> <out.png> [props.json] --still <frame>
# Uses REMOTION_BROWSER_EXECUTABLE if set; otherwise a Playwright headless shell if one is installed,
# otherwise Remotion downloads its own.
set -euo pipefail
cd "$(dirname "$0")/.."
comp="$1"; out="$2"; props="${3:-}"; shift $(( $# < 3 ? $# : 3 )) || true
args=()
[[ -n "$props" && "$props" != --* ]] && args+=("--props=$props")
browser="${REMOTION_BROWSER_EXECUTABLE:-}"
if [[ -z "$browser" ]]; then
  for c in /opt/pw-browsers/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell \
           "$HOME"/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell; do
    [[ -x "$c" ]] && browser="$c" && break
  done
fi
[[ -n "$browser" ]] && args+=("--browser-executable=$browser")
if [[ "${1:-}" == "--still" ]]; then
  npx remotion still src/index.ts "$comp" "$out" --frame="${2:-60}" "${args[@]}"
else
  npx remotion render src/index.ts "$comp" "$out" --codec=h264 --crf=18 "${args[@]}"
fi
