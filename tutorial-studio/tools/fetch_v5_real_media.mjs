#!/usr/bin/env node
/**
 * fetch_v5_real_media.mjs
 * Downloads verified real editorial photography (Neal Mohan, YouTube HQ, real Gold/Silver Play Buttons,
 * real video editing desk & DaVinci Resolve timeline), official YouTube/Shorts SVG logos,
 * ad-free press screenshots, and scrapes REAL high-res YouTube thumbnails & vertical 9:16 AI Slop Shorts
 * directly from live YouTube search pages.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
let chromium;
for (const cand of [
  'playwright',
  path.join(REPO, 'aitrends-2d-studio/node_modules/playwright'),
  path.join(REPO, 'whatif-3d-studio/node_modules/playwright'),
  path.join(REPO, 'tutorial-studio/node_modules/playwright'),
]) {
  try { ({ chromium } = require(cand)); break; } catch {}
}

const OUT_DIR = path.join(REPO, 'tutorial-studio/shotlab/public/v5');
const MANIFEST_OUT = path.join(REPO, 'tutorial-studio/shotlab/src/custom/v5_media_manifest.json');
fs.mkdirSync(OUT_DIR, { recursive: true });

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const WIKI_UA = 'DocumentaryStudio/1.0 (educational video research)';

async function downloadFile(url, destPath, ua = UA) {
  const res = await fetch(url, { headers: { 'User-Agent': ua }, redirect: 'follow' });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 400) throw new Error(`Too small (${buf.length}B) for ${url}`);
  fs.writeFileSync(destPath, buf);
  return buf.length;
}

async function fetchWikimediaFile(wikiTitle, outName, thumbWidth = 1800) {
  const apiUrl = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(
    wikiTitle
  )}&prop=imageinfo&iiprop=url|mime|size&${thumbWidth ? `iiurlwidth=${thumbWidth}&` : ''}format=json`;
  const res = await fetch(apiUrl, { headers: { 'User-Agent': WIKI_UA } });
  const data = await res.json();
  const pages = data?.query?.pages || {};
  const page = Object.values(pages)[0];
  const info = page?.imageinfo?.[0];
  if (!info) throw new Error(`No Wikimedia imageinfo for ${wikiTitle}`);
  const dlUrl = thumbWidth && info.thumburl ? info.thumburl : info.url;
  const dest = path.join(OUT_DIR, outName);
  const sz = await downloadFile(dlUrl, dest, WIKI_UA);
  console.log(`[wiki] ${outName} (${Math.round(sz / 1024)}KB) <- ${wikiTitle}`);
  return { file: `v5/${outName}`, source: wikiTitle, url: dlUrl, width: info.thumbwidth || info.width, height: info.thumbheight || info.height };
}

async function scrapeYouTubeVideos(page, query, limit = 8, shortsOnly = false) {
  const sp = shortsOnly ? '&sp=EgIYAQ%253D%253D' : '';
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}${sp}`;
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 });
  await page.waitForTimeout(2400);
  // Dismiss YouTube cookie consent if present
  for (const sel of ['button:has-text("Reject all")', 'button:has-text("Accept all")']) {
    try {
      const b = page.locator(sel).first();
      if (await b.isVisible({ timeout: 500 })) await b.click();
    } catch {}
  }
  await page.evaluate(() => window.scrollBy(0, 600));
  await page.waitForTimeout(1200);
  await page.evaluate(() => window.scrollBy(0, 700));
  await page.waitForTimeout(1000);

  const items = await page.evaluate((shortsOnly) => {
    const out = [];
    const seen = new Set();

    if (shortsOnly) {
      // Look for Shorts links (/shorts/<id>)
      const links = Array.from(document.querySelectorAll('a[href*="/shorts/"]'));
      for (const a of links) {
        const m = (a.getAttribute('href') || '').match(/\/shorts\/([a-zA-Z0-9_-]{11})/);
        if (!m || seen.has(m[1])) continue;
        seen.add(m[1]);
        const card = a.closest('ytm-shorts-lockup-view-model, ytd-reel-item-renderer, ytd-video-renderer, div');
        const title =
          a.getAttribute('title') ||
          card?.querySelector('h3, #video-title, span[role="text"]')?.textContent?.trim() ||
          'YouTube Short';
        const img = card?.querySelector('img')?.getAttribute('src') || '';
        const meta = (card?.innerText || '').split('\n').map((x) => x.trim()).filter(Boolean);
        const viewsLine = meta.find((x) => /views/i.test(x)) || '';
        out.push({ id: m[1], title: title.slice(0, 72), views: viewsLine.slice(0, 28), imgSrc: img, isShort: true });
      }
    }

    // Standard video renderers
    const vids = Array.from(document.querySelectorAll('ytd-video-renderer'));
    for (const v of vids) {
      const a = v.querySelector('a#video-title');
      if (!a) continue;
      const href = a.getAttribute('href') || '';
      const m = href.match(/[?&]v=([a-zA-Z0-9_-]{11})/) || href.match(/\/shorts\/([a-zA-Z0-9_-]{11})/);
      if (!m || seen.has(m[1])) continue;
      seen.add(m[1]);
      const title = (a.textContent || '').trim();
      const ch = (v.querySelector('ytd-channel-name a, #channel-name')?.textContent || '').trim();
      const metaSpans = Array.from(v.querySelectorAll('#metadata-line span')).map((s) => s.textContent.trim());
      out.push({
        id: m[1],
        title: title.slice(0, 76),
        channel: ch.slice(0, 32),
        views: (metaSpans[0] || '').slice(0, 28),
        age: (metaSpans[1] || '').slice(0, 24),
        isShort: href.includes('/shorts/'),
      });
    }
    return out;
  }, shortsOnly);

  return items.slice(0, limit);
}

async function downloadYtThumb(videoId, outName, preferVertical = false) {
  const candidates = preferVertical
    ? [
        `https://i.ytimg.com/vi/${videoId}/oar2.jpg`,
        `https://i.ytimg.com/vi/${videoId}/oardefault.jpg`,
        `https://i.ytimg.com/vi/${videoId}/frame0.jpg`,
        `https://i.ytimg.com/vi/${videoId}/hq720.jpg`,
        `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      ]
    : [
        `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`,
        `https://i.ytimg.com/vi/${videoId}/sddefault.jpg`,
        `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      ];
  const dest = path.join(OUT_DIR, outName);
  for (const url of candidates) {
    try {
      const sz = await downloadFile(url, dest);
      if (sz > 6000) return { file: `v5/${outName}`, url, bytes: sz };
    } catch {}
  }
  throw new Error(`Could not download thumbnail for ${videoId}`);
}

async function main() {
  const manifest = { photos: {}, logos: {}, press: {}, youtube: {} };

  // 1. Copy verified 2x primary-source web captures from v4 into v5
  const v4Dir = path.join(REPO, 'tutorial-studio/shotlab/public/v4');
  for (const fn of [
    'src_ypp_2027.png',
    'src_policy_rename.png',
    'src_policy_whole_channel.png',
    'src_kapwing_report.png',
    'src_cnet_trailers.png',
    'src_neal_mohan.png',
    'src_neal_mohan_quote.png',
    'src_outlierkit_purge.png',
  ]) {
    const src = path.join(v4Dir, fn);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, path.join(OUT_DIR, fn));
      manifest.press[fn.replace('.png', '')] = `v5/${fn}`;
    }
  }

  // 2. Fetch real verified Wikimedia Commons photos & official YouTube SVGs
  const wikiPhotos = [
    ['real_neal_mohan.jpg', 'File:Neal Mohan, in New York City on September 19, 2023 - 53199232941 (cropped).jpg', 1400],
    ['real_neal_mohan_stage.jpg', 'File:Neal Mohan at Brandcast in May 2026 (cropped).png', 1400],
    ['real_yt_hq.jpg', 'File:901 Cherry Avenue.jpg', 1920],
    ['real_gold_award.jpg', 'File:ONLY in JAPAN YouTuber Gold Award .jpg', 1920],
    ['real_creator_award_2.jpg', 'File:Creator award.jpg', 1920],
    ['real_editing_desk.jpg', 'File:Editing Department of Faculty of Dramatic Arts in Belgrade, students work (1).jpg', 1920],
    ['real_davinci_timeline.png', 'File:DaVinci resolve 17 screenshot.png', 1920],
    ['real_blender_workspace.png', 'File:Blender 28 Editing Workspace.png', 1920],
  ];
  for (const [outName, title, w] of wikiPhotos) {
    try {
      manifest.photos[outName.replace(/\.\w+$/, '')] = await fetchWikimediaFile(title, outName, w);
    } catch (e) {
      console.warn(`[wiki warn] ${outName}: ${e.message}`);
    }
  }

  const wikiLogos = [
    ['logo_youtube_white.svg', 'File:YouTube 2024 (white text).svg', null],
    ['logo_youtube_icon.svg', 'File:YouTube full-color icon (2017).svg', null],
    ['logo_yt_shorts.svg', 'File:Youtube shorts icon.svg', null],
  ];
  for (const [outName, title, w] of wikiLogos) {
    try {
      manifest.logos[outName.replace(/\.\w+$/, '')] = await fetchWikimediaFile(title, outName, w);
    } catch (e) {
      console.warn(`[logo warn] ${outName}: ${e.message}`);
    }
  }

  // 3. Launch Chrome via Playwright for live YouTube thumbnails, real AI Slop Shorts, and Mashable press
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-blink-features=AutomationControlled'],
  });

  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 2,
    colorScheme: 'dark',
    userAgent: UA,
  });
  const page = await ctx.newPage();

  // Capture clean live YouTube search page for "faceless AI youtube channel"
  await page.goto('https://www.youtube.com/results?search_query=faceless+AI+youtube+channel+2026', {
    waitUntil: 'domcontentloaded',
    timeout: 25000,
  });
  await page.waitForTimeout(2600);
  await page.addStyleTag({
    content: `#masthead-container, ytd-mini-guide-renderer, tp-yt-app-drawer, #guide, ytd-consent-bump-v2-lightbox, tp-yt-paper-dialog { display: none !important; }
              ytd-page-manager, #page-manager { margin-top: 0 !important; margin-left: 0 !important; }`,
  });
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(OUT_DIR, 'real_yt_faceless_search.png') });
  manifest.press.real_yt_faceless_search = 'v5/real_yt_faceless_search.png';
  console.log('[yt] Saved real_yt_faceless_search.png');

  // Scrape REAL YouTube Panic thumbnails ("AI channels dead / demonetized")
  const panicRaw = [
    ...(await scrapeYouTubeVideos(page, 'AI faceless youtube channels dead demonetized', 6, false)),
    ...(await scrapeYouTubeVideos(page, 'YouTube demonetizing AI channels 2026 2027', 6, false)),
  ];
  const seenIds = new Set();
  manifest.youtube.panic = [];
  for (const item of panicRaw) {
    if (seenIds.has(item.id) || manifest.youtube.panic.length >= 8) continue;
    seenIds.add(item.id);
    try {
      const idx = manifest.youtube.panic.length + 1;
      const dl = await downloadYtThumb(item.id, `yt_panic_${idx}.jpg`, false);
      manifest.youtube.panic.push({ ...item, file: dl.file });
    } catch {}
  }
  console.log(`[yt] Downloaded ${manifest.youtube.panic.length} real panic thumbnails`);

  // Scrape REAL YouTube AI Slop Shorts (vertical 9:16 portrait posters!)
  const slopQueries = [
    'AI cat story shorts',
    'AI brainrot shorts',
    'AI baby podcast shorts',
    'AI slop shorts viral',
  ];
  manifest.youtube.slop_shorts = [];
  for (const q of slopQueries) {
    const res = await scrapeYouTubeVideos(page, q, 6, true);
    for (const item of res) {
      if (seenIds.has(item.id)) continue;
      if (manifest.youtube.slop_shorts.length >= 8) break;
      try {
        const idx = manifest.youtube.slop_shorts.length + 1;
        const dl = await downloadYtThumb(item.id, `yt_slop_short_${idx}.jpg`, true);
        seenIds.add(item.id);
        manifest.youtube.slop_shorts.push({ ...item, query: q, file: dl.file });
        if (manifest.youtube.slop_shorts.length % 2 === 0) break; // 2 per query -> diverse 8 shorts!
      } catch {}
    }
  }
  console.log(`[yt] Downloaded ${manifest.youtube.slop_shorts.length} real AI Slop Shorts`);

  // Scrape REAL Fake AI Movie Trailer thumbnails
  const trailerRes = await scrapeYouTubeVideos(page, 'AI fake movie trailer concept 2026', 8, false);
  manifest.youtube.fake_trailers = [];
  for (const item of trailerRes) {
    if (seenIds.has(item.id) || manifest.youtube.fake_trailers.length >= 4) continue;
    try {
      const idx = manifest.youtube.fake_trailers.length + 1;
      const dl = await downloadYtThumb(item.id, `yt_trailer_${idx}.jpg`, false);
      seenIds.add(item.id);
      manifest.youtube.fake_trailers.push({ ...item, file: dl.file });
    } catch {}
  }
  console.log(`[yt] Downloaded ${manifest.youtube.fake_trailers.length} real fake-trailer thumbnails`);

  // Scrape REAL 5 Faceless Styles Getting Hit
  const hitQueries = [
    { tag: 'AI REDDIT STORIES', q: 'AI reddit stories minecraft parkour' },
    { tag: 'QUOTE SLIDESHOWS', q: 'stoic quotes AI voice faceless' },
    { tag: 'SCARY FACTS BOT', q: 'scary facts AI generated slideshow' },
    { tag: 'FAKE MOVIE TRAILERS', q: 'concept trailer 2026 AI fan made' },
    { tag: 'MASS AI SLOP', q: 'AI cat story emotional viral' },
  ];
  manifest.youtube.hit_styles = [];
  for (let i = 0; i < hitQueries.length; i++) {
    const res = await scrapeYouTubeVideos(page, hitQueries[i].q, 5, false);
    for (const item of res) {
      if (seenIds.has(item.id)) continue;
      try {
        const dl = await downloadYtThumb(item.id, `yt_hit_${i + 1}.jpg`, false);
        seenIds.add(item.id);
        manifest.youtube.hit_styles.push({ ...item, tag: hitQueries[i].tag, file: dl.file });
        break;
      } catch {}
    }
  }
  console.log(`[yt] Downloaded ${manifest.youtube.hit_styles.length} real failing-style thumbnails`);

  // Scrape REAL 4 AI-Assisted Formats Still Passing Review
  const safeQueries = [
    { tag: '2D / 3D EXPLAINERS', q: '3D animation documentary explainer YouTube' },
    { tag: 'AI TOOL WALKTHROUGHS', q: 'AI workflow tutorial step by step screen' },
    { tag: 'ORIGINAL VIDEO ESSAYS', q: 'video essay documentary cinematography breakdown' },
    { tag: 'CODING & TECH DEMOS', q: 'Claude code tutorial build app walkthrough' },
  ];
  manifest.youtube.safe_formats = [];
  for (let i = 0; i < safeQueries.length; i++) {
    const res = await scrapeYouTubeVideos(page, safeQueries[i].q, 5, false);
    for (const item of res) {
      if (seenIds.has(item.id)) continue;
      try {
        const dl = await downloadYtThumb(item.id, `yt_safe_${i + 1}.jpg`, false);
        seenIds.add(item.id);
        manifest.youtube.safe_formats.push({ ...item, tag: safeQueries[i].tag, file: dl.file });
        break;
      } catch {}
    }
  }
  console.log(`[yt] Downloaded ${manifest.youtube.safe_formats.length} real safe-format thumbnails`);

  // Scrape 12 real diverse YouTube thumbnails for the "1 viral video -> whole channel grid" scene (S26) & S03/S25
  const viralRes = [
    ...(await scrapeYouTubeVideos(page, 'viral documentary storytelling youtube', 8, false)),
    ...(await scrapeYouTubeVideos(page, 'AI history documentary faceless youtube', 8, false)),
  ];
  manifest.youtube.viral_grid = [];
  for (const item of viralRes) {
    if (seenIds.has(item.id) || manifest.youtube.viral_grid.length >= 12) continue;
    try {
      const idx = manifest.youtube.viral_grid.length + 1;
      const dl = await downloadYtThumb(item.id, `yt_grid_${idx}.jpg`, false);
      seenIds.add(item.id);
      manifest.youtube.viral_grid.push({ ...item, file: dl.file });
    } catch {}
  }
  console.log(`[yt] Downloaded ${manifest.youtube.viral_grid.length} real channel-grid thumbnails`);

  // Capture Mashable headline on Screen Culture & KH Studio (clean light context, ad-blocked)
  const lightCtx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2, userAgent: UA });
  const lp = await lightCtx.newPage();
  await lp.route('**/*', (r) => {
    if (/doubleclick|googlesyndication|adservice|criteo|taboola|outbrain|amazon-adsystem|pubmatic|adnxs/i.test(r.request().url())) {
      return r.abort();
    }
    return r.continue();
  });
  try {
    await lp.goto('https://mashable.com/article/youtube-shuts-down-ai-channels-screen-culture-kh-studio', {
      waitUntil: 'domcontentloaded',
      timeout: 22000,
    });
    await lp.waitForTimeout(2400);
    await lp.addStyleTag({
      content: `header, nav, [class*="ad"], [id*="ad"], iframe, [class*="cookie"], [class*="consent"], [class*="modal"], aside, footer { display: none !important; }
                body { background: #fff !important; }`,
    });
    await lp.waitForTimeout(500);
    await lp.screenshot({ path: path.join(OUT_DIR, 'real_mashable_trailers.png') });
    manifest.press.real_mashable_trailers = 'v5/real_mashable_trailers.png';
    console.log('[press] Saved real_mashable_trailers.png');
  } catch (e) {
    console.warn('[press warn] mashable:', e.message);
  }

  await lightCtx.close();
  await ctx.close();
  await browser.close();

  fs.writeFileSync(MANIFEST_OUT, JSON.stringify(manifest, null, 2));
  console.log('Saved manifest ->', MANIFEST_OUT);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
