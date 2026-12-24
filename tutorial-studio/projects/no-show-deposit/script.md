# He Cut His Deposit From £50 to £5. Then the No-Shows Started.

<!--
DRAFT v1. Topic: stopping no-shows with a deposit, built on screen.

LAST LINE (written first): "Put something small in the diary that both of you would hate to lose."

FORMAT (not like raise-your-prices or instant-lead-reply):
  We follow ONE appointment, a dog called Bear, Thursday at two o'clock, from the moment it's booked until the
  chair is either full or empty. Chapters are moments on the clock. The set-up is done along the way, at the
  moment each piece matters, so there's no "step 1, step 2" and no recap list at the end.
  Bear, the spaniels and the groomer are an example, said out loud in the script and labelled on screen.

EDIT PLAN (own look, do not reuse the paper-and-sticky-note scenes):
  One long camera move. The whole video is a single wide appointment diary lying on a desk; the camera slides
  along the week towards Thursday 2:00 and never cuts back to a title card. Screen recordings open INSIDE the
  diary page, at the slot we're standing on. A small clock in the corner counts down (9 days, 3 days, 0:00).
  Hard cut only twice: to the restaurant (real press headlines) and to the day-care study (the real table).
  Music: one light track that stops dead at 2:00 pm. No whooshes, no stamps, no captions that bounce.

REAL ASSETS TO FILM: see the list at the bottom.
-->

## chef | The five pound mistake
<!-- VISUAL: the real Caterer headline: "Sven-Hanson Britt: Dropping deposit to £5 quickly led to no-shows". Slow push in. -->
There's a chef in London who thought his deposit was scaring people off.
He was charging fifty pounds to hold a booking.
And you can see why he'd worry, because fifty quid is a lot to ask from someone who hasn't tasted anything yet.
So he ran a test.
Three months at fifty pounds.
Then he dropped it to five.
<!-- VISUAL: two plain diary pages side by side, £50 and £5. The £50 page: every table filled. -->
At fifty, he didn't have a single no-show.
A few people had real emergencies, and they rebooked.
At five, the cancellations went up, and he had his first no-show within a week.
Same food, same chef, same street.
Here's what got me, though.
The cheap deposit didn't bring in any more bookings.
The number was the same as before, so the fifty pounds had never been scaring anyone off.
<!-- VISUAL: the Staff Canteen headline: "We're putting our deposit back up to £50, maybe more". -->
He put it straight back up.
I've been thinking about that five pounds all week, because it's exactly what I'd have done.
You feel a bit bad asking for money, so you ask for a tiny bit.
And it turns out a tiny bit might be the worst amount you can pick.
I'll show you why, and we'll set up a booking page that gets it right.

## bear | Tuesday, nine days before
<!-- VISUAL: the diary. The camera finds Thursday, 2:00. Handwritten: "Bear, Newfoundland, full groom". Label: EXAMPLE BUSINESS. -->
To make this real, let's borrow a business.
Say you're a dog groomer.
I'm making this one up, but you'll recognise the week.
Thursday, two o'clock, you've got Bear.
Bear is a Newfoundland, which is less of a dog and more of a wet sofa, so you've blocked out the whole afternoon.
You've already turned down two spaniels for that slot.
Hold on to that, because it's the bit customers never see.
When Bear doesn't turn up, you don't lose one booking.
You lose Bear and both spaniels.
<!-- VISUAL: the two spaniels crossed out in pencil in the margin. -->
And right now, nine days out, Bear's owner has promised you nothing.
They tapped a button on their phone while the kettle boiled.
So this is where we start.

