// Write It Down release journey gate. Deterministic, no model clicking.
// Usage: npm run journey -- --base <url> [--out <dir>] [--expect-sha <hex>]
//        [--scenarios full-session,silence-wipe]
// Fresh visitor (new context, light, video on): phone = WebKit + iPhone 14 profile
// at 390x844 (every iOS browser incl. WeChat is WebKit), desktop = Chromium 1440x900.
// ONE context + page per viewport, one continuous human-paced video.
// Exit 0 = every step passed; 1 = any failed step; 2 = bad usage.
// Structure: one `block(name, steps)` per page section; extend by adding a block
// (or steps inside one) - each step is `step(label, async () => ...)`.
import { chromium, webkit, devices } from '@playwright/test';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { validateWaivers, waivedOffers, assertNoWaivedOffers, assertLiveSalesAllowed } from './waivers.mjs';

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const base = (arg('base') || '').replace(/\/+$/, '');
if (!/^https?:\/\//.test(base)) { console.error('usage: npm run journey -- --base <url> [--out <dir>] [--expect-sha <hex>]'); process.exit(2); }
const out = path.resolve(arg('out', `journey-results/${Date.now()}`));
const expectSha = arg('expect-sha', null);
const scenarios = arg('scenarios', null)?.split(',');
if (scenarios && scenarios.some(name => !['full-session', 'silence-wipe', 'buy-page', 'mac-purchase'].includes(name))) {
  console.error('--scenarios accepts full-session,silence-wipe,buy-page,mac-purchase'); process.exit(2);
}
const DMG_URL = 'https://writeitdown.app/download/Write-It-Down-1.2.dmg';
const sizes = [{ name: 'phone', width: 390, height: 844, engine: 'webkit' }, { name: 'desktop', width: 1440, height: 900, engine: 'chromium' }];
const results = [];
let waivers;
try {
  waivers = validateWaivers(JSON.parse(fs.readFileSync(new URL('./waivers.json', import.meta.url), 'utf8')));
  if (process.argv.includes('--live-sales')) assertLiveSalesAllowed(waivers);
} catch (error) {
  console.error(`FAIL release waivers: ${error.message}`); process.exit(1);
}
console.log('\nWAIVED (absent feature or pending maintainer acceptance)');
for (const waiver of waivers) {
  results.push({ ...waiver, tag: 'release', status: 'WAIVED', name: waiver.step });
  console.log(`  ${waiver.step}: ${waiver.reason} Approved by ${waiver.approved_by}; unwaive when ${waiver.unwaive_when}.`);
}
const NOISE = /cloudflareinsights|favicon|Access-Control-Allow-Origin|access control checks/i; // third-party beacon / local-server noise
// Two budgets, because the two waits are different things. Measured on this machine (2026-11-09, load
// average 5-88): one navigation of this site 0.02-0.13 s quiet, 2-6 s at load 85, 5.8 s censored at the
// old ceiling. A document load is the network, the parse and the first paint, so it gets five times the
// worst one measured. An assertion reads a DOM that has already arrived, so it keeps the 5 s ceiling: a
// check that needs longer than that is a hang and should say so. `setDefaultTimeout` covers both, which
// is why one line used to give `page.goto` the assertion budget and fail the gate with
// "page.goto: Timeout 5000ms exceeded" on a busy machine while the site was healthy.
const NAVIGATION_MS = 30_000;
const ACTION_MS = 5_000;
// The unpaid-licence fixture answers 404 on purpose. That console entry is the harness's own
// probe, not a missing site resource, so exactly that URL and status is expected; every other
// console error still fails the gate.
const LICENSE_SERVICE = 'https://licenses.writeitdown.app/api/v1';
const PENDING_SESSION = 'cs_test_pending_fixture';
const EXPECTED_404_URL = `${LICENSE_SERVICE}/license?session_id=${PENDING_SESSION}`;
const isExpected404 = m => m.type() === 'error'
  && /^Failed to load resource: the server responded with a status of 404/.test(m.text())
  && m.location().url === EXPECTED_404_URL;
const ok = (c, m) => { if (!c) throw new Error(m); };

async function run(size, browser) {
  const tag = size.name;
  console.log(`engine [${tag}]: ${size.engine}${size.engine === 'webkit' ? ' (iPhone 14 profile: touch, DPR, UA)' : ''}`);
  const dir = path.join(out, tag);
  const ctx = await browser.newContext({
    ...(size.engine === 'webkit' ? devices['iPhone 14'] : {}),
    viewport: { width: size.width, height: size.height }, colorScheme: 'light',
    permissions: size.engine === 'webkit' ? ['clipboard-read'] : ['clipboard-read', 'clipboard-write'],
    recordVideo: { dir, size: { width: size.width, height: size.height } },
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(ACTION_MS);
  page.setDefaultNavigationTimeout(NAVIGATION_MS);
  const errors = [];
  page.on('console', m => { if (m.type() === 'error' && !isExpected404(m) && !NOISE.test(m.text() + (m.location().url || ''))) errors.push(`${m.text()} @ ${m.location().url}`); });
  page.on('pageerror', e => { if (!NOISE.test(String(e))) errors.push(String(e)); });
  const url = p => `${base}${p}`;
  const log = (status, name, msg = '') => { results.push({ tag, status, name, msg }); console.log(`${status.padEnd(4)} [${tag}] ${name}${msg ? ' - ' + msg : ''}`); };
  let current = '';
  const step = async (name, fn) => {
    try {
      const m = await fn();
      await assertNoWaivedOffers(page);
      log('PASS', `${current}: ${name}`, typeof m === 'string' ? m : '');
    }
    catch (e) { log('FAIL', `${current}: ${name}`, String(e.message).split('\n')[0]); }
    await page.waitForTimeout(2000);
  };
  const block = async (name, fn) => {
    if (scenarios && !scenarios.includes(name)) return;
    current = name; await fn();
  };
  // A step that scrolls resolves its element first, so the wait names the element it is waiting for
  // instead of failing inside the scroll expression.
  const show = async sel => {
    const target = page.locator(sel).first();
    await target.waitFor({ state: 'attached' });
    await target.evaluate(e => e.scrollIntoView({ block: 'start' }));
  };
  // The room's own clock, as the writer sees it.
  const roomClock = async () => {
    const [minutes, seconds] = (await page.locator('#room-clock').innerText()).trim().split(':').map(Number);
    return minutes * 60 + seconds;
  };
  // The room stage repeats the landing header inside the hidden #room section, so the landing
  // nav and entrance locators are anchored to the visible #landing stage.
  const landingNav = page.locator('#landing nav[aria-label=Main]');
  const landingDoor = page.locator('#landing .cta a[href="#trial"]');
  const ldGraph = async () => (JSON.parse(await page.locator('script[type="application/ld+json"]').first().textContent()))['@graph'];

  await block('landing/hero', async () => {
    await step('page loads', async () => { const r = await page.goto(url('/')); ok(r.ok(), `status ${r.status()}`); });
    await step('H1 "Keep typing or" + "lose every word."', async () => {
      const h1 = page.locator('h1.h1');
      ok(await h1.count() === 1, `${await h1.count()} h1 elements`);
      const t = (await h1.innerText()).replace(/\s+/g, ' ').trim();
      ok(t === 'Keep typing or lose every word.', `H1 is "${t}"`);
    });
    await step('second line is the red handwritten one', async () => {
      const h = page.locator('h1.h1 .hand');
      const [f, c] = await h.evaluate(e => [getComputedStyle(e).fontFamily, getComputedStyle(e).color]);
      ok(/reenie/i.test(f), `font ${f}`);
      const [r, g, b] = c.match(/\d+/g).map(Number);
      ok(r > 150 && g < 100 && b < 100, `colour ${c} is not red`);
    });
    await step('subheadline states the rule under the H1', async () => {
      const sub = page.locator('#landing header.hero p.sub');
      ok(await sub.count() === 1, `${await sub.count()} subheadlines in the hero`);
      const t = (await sub.innerText()).replace(/\s+/g, ' ').trim();
      ok(t === 'Write It Down is a forward-only writing timer for people who get stuck rewriting their first sentence.', `subheadline is "${t}"`);
    });
    await step('top bar: one Download for Mac pill routed to /download/', async () => {
      const pill = landingNav.locator('a', { hasText: /^download for mac$/i });
      ok(await pill.count() === 1, `${await pill.count()} pills in the visible landing nav`);
      ok(await pill.getAttribute('href') === 'download/', `pill href is ${await pill.getAttribute('href')}`);
    });
  });
  await block('landing/demo', async () => {
    await step('demo sheet fills >=60% of the first viewport', async () => {
      const b = await page.locator('#demo .paper').boundingBox();
      const r = Math.min(b.height, size.height) / size.height; ok(r >= 0.6, `demo sheet covers ${(r * 100).toFixed(0)}% of the viewport`); return `${(r * 100).toFixed(0)}%`;
    });
    await step('demo is the scripted preview with a 60-second clock', async () => {
      ok(/^\d:\d\d$/.test((await page.locator('#clock').innerText()).trim()), 'clock');
      ok(await page.locator('#demo .paper').isVisible(), 'sheet hidden');
    });
    await step('the door is the only entrance, and it sits above the demo', async () => {
      const cta = page.locator('#landing .cta'), demo = page.locator('#demo');
      ok(await cta.count() === 1, `${await cta.count()} entrance bands`);
      const c = await cta.boundingBox(), d = await demo.boundingBox();
      ok(c.y + c.height <= d.y + 2, 'the entrance band is not above the demo');
      ok(await cta.locator('a').count() === 1, `${await cta.locator('a').count()} links in the entrance band`);
      ok(await cta.locator('> *').count() === 1, `${await cta.locator('> *').count()} elements in the entrance band`);
      ok(await page.locator('.cta-buy').count() === 0, 'a buy line came back under the door');
      ok(await landingNav.locator('a.nav-buy', { hasText: /^buy$/i }).count() === 1, 'the header lost its one Buy');
      const fills = await page.evaluate(() => [getComputedStyle(document.querySelector('.home-nav a.nav-buy')).backgroundColor, getComputedStyle(document.querySelector('#landing a.btn-primary[href="#trial"]')).backgroundColor]);
      ok(fills[0] === fills[1] && fills[0] !== 'rgba(0, 0, 0, 0)', `the header Buy is not the door's solid ink pill (${fills.join(' vs ')})`);
      ok(await page.locator('#landing a.btn-primary[href="#trial"]').count() === 1, 'more than one 60-second door on the page');
      ok((await landingDoor.innerText()).trim() === 'Start a free 60-second session', 'CTA missing');
      ok(await landingDoor.getAttribute('href') === '#trial', 'the door does not open the trial');
      const screen = await page.evaluate(() => {
        const pin = document.createElement('style');
        pin.textContent = '.home{--sans:Arial, sans-serif}';
        document.head.append(pin);
        const r = s => document.querySelector(s).getBoundingClientRect();
        const door = r('#landing .cta a[href="#trial"]'), paper = r('#demo .paper');
        pin.remove();
        return { doorBottom: door.bottom, paperTop: paper.top, paperHeight: paper.height };
      });
      ok(screen.doorBottom <= size.height, `the door ends at ${Math.round(screen.doorBottom)} px, past the ${size.height} px first screen`);
      ok(screen.doorBottom <= screen.paperTop, 'the door is not above the demo sheet');
      ok(Math.min(screen.paperHeight, size.height) / size.height >= 0.6, `the sheet keeps ${Math.round(Math.min(screen.paperHeight, size.height) / size.height * 100)}% of the first viewport`);
      ok(/8 seconds/.test(await page.locator('#landing').innerText()), 'the page no longer states the eight-second rule');
    });
    await step('the trimmed blocks are gone: no reassurance line, no points band, no facts table, no closing block', async () => {
      ok(await page.locator('#landing .cta-note, #landing .points, #landing #facts, #landing .callback').count() === 0, 'a removed block is still on the page');
      const text = await page.locator('#landing').innerText();
      for (const gone of ['No account. Nothing is saved. Just the timer.', 'Real rules, real numbers', 'Straight answers, taken from how the app works today.', 'A native writing room.'])
        ok(!text.includes(gone), `the page still says "${gone}"`);
    });
    await step('no waived sign-in feature offered', async () => {
      const bad = await waivedOffers(page); ok(bad.length === 0, `found ${JSON.stringify(bad)}`);
    });
  });
  await block('landing/seo', async () => {
    await step('canonical, meta description, og:*, twitter:card present and correct', async () => {
      const m = await page.evaluate(() => {
        const g = (sel, at) => document.querySelector(sel)?.getAttribute(at) || '';
        return { canonical: g('link[rel=canonical]', 'href'), desc: g('meta[name=description]', 'content'), ogt: g('meta[property="og:title"]', 'content'), ogd: g('meta[property="og:description"]', 'content'), ogi: g('meta[property="og:image"]', 'content'), ogu: g('meta[property="og:url"]', 'content'), tw: g('meta[name="twitter:card"]', 'content'), title: document.title };
      });
      ok(m.canonical === 'https://writeitdown.app/', `canonical ${m.canonical}`);
      ok(m.desc.length > 40 && m.ogd.length > 40 && m.ogt.length > 5, 'description/og text missing');
      ok(/^https:\/\/writeitdown\.app\/og\.png$/.test(m.ogi) && m.ogu === 'https://writeitdown.app/' && m.tw, `og image/url/twitter ${m.ogi} ${m.ogu} ${m.tw}`);
      ok(/write it down/i.test(m.title), `title ${m.title}`);
    });
    await step('og.png is served as an image', async () => {
      const r = await ctx.request.get(url('/og.png')); ok(r.status() === 200 && /image\/png/.test(r.headers()['content-type'] || ''), `og.png ${r.status()} ${r.headers()['content-type']}`);
    });
    await step('lockup and favicon SVGs use the image content type', async () => {
      for (const asset of ['/logo/write-it-down-lockup.svg', '/logo/write-it-down-lockup-plate.svg', '/favicon.svg', '/favicon-dark.svg']) {
        const r = await ctx.request.get(url(asset));
        const type = (r.headers()['content-type'] || '').split(';')[0].trim();
        ok(r.status() === 200 && type === 'image/svg+xml', `${asset} ${r.status()} ${r.headers()['content-type']}`);
      }
    });
    await step('SoftwareApplication JSON-LD parses: 4.99 USD, InStock, macOS 14+', async () => {
      const g = await ldGraph(); const a = g.find(x => x['@type'] === 'SoftwareApplication'); ok(a, 'no SoftwareApplication');
      ok(a.offers.price === '4.99' && a.offers.priceCurrency === 'USD', `offer ${JSON.stringify(a.offers)}`);
      ok(/InStock$/.test(a.offers.availability), `availability ${a.offers.availability}`);
      ok(/macOS 14/.test(a.operatingSystem), `os ${a.operatingSystem}`);
    });
    await step('heading tree: one h1, h2 order per SEO.md, 3 card h3 under how, 6 h3 under FAQ', async () => {
      const tree = (await page.locator('#landing h1, #landing h2, #landing h3').evaluateAll(els => els.map(e => e.tagName.toLowerCase() + ' ' + e.textContent.replace(/\s+/g, ' ').trim()))).join('\n');
      const h = tree.split('\n'); ok(h.filter(x => x.startsWith('h1 ')).length === 1, 'need exactly one h1 in the landing');
      const order = [/^h1 Keep typing or lose every word\.$/, /^h2 How it works$/, /^h3 Start a timer$/, /^h3 Never stop typing$/, /^h3 Copy what you wrote$/, /^h2 Why it works/, /^h2 Pricing/, /^h2 Questions, answered/];
      order.forEach((re, i) => ok(re.test(h[i] || ''), `heading ${i}: "${h[i]}" does not match ${re}`));
      ok(h.slice(8, 14).every(x => x.startsWith('h3 ')) && h.length === 14, `FAQ headings: ${JSON.stringify(h.slice(8))}`);
    });
  });
  await block('landing/core-rule', async () => {
    await step('the demo is the one picture of the stop: no moment cards repeat it', async () => {
      ok(await page.locator('#core, .moments, .mo').count() === 0, 'the moment cards are back');
    });
  });
  await block('landing/how-it-works', async () => {
    await step('3 cards: a short title over one approved line each', async () => {
      await show('#how');
      const t = await page.locator('#how .cards .card .txt p').allInnerTexts();
      ok(JSON.stringify(t.map(x => x.trim())) === JSON.stringify(['Start a free 60-second session in your browser, or pick a 1, 5, 10, 20, or 30-minute timer in the Mac app.', 'Type the next word without stopping to delete, paste, cut, or undo, because a warning counts 3, 2, 1 after 5 seconds of silence and deletes your draft at 8 seconds.', 'Keep going until the timer reaches zero, and the finished text is yours to copy.']), `cards ${JSON.stringify(t)}`);
      const h3 = await page.locator('#how .cards .card h3').allInnerTexts(); ok(JSON.stringify(h3) === JSON.stringify(['Start a timer', 'Never stop typing', 'Copy what you wrote']), `card titles ${JSON.stringify(h3)}`);
    });
  });
  await block('landing/mac-block', async () => {
    await step('Download free trial link reaches /download/ (200, real page)', async () => {
      const h = await page.locator('#mac a', { hasText: /^download for mac \(3 free sessions\)$/i }).getAttribute('href'); ok(h === 'download/', `href ${h}`);
      const r = await ctx.request.get(url('/download/'));
      const h1 = /<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(await r.text());
      const heading = (h1?.[1] || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      ok(r.status() === 200 && heading === 'Write It Down for Mac', `download page h1 is "${heading}"`);
    });
    await step('Buy link points at the purchase page', async () => {
      ok(await page.locator('#mac a[href="buy.html"]').count() === 1, 'Buy link missing');
    });
  });
  await block('landing/faq', async () => {
    await step('FAQ: 6 details, first open; open/close toggles by click and keyboard', async () => {
      await show('#faq'); const d = page.locator('#faq details'); ok(await d.count() === 6, `${await d.count()} items`);
      ok(await d.nth(0).evaluate(e => e.open), 'first item should start open');
      const sum = d.nth(1).locator('summary'); await sum.click(); ok(await d.nth(1).evaluate(e => e.open), 'did not open on click');
      ok(await d.nth(1).locator('p').isVisible(), 'answer not visible when open');
      await sum.click(); ok(!(await d.nth(1).evaluate(e => e.open)), 'did not close on click');
      await sum.focus(); await page.keyboard.press('Enter'); ok(await d.nth(1).evaluate(e => e.open), 'did not open on Enter');
      await page.keyboard.press('Enter'); ok(!(await d.nth(1).evaluate(e => e.open)), 'did not close on Enter');
    });
    await step('FAQ text equals the FAQPage JSON-LD (same 6 questions and answers)', async () => {
      const q = (await ldGraph()).find(x => x['@type'] === 'FAQPage'); ok(q && q.mainEntity.length === 6, 'FAQPage needs 6 questions');
      const vis = await page.locator('#faq details').evaluateAll(els => els.map(e => [e.querySelector('summary h3').textContent.replace(/\s+/g, ' ').trim(), e.querySelector('p').textContent.replace(/\s+/g, ' ').trim()]));
      q.mainEntity.forEach((m, i) => { ok(vis[i][0] === m.name, `Q${i + 1} "${vis[i][0]}" != JSON-LD "${m.name}"`); ok(vis[i][1] === m.acceptedAnswer.text.replace(/\s+/g, ' ').trim(), `A${i + 1} differs from JSON-LD`); });
    });
  });
  await block('landing/footer', async () => {
    await step('Trefoil Studio, Product/Help/Legal links all resolve', async () => {
      await show('footer'); const t = await page.locator('footer').innerText(); ok(/Trefoil Studio/.test(t), 'Trefoil Studio missing');
      const hrefs = await page.locator('footer a').evaluateAll(els => els.map(e => e.getAttribute('href')));
      for (const n of ['support.html', 'privacy.html', 'terms.html', 'impressum.html', 'download/', 'mailto:contact@trefoilstudio.com', '#trial', 'buy.html']) ok(hrefs.includes(n), `footer link ${n} missing`);
      for (const h of hrefs.filter(h => !/^(mailto:|#)/.test(h))) { const r = await ctx.request.get(url('/' + h.split('#')[0])); ok(r.status() === 200, `${h} -> ${r.status()}`); }
    });
  });
  await block('download', async () => {
    await step('top-bar pill goes to /download/ (a phone shows only Buy there, so it takes the Mac card link)', async () => {
      await page.goto(url('/'));
      await (size.width >= 460 ? landingNav.locator('a', { hasText: /^download for mac$/i }) : page.locator('#mac a[href="download/"]')).click();
      await page.waitForURL(/\/download\/?$/);
      const h1 = page.locator('main h1');
      ok(await h1.count() === 1, `${await h1.count()} h1 elements on the download page`);
      ok((await h1.innerText()).trim() === 'Write It Down for Mac', 'download page H1 missing (host may serve the landing as fallback)');
    });
    await step('trial terms: 3 sessions, $4.99 once, 2 computers, 14-day refund', async () => {
      const t = (await page.locator('#requirements').innerText()).toUpperCase();
      ok(/3 FREE SESSIONS/.test(t) && /\$4\.99 ONCE/.test(t) && /2 COMPUTERS/.test(t) && /14-DAY REFUND/.test(t), `terms read "${t}"`);
    });
    await step('no waived sign-in feature offered on download page', async () => { const bad = await waivedOffers(page, 'main'); ok(bad.length === 0, `found ${JSON.stringify(bad)}`); });
    await step('DMG link is the canonical URL', async () => {
      const link = page.locator('main a[data-launch="dmg"]');
      ok(await link.count() === 1, `${await link.count()} DMG links on the download page`);
      const h = await link.getAttribute('href'); ok(h === DMG_URL, `href is ${h}`);
    });
    await step('terms, button and DMG link on screen, and no checksum on the page (D-128)', async () => {
      await page.evaluate(() => { const t = document.querySelector('.dlbox').getBoundingClientRect(); window.scrollBy(0, t.top - 90); });
      ok(!/SHA-256|shasum/.test(await page.locator('main').innerText()), 'the page shows a checksum or a Terminal command');
      for (const sel of ['#requirements', 'main a[data-launch="dmg"]']) {
        ok(await page.locator(sel).count() === 1, `${sel} matches ${await page.locator(sel).count()} elements`);
        const bx = await page.locator(sel).boundingBox(); ok(bx && bx.y >= 0 && bx.y + bx.height <= size.height, `${sel} is not fully on screen`);
      }
    });
    await step('download page: canonical + og tags + title', async () => {
      const m = await page.evaluate(() => ({ c: document.querySelector('link[rel=canonical]')?.href, t: document.querySelector('meta[property="og:title"]')?.content, d: document.querySelector('meta[name=description]')?.content, u: document.querySelector('meta[property="og:url"]')?.content }));
      ok(m.c === 'https://writeitdown.app/download/' && m.u === 'https://writeitdown.app/download/' && m.t && m.d, `meta ${JSON.stringify(m)}`);
    });
    await step('download page: install and activate are one link to the Mac guide (D-135)', async () => {
      const a = page.locator('main .dl-alt a[href="../mac.html#install"]');
      ok(await a.count() === 1, `${await a.count()} install links`);
    });
    await step('DMG: 200, diskimage type, size >=1 MB, not HTML, and the expected build when --expect-sha is given', async () => {
      const r = await ctx.request.get(url(new URL(DMG_URL).pathname));
      ok(r.status() === 200, `status ${r.status()}`);
      const ct = r.headers()['content-type'] || ''; ok(ct.split(';')[0].trim() === 'application/x-apple-diskimage', `content-type ${ct}`);
      const body = await r.body(); ok(body.length >= 1_000_000, `size ${body.length} bytes is implausible for a DMG`);
      ok(!/^<!doctype html|^<html/i.test(body.subarray(0, 64).toString()), 'body is an HTML page');
      if (!expectSha) return `${body.length} bytes`;
      const got = crypto.createHash('sha256').update(body).digest('hex'); ok(got === expectSha.toLowerCase(), `sha256 of file ${got} != expected ${expectSha}`);
      return `${body.length} bytes, the expected build`;
    });
    await step('missing DMG returns 404, never HTML', async () => {
      const r = await ctx.request.get(url(`/download/missing-${crypto.randomUUID()}.dmg`));
      ok(r.status() === 404, `status ${r.status()}`);
      ok(!/text\/html/i.test(r.headers()['content-type'] || ''), 'HTML content type');
      ok(!/<(?:!doctype|html)\b/i.test(await r.text()), 'HTML fallback body');
    });
  });
  await block('full-session', async () => {
    await step('finished draft and real clipboard equal typed text', async () => {
      await page.goto(url('/'));
      await landingDoor.click();
      await page.locator('#room').waitFor({ state: 'visible' });
      await page.locator('#editor').click();
      const prose = 'I walked to the station this morning and watched the sun rise over the roofs. The next train was late, so I had time to think about the letter I wanted to write. I am putting those thoughts on paper now, one sentence at a time. ';
      let typed = '';
      // Characters typed while the room's clock still showed time remaining. Everything in this prefix
      // must be in the finished draft.
      let confirmed = 0;
      const started = Date.now();
      // The session starts at the first keystroke, not at page load, so a loop that counts from before
      // the door was clicked runs past the deadline by however long the setup took, and then reads a
      // finished draft as a lost character (measured 2026-11-09: one character short at 60.179 s, the
      // draft kept and the editor hidden, which is the product behaving correctly). Reading the clock
      // the writer reads removes that arithmetic, and with it the dependence on how long one keystroke
      // takes on a busy machine.
      while (await roomClock() > 1) {
        ok(await page.locator('#editor').isVisible(), 'session finished before the clock reached zero');
        ok(Date.now() - started < 90000, 'the session clock never reached zero');
        const char = prose[typed.length % prose.length];
        await page.keyboard.type(char, { delay: 90 });
        typed += char;
        // A keystroke can land after a deadline the room has not painted yet. That one is the session's
        // last and may be dropped; every character typed while the clock still ran must be in the draft.
        if (await roomClock() > 0) {
          ok(await page.locator('#editor').inputValue() === typed, 'input lost or draft wiped during continuous typing');
          confirmed = typed.length;
        }
      }
      await page.locator('#kept').waitFor({ state: 'visible', timeout: 5000 });
      ok(Date.now() - started >= 60000, 'session finished before sixty seconds');
      ok((await page.locator('#room-clock').textContent()).trim() === '0:00', 'clock did not reach zero');
      ok(await page.locator('#room .chrome-row').evaluate(e => getComputedStyle(e).visibility) === 'hidden', 'the frozen 0:00 is still on the kept sheet');
      // The kept draft is the typed stream: it invents nothing, and it holds every character typed while
      // the room still had time on its clock.
      const kept = await page.locator('#kept-text').textContent();
      ok(confirmed > 0, 'no keystroke was confirmed before the deadline');
      ok(kept.length <= typed.length, `kept ${kept.length} characters, more than the ${typed.length} typed`);
      ok(kept.startsWith(typed.slice(0, confirmed)), `kept ${kept.length} characters, missing one of the first ${confirmed} typed`);
      ok(/^1\s+minute · \d+\s+words? · Nothing here is saved\.$/.test(await page.locator('#receipt').innerText()), 'kept receipt missing');
      ok(!await page.locator('#kept a[href="download/?from=kept"]').isVisible(), 'the kept paper sells before Copied');
      await page.locator('#restart').click();
      ok(await page.locator('#room').getAttribute('data-phase') === 'kept' && await page.locator('#kept-text').textContent() === kept, 'one Begin again press threw an uncopied draft away');
      ok(/^(Click|Tap) Begin again once more to discard without copying\.$/.test((await page.locator('#exit-hint').innerText()).trim()), 'the discard confirmation is missing');
      ok(await page.getByRole('button', { name: 'Copy text', exact: true }).isVisible(), 'Copy text missing');
      await page.evaluate(() => navigator.clipboard.writeText('journey clipboard sentinel'));
      await page.locator('#copy').click();
      await page.getByRole('button', { name: 'Copied', exact: true }).waitFor({ state: 'visible' });
      const copied = await page.evaluate(() => navigator.clipboard.readText());
      ok(copied === kept, 'clipboard differs from the finished draft');
      ok(await page.locator('#kept a[href="download/?from=kept"]').isVisible(), 'Copied did not bring the Mac app route');
      const touch = await page.evaluate(() => matchMedia('(hover: none), (any-pointer: coarse)').matches);
      await page.locator('#exit').click();
      ok((await page.locator('#exit').innerText()).trim() === (touch ? 'Exit' : 'Esc to exit'), 'exit control missing');
      ok((await page.locator('#exit-hint').innerText()).trim() === (touch ? 'Tap EXIT again to leave and delete the draft.' : 'Press Esc again to leave and delete the draft.'), 'exit confirmation missing');
      ok(await page.locator('#room').isVisible(), 'one exit act left the room');
      await page.locator('#exit').click();
      await page.locator('#room').waitFor({ state: 'hidden' });
      ok(await page.locator('#landing').isVisible(), 'the second exit act did not return to the landing');
    });
  });
  await block('silence-wipe', async () => {
    await step('draft is deleted after eight seconds of silence', async () => {
      await page.goto(url('/'));
      await landingDoor.click();
      await page.locator('#room').waitFor({ state: 'visible' });
      ok(await page.locator('#editor').inputValue() === '', 'restart retained text');
      await page.locator('#editor').click();
      const text = 'The rain has stopped and I can hear the birds outside.';
      await page.keyboard.type(text, { delay: 90 });
      ok(await page.locator('#editor').inputValue() === text, 'fresh session did not accept the sentence');
      await page.waitForTimeout(8100);
      ok(await page.locator('#editor').inputValue() === '', 'silent draft was not deleted');
      ok(/^Draft deleted\.$/.test((await page.locator('#failure-note').innerText()).trim()), 'deletion sentence missing');
      ok(!/TYPE TO START AGAIN|DRAFT DELETED AT/.test(await page.locator('#room').innerText()), 'the retired receipt is still on the failure screen');
      ok(!await page.locator('#kept').isVisible(), 'silent session incorrectly kept');
      ok((await page.locator('#failed h1').innerText()).trim() === 'You stopped.', 'failure headline missing');
      ok(await page.getByRole('button', { name: 'Begin again', exact: true }).isVisible(), 'Begin again missing');
      ok((await page.locator('#room-count').innerText()).trim() === '0 words', 'wiped count is not 0 words');
      // The stopped screen is one group anchored at 33% of the sheet, with the session chrome
      // off. Geometry is measured, not eyeballed (D-070).
      const stopped = await page.locator('#failed').evaluate(element => {
        const paper = element.closest('.room-paper');
        const p = paper.getBoundingClientRect();
        const box = node => {
          const r = node.getBoundingClientRect();
          return { top: r.top - p.top, bottom: r.bottom - p.top, height: r.height };
        };
        const css = node => getComputedStyle(node);
        const group = box(element);
        const line = element.querySelector('.failure-note');
        const button = element.querySelector('#begin-again');
        return {
          anchor: (group.top + group.height / 2) / p.height,
          gapLine: box(line).top - box(element.querySelector('h1')).bottom,
          gapButton: box(button).top - box(line).bottom,
          pill: { height: box(button).height, font: css(button).fontSize, weight: css(button).fontWeight,
            padX: parseFloat(css(button).paddingLeft) },
          clock: css(paper.querySelector('.chrome-row')).visibility,
          bar: css(paper.querySelector('.bar')).visibility,
        };
      });
      ok(Math.abs(stopped.anchor - 0.33) < 0.005, `the group midpoint sits at ${(stopped.anchor * 100).toFixed(2)}% of the sheet`);
      ok(Math.abs(stopped.gapLine - 9) < 0.5, `headline to line is ${stopped.gapLine}`);
      ok(Math.abs(stopped.gapButton - 24) < 0.5, `line to button is ${stopped.gapButton}`);
      ok(stopped.pill.height === 48 && stopped.pill.font === '15px' && stopped.pill.weight === '500'
        && stopped.pill.padX === 20, `the pill is ${JSON.stringify(stopped.pill)}`);
      ok(stopped.clock === 'hidden' && stopped.bar === 'hidden', 'the session chrome is still on the stopped sheet');
      await page.keyboard.press('Enter');
      await page.locator('#room').waitFor({ state: 'visible' });
      ok(await page.locator('#room .chrome-row').isVisible(), 'the restart did not bring the clock back');
    });
  });
  await block('legal', async () => {
    for (const p of ['support', 'privacy', 'terms']) await step(`${p} reachable`, async () => {
      await page.goto(url(`/${p}.html`));
      const h1 = page.locator('main h1');
      ok(await h1.count() === 1, `${await h1.count()} h1 elements on ${p}.html`);
      const h = (await h1.innerText()).trim(); ok(h.toLowerCase() === p, `H1 is "${h}"`);
    });
  });
  // The buyer's shortest path. A person who clicks the header's Buy on the landing must reach the price
  // and a working checkout without meeting the manual: two clicks, one screen, no scrolling, and no stop
  // on mac.html. This is the behaviour the change protects, so it is asserted end to end on both engines
  // rather than inferred from the link's href.
  if (!scenarios || scenarios.includes('buy-page')) {
    await block('buy-page', async () => {
      const service = LICENSE_SERVICE;
      const hosted = 'https://checkout.stripe.com/c/pay/cs_test_buy_page_fixture';
      const visited = [];
      page.on('framenavigated', frame => { if (frame === page.mainFrame()) visited.push(frame.url()); });
      await ctx.route('https://licenses.writeitdown.app/**', route => route.abort());
      await ctx.route('https://checkout.stripe.com/**', route => route.fulfill({ contentType: 'text/html', body: '<h1>Hosted checkout fixture</h1>' }));
      let posts = 0;
      await ctx.route(`${service}/checkout`, route => {
        ok(route.request().method() === 'POST', 'checkout must POST');
        posts++;
        return route.fulfill({ json: { url: hosted } });
      });
      await step('the header Buy opens the price, not the documentation', async () => {
        await page.goto(url('/'));
        await page.locator('#landing .home-nav a.nav-buy').click();
        await page.waitForURL(/\/buy(\.html)?$/);
        const heading = (await page.locator('main h1').innerText()).trim();
        ok(heading === '$4.99 once', `the purchase page leads with "${heading}"`);
        ok(await page.locator('#buy-form').count() === 1, 'the purchase page carries no checkout control');
        ok(!visited.some(u => /\/mac\.html/.test(u)), `the walk passed through ${visited.join(' -> ')}`);
      });
      await step('the purchase page fits one screen at this size', async () => {
        const box = await page.evaluate(() => ({
          scroll: document.documentElement.scrollHeight, view: innerHeight,
          buy: document.querySelector('#buy-form button').getBoundingClientRect(),
          price: document.querySelector('.buy-price').getBoundingClientRect(),
          ghost: document.querySelector('#buy .doc-actions > .btn-ghost').getBoundingClientRect(),
        }));
        ok(box.scroll <= box.view, `the page needs ${box.scroll - box.view}px of scrolling at ${size.width}px`);
        for (const [name, rect] of [['the price', box.price], ['Buy', box.buy], ['Download free trial', box.ghost]])
          ok(rect.top >= 0 && rect.bottom <= box.view, `${name} is not fully on the first screen at ${size.width}px`);
      });
      await step('one more click hands the buyer to the hosted checkout, never the docs page', async () => {
        await page.getByRole('button', { name: 'Buy for $4.99 once', exact: true }).click();
        await page.waitForURL(hosted);
        ok(posts === 1, `expected one checkout POST, saw ${posts}`);
        ok(!visited.some(u => /\/mac\.html/.test(u)), `the walk passed through ${visited.join(' -> ')}`);
      });
    });
  }
  await block('mac-purchase', async () => {
    const service = LICENSE_SERVICE;
    const hosted = 'https://checkout.stripe.com/c/pay/cs_test_journey_fixture';
    const licenseKey = 'WID-JOURNEY-FIXTURE-NOT-A-LICENSE';
    let posts = 0;
    await ctx.route('https://licenses.writeitdown.app/**', route => route.abort());
    await ctx.route('https://checkout.stripe.com/**', route => route.fulfill({ contentType: 'text/html', body: '<h1>Hosted checkout fixture</h1>' }));
    await ctx.route(`${service}/checkout`, route => {
      ok(route.request().method() === 'POST', 'checkout must POST');
      posts++;
      return route.fulfill({ json: { url: hosted } });
    });
    await step('Buy follows harness checkout and Back permits another checkout', async () => {
      await page.goto(url('/buy.html'));
      const buy = page.getByRole('button', { name: 'Buy for $4.99 once', exact: true });
      await buy.click();
      await page.waitForURL(hosted);
      ok(posts === 1, 'expected one checkout POST');
      await page.goBack();
      ok(await buy.isEnabled(), 'Buy remains disabled after Back');
      ok(await page.locator('#checkout-status').textContent() === '', 'stale checkout status');
      await buy.click();
      await page.waitForURL(hosted);
      ok(posts === 2, 'Back did not permit retry');
    });
    await ctx.route(`${service}/license?session_id=cs_test_paid_fixture`, route => route.fulfill({ json: { licenseKey } }));
    await step('paid fixture delivers key, copy control and activation sentence, cleans URL', async () => {
      await page.goto(url('/mac.html?session_id=cs_test_paid_fixture'));
      await page.locator('#license-result').waitFor({ state: 'visible' });
      ok(await page.locator('#license-key').textContent() === licenseKey, 'fixture key missing');
      ok(await page.getByRole('button', { name: 'Copy license key', exact: true }).isVisible(), 'copy control missing');
      ok((await page.locator('#license-result').innerText()).includes("Paste this key into the app's activation field."), 'activation sentence missing');
      ok(!new URL(page.url()).searchParams.has('session_id'), 'credential retained after delivery');
    });
    await ctx.route(EXPECTED_404_URL, route => route.fulfill({ status: 404, json: { error: 'not_found' } }));
    await step('unpaid fixture shows neutral notice, no key, and clears the credential', async () => {
      await page.goto(url(`/mac.html?session_id=${PENDING_SESSION}`));
      await page.getByText('Your license is not ready yet.', { exact: true }).waitFor();
      ok(!await page.locator('#license-key').isVisible(), 'unpaid key visible');
      ok(!await page.locator('#copy-license').isVisible(), 'unpaid copy visible');
      ok(!new URL(page.url()).searchParams.has('session_id'), 'credential retained after a failed delivery');
      ok(await page.locator('#retry-license').isVisible(), 'the buyer has no retry control');
    });
  });
  await block('console', async () => { await step('no unexpected console errors across the journey', async () => ok(errors.length === 0, errors.slice(0, 3).join(' | '))); });

  const vid = page.video(); await ctx.close();
  if (vid) { const dest = path.join(dir, `journey-${tag}.webm`); fs.renameSync(await vid.path(), dest); console.log(`video [${tag}]: ${dest}`); }
}

fs.mkdirSync(out, { recursive: true });
let chrome; try { chrome = await chromium.launch({ channel: 'chrome' }); } catch { chrome = await chromium.launch(); }
const wk = await webkit.launch();
console.log(`journey base=${base} out=${out}`);
for (const s of sizes) await run(s, s.engine === 'webkit' ? wk : chrome);
await wk.close(); await chrome.close();
const fails = results.filter(r => r.status === 'FAIL');
fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify({ base, scenarios: scenarios ?? null, results }, null, 1));
console.log(`\nSUMMARY base=${base}: ${results.filter(r => r.status === 'PASS').length} pass, ${fails.length} fail; ${waivers.length} WAIVED (absent feature or pending maintainer acceptance)`);
process.exit(fails.length ? 1 : 0);
