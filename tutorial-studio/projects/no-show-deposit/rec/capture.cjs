// Real page captures for the video -> assets/pages/*.png + *.json (box of the text we point at). node rec/capture.cjs
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const O = path.join(__dirname, '../assets/pages');
const J = [
 ['caterer', 'https://thecaterer.com/news/sven-hanson-britt-deposit-reservations-trial', ['Dropping deposit to £5 quickly led to no-shows']],
 ['canteen', 'https://www.thestaffcanteen.com/News/we-re-putting-our-deposit-back-up-to-50-maybe-more', ['putting our deposit back up to £50', 'first no-show within a week', 'worth the paper']],
 ['calprice', 'https://cal.com/pricing', ['Accept Stripe & PayPal payments', 'Free forever']],
 ['calfee', 'https://cal.com/features/no-show-fees', ['Charge for the call they missed', 'Card held', 'Charge no-show fee', 'Collect no-show fee']],
 ['calpaid', 'https://cal.com/help/bookings/paid-bookings', ['Collect payment on booking', 'Refund policy']],
 ['calwf', 'https://cal.com/help/workflows', ['Example use cases', 'Reminder emails always include links']],
 ['calcred', 'https://cal.com/help/workflows/credits', ['No free credits']],
 ['stripe', 'https://docs.stripe.com/refunds', ['processing fees from the original transaction']],
 ['barts', 'https://www.gov.uk/government/publications/reducing-missed-hospital-appointments-using-text-messages/a-zero-cost-way-to-reduce-missed-hospital-appointments', ['Not attending costs NHS', 'reduced missed appointments from 11.1%', 'Table 1']],
 ['closed', 'https://thecaterer.com/news/sven-hanson-britt-oxeye-restaurant-closes', ['permanently closes']],
];
(async () => { const b = await chromium.launch(); const q = [...J];
 await Promise.all([0,1,2,3].map(async () => { let j; while (j = q.shift()) { const [n, u, tx] = j, p = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
  try { await p.goto(u, { waitUntil: 'domcontentloaded', timeout: 30000 }); await p.waitForTimeout(3000);
   for (const l of ['Reject all','Reject All','Decline','Accept all','Accept All','Reject additional cookies','Only necessary']) { const e = p.getByRole('button', { name: l, exact: true }).first(); if (await e.isVisible().catch(()=>0)) { await e.click().catch(()=>{}); break; } }
   await p.waitForTimeout(600); const boxes = {}; for (const t of tx) { const e = p.getByText(t).first(); boxes[t] = await e.evaluate(x => { const r = x.getBoundingClientRect(); return [r.x, r.y + scrollY, r.width, r.height].map(Math.round); }, null, { timeout: 2500 }).catch(() => null); }
   const h = Math.min(5200, await p.evaluate(() => document.documentElement.scrollHeight)); await p.screenshot({ path: `${O}/${n}.png`, clip: { x: 0, y: 0, width: 1280, height: h }, fullPage: true });
   fs.writeFileSync(`${O}/${n}.json`, JSON.stringify({ url: u, h, boxes }, null, 1)); console.log(n, h, JSON.stringify(boxes));
  } catch (e) { console.log(n, 'ERR', e.message.slice(0, 160)); } await p.close(); } })); await b.close(); })();
