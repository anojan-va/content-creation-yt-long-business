// Runs the real lead_reply.gs outside Google: Gmail and the Sheet are stand-ins (captured, not sent), ntfy alerts are really sent.
const fs = require('fs'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process');
const SRC = path.join(__dirname, '../../lead_reply.gs');
const LEAD = { Name: 'Sam Lee', Phone: '07700 900456', Email: 'sam@example.com', Service: 'Garden fence', Details: 'about 20 metres' };
exports.run = (fn, topic, hour = 23) => {
  const mails = [], marks = [];
  class D extends Date { getHours() { return hour; } }
  const row = [new Date(Date.now() - 25 * 3600e3), ...Object.values(LEAD), false, ''];
  const rows = [['Timestamp', ...Object.keys(LEAD), 'Contacted', 'Nudged'], row];
  const ctx = { Date: D, MailApp: { sendEmail: (to, subject, body) => mails.push({ to, subject, body }) },
    UrlFetchApp: { fetch: (u, o) => execFileSync('curl', ['-sSf', '-m', '20', ...Object.entries(o.headers).flatMap(([k, v]) => ['-H', `${k}: ${v}`]), '--data-binary', o.payload, u]) },
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheets: () => [{ getDataRange: () => ({ getValues: () => rows }), getRange: () => ({ setValue: v => marks.push(v) }) }] }) } };
  vm.runInNewContext(fs.readFileSync(SRC, 'utf8') + `;SETTINGS.topic=${JSON.stringify(topic)};` +
    (fn === 'onLead' ? `onLead({namedValues:${JSON.stringify(Object.fromEntries(Object.entries(LEAD).map(([k, v]) => [k, [v]])))}})` : 'nudge()'), ctx);
  return { mails, marks };
};
