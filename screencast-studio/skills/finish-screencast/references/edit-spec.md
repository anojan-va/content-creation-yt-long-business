# edit.json reference

One file drives the whole video. **Times:** everything tied to the screen (`segments`, `zooms`, `blurs`, overlay `t`, insert `at`, short `start`/`end`) is in **source seconds**, so it stays attached to the recording when cuts change. A time can also be a word anchor from the transcript: `"@click save"` (first occurrence), `"@DKIM#2"` (second), `"@propagation+0.5"` (offset in seconds). Overlay `dur` is in **output** seconds.
**Positions:** `at: [x, y]` and `rect: [x, y, w, h]` are normalized source coordinates (0..1 of the recording's width/height). They follow the zoom camera automatically.

```jsonc
{
  "title": "Cold Email Infrastructure From Zero",
  "source": {"video": "input/raw.mov", "audio": null, "audio_offset": 0.0, "voice_fx": true},
  // audio: separate VO file (else the recording's own track). audio_offset: audio time = video time + offset.
  // voice_fx: high-pass, light denoise, gentle compression.
  "output": {"width": 1920, "height": 1080, "fps": 30, "crf": 18, "preset": "medium", "lufs": -14},
  "style": {
    "theme": "midnight",            // midnight | neon | clean | warm; override any colour: accent, accent2, warn, panel, text, muted
    "frame": {"enabled": true, "padding": 0.045, "radius": 14, "shadow": true, "background": ["#0A0F1E", "#16233F"]},
    "zoom_ease": 0.7,               // seconds per camera move
    "max_zoom": 2.2,
    "click_rings": true,            // ripple on every click from the cursor log
    "short_aspect": 1.0             // screen window shape in Shorts (1.0 square, 0.8 = 4:5)
  },
  "plan": {"max_gap": 0.7, "pad_before": 0.12, "pad_after": 0.3, "min_cut": 0.45, "speedup_max": 6.0,
           "retake_markers": ["cut that", "scratch that", "let me redo", "let me try that again", "redo that", "start over"],
           "auto_retakes": true, "remove_fillers": true, "auto_zoom": true},
  "glossary": {"spf one": "SPF1", "d kim": "DKIM"},            // caption/SRT spelling fixes (matched on words)
  "segments": [{"in": 0.47, "out": 5.53, "speed": 1.0}, {"in": 37.2, "out": 44.0, "speed": 3.8}],
  "zooms": [{"start": 37.2, "end": 43.8, "x": 0.30, "y": 0.52, "scale": 1.8}],   // add "auto": true only for planner zooms
  "blurs": [{"start": 0, "end": 9999, "rect": [0.85, 0.02, 0.14, 0.03], "mode": "blur"}],  // blur | pixelate | box (+ "color")
  "overlays": [ /* see below */ ],
  "inserts": [{"at": 0, "file": "assets/cold-open.mp4", "audio": true, "gain_db": 0}],     // own clips, placed before source time `at`
  "captions": {"burn": false},      // long-form: upload the .srt instead
  "music": {"file": "assets/bed.mp3", "gain_db": -22, "duck_db": -10},
  "sfx": {"enabled": true, "gain_db": -16, "zoom_whoosh": true},
  "shorts": [{"name": "spf-tip", "start": "@First open", "end": 50.2, "hook": "Your cold emails need this DNS record",
              "zoom": 1.4, "focus": [0.3, 0.4]}]
}
```

## Overlay types
Common keys: `type`, `t`, `dur` (default per type), `enabled`, `sfx` (`pop|whoosh|tick|low` or null).

| type | keys | use it for |
|---|---|---|
| `callout` | `at`, `text`, `side` (auto/left/right/top/bottom) | Naming the button/field being used. Pulsing dot + leader line + label. |
| `highlight` | `rect`, `label`, `dim` (0.6) | Spotlight: dims everything except one area (a setting, a table row, a result). |
| `box` | `rect`, `color` (accent/good/warn) | Outline without dimming. Use warn for "this is wrong". |
| `arrow` | `at`, `from` (optional `[x,y]`), `text`, `color` | Pointing at something small. |
| `text` | `text`, `sub`, `position` (center/top/bottom), `size` | The one line to copy or remember (a DNS value, a rule). |
| `chapter` | `number`, `title`, `full` (false = corner banner, true = full card) | Each step of the build. Exported to `out/*.chapters.txt`. |
| `lower_third` | `title`, `subtitle` | Tool name and what it costs, a source, a person's quote. |
| `counter` | `to`, `from`, `prefix`, `suffix`, `decimals`, `label`, `position` (center/top-right/top-left), `color` | Real numbers only (reply rate, cost, emails sent). |
| `warning` | `text`, `position` (top/bottom) | Real gotchas: "Don't use your main domain". |
| `keys` | `keys` (["Cmd", "K"]) | Keyboard shortcuts. |
| `checklist` | `title`, `items`, `items_at` (optional anchors per item), `position` (right/left) | Step recap; items tick in one by one. |
| `image` | `file`, `width` (0.4 of frame), `position` (center/left/right) | A real screenshot, logo or receipt. |

Overlays are hidden in Shorts when they are `chapter`/`lower_third` (set `"in_shorts": true` to keep them).

## Outputs
- `out/<title-slug>.mp4`: H.264 1080p, AAC 192k, loudness −14 LUFS
- `out/<slug>.srt`: captions in output time (with glossary fixes)
- `out/<slug>.chapters.txt`: paste into the YouTube description
- `out/short-<name>.mp4`: 1080×1920, hook title, word-highlight captions, progress bar
- `build/contact.png`, `build/stills/*.png`, `build/*.preview.mp4`: QC
