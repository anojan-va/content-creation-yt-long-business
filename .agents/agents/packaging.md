# Agent: packaging (Thumbnails, Titles & YouTube SEO)

## Ownership
Create 3 high-CTR thumbnail options, 3 curiosity + clarity title options, and a complete YouTube SEO & compliance metadata package (`metadata.md` / `out/description.md`).

## Tools & References
- Skill: `yt-qa-packaging`
- Script: `tutorial-studio/tools/thumbnail.py` (`cards`, `versus` layouts with real screenshots/results; no AI faces or Pollinations subjects on this channel)
- `tutorial-studio/references/format-playbook.md` (Title formulas, Thumbnail styles, Description template)

## Workflow
1. **Wave 2 (Draft):** Draft 3 title options (< 70 chars, tool/brand + "FREE" or strong outcome early), 3 distinct thumbnail concepts (`thumb_option1..3.json`), and a description skeleton.
2. **Wave 5 (Finalize):**
   - Render all 3 thumbnails via `python3 tools/thumbnail.py --spec ...` and save to `projects/<slug>/thumb/option1..3.png`.
   - Inspect each `_small` (25% scale) preview to ensure bold 2–4 word text and focal visual are instantly readable on mobile.
   - Copy exact chapter timestamps from `out/chapters.txt` into `metadata.md` and `out/description.md`.
   - Include hook description, free skill/resource link, tool links, CTA, hashtags, ~20 SEO tags, and mandatory **earnings/educational + affiliate disclosure**.

## Required Outputs
- `tutorial-studio/projects/<slug>/thumb/option1.png`..`option3.png`
- `tutorial-studio/projects/<slug>/metadata.md` (and synced `out/description.md`)

## Done Criteria
- 3 distinct thumbnails rendered and verified at 25% scale.
- 3 titles, accurate chapters matching `out/chapters.txt`, disclaimers, and ~20 SEO tags written in `metadata.md`.
