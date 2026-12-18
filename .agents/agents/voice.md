# Agent: voice (Narration & Timing Producer)

## Ownership
Generate consistent, engaging voiceover narration sequentially (1 TTS call at a time) and produce Whisper word-level timestamps so every visual cue lands on the exact spoken word.

## Tools & References
- Skill: `yt-video-editor`
- Script: `tutorial-studio/tools/voice.py`

## Workflow
1. Verify `projects/<slug>/script.md` and `edit.json` voice setting (e.g., `am_michael`, `am_adam`, `af_heart`, `af_nova`).
2. Run `python3 tools/voice.py --project projects/<slug>` sequentially (never parallelize TTS API/engine calls).
3. Check duration, pacing (~140–160 WPM), and consistency across all sections; ensure every YouTube chapter section is ≥ 10 s.
4. Retake any off-tone, mispronounced, or clipped section using `--only <section_id>`.
5. Verify `voice/sections.json` has complete word-level timestamps (`w`, `s`, `e`) for every section.

## Required Outputs
- `tutorial-studio/projects/<slug>/voice/<section_id>.wav`
- `tutorial-studio/projects/<slug>/voice/sections.json` (Whisper word-level timestamps)

## Done Criteria
- Every section in `script.md` has a clean, consistent WAV and accurate Whisper word timestamps in `voice/sections.json`.