## card | The moment they book
<!-- VISUAL: REC inside the diary slot: cal.com, free account, new event "Full groom, large dog", 3 hours. -->
I'm using Cal dot com, because taking payments is included on the free plan for one person.
Make an account, make an event, call it what it is, and set the length.
Then connect Stripe, which is the bit that handles the cards.
<!-- VISUAL: REC: Payments & Seats, Stripe on, the "Payment option" menu open on its two choices. -->
Now open Payments and Seats, and you'll see a choice that matters more than anything else on this page.
You can collect payment on booking.
Or you can charge a no-show fee.
They sound the same, and they feel completely different to the customer.
The first one takes the money today, so that's your deposit.
<!-- VISUAL: a test booking with a card; the badge reads "Card held". -->
The second one takes their card details and charges nothing, unless they don't turn up.
You open the booking, mark them as a no-show, and press a button to charge it.
I was all ready to tell you to use that one, because it's kinder.
Then I read what the chef said about it.
<!-- VISUAL: his quote, highlighted on the Staff Canteen page. -->
He'd had cancelled cards and angry emails, and he said being able to charge the card on file "isn't really worth the paper it's written on".
So I'd keep the saved card for regulars, people you'd trust to pay anyway.
For someone new, or a job that eats your whole afternoon, take the deposit up front.
<!-- VISUAL: REC: price typed in, refund policy "If cancelled", number of days before. -->
Whichever you pick, set the refund rule underneath.
I'd let people cancel for free up to two days before, because two days gives you time to ring the spaniels back.
One thing nobody tells you, though.
<!-- VISUAL: Stripe docs line: processing fees from the original transaction aren't returned. -->
When you refund a deposit, Stripe doesn't give you its fee back.
In the US that's two point nine percent plus thirty cents, so on a twenty dollar deposit you're out about eighty-eight cents.
I can live with that.
Then there's the number itself.

## fine | Why small is dangerous
<!-- VISUAL: hard cut. The first page of "A Fine Is a Price", then the real Table 1 with the week 5 column lit up. -->
Back in the nineties, two economists worked with ten day-care centres in Israel that all had the same problem.
Parents kept picking their kids up late.
So six of them brought in a fine.
Ten shekels, which was a bit less than three dollars.
You'd think that would help.
<!-- VISUAL: a single hand-drawn line following the real averages: about 8 a week, then about 16. No bars, no counters. -->
Before the fine, each centre had about eight late parents a week.
During it, they had about sixteen.
It doubled.
Before, being late meant looking a tired teacher in the eye.
After, it cost three dollars, and three dollars is a bargain for another half an hour.
<!-- VISUAL: the line carries on, flat and high, after the fine is removed. -->
Then they scrapped the fine, and the parents kept coming late anyway.
Once you've put a price on something, it's very hard to take it off again.
<!-- VISUAL: slide back to the diary. A £5 note lies on Thursday 2:00. -->
That's a fine and yours is a deposit, so it isn't a perfect match, and the chef's test was one restaurant.
But they both point the same way.
If your deposit is so small that losing it feels like nothing, you've just sold people permission to stay at home.
So here's how I'd choose.
Think of the amount you'd actually get off the sofa for.
Then check that it covers a decent slice of what the empty slot costs you.
If you can say the number out loud to a customer without apologising, you've probably got it.

## words | The sentence above the button
<!-- VISUAL: REC: the booking page, the empty description box, cursor blinking. The text types in. -->
Before they pay, they'll read whatever you put above the button.
Most people paste in something that sounds like a parking ticket.
Try this.
"A big dog takes me three hours, and I turn others away to keep that time free for you. The deposit comes off your bill on the day. If something comes up, tell me two days before and you'll get it all back."
That's it.
You've told them what the money's for, where it goes, and how to get it back.
Anyone who was always going to turn up won't mind at all.
And if somebody does walk away at that point... well, you've found out nine days early, for free.
Do check the rules on deposits and cancellations where you live, and make sure people see yours before they pay.
If they ever dispute it with their bank, that page is your evidence.

## monday | Monday, three days before
<!-- VISUAL: the diary, the clock reads 3 days. REC opens in Monday 2 pm: Cal.com Workflows, trigger "before event starts, 3 days". -->
It's Monday, and Bear's owner has forgotten.
They're not being rude, they've just had a week.
So we want a reminder to go out now, on its own.
In Cal dot com that's under Workflows.
Most people set this to the day before, and I think that's a mistake.
We said they can cancel for free up to two days ahead.
If the reminder turns up after that, you've reminded them of a deposit they can't get back.
So send the first one three days before, while there's still time to do the right thing, and a short one the day before.
Reminder emails already carry links to reschedule or cancel, so you don't have to add those.
You can send texts too, but on the free plan you buy credits for them.
<!-- VISUAL: hard white screen, two SMS bubbles: the real Barts trial wording. Source on screen. -->
What you write in it matters, and I can show you how much.
A London hospital trust tried different reminder texts on its patients.
With the normal one, about eleven in a hundred people didn't show up.
Then they tested a version with one extra line.
It said that not attending costs the N H S about a hundred and sixty pounds.
The number who missed dropped to about eight.
They didn't charge anybody a penny, they just told them what it cost.
<!-- VISUAL: back to the diary. The reminder types into the workflow. -->
So tell yours.
"Looking forward to Thursday at two. I've kept three hours free for you. If you can't make it, tell me by tomorrow, you'll get your deposit back, and I'll offer the time to somebody else."
Now they know there's a person at the other end of it.

