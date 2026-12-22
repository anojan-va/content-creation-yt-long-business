# Black placeholder clips (rec/clipNN.mp4) until the creator's recordings arrive: same names as capture_list.md.
# A small grey label in the corner says which clip goes there. Replace a file with the real recording and re-run compose.
cd "$(dirname "$0")/rec"
F=/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf
mk(){ [ -f "$1.mp4" ] && [ -z "$FORCE" ] && return; ffmpeg -v error -y -f lavfi -i color=c=black:s=1920x1080:r=30:d=240 \
  -vf "drawtext=fontfile=$F:text='$2':fontcolor=0x5a5a5a:fontsize=26:x=40:y=h-60" -c:v libx264 -pix_fmt yuv420p -preset veryfast "$1.mp4"; echo "$1"; }
mk clip01 "CLIP 01  form build"
mk clip02 "CLIP 02  Zapier free plan setup"
mk clip03 "CLIP 03  Zapier test with stopwatch"
mk clip04 "CLIP 04  Apps Script + trigger + warning screen"
mk clip05 "CLIP 05  Contacted / Nudged columns + 2nd trigger"
mk clip06 "CLIP 06  ntfy app on the phone"
mk clip07 "CLIP 07  final test on two phones"
mk clip08 "CLIP 08  hook: night test (DEMO)"
mk clip09 "CLIP 09  24h follow-up test"
