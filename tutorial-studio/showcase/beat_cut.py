#!/usr/bin/env python3
"""librosa showcase: cut a sizzle reel on the music's beats.

  python3 beat_cut.py out.mp4 clipA.mp4 clipB.mp4@6.5 ... [--music track.wav] [--beats 4] [--len 30]
  (clip@sec starts that clip's first shot sec seconds in)

With no --music it synthesises a 124 bpm electro loop (kick, clap, hats, saw bass) so the demo needs no licensed audio.
librosa finds the beats (beat_track) and the strongest onsets; every --beats beats the reel cuts to the next clip,
a white flash + punch-in lands exactly on the downbeat, and onsets between cuts add small zoom pulses.
"""
import argparse, json, subprocess, sys, tempfile, os
import numpy as np, soundfile as sf, librosa

SR = 44100

def synth(path, secs, bpm=124):
    n = int(secs * SR); t = np.arange(n) / SR; out = np.zeros(n)
    beat = 60 / bpm
    def env(start, dur, k):
        i0 = int(start * SR); i1 = min(n, i0 + int(dur * SR)); tt = np.arange(i1 - i0) / SR
        return i0, i1, tt, np.exp(-tt * k)
    rng = np.random.default_rng(7)
    notes = [41.2, 41.2, 49.0, 36.7]  # E1 E1 G1 D1
    for b in range(int(secs / beat) + 1):
        s = b * beat
        i0, i1, tt, e = env(s, 0.35, 9); f = 50 + 90 * np.exp(-tt * 30)
        out[i0:i1] += 0.9 * np.sin(2 * np.pi * np.cumsum(f) / SR) * e                  # kick
        if b % 2 == 1:
            i0, i1, tt, e = env(s, 0.2, 18); out[i0:i1] += 0.35 * rng.standard_normal(i1 - i0) * e  # clap
        for h in (0.5,):
            i0, i1, tt, e = env(s + h * beat, 0.05, 60); out[i0:i1] += 0.12 * rng.standard_normal(i1 - i0) * e
        f0 = notes[(b // 4) % 4] * 2
        i0, i1, tt, e = env(s, beat * 0.9, 3)
        saw = 2 * ((tt * f0) % 1) - 1; out[i0:i1] += 0.18 * saw * e * (1 - np.exp(-tt * 200))  # bass
    out = np.tanh(out * 1.2) * 0.8
    sf.write(path, np.stack([out, out], 1), SR)

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('clips', nargs='+')
    ap.add_argument('--music'); ap.add_argument('--beats', type=int, default=4); ap.add_argument('--len', type=float, default=30)
    a = ap.parse_args()
    tmp = tempfile.mkdtemp()
    music = a.music or os.path.join(tmp, 'beat.wav')
    if not a.music: synth(music, a.len + 2)
    y, sr = librosa.load(music, sr=22050, mono=True, duration=a.len + 2)
    tempo, beats = librosa.beat.beat_track(y=y, sr=sr, units='time')
    onsets = librosa.onset.onset_detect(y=y, sr=sr, units='time', backtrack=False)
    cuts = [0.0] + [float(b) for b in beats[a.beats::a.beats] if b < a.len]
    cuts.append(a.len)
    print(f'tempo {float(np.atleast_1d(tempo)[0]):.1f} bpm, {len(beats)} beats, {len(onsets)} onsets, {len(cuts)-1} shots')
    starts = {}
    for i, c in enumerate(a.clips):
        if '@' in c: c, off = c.rsplit('@', 1); a.clips[i] = c; starts[c] = float(off)
    durs = {c: float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', c])) for c in a.clips}
    used = {c: starts.get(c, 0.0) for c in a.clips}
    parts = []
    for k in range(len(cuts) - 1):
        c = a.clips[k % len(a.clips)]; d = cuts[k + 1] - cuts[k]
        ss = used[c] if used[c] + d <= durs[c] else max(0.0, durs[c] - d); used[c] = ss + d
        p = os.path.join(tmp, f'p{k:03d}.mp4')
        pulses = [o - cuts[k] for o in onsets if cuts[k] + 0.05 < o < cuts[k + 1] - 0.05]
        z = '1.06-0.06*min(t/0.25\\,1)' + ''.join(f'+0.025*exp(-((t-{q:.3f})*14)^2)*gte(t\\,{q:.3f}-0.2)' for q in pulses[:12])
        vf = (f"fps=30,scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,setsar=1,"
              f"scale=w='trunc(1920*({z})/2)*2':h='trunc(1080*({z})/2)*2':eval=frame,crop=1920:1080,"
              f"eq=brightness='0.5*exp(-t*14)':eval=frame,format=yuv420p")
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{ss:.3f}', '-t', f'{d:.3f}', '-i', c, '-vf', vf, '-an',
                        '-c:v', 'libx264', '-crf', '17', '-preset', 'fast', p], check=True)
        parts.append(p)
    lst = os.path.join(tmp, 'list.txt'); open(lst, 'w').write(''.join(f"file '{p}'\n" for p in parts))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-i', music, '-map', '0:v', '-map', '1:a',
                    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-af', f'afade=t=out:st={a.len-1.2}:d=1.2', '-t', f'{a.len}', a.out], check=True)
    json.dump({'cuts': cuts, 'beats': [float(b) for b in beats], 'onsets': [float(o) for o in onsets]}, open(a.out + '.beats.json', 'w'))
    print('wrote', a.out)

if __name__ == '__main__':
    main()
