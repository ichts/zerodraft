import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { fontsSettled, openPage, sweepTimeout } from './page-sweep.mjs';

// The shared type set (D-125, D-132). The Mac app and writeitdown.app draw text with the same faces: Allo for
// every role the tool owns (every heading, everything the tool says), Write It Down Draft for what the writer
// writes (the paper's own face) with Write It Down Draft CJK for its Chinese, and Paper Mono for literal machine
// strings (a license key). Reenie Beanie is the one declared exception: the landing's hand accent, marketing
// only, never in the room and never on the Mac (D-057).
//
// A role that leaves this set fails here rather than on a captain's screen. The Mac half of the same
// contract is apps/macos/FirstLine/Tests/FirstLineTests/TypographyParityTests.swift; both halves read
// qa/shared-type-baseline.json for the advances, so a size, face or tracking change on either surface
// fails the other surface's test with a readable number.
const SHARED = {
  product: /^"?Allo"?$/,
  writing: /^"Write It Down Draft"$/,
  chinese: /^"Write It Down Draft CJK"$/,
  machine: /^"Paper Mono"$/,
  accent: /^"Reenie Beanie"$/,
};
const baseline = JSON.parse(readFileSync(new URL('./shared-type-baseline.json', import.meta.url)));
const pages = ['index.html', 'download/', 'buy.html', 'mac.html', 'support.html', 'privacy.html', 'terms.html', 'impressum.html',
  'what-is-write-it-down.html', 'is-my-writing-saved.html', 'delete-a-draft.html',
  'write-it-down-free-trial.html', 'write-it-down-mac-vs-web.html', 'write-it-down-price.html'];
const fontHosts = /fonts\.(googleapis|gstatic)\.com/;

const firstFamily = stack => stack.split(',')[0].trim().replace(/^'(.*)'$/, '"$1"');

// Walks every element that renders its own text and reports the family it resolved to, so a new
// component cannot quietly pick a face up outside the set.
const census = () => {
  const rows = [];
  for (const element of document.querySelectorAll('body *')) {
    if (!element.getClientRects().length) continue;
    const text = [...element.childNodes]
      .filter(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim())
      .map(node => node.textContent.trim()).join(' ');
    if (!text) continue;
    const style = getComputedStyle(element);
    rows.push({
      tag: element.tagName.toLowerCase(),
      // A literal machine string keeps its monospace inside the element that declares it: the hash's
      // two unbroken halves and the install command's argument are spans inside their `code` block.
      inCode: element.closest('code, pre, kbd, samp') !== null,
      // What the writer writes: the room's draft and ink layer, the kept draft and the demo's lines.
      onPaper: element.closest('#editor, .editor-ink, .kept-text, .prev-line, .script') !== null,
      id: element.id,
      classes: element.className && typeof element.className === 'string' ? element.className : '',
      family: style.fontFamily,
      size: style.fontSize,
      weight: style.fontWeight,
      letterSpacing: style.letterSpacing,
      text: text.slice(0, 40),
    });
  }
  return rows;
};

const faceOf = row => Object.entries(SHARED)
  .find(([, pattern]) => pattern.test(firstFamily(row.family)))?.[0] ?? `unknown:${firstFamily(row.family)}`;

test('every text role on every shipped page stays in the shared type set', async ({ page }) => {
  test.setTimeout(sweepTimeout(pages.length));
  const found = new Map();
  for (const path of pages) {
    await openPage(page, path);
    // The landing's writing role is the demo's scripted line, so the census waits for its first word.
    if (path === 'index.html') await page.waitForFunction(() => document.querySelector('#cur')?.textContent.trim());
    const rows = await page.evaluate(census);
    for (const row of rows) {
      const face = faceOf(row);
      if (!found.has(face)) found.set(face, []);
      found.get(face).push(`${path} ${row.tag}${row.id ? '#' + row.id : ''}.${row.classes.split(' ')[0]} "${row.text}"`);
    }
    const stray = rows.filter(row => {
      const face = faceOf(row);
      if (face === 'accent') return !/\bhand\b/.test(row.classes);
      if (row.onPaper) return face !== 'writing';
      return !['product', 'machine'].includes(face);
    });
    expect(stray.map(row => `${path} ${row.tag}.${row.classes}: ${row.family}`), `${path}: a text role left the shared set`).toEqual([]);
    const machine = rows.filter(row => faceOf(row) === 'machine');
    expect(machine.every(row => row.tag === 'code' || row.inCode), `${path}: monospace is reserved for code, found ${machine.map(r => `${r.tag}${r.inCode ? ' (in code)' : ''}`).join(',')}`).toBe(true);
  }
  // The census is only a guard if it actually sees the shared faces on the pages that carry them.
  // The product face, the writing face (the landing demo's line) and the hand accent are on every census; no
  // shipped page sets a literal code string today (D-128).
  expect([...found.keys()].sort(), 'the shared faces are present and named').toEqual(['accent', 'product', 'writing']);
  expect(found.get('writing').every(row => row.startsWith('index.html ')), 'the writing face stays on the paper').toBe(true);
  expect(found.get('accent').length, 'the hand accent exists on the landing only').toBeLessThanOrEqual(3);
  expect(found.get('accent').every(row => row.startsWith('index.html ')), 'the hand accent stays on the landing').toBe(true);
});