## two | Thursday, two o'clock
<!-- VISUAL: the camera arrives at Thursday 2:00. Music stops. The clock reads 0:00. Hold on the empty line for three full seconds. -->
Two o'clock.
<!-- VISUAL: a real test booking runs on the phone: [[RESULT film your own test: deposit paid, reminder received, booking marked]] -->
Most of the time, the door opens, and there's Bear, already dripping on your floor.
But say it's quarter past, and he isn't here.
Ring them first.
Before you touch the money, just ring.
Cars break down, and kids get sick.
If it's a good customer with a good reason, let them off, and tell them you're letting them off.
They'll remember that for years.
<!-- VISUAL: REC: Bookings, Past, "Mark as no-show", then "Collect no-show fee", the real confirmation box. -->
If they've simply not bothered, open the booking, mark it as a no-show, and charge the fee you both agreed to.
Don't write them an essay about it, because the system emails them for you.
And if it's the second time, they pay in full up front from now on, or they find another groomer.
<!-- VISUAL: a pencil list on the edge of the diary: "waiting list", two names (spaniels). -->
Then pick up the phone and try the spaniels.

## chair | The empty chair
<!-- VISUAL: one last slow slide back along the week, all the way to the moment of booking. -->
The chef's restaurant did close, a few months after he told people about that test.
I'm telling you because it's true, and because a deposit won't save a business on its own.
What it did do, for as long as it was fifty pounds, was fill the seats people had asked for.
<!-- VISUAL: the booking page, ready. The cursor rests on the price field. -->
So go and look at your diary for next week.
Find the slot that would hurt most if nobody came, and start with that one.
You don't have to do it for everybody.
Put something in there that both of you would hate to lose.

<!--
SOURCES (for the description):
- Oxeye, London (chef Sven-Hanson Britt), 2023: The Caterer, "Dropping deposit to £5 quickly led to no-shows", 17 Apr 2023
  https://thecaterer.com/news/sven-hanson-britt-deposit-reservations-trial
  The Staff Canteen: https://www.thestaffcanteen.com/News/we-re-putting-our-deposit-back-up-to-50-maybe-more
  Closure: https://thecaterer.com/news/sven-hanson-britt-oxeye-restaurant-closes (one restaurant, no control group: said in the script)
- Gneezy & Rustichini, "A Fine Is a Price", Journal of Legal Studies 29(1), 2000. https://rady.ucsd.edu/_files/faculty-research/uri-gneezy/fine.pdf
  10 centres, fine in 6. Our averages from Table 2, the six test centres: 8.0 late parents/week before, 16.4 during, 18.7 after.
  Fine NIS 10; $1 = about NIS 3.68, so about $2.70.
- Barts Health NHS Trust text trial, 11.1% to 8.4%:
  https://www.gov.uk/government/publications/reducing-missed-hospital-appointments-using-text-messages/a-zero-cost-way-to-reduce-missed-hospital-appointments
- Cal.com free plan takes Stripe payments: https://cal.com/pricing · options: https://cal.com/help/bookings/paid-bookings.md
  no-show fee: https://cal.com/features/no-show-fees · SMS credits: https://cal.com/help/workflows/credits.md
- Stripe fees: https://stripe.com/pricing · fees not returned on refunds: https://docs.stripe.com/refunds ($20 x 2.9% + $0.30 = $0.88)

FILM (creator, your own free Cal.com + Stripe test mode, about 30 minutes):
1. Create the event and connect Stripe.  2. Payments & Seats: both payment options, price, refund policy.
3. A test booking as the customer.  4. Workflow: 3 days before and 24 h before, email, our wording.
5. Bookings > Past: Mark as no-show, then Collect no-show fee.
CHECK WHILE FILMING: that the free plan lets you edit the reminder wording, and the current menu names.
-->
