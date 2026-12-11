#!/usr/bin/env python3
"""Word-level timestamps for the narration (faster-whisper).

  python tools/transcribe.py --project P [--model small.en] [--lang en] [--device cpu]

Uses edit.json source.audio if set (shifted by source.audio_offset), else the recording's own audio.
Writes timeline/words.json ([{word, start, end, prob}] in SOURCE VIDEO seconds) and timeline/transcript.txt
(one line per sentence with its time, for writing the edit plan).
"""
import argparse, os
import _path  # noqa
from sc.common import load_json, save_json, project_paths, project_file, die, load_audio


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True)
    ap.add_argument("--model", default="small.en")
    ap.add_argument("--lang", default="en")
    ap.add_argument("--device", default="cpu")
    a = ap.parse_args()
    P = project_paths(a.project)
    edit = load_json(P["edit"])
    src = edit["source"]
    path = project_file(a.project, src.get("audio")) or project_file(a.project, src["video"])
    off = float(src.get("audio_offset", 0.0))
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        die("faster-whisper is not installed: pip install faster-whisper")
    model_name = a.model if a.lang == "en" or not a.model.endswith(".en") else a.model[:-3]
    print(f"transcribing {os.path.basename(path)} with {model_name} ...")
    model = WhisperModel(model_name, device=a.device, compute_type="int8")
    pcm = load_audio(path, sr=16000)  # decode with ffmpeg (avoids PyAV version problems)
    if not len(pcm):
        die(f"no audio found in {path}")
    segs, info = model.transcribe(pcm, language=a.lang, word_timestamps=True, vad_filter=True,
                                  vad_parameters={"min_silence_duration_ms": 300},
                                  initial_prompt="Um, uh, so, like... SPF, DKIM, DMARC, Claude Code, API, CSV.")
    words, lines = [], []
    for s in segs:
        for w in s.words or []:
            words.append({"word": w.word.strip(), "start": round(w.start - off, 3), "end": round(w.end - off, 3),
                          "prob": round(w.probability, 3)})
        lines.append(f"[{s.start - off:8.2f} - {s.end - off:8.2f}] {s.text.strip()}")
        print(f"\r  {s.end/60:5.1f} min", end="", flush=True)
    print()
    save_json(P["words"], words)
    with open(os.path.join(P["root"], "timeline", "transcript.txt"), "w") as f:
        f.write("\n".join(lines) + "\n")
    print(f"{len(words)} words -> {P['words']}")


if __name__ == "__main__":
    main()
