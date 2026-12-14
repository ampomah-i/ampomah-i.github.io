import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';

const url = 'http://127.0.0.1:4322/__fixtures/media/';
const clip = '#cleared [data-clip]';

test('clip defers video bytes, plays at half visibility and pauses outside', async ({ page }) => {
  const bytes: string[] = [];
  page.on('request', r => { if (r.url().endsWith('.mp4')) bytes.push(r.url()); });
  await page.goto(url);
  const card = page.locator(clip), video = card.locator('video');
  await expect(card).toHaveCount(1);
  await expect(video).toHaveAttribute('preload', 'none');
  await page.waitForTimeout(500);
  expect(bytes).toEqual([]);
  await card.scrollIntoViewIfNeeded();
  await expect.poll(() => video.evaluate(v => !v.paused && v.currentTime > 0)).toBe(true);
  expect(bytes.length).toBeGreaterThan(0);
  expect(await video.evaluate(v => ({ muted: v.muted, loop: v.loop, inline: v.playsInline }))).toEqual({ muted: true, loop: true, inline: true });
  await expect(card.locator('.clip-play')).toHaveCSS('opacity', '0');
  // 40% intersection is visible, but below the specified playback boundary.
  await card.evaluate(el => { const r = el.getBoundingClientRect(); scrollTo(0, scrollY + r.top + r.height * .6); });
  await expect(card).toBeInViewport({ ratio: .3 });
  await expect(card).not.toBeInViewport({ ratio: .5 });
  await expect.poll(() => video.evaluate(v => v.paused)).toBe(true);
  await card.scrollIntoViewIfNeeded();
  await expect.poll(() => video.evaluate(v => !v.paused)).toBe(true);
  await page.evaluate(() => scrollTo(0, 0));
  await expect.poll(() => video.evaluate(v => v.paused)).toBe(true);
});

test('clip has poster alternative text, caption, full link and row link', async ({ page }) => {
  await page.goto(url);
  const card = page.locator(clip);
  await expect(card.locator('video')).toHaveAttribute('poster', '/poster.svg');
  await expect(card.locator('img')).toHaveAttribute('alt', 'A generated square moves across a test frame.');
  await expect(page.locator('#cleared figcaption')).toContainText('A generated square moves across a test frame.');
  await expect(page.getByRole('link', { name: 'Watch the full video' })).toHaveAttribute('href', '/tiny.mp4');
  await expect(page.locator('#row figcaption')).toHaveCount(0);
  await expect(page.locator('#row .claim a')).toHaveAttribute('href', '/research/clip-fixture/');
  await expect(page.locator('#uncleared video, #uncleared [src="/poster.svg"]')).toHaveCount(0);
  await expect(page.locator('#uncleared img')).toHaveAttribute('src', '/images/drone.jpg');
  await card.scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const result = await new AxeBuilder({ page }).analyze();
  expect(result.violations.filter(v => ['serious', 'critical'].includes(v.impact!))).toEqual([]);
});

test('reduced motion waits for a keyboard play, plays once, and responds to preference changes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const requests: string[] = [];
  page.on('request', r => { if (r.url().endsWith('.mp4')) requests.push(r.url()); });
  await page.goto(url);
  const card = page.locator(clip), video = card.locator('video');
  await card.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  expect(requests).toEqual([]);
  expect(await video.evaluate(v => v.controls)).toBe(false);
  const play = card.getByRole('button', { name: 'Play clip' });
  await play.focus();
  await expect(play).toBeFocused();
  await page.keyboard.press('Enter');
  await expect.poll(() => video.evaluate(v => !v.paused)).toBe(true);
  expect(await video.evaluate(v => v.loop)).toBe(false);
  // Playback state changes before the queued play event enables native controls.
  await expect(video).toHaveJSProperty('controls', true);
  await expect.poll(() => video.evaluate(v => v.ended)).toBe(true);
  await expect(play).toHaveCSS('opacity', '1');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect.poll(() => video.evaluate(v => !v.paused && v.loop)).toBe(true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => video.evaluate(v => v.paused)).toBe(true);
});

test('no-script clip shows its poster and native playback controls', async ({ browser }, info) => {
  const context = await browser.newContext({ ...info.project.use, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(url);
  await page.locator(clip).scrollIntoViewIfNeeded();
  await expect(page.locator(`${clip} img`)).toBeVisible();
  expect(await page.locator(`${clip} video`).evaluate(v => v.controls)).toBe(true);
  await expect(page.locator('#cleared figcaption')).toBeVisible();
  await context.close();
});

test('fixture video and routes are absent from the production build', async ({ request }) => {
  const files = readdirSync('dist', { recursive: true }).map(String);
  expect(files.filter(f => /tiny\.mp4|poster\.svg|__fixtures|graph-80/.test(f))).toEqual([]);
  for (const file of files.filter(f => f.endsWith('.html'))) {
    expect(readFileSync(`dist/${file}`, 'utf8')).not.toMatch(/tiny\.mp4|poster\.svg|Synthetic research node/);
  }
  expect((await request.get('/__fixtures/media/')).status()).toBe(404);
});

test('row media follows its covering link and reduced motion exposes manual play', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(url);
  const row = page.locator('#row');
  await row.scrollIntoViewIfNeeded();
  const play = row.getByRole('button', { name: 'Play clip' });
  await play.click();
  await expect(page).toHaveURL(url);
  await expect.poll(() => row.locator('video').evaluate(v => !v.paused)).toBe(true);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const bounds = (await row.locator('[data-clip]').boundingBox())!;
  await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await expect(page).toHaveURL('http://127.0.0.1:4322/research/clip-fixture/');
});
