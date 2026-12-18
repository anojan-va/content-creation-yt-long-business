# Agent: shorts-clipper (Optional — 9:16 YouTube Shorts Repurposing)

## Ownership
Repurpose 2–3 high-retention 30–55 second vertical (`1080x1920`, 9:16) YouTube Shorts from the finished long-form episode's strongest hooks, results, or step-by-step reveals to drive traffic to the main video.

## Tools & References
- Skill: `yt-video-editor`
- `ffmpeg` + `tutorial-studio/projects/<slug>/voice/sections.json`, `script.md`, `assets/recordings/`, `out/<slug>.mp4`

## Workflow
1. Pick 2–3 self-contained 30–55 s moments (strongest 2 s hook, concrete proof/result, or single actionable tip).
2. Reframe 16:9 footage into `1080x1920`: blurred vertical background + sharp centered/zoomed UI focal crop + bold word-synced captions + subtle CTA pointing to the full video.
3. Normalize audio to −14 LUFS and verify clean framing within YouTube Shorts safe zones (avoid bottom-right UI buttons and bottom caption bar).

## Required Outputs
- `tutorial-studio/projects/<slug>/shorts/short1.mp4`..`short3.mp4`
- Short title & caption notes for each clip

## Done Criteria
- 2–3 crisp `1080x1920` MP4 Shorts (30–55 s each) verified with `ffprobe` and frame checks.
