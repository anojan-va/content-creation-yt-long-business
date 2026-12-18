# Visual fixes for part1_v2.mp4 (aim: @RandomAI_ss-level motion)

Review of part1_v2.mp4 (3:11, 1080p30). Visuals only; the voice will be redone later.
Paste the "Instructions for Antigravity" block into Antigravity as-is.

## What the review found
- **About 28% of the runtime is frozen.** freezedetect found 53 s with no change for 1 s or more, in 16 stretches:
  3.2s, 12.5s, 30.2s, 34.6s, 53.6s, 70.7s, 77.9s, 93.0s, 111.9s, 120.2s, 129.9s, 151.1s, 161.4s, 168.0s, 183.4s.
  The longest are 4–5 s each, at 77.9s, 129.9s, 161.4s, 168.0s and 183.4s. RandomAI never holds a frame that long.
- **The same AI stills keep coming back:**
  - server room: 0:06, 2:34
  - factory line: 0:16, 2:02
  - hourglass: 0:22
  - glass shields: 1:24, 2:22
  - dark desk: 0:46, 1:38
  - green neon desk: 1:04, 2:54
  - The 4.7B stat card is repeated almost unchanged at 2:28.
- **The same browser screenshots keep coming back:**
  - the YouTube search grid: 0:12, 1:16–1:36, 2:40
  - the policy page: 0:52, 1:10, 1:50, 2:46
  - the YPP page: 0:40, 3:00
  - Each is a still image with a yellow box, and nothing moves inside the page.
- **Text collides or gets cut off:**
  - 0:48: the "DEMONETIZED" stamp sits on top of the caption.
  - 2:22–2:26: "CEO NEAL MOHAN'S LETTER" is clipped at the top of the frame.
  - 1:30–1:34: "REAL DATA VS YOUTUBE PANIC" is set over a busy screenshot and is hard to read.
  - 0:22: "SECOND BOMB" is clipped at the top.
- **Empty layouts:**
  - 1:56: the timeline card is half empty for several seconds. Its rows come in late, and the right half of the frame is blank.
  - 0:28: the bar chart fills only about 40% of the frame.
- **Weak icons:** small flat ✓ and ✗ circles parked in a corner (0:18, 1:04, 1:24, 2:34). They read as stickers, not as motion graphics.
- **Caption style:** big Impact-style text, all centered, with 2 lines held for 4–6 s. There is no word-by-word reveal, and the same yellow/white treatment is used everywhere.
- **No real footage:** every visual is either a generated still or a page screenshot. RandomAI cuts to footage of the thing actually happening.

## Instructions for Antigravity (paste this)

