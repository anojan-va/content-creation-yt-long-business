// Automated web & UI screenshot capture (1920x1080 / 2x retina) with popup/cookie dismissal.
//
// Single-shot mode:
//   node tools/screenshot_browser.mjs --url "https://example.com" --out projects/<slug>/assets/screenshots/shot_01.png [--scale 2] [--full-page] [--selector "#pricing"] [--wait 1500]
//
// Batch mode (from capture_list.json):
//   node tools/screenshot_browser.mjs --capture-list projects/<slug>/capture_list.json --project projects/<slug>
//
// Writes crisp PNGs and (in batch mode) projects/<slug>/assets/screenshots/manifest.json.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const require = createRequire(import.meta.url);

function loadPlaywright() {
  const candidates = [
    'playwright',
    path.join(REPO_ROOT, 'tutorial-studio/node_modules/playwright'),
    path.join(REPO_ROOT, 'aitrends-2d-studio/node_modules/playwright'),
    path.join(REPO_ROOT, 'whatif-3d-studio/node_modules/playwright'),
  ];
  for (const c of candidates) {
    try { return require(c); } catch {}
  }
  throw new Error('Playwright not found. Run ./setup.sh or npm install playwright in tutorial-studio/.');
}

function detectChromePath() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
  for (const p of ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/opt/pw-browsers/chromium']) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

export async function dismissPopups(page) {
  // 1. Click common cookie/consent/dismiss buttons if visible
  const buttonTexts = [
    'Accept all', 'Accept All', 'Accept cookies', 'Accept Cookies', 'I accept',
    'Agree', 'Allow all', 'Got it', 'OK', 'Dismiss', 'No thanks', 'Close',
  ];
  for (const text of buttonTexts) {
    try {
      const btn = page.locator(`button:visible:has-text("${text}"), a[role="button"]:visible:has-text("${text}")`).first();
      if (await btn.isVisible({ timeout: 150 }).catch(() => false)) {
        await btn.click({ timeout: 500 }).catch(() => {});
        await page.waitForTimeout(150);
      }
    } catch {}
  }

  // 2. Hide stubborn cookie overlays, newsletter modals, and chat widgets
  await page.evaluate(() => {
    const selectors = [
      '#onetrust-banner-sdk', '#onetrust-consent-sdk', '.onetrust-pc-dark-filter',
      '#CybotCookiebotDialog', '.qc-cmp2-container', '#truste-consent-track',
      '[id*="cookie-banner" i]', '[class*="cookie-banner" i]', '[class*="cookie-consent" i]',
      '[id*="cookie-consent" i]', '[aria-label*="cookie" i]',
      '#intercom-container', '.intercom-lightweight-app', '#hubspot-messages-iframe-container',
      '.crisp-client', '#drift-widget', '#tidio-chat', 'iframe[title*="chat" i]',
      '[class*="chat-widget" i]', '[id*="chat-widget" i]',
    ];
    for (const sel of selectors) {
      document.querySelectorAll(sel).forEach(el => {
        el.style.setProperty('display', 'none', 'important');
        el.style.setProperty('visibility', 'hidden', 'important');
      });
    }
    // Restore body scrolling if a modal locked it
    if (document.body) document.body.style.overflow = '';
    if (document.documentElement) document.documentElement.style.overflow = '';
  }).catch(() => {});
}

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const hasFlag = k => argv.includes('--' + k);

async function captureOne(browser, item, outPath) {
  const [vw, vh] = item.viewport || [1920, 1080];
  const scale = Number(item.scale ?? 2);
  const waitMs = Number(item.wait ?? 1500);
  const fullPage = Boolean(item.fullPage);
  const shouldDismiss = item.dismissPopups !== false;

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const ctx = await browser.newContext({
    viewport: { width: vw, height: vh },
    deviceScaleFactor: scale,
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  });
  const page = await ctx.newPage();
  const result = {
    id: item.id || path.basename(outPath, '.png'),
    url: item.url,
    file: outPath,
    viewport: [vw, vh],
    scale,
    fullPage,
    cropSelector: item.cropSelector || null,
    status: 'ok',
    capturedAt: new Date().toISOString(),
  };

  try {
    const resp = await page.goto(item.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    result.httpStatus = resp ? resp.status() : null;
    await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
    if (shouldDismiss) await dismissPopups(page);
    await page.evaluate(() => document.fonts?.ready).catch(() => {});
    await page.waitForTimeout(waitMs);
    if (shouldDismiss) await dismissPopups(page);

    if (item.cropSelector) {
      const loc = page.locator(item.cropSelector).first();
      await loc.scrollIntoViewIfNeeded({ timeout: 10000 }).catch(() => {});
      await page.waitForTimeout(300);
      await loc.screenshot({ path: outPath, animations: 'disabled' });
    } else if (item.clip) {
      const [x, y, width, height] = item.clip;
      await page.screenshot({ path: outPath, clip: { x, y, width, height }, animations: 'disabled' });
    } else {
      await page.screenshot({ path: outPath, fullPage, animations: 'disabled' });
    }

    const stat = fs.statSync(outPath);
    result.bytes = stat.size;
    console.log(`Captured ${result.id} -> ${outPath} (${(stat.size / 1024).toFixed(1)} KB, HTTP ${result.httpStatus ?? '?'})`);
  } catch (err) {
    result.status = 'error';
    result.error = err.message;
    console.error(`Failed ${result.id} (${item.url}): ${err.message}`);
  } finally {
    await ctx.close();
  }
  return result;
}

async function main() {
  const captureListPath = arg('capture-list');
  const singleUrl = arg('url');
  if (!captureListPath && !singleUrl) {
    console.error('Usage: node tools/screenshot_browser.mjs --url <url> --out <png> | --capture-list <json> --project <dir>');
    process.exit(1);
  }

  const { chromium } = loadPlaywright();
  const launch = { args: ['--disable-dev-shm-usage', '--no-sandbox'] };
  const chromePath = detectChromePath();
  if (chromePath) launch.executablePath = chromePath;

  const browser = await chromium.launch(launch);
  try {
    if (singleUrl) {
      const outPath = path.resolve(arg('out', 'screenshot.png'));
      const res = await captureOne(browser, {
        id: path.basename(outPath, '.png'),
        url: singleUrl,
        viewport: (arg('viewport', '1920x1080').split('x').map(Number)),
        scale: Number(arg('scale', '2')),
        fullPage: hasFlag('full-page'),
        cropSelector: arg('selector'),
        wait: Number(arg('wait', '1500')),
        dismissPopups: !hasFlag('no-dismiss'),
      }, outPath);
      if (res.status !== 'ok') process.exit(1);
    } else {
      const spec = JSON.parse(fs.readFileSync(captureListPath, 'utf8'));
      const projectDir = path.resolve(arg('project', path.dirname(captureListPath)));
      const outDir = path.join(projectDir, 'assets', 'screenshots');
      fs.mkdirSync(outDir, { recursive: true });
      const entries = (spec.captures || []).filter(c => c.type === 'screenshot');
      const manifest = { project: spec.project || path.basename(projectDir), generatedAt: new Date().toISOString(), items: [] };
      for (const item of entries) {
        const outPath = path.join(outDir, `${item.id}.png`);
        manifest.items.push(await captureOne(browser, item, outPath));
      }
      const manifestPath = path.join(outDir, 'manifest.json');
      fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
      const failed = manifest.items.filter(i => i.status !== 'ok').length;
      console.log(`Manifest written to ${manifestPath} (${manifest.items.length - failed}/${manifest.items.length} ok)`);
      if (failed > 0) process.exit(1);
    }
  } finally {
    await browser.close();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