test('the site serves its own faces and never asks another host for one', async ({ page }, info) => {
  test.setTimeout(sweepTimeout(pages.length));
  // Derived from the configured baseURL so the suite holds its own origin on another port.
  const origin = new URL(info.project.use.baseURL).origin;
  const foreign = [];
  page.on('request', request => {
    const url = request.url();
    if (!url.startsWith(origin)) {
      if (fontHosts.test(url) || /\.(woff2?|ttf|otf)(\?|$)/.test(url)) foreign.push(url);
    }
  });
  for (const path of pages) {
    await openPage(page, path);
    // The request log is the assertion, so wait for the faces this page loads before reading it.
    await fontsSettled(page);
  }
  expect(foreign, 'no page fetches a face from another origin').toEqual([]);

  // With both font hosts refused, the writing face must still be the bundled Write It Down Draft, not a local fallback.
  await page.route(fontHosts, route => route.abort());
  await openPage(page, 'index.html');
  const resolved = await page.evaluate(async () => {
    await document.fonts.load('400 28px "Write It Down Draft"');
    await document.fonts.ready;
    const probe = document.createElement('span');
    probe.id = 'type-probe';
    probe.style.cssText = 'position:fixed;left:20px;top:20px;font:400 28px/44.8px "Write It Down Draft",Georgia,serif';
    probe.textContent = 'promotion. i want time';
    document.body.append(probe);
    // Chrome records a node's platform font with the paint, so read the probe after two frames.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return { ready: document.fonts.check('400 28px "Write It Down Draft"'), faces: [...document.fonts].filter(f => f.family.replace(/"/g, '') === 'Write It Down Draft').map(f => f.status) };
  });
  expect(resolved.ready, 'the writing face is available with the font hosts refused').toBe(true);
  expect(resolved.faces, 'the browser has the faces the site ships, not a local substitute').toContain('loaded');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  const { root } = await cdp.send('DOM.getDocument');
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#type-probe' });
  const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
  expect(fonts.map(font => font.familyName), 'the writing face is the bundled Write It Down Draft').toEqual(['Write It Down Draft']);
});

test('chinese in the room draws in the Chinese writing face', async ({ page }) => {
  await page.goto('index.html#trial');
  // D-109: the room fixes its Chinese face at a draft's first Chinese character - the Chinese writing face if the file is
  // already resident, the platform face if it is not - and never revisits it until the sheet is empty again. This measures the face the room draws
  // with on the normal path, where a trial link the visitor touched has prefetched the file, so it waits for the face
  // itself rather than for `document.fonts.check()`, which reports true while the file is still only loading.
  await page.waitForFunction(() => [...document.fonts]
    .some(face => face.family.includes('Write It Down Draft CJK') && face.status === 'loaded'), null, { timeout: 30_000 });
  await page.click('#editor');
  const text = '我写中文草稿';
  await page.keyboard.insertText(text);
  const loaded = await page.evaluate(async text => {
    await document.fonts.load('400 28px "Write It Down Draft CJK"', text);
    await document.fonts.ready;
    const editor = getComputedStyle(document.querySelector('#editor'));
    const probe = document.createElement('span');
    probe.id = 'cjk-probe';
    probe.style.cssText = 'position:fixed;left:20px;top:20px;white-space:pre;'
      + `font:${editor.fontWeight} ${editor.fontSize}/${editor.lineHeight} ${editor.fontFamily}`;
    probe.textContent = text;
    document.body.append(probe);
    // Same paint dependency as the writing-face probe above.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return { stack: editor.fontFamily, ready: document.fonts.check('400 28px "Write It Down Draft CJK"', text) };
  }, text);
  expect(loaded.ready, 'the shipped Chinese face covers the draft').toBe(true);
  expect(loaded.stack, 'the writing stack names the writing face first and its Chinese face second')
    .toMatch(/^"Write It Down Draft", "Write It Down Draft CJK",/);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  const { root } = await cdp.send('DOM.getDocument');
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#cjk-probe' });
  const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
  const platform = fonts.map(font => font.familyName);
  expect(platform.filter(family => /^Write It Down Draft CJK/.test(family)).length, `Chinese draw in the Chinese writing face, got ${platform}`).toBe(1);
  expect(platform.some(family => /PingFang|Songti|SimSun/.test(family)), 'no system CJK face takes over').toBe(false);
});

