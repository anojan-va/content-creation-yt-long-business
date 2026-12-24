// REAL recording of ntfy's web app (ntfy.sh/app, phone-sized window, no account): subscribe, then the two alerts that
// lead_reply.gs itself sends (run_script.cjs; fictional test lead). -> rec/ntfy_subscribe.mp4, ntfy_alert.mp4, ntfy_nudge.mp4
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require('playwright'); const { run } = require('./run_script.cjs');
const R = path.join(__dirname, '..'), TOPIC = fs.readFileSync(path.join(__dirname, 'topic.txt'), 'utf8').trim();
const W = 380, H = 510, X = 380, Y = 30, PW = 760, PH = 1020, sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2 }), p = await c.newPage(); p.setDefaultTimeout(9000);
  // still background: the video's paper + a rounded frame shadow
  const bg = await b.newPage({ viewport: { width: 1920, height: 1080 } }); await bg.goto('file://' + path.join(R, 'pages/base.css').replace('base.css', 'mail.html'));
  await bg.evaluate(([x, y, w, h]) => { document.body.innerHTML = `<div style="position:absolute;left:${x - 12}px;top:${y - 12}px;width:${w + 24}px;height:${h + 24}px;background:#1b1a17;border-radius:36px;box-shadow:0 30px 80px rgba(60,45,20,.35)"></div>`; }, [X, Y, PW, PH]);
  const tmp = fs.mkdtempSync(path.join(R, '.ntfy-')); await bg.screenshot({ path: tmp + '/bg.png' });
  await bg.evaluate(([w, h]) => { document.documentElement.style.background = '#000'; document.body.style.background = '#000'; document.body.innerHTML = `<div style="position:absolute;left:0;top:0;width:${w}px;height:${h}px;background:#fff;border-radius:26px"></div>`; }, [PW, PH]);
  await bg.screenshot({ path: tmp + '/mask.png', clip: { x: 0, y: 0, width: PW, height: PH } }); await bg.close();
  const tap = async loc => { const q = await loc.boundingBox(); await p.evaluate(([x, y]) => { const d = document.createElement('div'); d.style.cssText = `position:fixed;left:${x - 22}px;top:${y - 22}px;width:44px;height:44px;border-radius:50%;background:rgba(31,111,235,.35);border:3px solid #1f6feb;z-index:99999;pointer-events:none`; document.body.append(d); d.animate([{ transform: 'scale(1.5)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: .4 }, { transform: 'scale(.7)', opacity: 1, offset: .6 }, { transform: 'scale(1.4)', opacity: 0 }], 700).onfinish = () => d.remove(); }, [q.x + q.width / 2, q.y + q.height / 2]); await sleep(380); };
  const cdp = await c.newCDPSession(p);
  const rec = async (name, dur, fn) => {
    const fr = []; const on = async e => { fr.push([e.metadata.timestamp, Buffer.from(e.data, 'base64')]); await cdp.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {}); };
    cdp.on('Page.screencastFrame', on); await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 95, everyNthFrame: 1 }); await sleep(150);
    const t0 = Date.now(); await fn(); await sleep(Math.max(0, dur * 1000 - (Date.now() - t0))); await cdp.send('Page.stopScreencast'); cdp.off('Page.screencastFrame', on);
    const s0 = t0 / 1000; let l = 'ffconcat version 1.0\n';
    const first = Math.max(0, fr.findLastIndex(f => f[0] <= s0)), use = fr.slice(first);
    use.forEach(([ts, buf], i) => { const f = `${tmp}/${name}_${i}.jpg`; fs.writeFileSync(f, buf); const a = Math.max(ts, s0), z = i + 1 < use.length ? use[i + 1][0] : s0 + dur; l += `file '${f}'\nduration ${Math.max(.001, z - a).toFixed(4)}\n`; });
    l += `file '${tmp}/${name}_${use.length - 1}.jpg'\n`; fs.writeFileSync(`${tmp}/${name}.txt`, l);
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-loop', '1', '-framerate', '30', '-i', tmp + '/bg.png', '-f', 'concat', '-safe', '0', '-i', `${tmp}/${name}.txt`, '-loop', '1', '-framerate', '30', '-i', tmp + '/mask.png',
      '-filter_complex', `[1:v]fps=30,scale=${PW}:${PH}:flags=lanczos,format=yuv444p[v];[2:v]format=gray[m];[v][m]alphamerge[a];[0:v][a]overlay=${X}:${Y}:eof_action=repeat,format=yuv420p`, '-t', String(dur), '-r', '30', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', path.join(R, name + '.mp4')]);
    console.log(name, use.length, 'frames');
  };
  await p.goto('https://ntfy.sh/app'); await p.waitForTimeout(2500);
  const menu = p.locator('[aria-label="Show menu"]'); await menu.click(); await p.waitForTimeout(500);
  await p.locator('[aria-label="Close"]:visible').first().click().catch(() => {}); // the browser-notifications banner
  await p.locator('text=Subscribe to topic').last().scrollIntoViewIfNeeded(); await p.waitForTimeout(500);
  await rec('ntfy_subscribe', 4.2, async () => {
    await sleep(500); const s = p.locator('text=Subscribe to topic').last(); await tap(s); await s.click(); await sleep(350);
    await p.locator('[role=dialog] input[type=text]').first().pressSequentially(TOPIC, { delay: 55 }); await sleep(250);
    const k = p.locator('[role=dialog] button', { hasText: /^subscribe$/i }); await tap(k); await k.click(); });
  await p.waitForTimeout(1500); await p.reload(); await p.mouse.move(W / 2, H - 90); await p.waitForTimeout(2500); // reload = the menu closes
  const box = {};
  await rec('ntfy_alert', 16, async () => { const t = Date.now(); await sleep(350); const pr = run('onLead', TOPIC); void pr;
    const btn = p.locator('text=/^Call Sam$/i').first(); await btn.waitFor(); box.alertAt = (Date.now() - t) / 1000;
    for (const [k, q] of [['title', 'text=/New lead/'], ['phone', 'text=/07700 900456/'], ['btn', 'text=/^Call Sam$/i']]) box[k] = await p.locator(q).first().boundingBox();
    await sleep(Math.max(0, 9150 - (Date.now() - t))); await tap(btn); });
  await p.reload(); await p.waitForTimeout(1500); // clear the first alert so the second one is on its own
  await p.locator('[aria-label*="lete"], [aria-label*="ismiss"], [aria-label*="lear"]').first().click().catch(e => console.log('no clear button')); await p.mouse.move(W / 2, H - 90); await p.waitForTimeout(6000);
  await rec('ntfy_nudge', 6.5, async () => { const t = Date.now(); await sleep(150); run('nudge', TOPIC); await p.locator('text=/Still not contacted/').first().waitFor(); box.nudgeAt = (Date.now() - t) / 1000; });
  fs.writeFileSync(path.join(__dirname, 'ntfy_boxes.json'), JSON.stringify({ note: 'CSS px in the phone window; frame px = X + 2*x, Y + 2*y', X, Y, ...box }, null, 1)); console.log(JSON.stringify(box));
  await b.close(); fs.rmSync(tmp, { recursive: true });
})().catch(e => { console.error(e.message.slice(0, 500)); process.exit(1); });
