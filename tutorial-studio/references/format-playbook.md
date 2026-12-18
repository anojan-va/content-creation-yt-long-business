# Format playbook: "make money with AI" tutorial videos

Researched 2026-12-11 from the reference channels: @aiTrends-channel, @aiGoretksa, @MIRFANStudios,
@preparemytech (Krishna Aggarwal) and @incomeaipro (the linked video VOJ3c3-dFdo). Re-run
`python tools/research.py` to refresh. The latest report is in `research/`.

## What wins (outliers = views ÷ channel median)
| score | views | len | title |
|---|---|---|---|
| 143x | 985K | 22:25 | How I Make ANY Style of Viral 3D Shorts with Antigravity for Free (Like Zelva Studios, Rick Clips) |
| 284x | 25K | 5:28 | How I create any style of viral 3D shorts in Antigravity for free (like Zack D. Films) |
| 115x | 78K | 8:56 | How to Make Viral Zelva Animated Shorts With Claude (Free Skill File) |
| 10x | 93K | 11:26 | This Claude Plugin Automates Full 2D Videos in Minutes (Full Guide) |
| 9x | 86K | 15:00 | Clone Any YouTube Channel With Claude Code (No Coding Needed) |

**Pattern:** a famous viral *faceless* channel/style + an AI tool (Claude, Antigravity, Gemini) + "FREE" +
"(Free Skill File)" as the lead magnet. These videos sell a *method for making viral videos*, not money directly.
Money-making angles that also appear: GTA 6 clipping, AI receptionists or websites for local businesses
("I built a $2000 … in 3 minutes"), n8n automations.

## Title formulas
- How I Make ANY Style of Viral {format} with {tool} for FREE (Like {famous channel A}, {famous channel B})
- How to Make Viral {format} With {tool} (Free Skill File)
- This {tool} Plugin Automates {format} in Minutes (Full Guide)
- I Reverse-Engineered {famous channel}'s Viral Style, So You Don't Have To
- Forget {tool A}! {tool B} Built This Viral Video (Free Skill)
- I Built a ${price} {deliverable} for {niche} in {N} Minutes
Keep it under 70 characters where possible. Put the brand name and "FREE" early.

## Video anatomy (5–15 min; long guides run 20–30 min)
1. **Hook (0–15 s):** the finished viral examples with view counts, and the promise ("I made this in 10 minutes, for free").
2. **Proof (15–45 s):** grid of example channels and videos with views; why the niche pays (RPM, growth).
3. **What you need:** the tools (free tier), the skill file in the description.
4. **Steps 1..N:** screen recording of the real workflow: install the skill, paste the prompt, run, fix, export.
   Zoom on every click, put a callout on every key term, and use a chapter card per step.
5. **Result:** play the finished video full-screen.
6. **Monetise (optional):** how the channel earns (YPP, affiliate, selling the service to businesses).
7. **CTA:** free skill in the description, subscribe, next video.

## Visual style
- Mostly **screen recordings** (Claude desktop / Claude Code / Antigravity) with voiceover, often faceless.
- Showcase clips of the generated videos, shown in 9:16 cards on a blurred background.
- Bright callouts, a yellow highlight box and zooms on clicks. Captions are optional on 16:9.
- Thumbnails come in two styles:
  - **Cards:** a cream or white background, the tool's logo and name, a yellow "Free" badge, a curved arrow, and 3–4 tilted 9:16 cards with "▶ 903K" counters.
  - **Face:** the presenter in a branded hoodie with an amazed or pointing pose, plus one bold word in a colour box ("Zelva", "Niche Modeling").

## Description template
```
{1–2 sentence promise with main keyword}

🎁 FREE skill file: {link}
🛠 Tools: Claude {link} · {other tool} {affiliate link}

⏱ Chapters
{out/chapters.txt}

#ai #claude #facelessyoutube
Disclosure: some links are affiliate links; I may earn a commission at no cost to you.
```

## Guardrails (protect the channel)
- Show real results only. Don't invent income or view numbers. Label sample or projected numbers as examples.
- YouTube's monetisation policy targets "inauthentic", mass-produced, repetitive content. Every video needs
  your own walkthrough, commentary and a new angle, and must not be a re-upload of someone else's work.
- Show other channels' videos only as short clips you comment on (fair-use style). Never reupload them.
  The showcase clips you make yourself are always safe.
- "Like {famous channel}" names a *style*. Don't copy their characters, logos or footage into your own outputs.
- Disclose affiliate links. Use a synthetic-content disclosure in YouTube Studio when realistic AI people or voices appear.