test('the shared writing roles advance like the Mac', async ({ page }) => {
  await page.goto('index.html');
  for (const role of baseline.roles) {
    const advance = await page.evaluate(async ({ family, size, weight, style, numeric, string }) => {
      await document.fonts.load(`${style} ${weight} ${size}px "${family}"`, string);
      await document.fonts.ready;
      const probe = document.createElement('span');
      probe.style.cssText = 'position:fixed;left:0;top:0;white-space:pre;letter-spacing:normal;'
        + `font-family:"${family}",serif;font-size:${size}px;font-weight:${weight};font-style:${style};font-variant-numeric:${numeric}`;
      probe.textContent = string;
      document.body.append(probe);
      const width = probe.getBoundingClientRect().width;
      probe.remove();
      return width;
    }, { family: role.cssFamily, size: role.size, weight: role.cssWeight, style: role.cssStyle, numeric: role.cssNumeric ?? 'normal', string: role.string });
    const drift = Math.abs(advance - role.advancePt) / role.advancePt;
    expect(drift, `${role.role} "${role.string}" at ${role.size}: the web draws ${advance.toFixed(3)}, the Mac ${role.advancePt}`).toBeLessThanOrEqual(baseline.tolerance);
  }
});

// The captain's choice on the font board: a literal string (the license key on mac.html) is set in the site's own
// Paper Mono, never a system monospace.
test('a license key is set in Paper Mono', async ({ page }) => {
  await page.goto('mac.html');
  const read = await page.evaluate(async () => {
    const key = document.querySelector('#license-key');
    key.textContent = 'WID-7Q4M-K2XD-9PLA-3VNE';
    key.closest('[hidden]')?.removeAttribute('hidden');
    await document.fonts.load('400 13px "Paper Mono"', key.textContent);
    await document.fonts.ready;
    return { family: getComputedStyle(key).fontFamily, loaded: document.fonts.check('400 13px "Paper Mono"', key.textContent) };
  });
  expect(read.family, 'the key leads with Paper Mono').toMatch(/^"Paper Mono"/);
  expect(read.loaded, 'the site serves Paper Mono').toBe(true);
});


