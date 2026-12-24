# Instant lead reply: what to film (creator)

Everything else (paper scenes, source pages, the stopwatch, the scoreboard, captions, music) is built here.
Record screens at 1920x1080 (or a phone at full resolution, vertical is fine); no voice needed, the voiceover is done.
Blur nothing yourself: send the raw files, we blur emails/phone numbers in the edit.

## Before filming
- [ ] Use a Google account you're happy to show (a fresh one is best). Put the real example price range for the
      fencing example (or your own trade) into the script's price table: we need it for the email on screen.
- [ ] Install the free ntfy app on your phone, subscribe to a long random topic (needed for clip 7).
- [ ] Have a second phone or a second inbox for "the customer" (Sam). Any email address you own.

## Clips (filename → what to show)
1. `01_form_build.mp4`: forms.google.com → new form "Get a quote" → add Name, Phone, Email, Service (dropdown:
   Garden fence, Gate, ...), Details; Required toggles; Responses → Link to Sheets → new spreadsheet;
   Send → <> embed code. Go slowly, ~3-4 min raw is fine.
2. `02_zapier_free.mp4`: Zapier on the FREE plan: trigger Google Forms "New Form Response" (zoom on whether it has
   the lightning bolt), action Gmail "Send Email" to the respondent, turn the Zap on.
3. `03_zapier_test.mp4`: one continuous take: submit the form on the phone, keep a clock/stopwatch in shot,
   wait until the Zapier email arrives. **Write down the exact time it took** (→ [[RESULT round 2 time]]).
4. `04_apps_script.mp4`: in the Sheet: Extensions → Apps Script → paste `lead_reply.gs` → edit SETTINGS
   (business, name, phone, prices, topic) → Save → Triggers (clock icon) → Add trigger: onLead / From spreadsheet /
   On form submit → the "Google hasn't verified this app" screen → Advanced → Go to project → Allow.
   (The pasting and the settings are already shown in the edit from our own code; the menu, trigger and warning are not.)
5. `05_nudge_setup.mp4`: add columns "Contacted" (Insert → Tick box) and "Nudged"; second trigger:
   nudge / Time-driven / Hour timer / Every hour.
7. `07_test_final.mp4`: **two phones in one shot** (or two screen recordings started together): submit the
   form on the customer phone with a stopwatch visible; the reply email lands; the owner phone shows the alert;
   tap "Call Sam" → dialler opens. **Write down both times** (→ [[RESULT round 3 ...]]).

## Already made here (no filming needed)
- 06 ntfy: real recording of ntfy's web app; subscribe + both alerts, sent by `lead_reply.gs` itself
  (`rec/src/record_ntfy.cjs`). It is the web app, not the phone app. "Call Sam" is pointed at, not opened.
- 08 night hook: drawn animation, labelled DEMO, using the script's real email and alert text (`rec/src/make_drawn.cjs`).
- 09 follow-up: the script's real text on a plain card + the real second alert.
- 04 (part): pasting the code, the settings and the topic, from our own file.
- A new take needs a new name in `rec/src/topic.txt` (ntfy keeps old messages), then re-run both files.
- When the price range is known, set PRICE in `build_edit.py` AND `rec/src/make_drawn.cjs`.

## Send back
The clips, the two measured times, the price range, and anything that behaved differently from the script
(e.g. the Zapier trigger HAS a lightning bolt → we rewrite the trap chapter before the edit).
