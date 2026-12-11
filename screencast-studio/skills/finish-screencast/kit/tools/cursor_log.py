#!/usr/bin/env python3
"""Log the mouse while you record (run on YOUR computer, next to OBS / QuickTime / Screen Studio).

  pip install pynput
  python cursor_log.py cursor.csv        # start this, then start recording; Ctrl+C when done

Writes "t,x,y,event" rows (t = seconds since start, x/y in screen points) plus a "# screen W H" line.
Copy cursor.csv into the project's input/ folder; tools/analyze.py --cursor input/cursor.csv syncs it
to the video automatically, then clicks drive the auto-zoom and get click rings.
macOS: allow your terminal under Privacy & Security > Accessibility (and Input Monitoring).
"""
import sys, time


def screen_size():
    try:
        import tkinter
        r = tkinter.Tk()
        r.withdraw()
        return r.winfo_screenwidth(), r.winfo_screenheight()
    except Exception:
        return 0, 0


def main():
    from pynput import mouse
    path = sys.argv[1] if len(sys.argv) > 1 else "cursor.csv"
    W, H = screen_size()
    f = open(path, "w")
    f.write(f"# screen {W} {H}\n# start {time.time():.3f}\n")
    t0 = time.monotonic()
    last = [0.0]

    def on_move(x, y):
        t = time.monotonic() - t0
        if t - last[0] >= 1 / 30:
            f.write(f"{t:.3f},{x:.0f},{y:.0f},move\n")
            last[0] = t

    def on_click(x, y, button, pressed):
        if pressed:
            f.write(f"{time.monotonic() - t0:.3f},{x:.0f},{y:.0f},click_{button.name}\n")
            f.flush()

    def on_scroll(x, y, dx, dy):
        f.write(f"{time.monotonic() - t0:.3f},{x:.0f},{y:.0f},scroll\n")

    print(f"logging the mouse to {path} (screen {W}x{H}). Start your recording now. Ctrl+C to stop.")
    with mouse.Listener(on_move=on_move, on_click=on_click, on_scroll=on_scroll) as li:
        try:
            li.join()
        except KeyboardInterrupt:
            pass
    f.close()
    print("saved", path)


if __name__ == "__main__":
    main()
