// Open the Desktop delivery page in real Chrome, verify the four films decode and play,
// and screenshot desktop + mobile for the QA record.
import { chromium } from '/Users/ichts/.treehouse/zerodraft-14838c/3/zerodraft/writeitdown/node_modules/playwright/index.mjs';
import fs from 'node:fs';

const URL = 'file:///Users/ichts/Desktop/writeitdown-line1-v7.html';
const QA = '/var/tmp/2026-10-06-wid-line1-v7/qa';
fs.mkdirSync(QA, { recursive: true });
const b = await chromium.launch({ channel: 'chrome' });
const errors = [];
const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(URL);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(800);
const vids = await page.evaluate(async () => {
  const out = [];
  for (const v of document.querySelectorAll('video')) {
    // force metadata + a first frame
    try { v.load(); } catch (e) {}
    await new Promise((r) => { if (v.readyState >= 2) r(); else v.onloadeddata = r; });
    out.push({ src: v.src.split('/').pop(), readyState: v.readyState, w: v.videoWidth, h: v.videoHeight, dur: v.duration });
  }
  return out;
});
console.log('videos:', JSON.stringify(vids, null, 1));
// play the first film for ~1.5 s and prove time advances
const t = await page.evaluate(async () => {
  const v = document.querySelector('video');
  v.muted = true;
  await v.play();
  await new Promise((r) => setTimeout(r, 1500));
  const at = v.currentTime;
  v.pause();
  return { advanced: at > 0.5, at };
});
console.log('play check:', JSON.stringify(t));
await page.screenshot({ path: `${QA}/desktop-top.png` });
await page.screenshot({ path: `${QA}/desktop-full.png`, fullPage: true });
const imgs = await page.evaluate(() => Array.from(document.images).map((i) => i.complete && i.naturalWidth > 0).filter(Boolean).length);
console.log('images decoded:', imgs);
const mob = await b.newPage({ viewport: { width: 390, height: 844 } });
await mob.goto(URL);
await mob.waitForTimeout(1200);
await mob.screenshot({ path: `${QA}/mobile-top.png` });
console.log('page errors:', errors.length ? errors : 'none');
await b.close();
console.log('QA DONE');
