// D-138: the draft is the page, an uncopied draft takes two presses of Begin again, the app route appears after Copied.
import { test, expect } from '@playwright/test';
import { doorSettled } from './door.mjs';

const DISCARD = {
  keyboard: 'Click Begin again once more to discard without copying.',
  touch: 'Tap Begin again once more to discard without copying.',
};
const EXIT = { keyboard: 'Press Esc again to leave and delete the draft.', touch: 'Tap EXIT again to leave and delete the draft.' };
const LINK = '#kept a[href="download/?from=kept"]';
const input = page => page.evaluate(() => (matchMedia('(hover: none), (any-pointer: coarse)').matches ? 'touch' : 'keyboard'));
// Boxes are read at rest: the pointer parked and the hover and press transitions finished.
const box = async (page, selector) => {
  await page.mouse.move(0, 0);
  await page.evaluate(() => Promise.all(document.getAnimations().filter(a => a instanceof CSSTransition).map(a => a.finished.catch(() => {}))));
  return page.locator(selector).evaluate(e => e.getBoundingClientRect().toJSON());
};

test.beforeEach(async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.route('https://static.cloudflareinsights.com/beacon.min.js', route => route.fulfill({ contentType: 'text/javascript', body: '' }));
  await page.clock.install({ time: new Date('2026-12-27T12:00:00Z') });
  await page.clock.pauseAt(new Date('2026-12-27T12:00:01Z'));
  await page.goto('./');
  await page.evaluate(() => document.fonts.ready);
});

async function keep(page, first = 'A draft that earns the kept screen.', more = ' Keep going.') {
  await page.locator('#landing .cta a[href="#trial"]').click();
  await doorSettled(page);
  await page.keyboard.insertText(first);
  for (let second = 0; second < 57; second += 3) {
    await page.clock.fastForward(3000);
    await page.keyboard.insertText(more);
  }
  await page.clock.fastForward(3000);
  await expect(page.locator('#room')).toHaveAttribute('data-phase', 'kept');
  await page.mouse.move(0, 0);
}

