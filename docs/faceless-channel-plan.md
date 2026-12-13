# Faceless Long-Form Business Channel Plan

**Reference channel:** Lead Gen Jay (youtube.com/channel/UC5TQ0_ORokxOHLcybp1QlNA)
**Goal:** Make the same kind of content (cold email, lead generation, AI automation for B2B) with no face on camera. It must be useful, not AI slop.
**Date:** 2026-12-11

---

## 1. What the reference channel does

**Niche:** B2B lead generation and cold email (deliverability, domains, mailboxes, sequencers, lead databases, agency models), AI automation with Claude Code, MCP and bots, and some sales-call and appointment-setting content.

**Recent uploads (the latest 15 in the RSS feed, 11 Dec 2026):**

| Format | Example titles | Views |
|---|---|---|
| Long-form tool stack (45 min) | The Ultimate Cold Email Tech Stack for 2027 (Top Tools Compared) | 1.1K (1 day) |
| Long-form build (28 min) | Automate Cold Email with Grok Bot (Full Setup) | **5.4K** (top of the feed) |
| Long-form proof (10 min) | These INSANE AI Systems Run My $1.2M/Mo Companies | 1.6K |
| Shorts, one tactic each | Gmail Promotions Tab Fix: Remove the www From Your Links | 0.4K–3.7K |
| Shorts on AI tools | Claude Code MCP: Control Any App Through Its Backdoor | 3.7K |

**Patterns worth copying:**
- **Titles** follow "Tool/Topic: Specific Outcome", often with a number or money figure ("$80,000 in API Credits", "$1.2M/Mo"). Long-form titles end with "(Full Setup)" or "(Top Tools Compared)".
- **Long-form is mostly screen-share.** The value is in watching the real setup step by step, with chapter timestamps.
- **Shorts carry one tactic each** and drive viewers to the long-form videos and the community. Many use "comment KEYWORD for the link".
- **Funnel:** free Skool community, then paid "Insiders", plus affiliate links for every tool shown. The videos are the top of a business funnel, not the product.
- **Evergreen anchor:** a free 7-hour cold email masterclass is the "start here" video.

**Where the authority comes from:** Jay's face matters less than his **proof**: "I run two 8-figure companies", "I sent 24,000,000 cold emails", real dashboards, real numbers. A faceless channel can't borrow a face, but it can show **more proof than he does**. That is the whole strategy.

---

## 2. The faceless format: the Operator's Screen

No face. The viewer feels they are sitting beside an operator who is doing the work. Every video is built from four layers:

| Layer | Share of runtime | What it is | How we make it |
|---|---|---|---|
| **A. Real screen recording** | 55–70% | Real tools, real accounts, real campaigns: Instantly/Smartlead, Google Workspace, DNS, Clay, Claude Code, n8n | OBS or Screen Studio at 1440p/4K, then auto-zoom on the cursor and blur private data |
| **B. Data and diagram graphics** | 15–25% | Funnels, deliverability flow, "domain → mailbox → warm-up" diagrams, reply-rate charts, cost breakdowns | **whatif-3d-studio** mograph engine (counters, callouts, timelines, meters) and HyperFrames/Remotion finishing |
| **C. Story and analogy scenes** | 5–10% | The cold open, explaining *why* something fails, the "before/after" story | **aitrends-2d-studio** cinematic stick-figure style: one character "the founder" acting out the problem |
| **D. Voice** | 100% | The narrator | **Your own voice** (best) or an ElevenLabs clone of your own voice. Never a stock AI voice. |

**Why this isn't slop:** layers B and C exist only to explain layer A. If a graphic doesn't make a real screen moment easier to understand, it gets cut.

### How the existing skills fit

| Existing skill | Use in this channel | Don't use it for |
|---|---|---|
| `aitrends-2d-studio:make-2d-video` | 10–30 s cold opens and "why this breaks" analogies (the founder sends 500 emails, they all land in spam, the freeze-frame shows why) | Whole videos. A 20-minute stick-figure video on cold email reads as filler. |
| `aitrends-2d-studio:video-sound` | Music beds, ducking, −14 LUFS mix, subtle UI SFX (clicks, whooshes on zooms) | Loud, constant SFX |
| `aitrends-2d-studio:video-styles` | Pick **one** house look (Midnight Blue or Neon Noir suit SaaS dashboards) and keep it on every video | Changing look per video |
| `whatif-3d-studio` mograph + HyperFrames/Remotion | Rolling counters ("0 → 1,240 replies"), callouts with leader lines on screenshots, timeline steps, warning banners ("Don't do this"), chapter cards, end card | 3D planets. The 3D world is overkill here; the 2D motion-graphics layer is what transfers. |
| `aitrends-2d-studio:twist-skit` / `new-reel` | Occasional 9:16 Shorts with a funny "cold email fail" skit | The tactic Shorts (those should be screen + caption) |

