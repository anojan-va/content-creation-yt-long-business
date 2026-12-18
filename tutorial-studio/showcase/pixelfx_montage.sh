#!/usr/bin/env bash
# 16:9 montage of pixelfx moves: nearest-neighbour upscale over a blurred, darkened copy; white flashes between moves.
# usage: ./pixelfx_montage.sh out.mp4 [move ...]   (default: meteor-call sword-combo lightning-call fireball-throw)
set -e
OUT=${1:-pixelfx_montage.mp4}; shift || true
MOVES=${*:-meteor-call sword-combo lightning-call fireball-throw}
DIR=${PIXELFX:-$(dirname "$0")/ext/pixelfx}/records/act
in=""; fc=""; i=0; off=0; prev=""
for m in $MOVES; do
  f="$DIR/moves-$m.mp4"; in="$in -i $f"
  fc="$fc[$i:v]fps=30,split[a$i][b$i];[a$i]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,boxblur=30:2,eq=brightness=-0.12:saturation=1.2[bg$i];[b$i]scale=1840:1020:force_original_aspect_ratio=decrease:flags=neighbor[fg$i];[bg$i][fg$i]overlay=(W-w)/2:(H-h)/2,setsar=1,format=yuv420p[v$i];"
  d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")
  if [ $i -eq 0 ]; then prev="v0"; else
    off=$(python3 -c "print(round($off-0.3,3))"); fc="$fc[$prev][v$i]xfade=transition=fadewhite:duration=0.3:offset=$off[x$i];"; prev="x$i"; fi
  off=$(python3 -c "print(round($off+$d,3))"); i=$((i+1))
done
ffmpeg -v error -y $in -filter_complex "${fc%;}" -map "[$prev]" -c:v libx264 -crf 17 -preset medium "$OUT"
echo "wrote $OUT"
