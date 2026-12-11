#!/usr/bin/env python3
"""Create a screencast project.

  python tools/new_project.py --name dns-setup --video ~/Movies/raw.mov [--audio vo.wav] [--root projects] [--copy]

Makes <root>/<name>/ with input/ (the recording is linked, or copied with --copy), timeline/, build/, out/
and edit.json from the template.
"""
import argparse, json, os, shutil
import _path  # noqa
from sc.common import KIT, probe, save_json, die


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--name", required=True)
    ap.add_argument("--video", required=True)
    ap.add_argument("--audio")
    ap.add_argument("--title")
    ap.add_argument("--root", default="projects")
    ap.add_argument("--copy", action="store_true")
    ap.add_argument("--theme", default="midnight")
    a = ap.parse_args()
    root = os.path.abspath(os.path.join(a.root, a.name))
    if os.path.exists(os.path.join(root, "edit.json")):
        die(f"{root} already has an edit.json")
    for d in ("input", "timeline", "build", "out", "assets"):
        os.makedirs(os.path.join(root, d), exist_ok=True)

    def bring(src):
        src = os.path.abspath(os.path.expanduser(src))
        if not os.path.exists(src):
            die(f"not found: {src}")
        dst = os.path.join(root, "input", os.path.basename(src))
        if not os.path.exists(dst):
            if a.copy:
                shutil.copy2(src, dst)
            else:
                os.symlink(src, dst)
        return os.path.join("input", os.path.basename(src))

    video = bring(a.video)
    audio = bring(a.audio) if a.audio else None
    info = probe(os.path.join(root, video))
    with open(os.path.join(KIT, "templates", "edit.template.json")) as f:
        edit = json.load(f)
    edit["title"] = a.title or a.name.replace("-", " ").title()
    edit["source"]["video"] = video
    edit["source"]["audio"] = audio
    edit["style"]["theme"] = a.theme
    save_json(os.path.join(root, "edit.json"), edit)
    print(f"project: {root}")
    print(f"source:  {info.get('width')}x{info.get('height')} @ {info.get('fps', 0):.2f} fps, {info['duration']/60:.1f} min, audio={'separate' if audio else info['has_audio']}")


if __name__ == "__main__":
    main()
