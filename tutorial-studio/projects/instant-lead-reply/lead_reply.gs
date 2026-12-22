// Instant lead reply: Google Form -> Sheet -> this script. Free, runs in your own Google account.
// Setup: Sheet > Extensions > Apps Script > paste this > edit SETTINGS > Triggers:
//   onLead : From spreadsheet, On form submit      nudge : Time-driven, Hour timer, Every hour
// Form questions must be named exactly: Name, Phone, Email, What do you need?
// Add two columns to the sheet: Contacted (tick boxes) and Nudged.
const SETTINGS = {
  business: 'Oakline Fencing',          // example business
  me: 'Dan',
  myPhone: '07700 900123',
  callBy: 'before six today',
  topic: 'change-me-long-random-topic', // same topic as in the ntfy app
};

function onLead(e) {
  const v = k => ((e.namedValues[k] || [''])[0] || '').trim();
  const name = v('Name'), phone = v('Phone'), email = v('Email'), need = v('What do you need?');
  const first = name.split(' ')[0] || 'there';
  if (email) MailApp.sendEmail(email, `Got your message, ${first}`,
    `Hi ${first}, it's ${SETTINGS.me} from ${SETTINGS.business}. Got your message about ${need || 'your enquiry'}. ` +
    `I'll ring you on the number you gave me ${SETTINGS.callBy}. If it's urgent, call me on ${SETTINGS.myPhone}.\n\n${SETTINGS.me}`,
    { name: `${SETTINGS.me} at ${SETTINGS.business}` });
  alert(`New lead: ${name}`, `${phone}\n${need}`, phone, first);
}

function nudge() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  const rows = sh.getDataRange().getValues(), head = rows[0];
  const c = h => head.indexOf(h);
  const day = 24 * 60 * 60 * 1000;
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    if (row[c('Contacted')] === true || row[c('Nudged')] || Date.now() - new Date(row[c('Timestamp')]) < day) continue;
    const first = String(row[c('Name')]).split(' ')[0] || 'there', email = row[c('Email')];
    if (email) MailApp.sendEmail(email, `Following up, ${first}`,
      `Hi ${first}, just making sure my last message didn't get lost. If you still need a hand, ` +
      `reply here or call me on ${SETTINGS.myPhone}, whichever's easier.\n\n${SETTINGS.me}`,
      { name: `${SETTINGS.me} at ${SETTINGS.business}` });
    alert(`Still not contacted: ${row[c('Name')]}`, `${row[c('Phone')]}\n24 hours since they asked`, String(row[c('Phone')]), first);
    sh.getRange(r + 1, c('Nudged') + 1).setValue(new Date());
  }
}

function alert(title, body, phone, first) {
  const headers = { Title: title, Priority: 'high', Tags: 'telephone_receiver' };
  if (phone) headers.Actions = `view, Call ${first}, tel:${phone.replace(/[^\d+]/g, '')}`;
  UrlFetchApp.fetch(`https://ntfy.sh/${SETTINGS.topic}`, { method: 'post', payload: body, headers, muteHttpExceptions: true });
}