// One sentence per stack, woff2 refused (the Fallback faces draw) and loaded: the swap must not change its width.
test('the fallback faces hold the width of the faces they stand in for', async ({ page }) => {
  const sample = 'Keep typing or lose every word. The quick brown fox jumps over the lazy dog, 1 minute 14 words.';
  const measure = () => page.evaluate(async text => {
    await document.fonts.ready;
    const width = stack => {
      const probe = document.createElement('span');
      probe.style.cssText = `position:fixed;left:0;top:0;white-space:nowrap;font:400 28px ${getComputedStyle(document.body).getPropertyValue(stack)}`;
      probe.textContent = text;
      document.body.append(probe);
      const w = probe.getBoundingClientRect().width;
      probe.remove();
      return w;
    };
    const faces = Object.fromEntries([...document.fonts].map(face => [face.family.replace(/"/g, ''), face.status]));
    return { sans: width('--sans'), write: width('--write'), faces };
  }, sample);
  await page.route(/\.woff2$/, route => route.abort());
  await page.goto('buy.html');
  await page.evaluate(() => Promise.all(['Allo Fallback', 'Write It Down Draft Fallback'].map(f => document.fonts.load(`400 28px "${f}"`))));
  const local = await page.evaluate(() => new FontFace('local-probe', "local('Arial'),local('Helvetica Neue'),local('Segoe UI')").load().then(() => true, () => false));
  test.skip(!local, 'this host has none of the local faces the fallback names (Arial, Helvetica Neue, Segoe UI)');
  const refused = await measure();
  expect([refused.faces.Allo, refused.faces['Write It Down Draft']], 'both faces were refused').not.toContain('loaded');
  expect([refused.faces['Allo Fallback'], refused.faces['Write It Down Draft Fallback']], 'both fallback faces resolve').toEqual(['loaded', 'loaded']);
  await page.unroute(/\.woff2$/);
  await page.goto('buy.html');
  await page.evaluate(() => Promise.all(['Allo', 'Write It Down Draft'].map(f => document.fonts.load(`400 28px "${f}"`))));
  const loaded = await measure();
  expect([loaded.faces.Allo, loaded.faces['Write It Down Draft']], 'both faces loaded').toEqual(['loaded', 'loaded']);
  for (const stack of ['sans', 'write']) {
    expect(Math.abs(refused[stack] / loaded[stack] - 1), `${stack}: fallback ${refused[stack]} px vs face ${loaded[stack]} px`).toBeLessThan(0.04);
  }
});

// The transparent textarea and its ink layer must lay out alike, so neither takes text-autospace; no face is synthesised.
test('the room editor and its ink layer never take text-autospace, and no page synthesises a face', async ({ page }) => {
  await page.goto('index.html#trial');
  const read = await page.evaluate(() => ({
    supported: CSS.supports('text-autospace', 'normal'),
    spacing: ['#editor', '.editor-ink'].map(s => getComputedStyle(document.querySelector(s)).textAutospace),
    synthesis: getComputedStyle(document.documentElement).fontSynthesis,
  }));
  expect(read.supported, 'this browser knows text-autospace, so the check is real').toBe(true);
  expect(read.spacing.every(value => typeof value === 'string' && value !== ''), `editor/ink text-autospace: ${read.spacing}`).toBe(true);
  expect(read.spacing, 'neither the editor nor its ink layer autospaces').not.toContain('normal');
  expect(read.synthesis).toBe('none');
});

// D-139: a card's title is Allo 20/540/1.2/-0.01em in ink, 6 px over its sentence, Allo 16/400/1.55 in the muted role.
test('a How it works card sets a short title over a muted sentence', async ({ page }) => {
  await page.goto('index.html');
  await page.evaluate(() => document.fonts.ready);
  const card = await page.locator('#how .card .txt').first().evaluate(t => {
    const css = e => getComputedStyle(e);
    const resolve = role => { const probe = document.createElement('i'); probe.style.color = `var(${role})`; t.append(probe); const c = css(probe).color; probe.remove(); return c; };
    const h = css(t.querySelector('h3'));
    const p = css(t.querySelector('p'));
    return { h: [h.fontSize, h.fontWeight, parseFloat(h.lineHeight) / parseFloat(h.fontSize), h.letterSpacing, h.marginBottom, h.color, h.fontFamily.split(',')[0]],
      p: [p.fontSize, p.fontWeight, parseFloat(p.lineHeight) / parseFloat(p.fontSize), p.letterSpacing, p.color, p.fontFamily.split(',')[0]],
      ink: resolve('--ink'), mute: resolve('--mute') };
  });
  expect(card.h.slice(0, 2), 'title 20 px at 540').toEqual(['20px', '540']);
  expect(card.h[2]).toBeCloseTo(1.2, 2);
  expect(card.h[3], 'title tracking -0.01em').toBe('-0.2px');
  expect(card.h[4]).toBe('6px');
  expect(card.h[5], 'the title is the ink').toBe(card.ink);
  expect(card.h[6]).toBe('Allo');
  expect(card.p.slice(0, 2), 'sentence 16 px at 400').toEqual(['16px', '400']);
  expect(card.p[2]).toBeCloseTo(1.55, 2);
  expect(card.p[3]).toBe('normal');
  expect(card.p[4], 'the sentence is the muted role').toBe(card.mute);
  expect(card.p[5]).toBe('Allo');
});
