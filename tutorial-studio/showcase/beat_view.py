#!/usr/bin/env python3
"""librosa showcase overlay: a scrolling waveform strip with librosa's beats and the reel's cuts, burned over beat_cut.py output.

  python3 beat_view.py reel.mp4 out.mp4      (reads reel.mp4.beats.json written by beat_cut.py)
"""
import json, subprocess, sys, tempfile, os
import numpy as np, librosa
from PIL import Image, ImageDraw, ImageFont

src, out = sys.argv[1], sys.argv[2]
meta = json.load(open(src + '.beats.json'))
beats, cuts = np.array(meta['beats']), np.array(meta['cuts'][1:-1])
tmp = tempfile.mkdtemp(); wav = os.path.join(tmp, 'a.wav')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-ac', '1', '-ar', '22050', wav], check=True)
y, sr = librosa.load(wav, sr=22050)
tempo = float(np.atleast_1d(librosa.beat.beat_track(y=y, sr=sr)[0])[0])
dur = len(y) / sr; fps = 30; W, H, BH = 1920, 1080, 250
hop = 220; env = np.array([np.abs(y[i:i + hop]).max() for i in range(0, len(y), hop)]); env /= env.max() + 1e-9
WIN = 6.0  # seconds visible in the strip; playhead at 1/3
font = ImageFont.truetype(os.path.join(os.path.dirname(__file__), '..', 'assets', 'fonts', 'Poppins-SemiBold.ttf'), 30) \
    if os.path.exists(os.path.join(os.path.dirname(__file__), '..', 'assets', 'fonts', 'Poppins-SemiBold.ttf')) else ImageFont.load_default()
mono = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', 28)
ACC = (255, 212, 0)
ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', f'{W}x{BH}', '-r', str(fps), '-i', '-',
                       '-i', src, '-filter_complex', f'[1:v][0:v]overlay=0:{H - BH}:format=auto,format=yuv420p[v]', '-map', '[v]', '-map', '1:a?',
                       '-c:v', 'libx264', '-crf', '17', '-preset', 'fast', '-c:a', 'copy', out], stdin=subprocess.PIPE)
for f in range(int(dur * fps)):
    t = f / fps; t0 = t - WIN / 3
    im = Image.new('RGBA', (W, BH), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for yy in range(BH):  # dark gradient up from the bottom
        d.line([(0, yy), (W, yy)], fill=(5, 5, 12, int(215 * (yy / BH) ** 0.6)))
    mid = 150
    for x in range(0, W, 6):
        tt = t0 + x / W * WIN
        if tt < 0 or tt >= dur: continue
        a = env[min(len(env) - 1, int(tt * sr / hop))] * 70
        col = (255, 255, 255, 230) if tt <= t else (255, 255, 255, 90)
        d.rectangle([x, mid - a, x + 3, mid + a], fill=col)
    for b in beats:
        if t0 <= b <= t0 + WIN:
            x = (b - t0) / WIN * W; hit = max(0.0, 1 - abs(t - b) / 0.15) if b <= t + 0.15 else 0
            d.line([(x, mid - 85), (x, mid + 85)], fill=(34, 211, 238, 140 + int(115 * hit)), width=3 + int(5 * hit))
    for c in cuts:
        if t0 <= c <= t0 + WIN:
            x = (c - t0) / WIN * W
            d.line([(x, mid - 100), (x, mid + 95)], fill=ACC + (255,), width=6)
            d.text((x + 10, mid - 104), 'CUT', font=mono, fill=ACC + (255,))
    px = W / 3; d.line([(px, mid - 110), (px, mid + 100)], fill=(255, 60, 90, 255), width=4)
    d.text((40, 18), f'librosa.beat.beat_track  ->  {tempo:.0f} BPM', font=mono, fill=(230, 237, 243, 255))
    nb = int((beats <= t).sum()); d.text((W - 300, 18), f'beat {nb:>3}', font=mono, fill=(34, 211, 238, 255))
    ff.stdin.write(im.tobytes())
ff.stdin.close(); ff.wait(); print('wrote', out)