test('the kept screen offers its one route to the app only after the text is copied', async ({ page }, info) => {
  await page.locator('#landing .cta a[href="#trial"]').click();
  await doorSettled(page);
  await page.keyboard.insertText('Words on the writing screen.');
  await expect(page.locator(`${LINK}:visible`), 'the writing screen carries no app link').toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await keep(page);
  const app = page.locator(LINK);
  await expect(app, 'before Copied the kept paper sells nothing').toBeHidden();
  await page.locator('#restart').focus();
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement?.closest('.kept-app') ?? null), 'a hidden route takes no focus').toBeNull();
  const before = { actions: await box(page, '.kept-actions'), copy: await box(page, '#copy'), restart: await box(page, '#restart'), scroll: await box(page, '.kept-scroll') };
  await page.locator('#copy').click();
  await expect(page.locator('#copy-label')).toHaveText('Copied');
  await expect(app, 'Copied brings the route').toBeVisible();
  await expect(app).toHaveText('Get the Mac app');
  expect(await page.locator('.kept-app').textContent(), 'the line glues the number to its unit').toBe('Want 5 to 30 minutes? Get the Mac app');
  expect(await app.getAttribute('target'), 'the app opens beside the draft').toBe('_blank');
  expect(await app.getAttribute('rel'), 'the new tab never reaches back').toContain('noopener');
  const after = { actions: await box(page, '.kept-actions'), copy: await box(page, '#copy'), restart: await box(page, '#restart'), scroll: await box(page, '.kept-scroll') };
  for (const part of Object.keys(before)) {
    for (const edge of ['top', 'left', 'right', 'bottom']) expect(after[part][edge], `${part} ${edge} does not move when the route appears`).toBeCloseTo(before[part][edge], 1);
  }
  const line = await page.locator('.kept-app').evaluate(p => ({ rect: p.getBoundingClientRect().toJSON(), size: parseFloat(getComputedStyle(p).fontSize),
    link: getComputedStyle(p.querySelector('a')).color, decoration: getComputedStyle(p.querySelector('a')).textDecorationLine,
    ink: getComputedStyle(document.querySelector('#kept-text')).color }));
  expect(line.rect.top, 'the route sits under the pair').toBeGreaterThanOrEqual(after.actions.bottom);
  expect(line.rect.bottom, 'the route sits above the draft').toBeLessThanOrEqual(after.scroll.top + 0.5);
  expect(line.size, 'the route is the quiet 13 px line, not a pill').toBe(13);
  expect(line.link, 'the link is the ink').toBe(line.ink);
  expect(line.decoration).toContain('underline');
  const hit = await page.evaluate(() => {
    const link = document.querySelector('.kept-app a').getBoundingClientRect();
    const x = link.left + link.width / 2;
    const y = link.top + link.height / 2;
    const at = (px, py) => document.elementFromPoint(px, py)?.closest('a, button')?.textContent.trim() ?? null;
    const copy = document.querySelector('#copy').getBoundingClientRect();
    const restart = document.querySelector('#restart').getBoundingClientRect();
    return { up: at(x, y - 21), down: at(x, y + 21), copyEdge: at(copy.left + copy.width / 2, copy.bottom - 1),
      restartEdge: at(restart.left + restart.width / 2, restart.bottom - 1) };
  });
  expect([hit.up, hit.down], 'the link answers across a 44 px tap row').toEqual(['Get the Mac app', 'Get the Mac app']);
  expect([hit.copyEdge, hit.restartEdge], 'the pair keeps its own lower edge').toEqual(['Copied', 'Begin again']);
  await page.locator('#restart').focus();
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => [document.activeElement.textContent, document.activeElement.matches(':focus-visible')]), 'one Tab from Begin again reaches the route').toEqual(['Get the Mac app', true]);
  await page.screenshot({ path: info.outputPath('kept-copied-route.png') });
  // A sheet too short for the route and one draft line keeps the line; nothing stands in for the route (D-137).
  let height = 0;
  for (const tryHeight of [390, 360, 330, 300, 280, 260]) {
    await page.setViewportSize({ width: 844, height: tryHeight });
    await page.evaluate(() => window.dispatchEvent(new Event('resize')));
    await page.clock.fastForward(100);
    if (await page.locator('.room-paper').getAttribute('data-kept-app') === 'false') { height = tryHeight; break; }
  }
  expect(height, 'some short sheet gives the route up for the draft line').toBeGreaterThan(0);
  await expect(page.locator(`#room a[href*="download"]:visible`), `a ${height} px sheet keeps its draft line instead`).toHaveCount(0);
  const short = await page.evaluate(() => ({ scroll: document.querySelector('.kept-scroll').getBoundingClientRect().height,
    line: parseFloat(getComputedStyle(document.querySelector('.kept-text')).lineHeight) }));
  expect(short.scroll, 'the short sheet still shows one draft line').toBeGreaterThanOrEqual(short.line - 0.5);
  await page.setViewportSize(info.project.use.viewport);
  await page.evaluate(() => window.dispatchEvent(new Event('resize')));
  await page.clock.fastForward(100);
  await expect(app, 'a sheet with room carries the route again').toBeVisible();
  // A failed copy is not a copy: the next kept draft keeps the route hidden after Try copy again.
  await page.locator('#restart').click();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await keep(page);
  await page.evaluate(() => {
    Object.defineProperty(navigator.clipboard, 'writeText', { value: () => Promise.reject(new Error('blocked')), configurable: true });
    document.execCommand = () => false;
  });
  await page.locator('#copy').click();
  await expect(page.locator('#copy-label')).toHaveText('Try copy again');
  await expect(app, 'a failed copy brings no route').toBeHidden();
  // The stopped screen is not a payoff, so it carries no route either.
  await page.locator('#restart').click();
  await page.locator('#restart').click();
  await page.keyboard.insertText('A draft that stops.');
  await page.clock.fastForward(9000);
  await expect(page.locator('#room')).toHaveAttribute('data-phase', 'wipe');
  await expect(page.locator('#room a[href*="download"]:visible'), 'the wipe screen carries no app link').toHaveCount(0);
});

