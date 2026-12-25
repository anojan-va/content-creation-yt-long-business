# Clips to film (3)

The other screens come from Cal.com's own demo and help pages, so these are the only black boxes in the draft.
Film in a browser window at 1920x1080 or larger, zoom 125%, slow mouse, no talking. Use an invented business and a test email
address; keep your real email, payouts and bank details off the screen. Leave about 2 seconds still at the start and end.

| Clip | In the video | Needed | What to do on screen |
|---|---|---|---|
| 01 | 1:51 to 2:00 | 15 to 30 s | Cal.com: new event type, call it "Full groom, large dog", set 180 minutes, save. Then Apps, Stripe, connect (stop before Stripe asks for personal details). |
| 02 | 2:57 to 3:07 | 15 to 30 s | Open the event, Payments & Seats, turn on Paid booking, pick Stripe, type a price, Payment option: Collect payment on booking, Refund policy: If cancelled, 2 days before. Save. |
| 03 | 5:36 to 5:45 | 15 to 30 s | Workflows, Create, start from scratch, trigger: before the event starts, 3 days (72 hours). Add Send email to attendee and scroll to the message box. |

If a menu has a different name on your account, film what you see and tell me; the voice line can be changed on its own.
Files: `assets/clips/01.mp4`, `02.mp4`, `03.mp4`.

# Build
`python3 make_timeline.py` -> `node rec/capture.cjs`, `node rec/capture2.cjs` (page prints; the study PDF pages come from the
source link in script.md, `fine_table.png` is its page 6 turned upright) -> `node rec/render.cjs` -> `bash rec/mix.sh` -> `build/draft.mp4`.
`bash rec/sheet.sh <dir> 2,17,24` draws a contact sheet of any moments.
