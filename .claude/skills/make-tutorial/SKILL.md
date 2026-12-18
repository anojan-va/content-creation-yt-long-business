---
name: make-tutorial
description: "Use when the user wants a long-form faceless YouTube tutorial or documentary-style explainer for the business channel (cold email, lead gen, outbound, AI automation, like Lead Gen Jay): 'make a tutorial video', 'make a how-to video about <tool>', 'research what's working', 'write the script', 'edit my screen recording', 'make the thumbnail', 'write the description/chapters'. Runs research -> title -> script -> showcase example -> screen recordings -> voice -> edit -> render -> thumbnail -> SEO pack."
---

# Tutorial Studio: business tutorial videos

**This channel's rules come first** (`docs/faceless-channel-plan.md`, `CLAUDE.md`): every video is built on a real asset
(a real build, real data, a real campaign) shown on a real screen, with the creator's own voice. No stock footage, no AI
images or AI faces (also not in thumbnails), no invented numbers. The pipeline below came from the sister money-making
channel; where it suggests AI images or Pollinations subjects, skip that. Which tool when:
- The creator recorded screen + voice themselves → `/finish-screencast` (cuts, zooms, blurs, captions, Shorts).
- A scripted tutorial or documentary assembled from captures, recordings and motion scenes → this skill.
- Animations in either → video-shotcraft cards (`motion/` for channel-styled shots, or `tutorial-studio/shotlab` below).

Everything lives in `tutorial-studio/` (tools) and `tutorial-studio/projects/<slug>/` (one video each).
Read `docs/faceless-channel-plan.md` (niche, formats, topics) and `tutorial-studio/references/format-playbook.md`
(the formula, anatomy, thumbnail styles and guardrails, written for the sister channel: keep the craft, swap the niche). Run commands from `tutorial-studio/`. Export
`CHROME_PATH=/opt/pw-browsers/chromium` before any Playwright or renderer command in cloud sessions.

## Pipeline
1. **Research** (`python tools/research.py`, or `--search "<query>"`). Pick a topic whose outlier score
   is ≥ 3x, then propose 3 titles from the playbook formulas and let the user choose.
2. **Project:** `python tools/new_project.py --name <slug> --title "<title>" [--voice am_michael]`.
3. **Script:** write `projects/<slug>/script.md` as `## id | Chapter title` sections following the anatomy
   (hook → proof → what you need → steps → result → monetise → CTA). Aim for about 140 words per minute of video.
   Each step section must be 10 s or longer, so YouTube chapters work. Show the user the script before voicing it.
   Write it with `tutorial-studio/references/storytelling-playbook.md`: last line first, but/therefore beats, one sentence
   per line, zoomed-in true micro-stories that end with "the reason I'm telling you this". Run its pre-voice checklist on every draft.
4. **Showcase example:** on this channel the showcase is the real asset the video teaches: the working script and the CSV it
   produced, the n8n/Claude Code automation running, the campaign dashboard (owner-supplied, blurred). Build or record it for real.
   For videos *about* content tools, the existing studios still apply:
   - 2D stickman or cartoon story video → the `aitrends-2d-studio` skills (`make-2d-video`, `new-reel`, `twist-skit`)
   - 3D "What if" reels → the `whatif-3d-studio` skills (`make-whatif-reel`)
   - "N GitHub repos that make Claude insane at <X>" listicles → `tutorial-studio/showcase/` (README there): each repo's own
     showcase clip, rendered here (Lemo-Opuscar tilt-shift film, Manim, pixelfx, librosa beat-cut, video-shotcraft, Rapier physics).
     Run `showcase/install_engines.sh` first; 3D engines are slow on software WebGL, so start those renders early in the background.
   Copy the MP4 into `projects/<slug>/assets/`.
5. **Screen recordings:**
   - Logged-in apps (Claude desktop, claude.ai, Antigravity, ChatGPT): the user records them with OBS on their own computer
     (1920x1080, 30 fps), one file per step, and puts them in `rec/`. Dropbox is connected if the files are big.
   - Public websites: `node tools/record_browser.mjs --steps rec/<name>.steps.json --out rec/<name>.mp4`
     (visible cursor, click ripples and highlights, plus `.events.json` for auto-zoom).
6. **Voice:** the creator's own voice is the default on this channel: `python tools/voice.py --project projects/<slug> --recorded file.wav`
   (Kokoro, the free default in edit.json, is for drafts and timing). `--recorded` takes the user's own recording (it is split into sections automatically), or `rec_<id>.wav` per section. Use `--only id` to redo one.
   Kokoro voices: am_michael, am_adam, af_heart, af_nova, af_sky, bm_george, bf_emma, bf_isabella.