test('an uncopied kept draft takes two presses of Begin again; a copied one takes one', async ({ page }, info) => {
  await keep(page);
  const kind = await input(page);
  const draft = await page.locator('#kept-text').textContent();
  const before = { restart: await box(page, '#restart'), scroll: await box(page, '.kept-scroll') };
  await page.locator('#restart').click();
  await expect(page.locator('#room'), 'the first press keeps the draft').toHaveAttribute('data-phase', 'kept');
  await expect(page.locator('#kept-text')).toHaveText(draft);
  await expect(page.locator('#exit-hint')).toHaveText(DISCARD[kind]);
  await expect(page.locator('#status'), 'a screen reader hears the same sentence').toHaveText(DISCARD[kind]);
  await expect(page.locator('#restart'), 'the control keeps its own label').toHaveText('Begin again');
  const armed = { restart: await box(page, '#restart'), scroll: await box(page, '.kept-scroll') };
  for (const part of Object.keys(before)) {
    for (const edge of ['top', 'left', 'right', 'bottom']) expect(armed[part][edge], `${part} ${edge} holds while the confirmation shows`).toBeCloseTo(before[part][edge], 1);
  }
  const hint = await box(page, '#exit-hint');
  expect(hint.top, 'the confirmation never covers the draft').toBeGreaterThanOrEqual(armed.scroll.bottom - 0.5);
  await page.screenshot({ path: info.outputPath('kept-discard-armed.png') });
  // The window is CONFIRM_MS: after 2 s the row and the live region are empty and the next press only arms again.
  await page.clock.fastForward(2100);
  await expect(page.locator('#exit-hint')).toHaveText('');
  await expect(page.locator('#status')).toHaveText('');
  await page.locator('#restart').click();
  await expect(page.locator('#room')).toHaveAttribute('data-phase', 'kept');
  await expect(page.locator('#status'), 'arming again speaks again').toHaveText(DISCARD[kind]);
  // Escape takes the one row over, and Begin again takes it back: one confirmation at a time.
  await page.keyboard.press('Escape');
  await expect(page.locator('#exit-hint')).toHaveText(EXIT[kind]);
  await page.locator('#restart').click();
  await expect(page.locator('#room'), 'Escape disarmed the discard, so this press only arms').toHaveAttribute('data-phase', 'kept');
  await expect(page.locator('#exit-hint')).toHaveText(DISCARD[kind]);
  await page.keyboard.press('Escape');
  await expect(page.locator('#room'), 'Begin again disarmed the exit, so this Escape only arms').toBeVisible();
  await page.locator('#restart').click();
  await page.locator('#restart').click();
  await expect(page.locator('#room'), 'the second press inside the window discards').toHaveAttribute('data-phase', 'rest');
  await expect(page.locator('#editor')).toHaveValue('');
  await expect(page.locator('#editor')).toBeFocused();
  await expect(page.locator('#exit-hint')).toHaveText('');
  // A failed copy is not a copy: Begin again still asks twice.
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await keep(page);
  await page.evaluate(() => { window.__write = navigator.clipboard.writeText.bind(navigator.clipboard); window.__exec = document.execCommand.bind(document); });
  await page.evaluate(() => {
    Object.defineProperty(navigator.clipboard, 'writeText', { value: () => Promise.reject(new Error('blocked')), configurable: true });
    document.execCommand = () => false;
  });
  await page.locator('#copy').click();
  await expect(page.locator('#copy-label')).toHaveText('Try copy again');
  await page.locator('#restart').click();
  await expect(page.locator('#room'), 'after a failed copy one press keeps the draft').toHaveAttribute('data-phase', 'kept');
  await expect(page.locator('#exit-hint')).toHaveText(DISCARD[kind]);
  // A successful copy inside the window ends the discard sentence: it would no longer be true.
  await page.evaluate(() => {
    Object.defineProperty(navigator.clipboard, 'writeText', { value: window.__write, configurable: true });
    document.execCommand = window.__exec;
  });
  await page.locator('#copy').click();
  await expect(page.locator('#copy-label')).toHaveText('Copied');
  await expect(page.locator('#exit-hint'), 'Copied clears the discard confirmation').toHaveText('');
  await expect(page.locator('#status')).toHaveText('Copied.');
  // Copied: one press starts again at once.
  await page.locator('#restart').click();
  await expect(page.locator('#room'), 'a copied draft restarts on one press').toHaveAttribute('data-phase', 'rest');
  await expect(page.locator('#exit-hint')).toHaveText('');
});