### The screen-recording finisher (built: `screencast-studio/`, skill `/finish-screencast`; animations: video-shotcraft cards in `motion/`)

The current skills build animation from code, but none of them **takes a raw screen recording and finishes it**. That is the main tool this channel needs. It should be built as a new skill (suggested name `screencast-studio:finish-screencast`):

1. Input: raw screen recording, voiceover (or the recording's own mic track) and a short edit list.
2. Transcribe with Whisper (the `transcribe.py` tool already exists), cut silences and retakes.
3. Use cursor and click positions to auto-zoom (1.0× → 1.8×) on the active area, with smooth easing.
4. Blur regions marked as private: emails, API keys, client names.
5. Overlay mograph callouts, arrows, number counters and chapter cards from a JSON spec (reuse `mograph.js` and the HyperFrames compose step).
6. Insert the 2D story scenes and the data graphics at marked timestamps.
7. Mix music and SFX with the existing `mix.py`, burn optional captions, export 16:9 4K plus 9:16 Short cut-downs.

---

## 3. Five repeatable long-form formats

Each one has a fixed structure, so production gets faster with every video.

### Format 1: "Full Setup" build (20–40 min). The main format.
*Example: "Cold Email Infrastructure From Zero: 30 Inboxes in 1 Hour (Full Setup)"*
- 0:00 **Cold open (2D scene, 20 s):** the founder hits send, everything lands in spam.
- 0:20 **Proof (screen):** the finished result in your real dashboard: "This is what we're building."
- 1:00 **Map (mograph diagram):** the 5 steps of the build as a timeline.
- 2:00 **Build (screen, chapter per step):** zoomed, with callouts on every click that matters.
- Last 3 min: **Mistakes I made (2D or screen):** what broke for you and how you fixed it.
- **Next step:** the free template/SOP link, then the next video.

### Format 2: "I Tested It" experiment (12–20 min)
*Example: "I Sent 10,000 Cold Emails With 3 Sequencers: Here's the Data"*
- A real experiment on your own accounts, with a spreadsheet of real results.
- Rolling counters and bar charts (mograph) built from **your exported CSV**, not made-up numbers.
- Ends with a verdict and who each option suits.

### Format 3: "Tech Stack / Tools Compared" (20–45 min)
*Example: "The Cheapest Cold Email Stack That Still Works in 2027"*
- A cost-table graphic, then each tool shown live, then the stack recommendation for 3 budgets.
- This is where affiliate income comes from, so every tool must actually be shown working.

### Format 4: "Teardown" (10–15 min)
*Example: "I Rewrote 5 Cold Emails My Subscribers Sent Me"*
- Real emails (with permission, details blurred) on screen. Annotate them line by line with callouts, then show the rewrite.
- Easy to make, high value, builds community (people submit their emails).

### Format 5: "System Walkthrough" (8–12 min)
*Example: "The 6 Claude Code Automations That Run My Agency"*
- A diagram of the whole system (mograph), then a screen demo of each part.
- Only possible once you've built the systems. Don't fake this one.

### Shorts (3–5 per week, cut from long-form)
- One tactic, under 45 s: hook line on screen, a zoomed screen clip, then the result.
- Cut from the long-form screen recordings, so they cost almost nothing to make.
- Use "Comment STACK and I'll send the template" when there is a real asset to send.
- Occasional `twist-skit` cartoon Shorts for reach ("POV: your cold email lands in Promotions").

---

## 4. The anti-slop rules

A video doesn't get published unless it passes all of these:

1. **One real asset per video.** A real campaign, a real dashboard, a real build or a real dataset. No video is made from research alone.
2. **Show real numbers.** Reply rates, costs, inbox placement tests: from your accounts, on screen. If you don't have the number yet, run the test first.
3. **Script from experience, not from AI.** AI can tidy the structure and check facts. The opinions, mistakes and "here's what actually happened" must be yours. Each script needs at least 3 things only you could say.
4. **Your own voice.** Record it yourself (a $100 USB mic in a quiet room is enough). If you clone it, clone *your* voice. Never use a stock AI narrator.
5. **No stock footage, no AI images.** All visuals are your screen, or graphics drawn by code from real data.
6. **Every graphic explains something.** If it doesn't make a screen moment clearer, cut it.
7. **Show mistakes and limits.** "This didn't work for me" builds more trust than a face.
8. **A free, working takeaway.** Every long-form video gives away a real template, SOP, Claude skill or spreadsheet.
9. **Dated and current.** Tools change fast. Say the month and year on screen, and update the "start here" video every year.
10. **Privacy pass.** Blur client data, API keys, emails and invoices before export.

---

## 5. Production pipeline per long-form video

| Step | Time | Tool |
|---|---|---|
| 1. Pick the topic from the backlog and confirm the real asset exists | 15 min | This repo (`ideas/`) |
| 2. Outline (format template + your notes) | 45 min | Claude, with your notes as input |
| 3. Do the work and record the screen while doing it (2–3 takes per section) | 1.5–3 h | OBS / Screen Studio, 4K, cursor highlighting on |
| 4. Record the voiceover over the edit (or keep the live mic and clean it) | 45 min | Your mic, Audacity or Descript |
| 5. Transcribe, cut silences and retakes | auto | Whisper (`transcribe.py`) |
| 6. Build the 2D cold open and 1–2 analogy scenes | 1–2 h render | `aitrends-2d-studio:make-2d-video` |
| 7. Build data graphics from the real CSV | 1 h | whatif-3d-studio mograph |
| 8. Finish: zooms, callouts, blur, chapter cards, music, mix | 1–2 h | Screen-recording finisher (to build) + `video-sound` |
| 9. Thumbnail: a screenshot of the real result + big number + 3–4 words | 30 min | Canva or Figma; a real dashboard crop beats a face |
| 10. Cut 3–5 Shorts from the recording | 1 h | Same finisher, 9:16 preset |
| 11. Title, description with chapters, links, pinned comment | 20 min | Claude, then your edit |

**Total:** about 1–1.5 days per long-form video, plus 3–5 Shorts from the same footage.

---

## 6. First 10 videos (backlog)

Ordered so the early videos build the "start here" library and the proof for later ones.

1. **Cold Email Infrastructure From Zero (Full Setup, 2027)**: domains, DNS (SPF/DKIM/DMARC), mailboxes, warm-up. The evergreen anchor.
2. **Why Your Cold Emails Go to Spam (and the 7 Fixes I Tested)**: inbox placement tests on screen, before/after.
3. **I Sent 5,000 Emails With 3 Sequencers: Real Reply-Rate Data**: an experiment.
4. **Build a Lead List for $0 With Claude Code (Full Setup)**: the AI automation side of the niche, with a free skill to download.
5. **I Rewrote 5 Subscriber Cold Emails**: a teardown; ask for submissions in video 1.
6. **The Cheapest Cold Email Stack That Still Works**: tools compared, with affiliate links.
7. **Personalised First Lines at Scale With Claude (Without Sounding Like AI)**: a build, with prompt templates.
8. **Cold Email Copy: 4 Templates That Got Replies (With the Data)**: real campaigns.
9. **Automate Replies and Booking With an AI Agent (Full Setup)**: a build.
10. **My Full Outbound System, Start to Finish**: a system walkthrough that links all the previous videos.

**Shorts backlog:** every tactic, number and mistake in videos 1–10 becomes a Short (about 40 Shorts from 10 videos).

---

## 7. Channel identity without a face

- **Name and brand:** an operator name or a studio name (for example "The Outbound Operator"), with a logo and one consistent colour palette (pick one in `video-styles`).
- **Recurring visual mascot:** the 2D "founder" character from aitrends-2d-studio appears in every cold open, so viewers recognise the channel without a face.
- **Voice:** the same voice and the same opening line format every time ("Here's the result. Let's build it.").
- **Thumbnail system:** a dark background, a real screenshot crop, one big number in the brand colour, 3–4 words. The same layout every time.
- **Proof wall:** a recurring segment showing real results (yours or students', with permission).

---

## 8. 30-day start plan

| Week | Do |
|---|---|
| 1 | Set up recording (OBS/Screen Studio, mic, 4K). Choose the house style in `video-styles`. Design the founder character and the thumbnail template. Start the real cold email infrastructure you'll film in video 1. |
| 2 | Build the screen-recording finisher skill (section 2). Record and publish video 1 plus 4 Shorts. |
| 3 | Run the experiment for video 3 in the background. Publish video 2 plus 4 Shorts. Set up a free lead magnet page (template downloads). |
| 4 | Publish video 3 or 4 plus 4 Shorts. Review retention graphs: where viewers drop, cut more there. Check which graphic types hold attention. |

**What to measure:** average view duration over 40% on long-form, click-through rate over 5%, and template downloads per 1,000 views (this shows whether the content is valuable, not just watched).

---

## 9. Open decisions

- Your exact sub-niche and the real assets you already have (campaigns, agency clients, systems). The plan assumes cold email and AI automation, like the reference channel.
- Voice: your own recorded voice or a clone of it.
- Monetisation path: affiliate links, a free community, or your own service or agency.
