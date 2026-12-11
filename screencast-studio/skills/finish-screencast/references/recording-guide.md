# Recording guide (for the creator)

Good input makes the finisher look professional. Bad input can't be saved by editing.

## Screen
- Record the **whole screen at 1440p or 4K** (OBS: Display Capture, or Screen Studio / QuickTime). The finisher zooms up to 2.2×, so extra pixels become sharp close-ups.
- **Scale the UI up**: browser zoom 125–150%, editor font 16–18 pt. Viewers watch on phones.
- Clean desktop: hide bookmarks bar, close unrelated tabs, turn on Do Not Disturb, hide the dock clock if you can.
- Use a **demo or clean account** wherever possible. Anything real (inbox, CRM, billing) gets the privacy pass, but less to blur = less risk.
- Move the mouse slowly and deliberately. Pause half a second on what you click.

## Voice
- Your own voice, close to a decent USB/XLR mic, in a soft room (closet, curtains, rug). Record a separate mic track if your recorder allows it.
- Talk while you work, like explaining to a colleague. You don't need to be silent while typing: silent stretches with screen work get sped up automatically.
- **Made a mistake? Say "scratch that"**, pause, and repeat the sentence. The planner cuts the bad take. Restarting a sentence with the same first three words also works.
- Say the numbers and names you want on screen clearly; you'll anchor graphics to those words.

## Cursor log (optional, best zooms)
On your computer: `pip install pynput`, then `python cursor_log.py cursor.csv`. Start it right before you hit record, and stop it with Ctrl+C after. Put `cursor.csv` in the project's `input/` folder. Clicks then drive the zooms and get click rings. It syncs itself to the video.

## Structure while recording (Full Setup format)
1. Show the finished result first ("this is what we're building").
2. One step at a time. Say the step name out loud ("Step two: DNS records") so chapter cards can be anchored to it.
3. End each step by showing that it worked (a green check, a test email in the inbox).
4. Mention the mistake you made the first time. That's the part no AI video has.
