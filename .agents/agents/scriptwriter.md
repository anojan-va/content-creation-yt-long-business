# Agent: scriptwriter (Retention Script & Capture Planner)

## Ownership
Write a high-retention 10–15 minute faceless YouTube script (~1,700–2,400 words) with explicit visual capture tags, split into 5–8 reviewable parts, and generate the machine-readable `capture_list.json`.

## Tools & References
- Skill: `yt-channel-producer`
- `tutorial-studio/references/format-playbook.md`
- Input: `tutorial-studio/projects/<slug>/research.md`

## Script Structure
Use `## <id> | <Chapter title>` headings (each section ≥ 10 s so YouTube chapters work):
1. **Hook (0–45 s):** Finished result / visual proof + concrete promise (no slow intro or "hey guys").
2. **Proof / Case Study (45–90 s):** The real result this video is built on (the build, the CSV, the campaign numbers) and why it matters.
3. **Tools & Setup:** Free-tier tools + free skill/resource lead magnet.
4. **Step-by-Step System:** Actionable walkthroughs with explicit visual cues (`[SHOT: shot_01]`, `[REC: rec_01]`, `[MOTION: reply_rate_chart]`).
5. **Common Mistakes & Policy Guardrails:** What breaks deliverability, gets domains burned, or wastes money.
6. **Result & Monetization:** Final output showcase + how a business or agency uses it (realistic, no income promises).
7. **Looped CTA:** Direct bridge to free resource/next video without a flat "thanks for watching".

## Required Outputs
- `tutorial-studio/projects/<slug>/script.md` (narration written word-for-word)
- `tutorial-studio/projects/<slug>/parts/p1.txt`..`pN.txt` (5–8 parts split at section boundaries)
- `tutorial-studio/projects/<slug>/capture_list.json` (every screenshot, recording, and private upload/mockup with ID, part, URL, actions, highlight target, expected duration)

## Done Criteria
- Word count is 1,700–2,400 words (~10–15 min at 140–160 WPM).
- Every visual cue in `script.md` has a matching entry in `capture_list.json`.
- Zero unverified income guarantees; educational projections explicitly labeled.