test('the kept draft is the page: left-aligned draft face, edge fades only where text waits, no session chrome', async ({ page }, info) => {
  const long = 'I keep writing because the clock says so and nothing I write can be taken back. ';
  await keep(page, long.repeat(3), ' ' + long);
  const read = () => page.evaluate(() => {
    const scroll = document.querySelector('.kept-scroll');
    const text = getComputedStyle(document.querySelector('.kept-text'));
    return { top: scroll.dataset.fadeTop, bottom: scroll.dataset.fadeBottom, mask: getComputedStyle(scroll).maskImage,
      align: text.textAlign, size: parseFloat(text.fontSize), lead: parseFloat(text.lineHeight) / parseFloat(text.fontSize),
      family: text.fontFamily.split(',')[0].replace(/"/g, ''), autospace: text.textAutospace,
      clock: getComputedStyle(document.querySelector('#room .chrome-row')).visibility, bar: getComputedStyle(document.querySelector('#room-bar')).visibility };
  });
  const atTop = await read();
  expect(atTop.align).toBe('left');
  expect(atTop.family).toBe('Write It Down Draft');
  expect(atTop.size, 'the kept draft is 21 px on a computer, 20 px on a phone').toBe(info.project.use.viewport.width < 768 ? 20 : 21);
  expect(atTop.lead).toBeCloseTo(1.7, 2);
  expect(atTop.autospace, 'the read-only draft takes autospace').toBe('normal');
  expect([atTop.clock, atTop.bar], 'the frozen 0:00 and the bar leave the kept screen').toEqual(['hidden', 'hidden']);
  expect([atTop.top, atTop.bottom], 'at the top only the bottom edge fades').toEqual(['false', 'true']);
  expect(atTop.mask).toContain('linear-gradient');
  await page.locator('.kept-scroll').evaluate(s => { s.scrollTop = s.scrollHeight; });
  await expect(page.locator('.kept-scroll')).toHaveAttribute('data-fade-top', 'true');
  await expect(page.locator('.kept-scroll')).toHaveAttribute('data-fade-bottom', 'false');
  await page.locator('.kept-scroll').evaluate(s => { s.scrollTop = Math.floor(s.scrollHeight / 3); });
  await expect(page.locator('.kept-scroll')).toHaveAttribute('data-fade-top', 'true');
  await expect(page.locator('.kept-scroll')).toHaveAttribute('data-fade-bottom', 'true');
  await page.screenshot({ path: info.outputPath('kept-long-mid.png') });
  // A draft that fits fades nowhere, so no line is ever dimmed for nothing.
  await page.locator('#copy').click();
  await page.locator('#restart').click();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await keep(page, 'Short.', ' x');
  await expect(page.locator('.kept-scroll')).toHaveAttribute('data-fade-top', 'false');
  await expect(page.locator('.kept-scroll')).toHaveAttribute('data-fade-bottom', 'false');
});

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true, isMobile: true });
  test('the discard confirmation names the tap', async ({ page }) => {
    await keep(page);
    expect(await input(page), 'this project is a touch screen').toBe('touch');
    await page.locator('#restart').tap();
    await expect(page.locator('#room')).toHaveAttribute('data-phase', 'kept');
    await expect(page.locator('#exit-hint')).toHaveText(DISCARD.touch);
    await expect(page.locator('#status')).toHaveText(DISCARD.touch);
    await page.locator('#restart').tap();
    await expect(page.locator('#room'), 'the second tap inside the window discards').toHaveAttribute('data-phase', 'rest');
  });
});
