# Reply to Every Quote Request in Seconds, Free (Step by Step)

<!--
DRAFT v1, written with references/storytelling-playbook.md (last line written first).
Target ~10.5 min at ~140 wpm (raise-your-prices was 8:00 and an essay; this one is a build).

HOOK v2 (creator's note: no "I'm going to fill in my contact form"): open on the finished result. A quote
request at 11:04 pm gets a personal reply with a price range in seconds while the owner sleeps; the other
two companies see it at breakfast. The demo is staged and labelled DEMO on screen.

FORMAT (deliberately unlike raise-your-prices):
  Not an essay with case studies. It's one experiment, run three times, with a build in the middle.
  Round 1: the form most businesses have (it emails you, you see it tonight).
  Round 2: the "free automation" fix (Zapier free plan; it checks for new form entries every 15 minutes).
  Round 3: what we build in this video (a Google Form + 50 lines of Google Apps Script, free, fires in seconds).
  The result of round 3 is held back until the rematch near the end (the big open loop).
  Chapters are named after what's on screen, not after "steps".
  No micro-story from a third party. The only story is the creator's own test, told as it happens.

LAST LINE (written first):
  "Your customer doesn't need you to be fast. They need you to be first."

LENS:
  Common: "respond to leads fast" (everyone says it).
  Less common: "set up an auto-reply with Zapier".
  Ours: the free tools most people reach for wait up to 15 minutes before they even look, so the
  "instant" reply isn't instant. We time it on camera, then build one that is, for £0.

HUMANISED WRITING RULES USED (from Wikipedia's "Signs of AI writing" guide + the playbook):
  No em dashes. None of "it's important to note", "game-changer", "unlock", "dive in", "in today's world",
  "seamless", "robust", "leverage", "elevate", "testament". No tidy groups of three on every line.
  Contractions. Plain words. A few half-sentences, the way people talk. Real opinions, including where the
  tool is annoying. Specific details (the exact field names, the exact warning screen, the exact limit).

REAL ASSETS / FILMING:
  The Apps Script is in this folder: lead_reply.gs (copy-paste ready, goes in the description too).
  Every [[RESULT ...]] is a number we only get by running the test on camera. Do NOT fill them in by guessing.

CHANNEL RULES:
  Every number is sourced (SOURCES at the bottom). The example business and message are labelled as an example.
-->

## open | Quotes while you sleep
<!-- VISUAL: REC: a phone lock screen, the clock reads 23:04. Chip in the corner: "DEMO". A quote request form is filled in on a second phone; the thumb hits "Get my quote". Stopwatch starts. -->
It's four minutes past eleven at night.
Someone wants a new garden fence, so they ask three fencing companies for a quote.
<!-- VISUAL: the customer's phone buzzes. Stopwatch freezes at [[RESULT hook reply time]]. The email slides down. -->
And before they've even put the phone down... it buzzes.
One of them has already replied.
<!-- VISUAL: zoom into the email; marker circles each part as it's read. -->
Their name.
The job they asked about.
A rough price.
And exactly when they'll get a call.
<!-- VISUAL: cut to the owner's phone on a dark bedside table. It lights up once: "New lead: Sam. Garden fence. Call". -->
Nobody at that company typed a word of it.
The owner's asleep.
<!-- VISUAL: two more phones appear, labelled "Company B" and "Company C". Their screens stay dark. Caption: "seen tomorrow, 8:30?". -->
The other two companies?
They'll see the enquiry tomorrow, over breakfast.
By then, the first one has already called.
<!-- VISUAL: title card. "Free. About 30 minutes. No code to write." -->
I'm going to build that exact system with you, step by step.
It's free, it takes about half an hour, and you won't write a single line of code.
But first, the tool most people use for this has a delay that nobody mentions.
And I timed it.

## clock | Why the first hour decides it
<!-- VISUAL: PIC: HBR article header "The Short Life of Online Sales Leads" (2011). Highlight the authors line. -->
A few years ago, researchers writing in Harvard Business Review sent test enquiries to the websites of more than two thousand American companies.
Then they waited to see who'd reply, and how fast.
<!-- VISUAL: CNT 23% on paper, the word "never" in red marker. -->
Twenty-three percent never replied at all.
Not slowly. Never.
<!-- VISUAL: BAR: "within an hour" vs "an hour later": ~7x. Then "24 hours or more": 60x+. Source chip. -->
And in the same research, companies that tried to reach a lead within an hour were nearly seven times more likely to have a real conversation with them than companies that tried an hour later.
Wait a whole day, and the gap was more than sixty times.
Think about what you do when you want a quote.
You don't fill in one form.
You fill in three.
And whoever gets back to you first has already got your attention before the other two have even seen your name.
So the goal isn't a perfect reply.
It's a reply that lands while they're still holding their phone.

## trap | The fifteen-minute trap
<!-- VISUAL: REC: Zapier editor. Trigger: Google Forms "New Form Response". Action: Gmail "Send Email". Zap turned on. -->
Here's what most people try first.
I connected the same form to Zapier, on the free plan, and told it to email the customer back the moment a new form comes in.
Two steps. Took about ten minutes.
Submitted the form again.
<!-- VISUAL: stopwatch running. Sam's inbox stays empty. Owner's phone stays empty. -->
And waited.
And waited.
<!-- VISUAL: stopwatch stops at [[RESULT round 2 time]]. Sam's inbox: the auto-reply lands. -->
The reply arrived after [[RESULT round 2 time]].
Here's why.
<!-- VISUAL: CROP: Zapier help page sentence: "If you're on a Free plan, Zapier will check your trigger app for new data every 15 minutes." Highlight "every 15 minutes". -->
On Zapier's free plan, a lot of triggers don't watch your form.
They check it.
Every fifteen minutes.
Zapier says so on its own help page.
<!-- VISUAL: a little lightning-bolt icon circled in the editor. -->
The fast ones, they call instant triggers, have a little lightning bolt next to them.
If yours doesn't, the reply waits for the next check.
So your "instant" reply could be a quarter of an hour late.
<!-- VISUAL: the pricing table: Free 15 min, Professional 2 min. -->
You can pay for faster checks, from about twenty dollars a month.
Or you can do what I did, and cut the middleman out.

## form | The quote form
<!-- VISUAL: REC: forms.google.com, new blank form titled "Get a quote". -->
Here's the whole system, in one sentence.
A Google Form saves the request into a Google Sheet, and a small script inside that sheet sends the replies the second it lands.
No subscriptions. Just your normal Google account.
<!-- VISUAL: each field added on screen, with the "Required" toggle. "Service" is a dropdown. -->
Start with a new form.
Five questions, no more.
Name.
Phone.
Email.
"Service", as a dropdown with the jobs you actually do.
And "Details", for anything they want to tell you.
That dropdown is the clever bit.
Because you know what they picked, the reply can give them a rough price for that exact job.
Every extra question costs you enquiries, so if you're tempted to add "How did you hear about us?"... don't. Ask them on the phone.
<!-- VISUAL: field names zoomed: they must match the script exactly. -->
Type the names exactly like that, with the capital letters, because the script looks for them by name.
<!-- VISUAL: Responses tab → "Link to Sheets" → Create a new spreadsheet. -->
Now go to the Responses tab, click "Link to Sheets", and create a new spreadsheet.
That sheet is where everything happens from now on.
<!-- VISUAL: Send → embed code → pasted into a website builder; or the share link on a Google Business Profile button. -->
To put it on your website, click Send, then the angle brackets, and paste that code into your contact page.
No website?
The link works on its own. Put it in your Google profile, your Instagram bio, your email signature.

## message | The quote that sounds like you
<!-- VISUAL: a paper note, typed live. Label chip: "EXAMPLE BUSINESS". -->
Before we touch the script, write the reply.
This is the part people rush, and it's the only part the customer actually sees.
<!-- VISUAL: a bad auto-reply in a grey box: "Thank you for contacting us. Your enquiry is important to us. A member of our team will respond within 3-5 business days." Red marker strike-through. -->
Not this.
Everyone's had this email.
Nobody's ever felt better after reading it.
<!-- VISUAL: the good message types on, name, job and price filled in from the form. -->
<!-- ON SCREEN ONLY (not voiced): "Hi Sam, it's Dan from Oakline Fencing. Got your request for a garden fence. Most of our garden fence jobs come in at [[PRICE example range from the creator]], depending on the job. I'll ring you first thing tomorrow to get the details and give you a proper price. If it's urgent, call me on 07700 900123. Dan." -->
Something more like this.
Have a read.
<!-- VISUAL: margin notes in marker: "their name", "their job", "a real price range", "when you'll call", "a way to reach you now". -->
It uses their name.
It repeats what they asked for, so they know a person will read it.
It gives them a ballpark, which is the one thing they actually wanted.
It tells them exactly when you'll call.
And it gives them a way to reach you right now.
<!-- VISUAL: the price table in the script's settings: one line per service. -->
The prices come from a little table you fill in once.
One line per service.
Make them honest ranges, the kind you'd say on the phone, and always say a proper quote follows.
<!-- VISUAL: a red cross next to "I'm on a job right now". -->
One rule, though.
Only write things that are true whenever it gets sent.
Telling them you're on a job right now sounds lovely at two in the afternoon.
At eleven at night, it's a lie, and they'll know.
That's why the script checks the time.
Before five, it says you'll call later today.
After five, it says first thing tomorrow.
And don't pretend it isn't automatic.
It doesn't need to fool anyone.
It needs to arrive first.
Then you keep the promise in it.

## script | Fifty lines you copy and paste
<!-- VISUAL: REC: in the Sheet, Extensions → Apps Script. Empty editor. -->
Back in the sheet, click Extensions, then Apps Script.
This opens a little code editor that's built into every Google account.
<!-- VISUAL: the code pasted in; the config block at the top glows. -->
Delete whatever's in there and paste in the script.
It's in the description, free, nothing to sign up for.
You only touch the part at the top.
Your business name.
Your first name.
Your phone number.
And a price range for each service in your dropdown.
<!-- VISUAL: Triggers (clock icon) → Add Trigger → onLead → From spreadsheet → On form submit → Save. -->
Then click the little clock on the left.
That's Triggers.
Add a trigger, pick "onLead", then "From spreadsheet", then "On form submit".
Save.
<!-- VISUAL: the real Google warning screen: "Google hasn't verified this app". Arrow to "Advanced", then "Go to project (unsafe)". -->
Now Google is going to try to scare you.
A big warning says Google hasn't verified this app.
That's normal for a script you wrote yourself, in your own account.
It isn't some stranger's app.
It's yours, and nobody else can see it.
Click Advanced, go to the project, and allow it to send email as you.
<!-- VISUAL: the trigger list shows one line: onLead, On form submit. -->
That's the reply done.
But an email to the customer is only half of it.
You still need to know.

## alert | Your phone buzzes
<!-- VISUAL: REC: phone home screen, the free ntfy app installed, "Subscribe to topic". -->
For the alert I'm using a free app called notify. It's spelled N T F Y.
It's open source, it's on Android and iPhone, and you don't need an account.
<!-- VISUAL: topic name typed: a long random string. Label: "make yours long and random, anyone who knows the name can read it". -->
Install it, tap subscribe, and make up a topic name.
Make it long and random, like a password, because anyone who guesses the name can read your alerts.
<!-- VISUAL: back in Apps Script, the same topic name pasted into the config. -->
Paste that same name into the top of the script.
Now when a form comes in, your phone shows who it is, their number, and what they need.
<!-- VISUAL: the notification with a "Call Sam" button; tap → phone dialler opens with the number. [[RESULT confirm the Call button opens the dialler on iPhone and Android]] -->
And there's a button on the notification that calls them straight back.
One tap.
You can be talking to them before they've even closed the browser tab.
That's the real goal.
The email is just there to hold the door open until you get to the phone.

## nudge | For when life gets in the way
<!-- VISUAL: the Sheet with a new column "Contacted" full of tickboxes, and a column "Nudged". -->
Here's what happens in real life, though.
The alert comes in while you're up a ladder.
You mean to call back.
Then it's Thursday.
<!-- VISUAL: Insert → Tick box on the Contacted column. -->
So add two columns to the sheet.
"Contacted", with tickboxes, and "Nudged".
When you've spoken to someone, tick the box.
That's your only job.
<!-- VISUAL: a second trigger: nudge, time-driven, every hour. -->
Then add a second trigger.
Choose "nudge", time-driven, every hour.
<!-- VISUAL: the nudge email to the customer, and a second phone alert to the owner: "Still not contacted: Sam, 24h". -->
If a box is still empty after twenty-four hours, the script does two things.
It sends the customer one short, polite message, just making sure your first one didn't get lost.
And it buzzes your phone again, with their name on it.
Once.
Not every hour.
Nobody wants to be chased by a robot, and you don't want to be nagged by one either.

## rematch | The rematch
<!-- VISUAL: the same quote form as the opening. Stopwatch reset. Two phones side by side. -->
Right.
Same form.
Same garden fence.
Get my quote.
<!-- VISUAL: hold. Stopwatch stops at [[RESULT round 3 customer email time]] when Sam's email lands, and the owner's alert at [[RESULT round 3 alert time]]. -->
[[RESULT react to the real time, e.g. "There it is." Keep it short.]]
<!-- VISUAL: three-row scoreboard on paper: "You: tonight?", "Zapier free: [[RESULT round 2 time]]", "This: [[RESULT round 3 time]]". -->
Replying yourself: whenever you happen to check your email.
Zapier's free plan: [[RESULT round 2 time]].
This: [[RESULT round 3 time]].
Same form, same customer.
The only thing that changed is who got there first.

## limits | What it won't do
<!-- VISUAL: a plain paper list, ticked and crossed as each line is read. -->
Before you set it up, the honest bits.
A free Gmail account can send emails to about a hundred people a day from a script.
If you're getting more than a hundred enquiries a day, first of all, congratulations, and second, you'll want a Google Workspace account, which gives you fifteen hundred.
<!-- VISUAL: email landing in Promotions or Spam; arrow to "add to contacts" line in the message. -->
The first reply might land in someone's spam folder.
Sending it from your normal Gmail address, in plain text, with no links, gives it the best chance.
<!-- VISUAL: Twilio pricing page, US SMS line. -->
And it's email, not a text message.
You can add texts with a service like Twilio, which costs about a cent per message in the US.
But in the US there's registration paperwork before a business can send texts, and that's a whole video on its own.
Get the email version working first.
It already beats most of your competitors.
<!-- VISUAL: the scoreboard again, and the owner's phone with the "Call Sam" button. -->
And none of this closes the job for you.
It just makes sure you're the one they're talking to when it gets closed.

## end | First
<!-- VISUAL: the form, the two phones, the ticked box in the sheet. Slow push in. -->
So here's your half hour.
One form.
One price table.
One message in your own words.
One script.
One app on your phone.
<!-- VISUAL: end card: the next video (booking deposits: "Stop No-Shows"). -->
Next time someone asks three businesses for a quote, two of them will see it tonight.
You'll have already called.
Your customer doesn't need you to be fast.
They need you to be first.

<!--
SOURCES (go in the description):
- Oldroyd, McElheran & Elkington, "The Short Life of Online Sales Leads", Harvard Business Review, March 2011
  (2,241 US companies; 23% never responded; within an hour ~7x more likely to qualify the lead than an hour later,
  60x+ vs 24 h or more). Summaries: https://inc.com/tommy-mello/harvard-study-says-this-is-how-long-you-should-wait-to-respond-to-a-customer.html
  https://scholarsarchive.byu.edu/facpub/9711
- Zapier help, "How Zap triggers work": Free plan polls every 15 minutes; instant triggers have a lightning bolt.
  https://help.zapier.com/hc/en-us/articles/8496244568589 · pricing: https://zapier.com/pricing (Professional from $19.99/mo billed annually)
- Google Apps Script quotas: 100 email recipients/day (consumer), 1,500 (Workspace).
  https://developers.google.com/apps-script/guides/services/quotas
- ntfy (free, open source push notifications): https://ntfy.sh · https://docs.ntfy.sh
- Twilio US SMS: $0.0083 per segment + carrier fees; US A2P 10DLC registration required.
  https://www.twilio.com/en-us/sms/pricing/us
- Wikipedia: "Signs of AI writing" (used for the humanised-writing pass, not quoted in the video).
CHECK BEFORE FILMING: Zapier free plan limits and whether the Google Forms trigger shows the lightning bolt;
re-check prices on the day.
-->
