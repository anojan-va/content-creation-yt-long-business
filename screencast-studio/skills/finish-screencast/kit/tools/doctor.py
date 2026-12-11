#!/usr/bin/env python3
"""Check that everything the screencast finisher needs is installed."""
import importlib, shutil, sys
ok = True
print(f"python {sys.version.split()[0]}", "ok" if sys.version_info >= (3, 9) else "-> need 3.9+")
for b, need in (("ffmpeg", True), ("ffprobe", True), ("tesseract", False)):
    found = shutil.which(b)
    print(f"{b:12s} {'ok' if found else ('MISSING' if need else 'missing (optional: privacy_scan.py)')}")
    ok &= bool(found) or not need
for mod, pip, need in (("numpy", "numpy", True), ("cv2", "opencv-python-headless", True), ("PIL", "pillow", True),
                       ("faster_whisper", "faster-whisper", True)):
    try:
        importlib.import_module(mod)
        print(f"{mod:12s} ok")
    except ImportError:
        print(f"{mod:12s} MISSING  -> pip install {pip}")
        ok = False
print("all good" if ok else "install the missing pieces: pip install -r requirements.txt, and ffmpeg from your package manager")
sys.exit(0 if ok else 1)
