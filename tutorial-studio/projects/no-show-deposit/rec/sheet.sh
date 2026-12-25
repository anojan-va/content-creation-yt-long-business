# bash rec/sheet.sh outdir t1,t2,... -> outdir/sheet.png (a contact sheet)
mkdir -p "$1"; find "$1" -maxdepth 1 -name 's_*.jpg' -delete; timeout 110 node rec/render.cjs --stills "$1" "$2"; ffmpeg -v error -y -i "$1/s_%03d.jpg" -vf "scale=640:-1,tile=5x${3:-5}" -frames:v 1 "$1/sheet.png"
