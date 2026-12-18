---
name: write-script
description: "Use when the user wants a YouTube script written, rewritten or reviewed for the business channel (small and medium business owners: more clients, more revenue): 'write the script', 'script topic N', 'rewrite this hook', 'make this script more engaging', 'add a story', 'review my script', 'make the voiceover lines'. Applies the channel's storytelling playbook (but/therefore beats, last line first, rhythm, zoomed-in true micro-stories, meaning after every story), then prepares Chatterbox voice lines for approval."
---

# Write a script (storytelling playbook)

The method lives in `tutorial-studio/references/storytelling-playbook.md`; read it first, every time. It was distilled from three reference videos the creator chose: Callaway's 6 techniques, Vinh Giang's 3 ingredients, and the "zoom into the moment" breakdown.

**Channel rules come first** (`CLAUDE.md`, `docs/faceless-channel-plan.md`):
- Every story is true: the creator's own moment, a real sourced case, or a scenario clearly labelled as an illustration ("Picture this…").
- No invented results, customers, quotes or numbers. Every statistic is sourced in the description.
- Where a real result is needed and we don't have one, leave a `[[RESULT …]]` placeholder and ask the creator.

## Steps
1. **Topic and lens.** Take the topic from `docs/next-topics-*.md` or the user. Write 3 story lenses, from common to rare, and pick the rarest one a real asset can back (playbook §5).
2. **Last line first**, then line 1: the plot, stated concretely, plus the visual that proves it on screen (§4, §6).
3. **Beat outline.** One beat per line, each joined to the next by *but* or *therefore*. Cut any "and then" beats (§1). Plan an open loop at least every ~45 s, and one big loop that the end of the video pays off.
4. **Draft `projects/<slug>/script.md`** in `## id | Chapter title` sections (the format `voice.py` parses). Follow the long-form template in the playbook:
   - One sentence per line, with varied lengths (§2).
   - Written to one owner, in plain words (§3).
   - Tutorial steps, prices and settings as straight answers (§9).
   - Micro-stories of 20–45 s, zoomed in with location, action, thoughts, emotion shown through the body, and dialogue; the key moment in the present tense (§7).
   - Every story followed by "the reason I'm telling you this…" (§8).
   - Production notes go in `<!-- VISUAL: … -->` comments; these are not voiced.
   - Aim for ~140 words per minute; every section must last 10 s or more, so YouTube chapters work.
5. **Check it.** Run the playbook's pre-voice checklist. Count the words per section, using `parse_script` from `tutorial-studio/tools/voice.py`. `grep` for "and then".
6. **Show the user the script**, list every `[[…]]` placeholder, and wait for their decisions.
7. **Voice lines (after approval): perform them, don't just split them.** The creator rejected a flat read, then chose this style ("sample A", Dec 2026):
   - Write `voice/chatterbox.txt` as `section_NN|text|pause` lines. Each line is one thought of about 4–15 words; never chop the script into long even chunks.
   - Put acting into the punctuation: "..." for hesitation or suspense, "?" and "!" where a tutor would lift their voice, and full stops that break the rhythm ("That's a big ask. For zero reason.").
   - Set the `pause` (seconds of silence after the line) by beat: 0.3 between connected thoughts, 0.4–0.6 between sentences, 0.7–0.9 after a punchline or before an email is read out, and about 1.0 at the end of a section.
   - Keep the words identical to `script.md` (the take check compares them). Spell out letters ("I T", "B to B", "S P F").
   - Generate the takes from the project folder after `mkdir -p voice/chatterbox`:
     `CB_MODEL=turbo CB_TEMP=0.8 CB_PAUSE=0.4 CB_MAXPAUSE=1.0 python3 ../../tools/tts_chatterbox.py voice/chatterbox.txt voice/chatterbox`
     This uses the "mev" voice. The Standard model with `CB_EXAG`/`CB_CFG` was tested and not chosen.
   - Join them at natural speed: `python3 ../../tools/chatterbox_join.py voice/chatterbox.txt voice/chatterbox voice/<slug>_voiceover.mp3 1.0` (tempo 1.0, no speed-up).
   - Send the preview for approval before any edit work. The user may send back an enhanced version; use theirs with `voice.py --recorded`.

Then hand off to `make-tutorial` (from step 4 of its pipeline) to build the video.
