// Clips drawn from our own script's real output: hook (DEMO animation), code views, follow-up text. -> rec/*.mp4
//   node rec/src/make_drawn.cjs [--stills <existing dir>] [--only code_topic,hook]      PRICE is a blank until the creator gives a real range.
const fs = require('fs'), path = require('path'), vm = require('vm'), { spawn, execFileSync } = require('child_process');
const { chromium } = require('playwright');
const R = path.join(__dirname, '..'), FPS = 30, PRICE = '£___ to £___';
const TOPIC = fs.readFileSync(path.join(__dirname, 'topic.txt'), 'utf8').trim();
const src = fs.readFileSync(path.join(R, '../lead_reply.gs'), 'utf8').replaceAll('[[your range]]', PRICE);
const mails = [], alerts = [];
class Late extends Date { getHours() { return 23; } }
const row = [new Date(Date.now() - 9e7), 'Sam Lee', '07700 900456', 'sam@example.com', 'Garden fence', 'about 20 metres', false, ''];
vm.runInNewContext(src + `;onLead({namedValues:{Name:['Sam Lee'],Phone:['07700 900456'],Email:['sam@example.com'],Service:['Garden fence'],Details:['about 20 metres']}});nudge()`, {
  Date: Late, MailApp: { sendEmail: (to, subject, body, o) => mails.push({ subject, body, name: o.name }) }, UrlFetchApp: { fetch: (u, o) => alerts.push(o) },
  SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheets: () => [{ getDataRange: () => ({ getValues: () => [['Timestamp', 'Name', 'Phone', 'Email', 'Service', 'Details', 'Contacted', 'Nudged'], row] }), getRange: () => ({ setValue() {} }) }] }) } });
const A = alerts[0], alert = { title: A.headers.Title, body: A.payload, action: A.headers.Actions.split(',')[1].trim() };
const cfg = src.slice(src.indexOf('const SETTINGS'), src.indexOf('function onLead')).trimEnd().split('\n').map(l => l.replace(/\s+\/\/.*$/, ''));
const edit = (keys, t, d) => { const line = cfg.findIndex(l => l.includes(keys[0])), p = keys.map((k, j) => cfg[line + j].match(/^(.*: ')(.*)(',?)$/)); return { line, t, d, pre: p.map(x => x[1]), lines: p.map(x => x[2]), post: p.map(x => x[3]) }; };
const topicEdit = { ...edit(['topic:'], 1.0, 1.4), lines: [TOPIC] };
const JOBS = [
  ['hook', 'hook.html', 23.8, { mail: mails[0], alert, marks: [{ text: 'Sam', t: 14.0 }, { text: 'a garden fence', t: 14.7 }, { text: PRICE, t: 16.0 }, { text: 'first thing tomorrow', t: 17.4 }] }, [1.5, 7.4, 9.9, 12, 18.5, 20.8, 23]],
  ['code_paste', 'code.html', 8, { mode: 'paste', code: src, size: 24, label: 'lead_reply.gs · link in the description' }, [1, 2.5, 7.5]],
  ['code_fill', 'code.html', 9.1, { mode: 'fill', code: cfg.join('\n'), size: 40, label: 'Example business', edits: [edit(['business:'], 2.6, .7), edit(['me:'], 3.7, .4), edit(['myPhone:'], 4.6, .8), edit(["'Garden fence'", "'Gate'"], 5.9, 1)] }, [2, 8]],
  ['code_topic', 'code.html', 4.2, { mode: 'topic', code: cfg.join('\n'), size: 40, label: 'Same topic name as in ntfy', edits: [topicEdit] }, [3.5]],
  ['followup', 'mail.html', 7.3, mails[1], [6]],
];
(async () => {
  const si = process.argv.indexOf('--stills'), dir = si > 0 && process.argv[si + 1];
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const oi = process.argv.indexOf('--only'), only = oi > 0 && process.argv[oi + 1].split(',');
  const work = [];
  for (const [n, h, d, s, st] of JOBS) { if (only && !only.includes(n)) continue; const N = Math.ceil(d * FPS), P = dir ? 1 : n === 'hook' ? 3 : 1; for (let k = 0; k < P; k++) work.push({ n, h, s, st, k, a: Math.floor(N * k / P), z: Math.floor(N * (k + 1) / P), f: path.join(R, `_${n}_${k}.mp4`) }); }
  const all = [...work];
  await Promise.all(Array.from({ length: 4 }, async () => { let w; while (w = work.shift()) {
    const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); p.on('pageerror', e => { console.error(w.n, e.message); process.exitCode = 1; });
    await p.goto('file://' + path.join(R, 'pages', w.h)); await p.evaluate(s => window.build(s), w.s); await p.evaluate(() => { window.renderAt(1); return document.fonts.ready; }); await p.waitForTimeout(200);
    if (dir) { for (const t of w.st) { await p.evaluate(t => window.renderAt(t), t); await p.screenshot({ path: `${dir}/st_${w.n}_${String(t).padStart(4, '0')}.png` }); } await p.close(); continue; }
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-pix_fmt', 'yuv420p', w.f]);
    for (let i = w.a; i < w.z; i++) { await p.evaluate(t => window.renderAt(t), i / FPS); const buf = await p.screenshot({ type: 'jpeg', quality: 93 }); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); }
    ff.stdin.end(); await new Promise(r => ff.on('close', r)); await p.close(); } }));
  await b.close(); if (dir) return;
  for (const n of new Set(all.map(w => w.n))) { const parts = all.filter(w => w.n === n).map(w => w.f), l = path.join(R, `_${n}.txt`);
    fs.writeFileSync(l, parts.map(x => `file '${x}'`).join('\n')); execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', l, '-c', 'copy', path.join(R, n + '.mp4')]); [...parts, l].forEach(x => fs.unlinkSync(x)); console.log(n); }
})();
