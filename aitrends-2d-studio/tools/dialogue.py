"""tools/dialogue.py — dialogue scripts (who says what) for skits with talking characters.

Script format, one spoken line per row (blank lines and # comments ignored):
    GIRL (crying): Before I die, I have to confess...
    BOY [flat]: That's why I poisoned you.
    NARRATOR: Three days later.
A row without "NAME:" continues the previous speaker. The (emotion) / [emotion] tag is optional.

  python tools/dialogue.py --project projects/<slug>          # tag timeline/words.json with speakers
                                                              # (run after transcribe.py / parse_script.py)
Writes: words.json words gain "speaker" and "line"; timeline/lines.json = [{i, speaker, emotion, text, start, end}].
Shots then use speakerTalk('GIRL', info.globalT) so only the speaking character's mouth moves.
"""
import argparse, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from common import load_json, norm_word, save_json

ROW = re.compile(r"^\s*([A-Za-z][\w .'-]{0,30}?)\s*(?:[\(\[]([^\)\]]{1,40})[\)\]])?\s*:\s*(.+)$")
TIME = re.compile(r"^\s*\[?\d{1,2}:\d{2}")


def parse_dialogue(text):
    """Return [{speaker, emotion, text}] if the text looks like a dialogue script, else None."""
    lines, tagged, brk = [], 0, False
    for raw in text.splitlines():
        s = raw.strip()
        if s in ("---", "***") or s.upper().startswith("SCENE"):
            brk = True; continue                     # scene break: the next line starts after a longer pause
        if not s or s.startswith("#") or TIME.match(s):
            continue
        m = ROW.match(s)
        if m and len(m.group(1).split()) <= 3:
            lines.append({"speaker": m.group(1).strip().upper(), "emotion": (m.group(2) or "").strip().lower(), "text": m.group(3).strip(), **({"break": True} if brk else {})})
            tagged += 1; brk = False
        elif lines:
            lines.append({"speaker": lines[-1]["speaker"], "emotion": lines[-1]["emotion"], "text": s})
        else:
            lines.append({"speaker": "NARRATOR", "emotion": "", "text": s})
    if not lines or tagged < max(1, len(lines) // 2):
        return None
    return lines


def spoken_text(lines):
    return "\n".join(l["text"] for l in lines)


def tag_words(words, lines):
    """Give every word a speaker + line index by matching the dialogue tokens (in order) to the timeline words."""
    import difflib
    toks = []
    for i, l in enumerate(lines):
        for t in re.findall(r"\S+", l["text"]):
            toks.append((norm_word(t), i))
    sm = difflib.SequenceMatcher(a=[t for t, _ in toks], b=[norm_word(w["word"]) for w in words], autojunk=False)
    owner = [None] * len(words)
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            owner[blk.b + k] = toks[blk.a + k][1]
    last = 0
    for k in range(len(words)):            # unmatched words inherit the previous line
        if owner[k] is None:
            owner[k] = last
        last = owner[k]
    out = []
    for i, l in enumerate(lines):
        ws = [w for w, o in zip(words, owner) if o == i]
        if ws:
            out.append({"i": i, "speaker": l["speaker"], "emotion": l["emotion"], "text": l["text"],
                        "start": ws[0]["start"], "end": ws[-1]["end"]})
    for w, o in zip(words, owner):
        w["speaker"], w["line"] = lines[o]["speaker"], o
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True)
    ap.add_argument("--script", help="dialogue script (defaults to the project's input/script.*)")
    a = ap.parse_args()
    cfg = load_json(os.path.join(a.project, "config.json"))
    script = a.script or (os.path.join(a.project, cfg["script"]) if cfg.get("script") else None)
    if not script or not os.path.exists(script):
        sys.exit("no script: dialogue tagging needs a script with NAME: lines")
    lines = parse_dialogue(open(script, encoding="utf-8").read())
    if not lines:
        sys.exit("the script has no 'NAME: text' rows, so there is nothing to tag (narration-only video)")
    wpath = os.path.join(a.project, "timeline", "words.json")
    data = load_json(wpath)
    out = tag_words(data["words"], lines)
    save_json(wpath, data)
    save_json(os.path.join(a.project, "timeline", "lines.json"), out)
    speakers = sorted({l["speaker"] for l in lines})
    print(f"dialogue: {len(out)} lines, speakers: {', '.join(speakers)}")
    for l in out:
        print(f"  {l['start']:6.2f}-{l['end']:6.2f}  {l['speaker']:<10} {('(' + l['emotion'] + ') ') if l['emotion'] else ''}{l['text'][:70]}")


if __name__ == "__main__":
    main()