7. **Edit:** fill `edit.json` → `timeline` (one entry per section; visual types are documented at the top of `tools/compose.py`):
   card (title/chapter/stat/cta), clip (zooms, highlights, callouts, auto_zoom), image (Ken Burns), grid (showcase cards with views).
   Sync callouts to speech with `"t": "w:<word>"`. A callout can also be an **animation**: `{"anim": "assets/anim/x.svg"}`
   (an animated SVG with CSS/SMIL, or a Lottie .json). It is rendered with transparency by `tools/anim_render.mjs` and cached.
   Ready-made: `assets/anim/free_skill_badge.svg`, `assets/anim/success_check.json`. Write new ones as code (SVG + CSS keyframes,
   or Lottie JSON generated in Python) and check them with `node tools/anim_render.mjs --in <file>` → `_preview.mp4`. Change the visual at least every 4–6 s during the hook and proof.
   **Default to motion scenes, not static cards** (static text cards read as AI slop). `{"type": "motion", "layout": ...}`
   builds a HyperFrames page (HTML + GSAP, frame-exact) per visual (`tools/motion.py`). Layouts: `kinetic` (headline words fly in,
   accent highlight wipes, emph words pulse when spoken), `stat` (rolling counter + ring), `list` (items + drawn icons on word cues),
   `compare` (two panels, VS), `media` (image/video push/pan, lower-third, `stamp` slam with shake, `scan` laser), `wall` (one tile clones
   into a grid, `odd` tile pops out), `fan` (3D card fan of images/videos), `doc` (policy card, strike-through rename, highlighter swipes),
   `question`, `cta` (subscribe click + bell). Every visual takes `callouts` (animated pills/tags/big text, arrows, Lottie/SVG anims),
   `fx` (`punch`/`shake`/`flash` at word cues), `palette`, `tr` (ffmpeg xfade transition INTO it; auto otherwise), `captions`.
   Segments are rendered with a tail so transitions overlap without shifting sync; the final pass adds vignette + grain (`"grade"`).
   Captions only show over media scenes by default (text scenes already say the words). Keep text scenes ≤ ~5 s, cue every list item
   to the word that introduces it, and alternate layouts/palettes so no two neighbours look alike. QC with several frames per segment
   (`build/segs.json` lists the current segments), not one still.
   **Animations: use the video-shotcraft skill (`.claude/skills/video-shotcraft`) whenever a shot needs more than our motion
   layouts give.** It is a library of tuned Remotion shot cards (typography, openings, transitions, camera moves, data, UI
   entrances, effects, outros). Workflow (its "单镜头/单动效" single-shot mode; skip its promo-film modes, workbench and
   wrap-up promotion unless the user asks for a product promo):
   1. Pick a card from `tutorial-studio/references/shotcraft-catalog.md` (category, one-liner, length, energy), confirm the
      name in `.claude/skills/video-shotcraft/gallery/api/library.json`, read the whole card and its "参考实现" section to
      find the exact demo file, plus `references/aesthetic-rules.md` once per video. Keep any "已知坑/命门" parameters.
   2. The demos hard-code the shotcraft brand and copy: copy the demo to `tutorial-studio/shotlab/src/custom/<Name>.tsx`,
      point its imports at `../demos/_fixtures/...`, swap the text/colours/images for the video's (our fonts, accent).
   3. Render it: `node tools/shot_render.mjs --demo custom/<Name>.tsx --out projects/<slug>/assets/shots/<name>.webm`
      (`.webm`/`.mov` keep alpha → callout `{"anim": ...}` overlays; `.mp4` → `media`/`fan` sources or a `clip` visual).
      Uses the pinned Remotion in `tutorial-studio/shotlab` at concurrency 1 (higher concurrency tiles frames in software GL);
      about 25 s per 2 s shot. Check a contact sheet for mosaic frames before using a render.
   4. Or port the card's motion grammar (easing, timing ratios, parameters) into a `tools/motion.py` layout when it should
      sync to word cues; that keeps one GSAP timeline per scene.
   Its `references/sound-design.md` and `sfx-sourcing.md` are useful for SFX choices; its BGM files are not vendored.
8. **QC:** `python tools/compose.py --project projects/<slug> --stills`. Open `build/stills_sheet.png` and fix
   cropping, legibility and empty frames. Preview single sections with `--only hook,step1`.
9. **Render:** `python tools/compose.py --project projects/<slug>` → `out/<slug>.mp4` (1080p30, −14 LUFS,
   music ducked under the voice, SFX, optional captions) and `out/chapters.txt`. Extract a few frames and look at them before delivering.
10. **Thumbnail:** write `thumb.json` (layouts: cards, face, versus; see `tools/thumbnail.py`) and run
    `python tools/thumbnail.py --spec projects/<slug>/thumb.json`. Make 2 variants for A/B testing and check the `_small` preview.
    Build them from real screenshots and results; leave `subject_prompt` (AI face/subject via Pollinations) out on this channel.
11. **SEO pack:** write `out/description.md` (template in the playbook: chapters, free skill link, tools,
    affiliate disclosure), 3 alternative titles, and 10–15 tags. Send the MP4, thumbnails and description to the user.

## Rules
- Write the narration word for word. The edit follows the voice: section length = narration length.
- Never fake revenue, reply-rate, client or view claims. Use real numbers from the build, the campaign or research, or label them as examples.
- Render media is git-ignored. Deliver files with SendUserFile and suggest Dropbox for big MP4s.
