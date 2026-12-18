#!/usr/bin/env node
/**
 * capture_v4_sources.mjs
 * Captures crisp 2x DPI (Retina) primary-source web pages with ads/popups/sticky bars stripped,
 * and measures exact CSS-pixel bounding boxes for the quoted clauses so Remotion's PageCam2D
 * can zoom cleanly into the exact text and wipe a precision marker highlight directly across it.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const REPO_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
let chromium;
for (const cand of [
  'playwright',
  path.join(REPO_ROOT, 'tutorial-studio/node_modules/playwright'),
  path.join(REPO_ROOT, 'aitrends-2d-studio/node_modules/playwright'),
  path.join(REPO_ROOT, 'whatif-3d-studio/node_modules/playwright'),
  path.join(REPO_ROOT, 'tutorial-studio/shotlab/node_modules/playwright'),
]) {
  try { ({ chromium } = require(cand)); break; } catch {}
}
if (!chromium) throw new Error('Playwright not found in any studio node_modules');

const OUT_DIR = path.join(REPO_ROOT, 'tutorial-studio/shotlab/public/v4');
const BOXES_OUT = path.join(REPO_ROOT, 'tutorial-studio/shotlab/src/custom/v4_boxes.json');
fs.mkdirSync(OUT_DIR, { recursive: true });

const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';

const TARGETS = [
  {
    id: 'src_ypp_2027',
    url: 'https://support.google.com/youtube/answer/12843009?hl=en',
    viewport: { width: 1440, height: 1100 },
    fullPage: false,
    scrollSearch: ['watch hours', 'Shorts views', 'Partner Program', 'eligibility'],
    highlightPhrases: ['valid public watch hours', 'valid public Shorts views', 'Partner Program', 'eligibility'],
    cleanCss: `
      header, .gb_Pa, .gb_ja, [role="banner"], .announcement-banner, .cookie-bar, .feedback-container, footer, .sibling-links, .right-sidebar, .left-sidebar { display: none !important; }
      main, article, .article-container, .main-content { max-width: 980px !important; margin: 28px auto !important; padding: 24px 36px !important; }
      body { background: #ffffff !important; }
    `,
  },
  {
    id: 'src_policy_rename',
    url: 'https://support.google.com/youtube/answer/1311392?hl=en',
    viewport: { width: 1440, height: 1100 },
    fullPage: false,
    scrollSearch: ['Inauthentic content', 'inauthentic content', 'mass-produced', 'repetitive'],
    highlightPhrases: ['Inauthentic content', 'mass-produced', 'repetitive content', 'easily identifiable'],
    cleanCss: `
      header, .gb_Pa, .gb_ja, [role="banner"], .announcement-banner, .cookie-bar, .feedback-container, footer, .sibling-links, .right-sidebar, .left-sidebar { display: none !important; }
      main, article, .article-container, .main-content { max-width: 980px !important; margin: 28px auto !important; padding: 24px 36px !important; }
      body { background: #ffffff !important; }
    `,
  },
  {
    id: 'src_policy_whole_channel',
    url: 'https://support.google.com/youtube/answer/1311392?hl=en',
    viewport: { width: 1440, height: 1100 },
    fullPage: false,
    scrollSearch: ['check your channel', 'channel as a whole', 'most viewed', 'newest videos', 'reviewers check'],
    highlightPhrases: ['most viewed videos', 'newest videos', 'biggest proportion of watch time', 'reviewers check', 'channel as a whole'],
    cleanCss: `
      header, .gb_Pa, .gb_ja, [role="banner"], .announcement-banner, .cookie-bar, .feedback-container, footer, .sibling-links, .right-sidebar, .left-sidebar { display: none !important; }
      main, article, .article-container, .main-content { max-width: 980px !important; margin: 28px auto !important; padding: 24px 36px !important; }
      body { background: #ffffff !important; }
    `,
  },
  {
    id: 'src_kapwing_report',
    url: 'https://www.kapwing.com/blog/ai-slop-report-the-global-rise-of-low-quality-ai-videos/',
    viewport: { width: 1440, height: 1100 },
    fullPage: false,
    scrollSearch: ['21%', '15,000', '63 billion', '278', 'AI Slop'],
    highlightPhrases: ['21%', '63 billion', '15,000', '278', 'AI Slop'],
    cleanCss: `
      header, nav, .site-header, .navbar, .cookie-banner, [class*="cookie"], [class*="banner"], [class*="popup"], [class*="modal"], [class*="subscribe"], [class*="cta"], aside { display: none !important; }
      main, article { max-width: 960px !important; margin: 20px auto !important; }
    `,
  },
  {
    id: 'src_cnet_trailers',
    url: 'https://www.cnet.com/tech/services-and-software/youtube-boots-two-channels-for-posting-fake-ai-film-trailers/',
    viewport: { width: 1440, height: 1100 },
    fullPage: false,
    scrollSearch: ['Screen Culture', 'KH Studio', 'fake AI', 'trailers', 'YouTube Boots'],
    highlightPhrases: ['YouTube Boots Two Channels', 'Screen Culture', 'KH Studio', 'fake AI'],
    cleanCss: `
      header, nav, [class*="ad-"], [class*="Ad"], [id*="ad-"], [id*="google_ads"], iframe, .c-adDisplay, .c-globalHeader, .c-siteHeader, .c-leaderboard, .c-breakingNews, .c-sticky, [data-ad], [aria-label*="advertisement"], [class*="newsletter"], [class*="promo"], aside, .onetrust-pc-dark-filter, #onetrust-banner-sdk, #onetrust-consent-sdk { display: none !important; height: 0 !important; min-height: 0 !important; }
      main, article { max-width: 960px !important; margin: 16px auto !important; padding-top: 12px !important; }
    `,
  },
  {
    id: 'src_neal_mohan',
    url: 'https://blog.youtube/inside-youtube/the-future-of-youtube-2026/',
    viewport: { width: 1440, height: 1100 },
    fullPage: false,
    scrollSearch: ['Managing AI slop', 'AI slop', 'low-quality', 'repetitive content', 'Neal Mohan'],
    highlightPhrases: ['Managing AI slop', 'low quality', 'repetitive content', 'AI slop', 'top priority'],
    cleanCss: `
      header, nav, .yt-header, .cookie-bar, [class*="cookie"], [class*="consent"], .glue-header, footer { display: none !important; }
      main, article { max-width: 960px !important; margin: 24px auto !important; }
    `,
  },
  {
    id: 'src_outlierkit_purge',
    url: 'https://outlierkit.com/resources/youtube-ai-slop-crackdown-2026/',
    viewport: { width: 1440, height: 1100 },
    fullPage: false,
    scrollSearch: ['4.7 billion', '16', '35 million', 'crackdown', 'AI Slop'],
    highlightPhrases: ['4.7 billion', '35 million', '16', 'AI Slop Crackdown', '10 million'],
    cleanCss: `
      header, nav, .navbar, [class*="cookie"], [class*="popup"], [class*="banner"], [class*="modal"], [class*="cta"], aside, footer { display: none !important; }
      main, article { max-width: 960px !important; margin: 24px auto !important; }
    `,
  },
  {
    id: 'src_yt_panic',
    url: 'https://www.youtube.com/results?search_query=AI+faceless+youtube+channels+dead+demonetized',
    viewport: { width: 1440, height: 1000 },
    fullPage: false,
    isYouTube: true,
    cleanCss: `
      #masthead-container, ytd-mini-guide-renderer, tp-yt-app-drawer, #guide, ytd-consent-bump-v2-lightbox, tp-yt-paper-dialog, ytd-popup-container { display: none !important; }
      ytd-page-manager { margin-top: 0 !important; margin-left: 0 !important; }
      #page-manager { margin-top: 0 !important; }
      body, html, ytd-app { background: #0f0f0f !important; }
    `,
  },
];

async function dismissModals(page) {
  const selectors = [
    'button:has-text("Accept all")',
    'button:has-text("Reject all")',
    'button:has-text("Accept")',
    'button:has-text("I agree")',
    'button:has-text("Got it")',
    'button:has-text("Close")',
    '[aria-label="Close"]',
    '#onetrust-accept-btn-handler',
  ];
  for (const sel of selectors) {
    try {
      const el = page.locator(sel).first();
      if (await el.isVisible({ timeout: 400 })) {
        await el.click({ timeout: 500 }).catch(() => {});
      }
    } catch {}
  }
}

async function captureOne(browser, cfg) {
  const ctx = await browser.newContext({
    viewport: cfg.viewport,
    deviceScaleFactor: 2,
    colorScheme: cfg.isYouTube ? 'dark' : 'light',
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(25000);

  // Block known ad/tracker domains so CNET etc. load clean and fast
  await page.route('**/*', (route) => {
    const u = route.request().url();
    if (
      /doubleclick\.net|googlesyndication|adservice|amazon-adsystem|criteo|taboola|outbrain|pubmatic|rubiconproject|adnxs|casalemedia|openx|bidswitch|scorecardresearch|quantserve|omtrdc|hotjar|segment\.io/i.test(
        u
      )
    ) {
      return route.abort();
    }
    return route.continue();
  });

  console.log(`[capture] ${cfg.id} -> ${cfg.url}`);
  try {
    await page.goto(cfg.url, { waitUntil: 'domcontentloaded', timeout: 25000 });
  } catch (e) {
    console.warn(`[warn] goto partial timeout for ${cfg.id}: ${e.message}`);
  }
  await page.waitForTimeout(2600);
  await dismissModals(page);
  await page.waitForTimeout(800);

  if (cfg.cleanCss) {
    await page.addStyleTag({ content: cfg.cleanCss }).catch(() => {});
  }

  // Extra JS cleanup for stubborn fixed overlays / ad wrappers
  await page.evaluate(() => {
    for (const el of document.querySelectorAll('iframe, ins, [id*="ad"], [class*="ad-slot"], [class*="leaderboard"], [class*="banner"]')) {
      const r = el.getBoundingClientRect();
      if (r.height > 40 && r.width > 200 && !el.closest('article') && !el.closest('main')) {
        el.style.display = 'none';
      }
    }
    // Hide fixed overlays covering viewport
    for (const el of document.querySelectorAll('*')) {
      const st = window.getComputedStyle(el);
      if ((st.position === 'fixed' || st.position === 'sticky') && el.tagName !== 'HTML' && el.tagName !== 'BODY') {
        el.style.display = 'none';
      }
    }
  });
  await page.waitForTimeout(500);

  // If YouTube, make sure thumbnails are loaded
  if (cfg.isYouTube) {
    await page.evaluate(() => window.scrollBy(0, 200));
    await page.waitForTimeout(1000);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(800);
  }

  // Scroll to target phrase and locate exact DOM box
  let boxInfo = null;
  if (!cfg.isYouTube && cfg.scrollSearch) {
    boxInfo = await page.evaluate(({ scrollSearch, highlightPhrases }) => {
      function findTextElement(phrases) {
        const candidates = Array.from(
          document.querySelectorAll('h1, h2, h3, h4, p, li, td, blockquote, strong, span, div')
        );
        for (const phrase of phrases) {
          const re = new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
          // Prefer tightest leaf-ish element containing the phrase
          let best = null;
          let bestLen = Infinity;
          for (const el of candidates) {
            const txt = (el.innerText || '').trim();
            if (!txt || txt.length > 900 || txt.length < phrase.length) continue;
            if (!re.test(txt)) continue;
            const r = el.getBoundingClientRect();
            if (r.width < 60 || r.height < 14) continue;
            if (txt.length < bestLen) {
              bestLen = txt.length;
              best = { el, phrase };
            }
          }
          if (best) return best;
        }
        return null;
      }

      const foundScroll = findTextElement(scrollSearch);
      if (foundScroll) {
        foundScroll.el.scrollIntoView({ behavior: 'instant', block: 'center' });
      }
      // Also expand any collapsed accordion on Google Help if needed
      for (const btn of document.querySelectorAll('[aria-expanded="false"]')) {
        const t = (btn.innerText || '').toLowerCase();
        if (t.includes('inauthentic') || t.includes('watch hours') || t.includes('eligibility') || t.includes('check')) {
          try { btn.click(); } catch {}
        }
      }

      const foundHl = findTextElement(highlightPhrases) || foundScroll;
      if (!foundHl) return null;

      // Try Range exact text match inside foundHl.el for tightest bounding rect
      const walker = document.createTreeWalker(foundHl.el, NodeFilter.SHOW_TEXT);
      const re = new RegExp(foundHl.phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      let rangeRect = null;
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const m = re.exec(node.nodeValue || '');
        if (m) {
          const range = document.createRange();
          range.setStart(node, m.index);
          range.setEnd(node, m.index + m[0].length);
          const rr = range.getBoundingClientRect();
          if (rr.width > 10 && rr.height > 10) {
            rangeRect = { x: rr.x, y: rr.y, w: rr.width, h: rr.height };
            break;
          }
        }
      }

      const er = foundHl.el.getBoundingClientRect();
      return {
        matchedPhrase: foundHl.phrase,
        matchedText: (foundHl.el.innerText || '').trim().slice(0, 160),
        elementBox: { x: Math.round(er.x), y: Math.round(er.y), w: Math.round(er.width), h: Math.round(er.height) },
        rangeBox: rangeRect
          ? {
              x: Math.round(rangeRect.x),
              y: Math.round(rangeRect.y),
              w: Math.round(rangeRect.w),
              h: Math.round(rangeRect.h),
            }
          : null,
        viewport: { w: window.innerWidth, h: window.innerHeight },
      };
    }, { scrollSearch: cfg.scrollSearch, highlightPhrases: cfg.highlightPhrases });

    // Wait a moment if accordion expanded
    await page.waitForTimeout(500);
    // Re-measure after any layout shift
    if (boxInfo && boxInfo.matchedPhrase) {
      const rebox = await page.evaluate((phrase) => {
        const re = new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        const candidates = Array.from(document.querySelectorAll('h1, h2, h3, h4, p, li, td, blockquote, strong, span'));
        let best = null;
        let bestLen = Infinity;
        for (const el of candidates) {
          const txt = (el.innerText || '').trim();
          if (!txt || txt.length > 900 || !re.test(txt)) continue;
          const r = el.getBoundingClientRect();
          if (r.width < 60 || r.height < 14) continue;
          if (txt.length < bestLen) {
            bestLen = txt.length;
            best = el;
          }
        }
        if (!best) return null;
        best.scrollIntoView({ behavior: 'instant', block: 'center' });
        const walker = document.createTreeWalker(best, NodeFilter.SHOW_TEXT);
        let rangeRect = null;
        while (walker.nextNode()) {
          const node = walker.currentNode;
          const m = re.exec(node.nodeValue || '');
          if (m) {
            const range = document.createRange();
            range.setStart(node, m.index);
            range.setEnd(node, m.index + m[0].length);
            const rr = range.getBoundingClientRect();
            if (rr.width > 10 && rr.height > 10) {
              rangeRect = { x: Math.round(rr.x), y: Math.round(rr.y), w: Math.round(rr.width), h: Math.round(rr.height) };
              break;
            }
          }
        }
        const er = best.getBoundingClientRect();
        return {
          elementBox: { x: Math.round(er.x), y: Math.round(er.y), w: Math.round(er.width), h: Math.round(er.height) },
          rangeBox: rangeRect,
          matchedText: (best.innerText || '').trim().slice(0, 160),
        };
      }, boxInfo.matchedPhrase);
      if (rebox) {
        boxInfo.elementBox = rebox.elementBox;
        boxInfo.rangeBox = rebox.rangeBox;
        boxInfo.matchedText = rebox.matchedText;
      }
    }
  } else if (cfg.isYouTube) {
    boxInfo = {
      matchedPhrase: 'YouTube Search Results',
      elementBox: { x: 120, y: 120, w: 1200, h: 720 },
      rangeBox: { x: 260, y: 220, w: 720, h: 220 },
      viewport: { w: cfg.viewport.width, h: cfg.viewport.height },
    };
  }

  const outPath = path.join(OUT_DIR, `${cfg.id}.png`);
  await page.screenshot({ path: outPath, fullPage: false });
  await ctx.close();
  console.log(`  -> saved ${cfg.id}.png | match: ${boxInfo?.matchedPhrase || 'NONE'} | range:`, boxInfo?.rangeBox || boxInfo?.elementBox);
  return { id: cfg.id, url: cfg.url, file: `v4/${cfg.id}.png`, viewport: cfg.viewport, dpr: 2, box: boxInfo };
}

(async () => {
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-blink-features=AutomationControlled'],
  });
  const results = {};
  for (const t of TARGETS) {
    try {
      results[t.id] = await captureOne(browser, t);
    } catch (e) {
      console.error(`[ERROR] ${t.id}:`, e.message);
      results[t.id] = { id: t.id, error: e.message };
    }
  }
  await browser.close();
  fs.writeFileSync(BOXES_OUT, JSON.stringify(results, null, 2));
  console.log('Saved boxes metadata ->', BOXES_OUT);
})();
