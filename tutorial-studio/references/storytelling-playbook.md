# Storytelling & script-writing playbook (business channel)

Distilled from three videos the creator chose (Dec 2026), then adapted to this channel: a faceless, long-form YouTube channel for small and medium business owners, voiced by the creator, built on real assets.
1. Callaway: "6 storytelling techniques": the context/conflict dance (but/therefore), rhythm, tone, direction (start from the end), story lenses, hooks.
2. Vinh Giang: "The ONLY 3 Ingredients You Need To Be A Better Storyteller": be specific (5 senses + emotion), relive instead of report, share the meaning; and when a story helps vs gets in the way.
3. A "5 storytelling techniques" breakdown (John Krasinski's customs story, Sarah Willingham's coffee story): zoom into the moment with location, action, thoughts, emotion and dialogue.

Use this file at the **script** step of `make-tutorial` (and for any narration). Run the checklist at the bottom on every draft before voicing.

---

## 0. Channel rule first: every story is true
The channel is built on real assets, so its stories are real too. Use, in order of preference:
1. **The creator's own moments**: a campaign that flopped, a client call, the first reply.
2. **A real, documented business case**, named and sourced in the description (like Callaway's Stanley Cup story).
3. **A clearly labelled scenario**: "Picture a plumber in Leeds. It's 7:40 on a Tuesday…". Say it's an illustration, and never give it fake numbers or fake quotes from real people.

Never invent a customer, a result or a quote and present it as real. If a story needs a detail we don't have, ask the creator for it. Don't make it up.

## 1. The engine: "but" and "therefore", never "and then"
*(Callaway, quoting Trey Parker and Matt Stone)*
Every beat should connect to the next with **BUT** (a complication, which opens a loop) or **THEREFORE** (a consequence, which closes it and moves us on). Beats joined by "and then" are a list, and lists lose viewers.

How to apply it:
- Write the outline as one line per beat. Between every pair of beats write *but* or *therefore*. If only "and then" fits, cut the beat, merge it, or find the conflict in it.
- A tutorial is a dance too: **context → conflict → context → conflict**. Each step solves one problem and reveals the next. "Your form now replies instantly. *But* half your leads call instead of filling in forms. *Therefore*, step 3: the missed-call text-back."
- Aim for one new open loop roughly every 30–45 s in long form ("but here's the catch", "and that's where it breaks").

**Before (and then):** "Step 1, set up the form. Then connect Zapier. Then add the SMS. Then test it."
**After (but/therefore):** "The form works. **But** a form that nobody answers for six hours is worse than no form. **So** we're going to make it reply in seconds. **But** a text from a robot gets ignored. **So** the first message is going to sound exactly like you."

## 2. Rhythm: write music, not a list
*(Callaway, quoting Gary Provost)*
Five-word sentence after five-word sentence drones. Vary short, medium and long.
- **One sentence per line** in `script.md`. Look down the right edge: it should be jagged. A straight edge means monotony.
- Use a very short sentence right after a long one to land a point: "…and by the time you call back, they've already booked someone else. Gone."
- This matters even more because the voice is TTS-assisted or read aloud: rhythm on the page becomes rhythm in the voice. Keep commas where a breath belongs.

## 3. Tone: one owner, one friend, one room
*(Callaway; Vinh Giang)*
Write as if you're leaving a voice note for **one** small business owner you like: say a roofer, a dentist, an agency owner.
- Say "you", not "business owners" or "people". Say "your phone", not "the phone".
- Talk *with* them, not *at* them: ask the question they're thinking ("Sounds expensive, right?"), then answer it.
- Plain words. If you wouldn't say it at a café, don't say it in the script ("leverage synergies" → "use what you already have").
- Frank opinions earn trust: "Honestly? Skip this tool at your size."

## 4. Direction: write the last line first
*(Callaway; the Christopher Nolan example)*
Decide where you are taking the viewer before you write the hook.
- Write the **last line** first: the one sentence a viewer would repeat to a friend. Then write the first line. Then fill in the middle with the but/therefore dance.
- The ending of a long-form video sets up the next click: the last line pays off the hook's promise and points to the next video.
- Last video's last line, for reference: "Fix the offer before you blame the tool."

## 5. Story lens: same topic, different angle
*(Callaway)*
Dozens of channels cover "Google reviews" or "AI receptionists". The lens is what makes ours a category of one. For each topic, list 3 lenses from common to rare and pick the rarest one we can back with a real asset:
- Common: "10 tips to get more Google reviews."
- Less common: "Why customers skip you even with 4.8 stars."
- Rare (ours): "I tracked which reviews actually made people call: recency beat rating." Back it with BrightLocal's 2026 data and a real profile.

Our default lenses, because they fit the channel: the **honest test** (we tried it on a real line, here's the recording), the **owner's maths** (what it costs vs what it brings in, with real numbers), and **the missing piece** (everyone sells the tool; the problem is X).

## 6. The hook: say the plot, and show it
*(Callaway)*
- The first line states the plot as concretely as possible. Not "you won't believe this". Instead: "If a customer calls you and you don't pick up, there's a good chance they've already called your competitor."
- **Show while you tell.** On a faceless channel the visual is the hook: the first frame should prove the line, such as the missed-call screen, the real reply arriving, or the real pricing page. Plan the hook's visual in `build_edit.py` at the same time as the line.
- Within the first 15–30 s: the stakes (what it costs them), the promise (what they'll have by the end), and one open loop that the end of the video pays off ("…and stay for the end, because one setting doubles this").

## 7. Micro-stories: zoom into the moment
*(the Krasinski and Willingham examples; Vinh Giang)*
When a section uses a story, don't summarise it from the helicopter. Land in one moment and use five tools:

| Tool | What to write | Example (business channel) |
|---|---|---|
| **Location** | Where we physically are, in one phrase; skip the furniture | "Tuesday, 7:40 pm. I'm sitting in my car outside a client's office." |
| **Action** | Verbs, now | "I open my phone. Three missed calls. One voicemail." |
| **Thoughts** | The raw, unfiltered inner voice; not polished, not corporate | "And I think: oh no. That's the kitchen job. The big one." |
| **Emotion, shown** | Body and face, not labels | Not "I was stressed". Instead: "My thumb's hovering over 'call back' and I already know." |
| **Dialogue** | The exact words, short and juicy | "He picks up and says: 'Sorry mate, we booked someone an hour ago.'" |

Plus Vinh's rules:
- **Be specific.** One vivid sensory detail beats a paragraph of context (the shaking paper, the orange ball with a "4" on it). Specific details are what people remember.
- **Relive, don't report.** Tell the key moment in the **present tense** ("I'm standing there…"). Reporting informs; reliving lets them live it with you. In the voice-over, slow down and let the voice change on that line.
- Keep micro-stories short: 20–45 s in a long-form video. Krasinski's whole story is 20 seconds.

## 8. Always land the meaning: "the reason I'm telling you this…"
*(Vinh Giang)*
A story without a point is a campfire tale ("I carried my umbrella all day"). After every story, in this order:
1. **The punchline**: what happened.
2. **The point**: what it means.
3. **The relevance**: what it means for **this** owner, today, and what to do about it.

"The reason I'm telling you this is…" is the bridge. Use it, or a variation, every time. The link from story to lesson must be obvious; if you have to explain it, pick another story.

## 9. Story or straight answer?
*(Vinh Giang)*
Stories are for memory and persuasion; straight answers are for getting things done.
- **Use a story** for the hook, to make a stat stick ("62% of calls go unanswered" lands harder after the missed-kitchen-job story), at the start of each big section, and for the closing lesson.
- **Give a straight answer** for tutorial steps, prices, settings and comparisons. Don't make an owner sit through a parable to learn which button to click. "Yes or no by Friday?" deserves "yes".
- Facts plus a story beat facts alone. If you want to cite this, use the documented version: Chip Heath's Stanford exercise in *Made to Stick*, where 63% of students remembered the stories but only 5% remembered any statistic. The 93%/13% figure in Vinh's video is widely repeated, but I couldn't trace its source, so don't quote it. Wrap the one number that matters in a moment.

---

## Script template for a long-form tutorial (8–15 min)
```
## hook | Hook                      (0:00–0:45)
Line 1: the plot, concretely + the visual that proves it.
The stakes: what this costs them (a real number, sourced).
Micro-story or real case (20–30 s), zoomed in, ending on "but".
The promise: what they'll have by the end. One open loop for the end.

## why | Why this happens           (short, ~45 s)
Context → BUT the real cause (the lens). THEREFORE the fix has N parts.

## step-1 … step-N | Steps          (each ≥10 s; straight answers + real screen)
Each step: what to do (show it) → BUT the problem it creates or leaves → THEREFORE the next step.

## result | The result              (the real asset working: the reply arriving, the booked call)

## missing | The part most people miss   (pays off the hook's open loop)

## recap | Recap + last line         (the last line, written first; then the next video)
```

## Pre-voice checklist (run on every draft)
- [ ] The last line was written first, and the hook's promise is paid off by it.
- [ ] Line 1 states the plot; its visual is planned in the shot list.
- [ ] Every beat joins the next with but/therefore; there are no "and then" chains (read the outline down the page).
- [ ] An open loop or complication arrives at least every ~45 s.
- [ ] One sentence per line, with a jagged right edge (sentence lengths vary).
- [ ] It's written to one owner: "you", plain words, at least one honest opinion.
- [ ] A clear lens, not the same angle as every other channel's video on this topic.
- [ ] Every micro-story: location, action, thoughts, shown emotion, dialogue; key moment in present tense; under 45 s.
- [ ] Every story is followed by "the reason I'm telling you this", a point the owner can apply today.
- [ ] Steps, prices and settings are straight answers, not stories.
- [ ] Every story is true or labelled as an illustration; every number is real and sourced.