```
Improve the visuals of part1_v2 (the "AI channels demonetized" video). Keep the script, voice timing and
section order. Use the repo's tools (AGENTS.md): tutorial-studio/tools/motion.py layouts (kinetic, stat,
list, compare, media, wall, doc, term, repo, cta), callouts (pill/tag/big/anim), FX (punch/shake/flash),
compose.py xfade transitions, shotcraft cards via tools/shot_render.mjs (concurrency 1).

HARD RULES
1. No frame may stay still for more than 1.5 s. Every shot needs continuous motion: a camera push or pan,
   a parallax layer, a counter, a cursor, or text building in. Check with
   ffmpeg -vf "freezedetect=n=0.003:d=1.5". The result must be zero freezes.
2. Change the shot every 2–4 s on average. A visual may stay up to 6 s only if something inside it keeps animating.
3. Never use the same background image twice in the video. Replace the repeats: the server room (2:34),
   the factory (2:02), the shields (2:22), the dark desk (1:38), the green desk (2:54) and the 4.7B card (2:28).
   For a callback, use a new angle or a stylised variant (duotone, zoomed detail), not the same frame.
4. Keep all text inside the 90% title-safe area (top margin 60 px or more). Text must never sit on another label or stamp.
   Fix 0:22, 0:48, 1:30 and 2:22.
5. Before rendering, contact-sheet every scene (1 frame every 2 s). Reject any frame with an empty half, clipped
   text or overlapping labels.

SCREENSHOTS → ANIMATED BROWSER SHOTS (0:12, 0:34, 0:40, 0:52, 1:10, 1:16-1:36, 1:50, 2:08, 2:40, 2:46, 3:00)
- Put each screenshot in a browser frame with a slight 3D tilt (rotateX 8°, rotateY -10°) and a soft shadow,
  on a clean background (off-white paper or a dark gradient), not full-bleed.
- Animate it: scroll the page, then do a smooth zoom (1.0 → 1.8, ease power3.inOut) INTO the quoted sentence.
  The yellow highlighter wipes left-to-right over the words, timed to the voice. Dim everything else to 40%.
- Add a moving cursor that clicks the link or tab, with a click ripple and a pop SFX.
- Use each page once. On later mentions, show only the zoomed quote as a kinetic quote card ("doc" layout).

AI STILLS → MOVING PLATES
- Turn every remaining still into a 2.5D parallax shot: split it into foreground, mid and background layers
  (depth-map or manual masks), then add a slow dolly, light sweeps, particles or embers, and a subtle camera shake on hits.
- Better: replace half of them with real B-roll that shows the subject (channel pages going "This channel was
  removed", view counters, the YPP dashboard, slop Shorts playing in a phone mockup that scrolls).

KINETIC TEXT INSTEAD OF HELD CAPTIONS
- Big statements build word by word, in time with the voice ("AI IS / NOT / BANNED. / SAMENESS / IS."),
  with a scale-punch on the key word and a highlight box that wipes in behind it, not a static yellow fill.
- No more than 5 words on screen at once. Change the treatment each time (outlined, stacked, typewriter,
  masked reveal, split-flap numbers). Use the motion.py "kinetic" layout plus the punch FX.
- Burned-in subtitles stay small and low (one line, word highlight). Headline text and subtitles must not
  both be centered at the same time.

DATA GRAPHICS
- 0:00 / 2:28 stat card: keep the 2.4B→4.7B counter, but add a ticker-tape of channel names crossing out
  and the 3 KPI chips popping in one by one with a pop SFX. The 2:28 callback must be a new design
  (e.g. a single giant "4.7B" with a shatter or glitch).
- 0:28 bar chart: make the bars fill the frame (60%+ of the width), grow from 4,000 to 8,000 with a counter,
  then a "2X" stamp slam with shake.
- 1:56 timeline: build it left-to-right with a line that draws itself. Each event pops in on its spoken date,
  and the camera pans along the line. Never leave the right half empty; put the donut chart on the left
  third and the timeline across the other two thirds.

ICONS & CALLOUTS
- Replace the corner ✓/✗ circles with large animated icons: a Lottie check that draws itself, an ✗ that
  slashes across the subject, and stamps that slam in with shake and impact SFX. Place them near the subject,
  not in a corner.
- Use glossy 3D icons (YouTube logo, dollar coin, shield, warning sign) floating or orbiting, like the
  RandomAI thumbnail style, for section headers.

TRANSITIONS & PACING
- Vary the transitions on purpose: whip-pan with motion blur for topic changes, a zoom-through-text for
  section headers, a glitch on "terminated"/"deleted" beats, and hard cuts on beats elsewhere. No default
  crossfade between every shot.
- Add a section marker or progress bar for the 4 safe styles (1:24): "1/4, 2/4..." chips that persist.
- Put a whoosh or riser before every section change, and an impact on every stamp or number slam
  (SFX library: aitrends-2d-studio/library/sounds/preview).

LOOK
- Pick one consistent grade and palette for the whole video (e.g. dark navy + YouTube red + one yellow accent).
  Right now it jumps between red, green, purple and white sections.
- Keep film grain light (3) and a vignette, with a subtle chromatic aberration only on glitch beats.

DELIVERY CHECK
- Run freezedetect (0 freezes over 1.5 s), make a contact sheet every 2 s, check for clipped or overlapping text,
  and confirm no background image is used twice. Then render.
```

## Priority if time is short
1. Kill the 4–5 s freezes. Animate the screenshots with zoom, highlighter wipe and cursor.
2. Remove the repeated stills and the repeated stat card.
3. Fix clipped and overlapping text (0:22, 0:48, 1:30, 2:22).
4. Replace held captions with word-synced kinetic text.
5. Fill the empty layouts (1:56, 0:28). Upgrade the icons.
