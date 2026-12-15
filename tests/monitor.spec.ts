import { test, expect } from '@playwright/test';

const routes = ['/research/specola/'];
for (const route of routes) {
  for (const mode of ['no script', 'reduced motion']) test(`${route} monitor stays on the final frame with ${mode}`, async ({ browser }, info) => {
    const context = await browser.newContext({
      ...info.project.use, javaScriptEnabled: mode !== 'no script', reducedMotion: mode === 'reduced motion' ? 'reduce' : 'no-preference',
    });
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:4321${route}`);
    await page.locator('.monitor-wrap summary').click();
    const card = page.locator('[data-monitor]');
    await card.scrollIntoViewIfNeeded();
    for (let i = 0; i < 2; i++) {
      await expect(card).toHaveAttribute('data-state', 'static');
      await expect(card).toHaveAttribute('data-episode', 'b');
      await expect(card).toHaveAttribute('data-verdict', 'violated');
      await expect(card).toHaveAttribute('data-rho-sign', 'neg');
      await expect(card).toHaveAttribute('data-rho', '-0.042');
      await expect(card.locator('.m-verdict')).toHaveText('violated');
      await expect(card.locator('.m-rho')).toHaveText('ρ = −0.042');
      await expect(card.locator('.m-formula')).toHaveText('G[0,4] (dist < 0.05)');
      expect((await card.locator('.m-sig').getAttribute('points'))!.split(' ')).toHaveLength(241);
      if (!i) await page.waitForTimeout(1000);
    }
    await context.close();
  });

  test(`${route} monitor alternates with consistent verdicts and pauses off screen`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(route);
    await page.locator('.monitor-wrap summary').click();
    const card = page.locator('[data-monitor]');
    await card.scrollIntoViewIfNeeded();
    await expect(card).toHaveAttribute('data-state', 'running');
    const samples = await card.evaluate(async element => {
      const result: { verdict?: string; sign?: string; episode?: string; text: string | null }[] = [];
      const end = performance.now() + 12000;
      while (performance.now() < end) {
        const el = element as HTMLElement;
        result.push({ verdict: el.dataset.verdict, sign: el.dataset.rhoSign, episode: el.dataset.episode, text: el.querySelector('.m-verdict')!.textContent });
        await new Promise(resolve => setTimeout(resolve, 50));
      }
      return result;
    });
    expect(samples[0].verdict).toBe('pending');
    const satisfied = samples.findIndex(s => s.verdict === 'satisfied');
    expect(satisfied).toBeGreaterThanOrEqual(0);
    expect(samples.findIndex(s => s.verdict === 'violated')).toBeGreaterThan(satisfied);
    for (const s of samples) {
      expect(s.verdict === 'violated').toBe(s.sign === 'neg');
      expect(s.text).toBe(s.verdict);
      if (s.episode === 'a') expect(s.sign).toBe('pos');
      if (s.episode === 'b') expect(s.verdict).not.toBe('satisfied');
    }
    // A shorter viewport exercises the real observer even on short pages,
    // without changing the DOM or mocking intersection events.
    if (page.viewportSize()!.height > 500) {
      await page.setViewportSize({ ...page.viewportSize()!, height: 400 });
    }
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await expect(card).not.toBeInViewport();
    await page.waitForTimeout(100);
    const before = await card.evaluate(el => el.outerHTML);
    await page.waitForTimeout(1000);
    expect(await card.evaluate(el => el.outerHTML)).toBe(before);
    await card.scrollIntoViewIfNeeded();
    await expect.poll(() => card.evaluate(el => el.outerHTML)).not.toBe(before);
  });

  test(`${route} monitor text fits the 390 px layout`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);
    await page.locator('.monitor-wrap summary').click();
    const card = page.locator('[data-monitor]');
    await expect(card).toHaveAttribute('role', 'img');
    await expect(card).toHaveAttribute('aria-label', /synthetic/i);
    expect(await card.locator('[aria-live]').count()).toBe(0);
    expect(await card.evaluate(el => {
      const box = el.getBoundingClientRect();
      return [...el.querySelectorAll('.m-head, .m-foot, .m-formula, .m-verdict, .m-rho, .m-lab')].every(child => {
        const r = child.getBoundingClientRect();
        return r.left >= box.left && r.right <= box.right && child.scrollWidth <= child.clientWidth;
      });
    })).toBe(true);
    const caption = await card.locator('.m-foot').innerText();
    expect(caption).toContain('synthetic');
    expect((await card.boundingBox())!.width).toBeCloseTo(350, 0);
  });
}

test('four threads use compact rows, a text-only final row and teaching context', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const rows = page.locator('#research .thread');
  expect(await rows.evaluateAll(els => els.map(el => el.getAttribute('data-node')))).toEqual(['specola', 'rtamt4ros2', 'soft-origami-robots', 'measurement-selection']);
  await expect(rows.first().locator('.desc')).toHaveText(/^A tool /);
  await expect(page.locator('[data-monitor]')).toHaveCount(0);
  await expect(rows.first().locator('video')).toHaveAttribute('src', '/clips/specola-dashboard.mp4');
  await expect(rows.nth(2).locator('video')).toHaveAttribute('src', '/clips/origami.mp4');
  await expect(rows.last().locator('.media, svg, img, video')).toHaveCount(0);
  await expect(rows.last().locator('.status')).toHaveText('Manuscript in preparation');
  await expect(rows.nth(2).locator('.result')).toContainText('1.7 mm and 6.1°');
  if (info.project.name !== 'phone') {
    expect(await rows.nth(2).evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ')[0])).toBe('208px');
  }
  if (info.project.name === 'desktop') {
    const last = await rows.last().boundingBox();
    expect(last!.y + last!.height).toBeLessThanOrEqual(900);
  }
  for (const row of [rows.first(), rows.nth(2)]) {
    const clip = (await row.locator('[data-clip]').boundingBox())!;
    const bounds = (await row.boundingBox())!;
    expect(clip.width / clip.height).toBeCloseTo(16 / 9, 2);
    if (info.project.name === 'phone') expect(clip.width).toBeCloseTo(bounds.width, 0);
    expect(clip.x).toBeGreaterThanOrEqual(bounds.x);
    expect(clip.x + clip.width).toBeLessThanOrEqual(bounds.x + bounds.width);
  }
  await expect(rows.nth(1).locator('.media, svg, img, video')).toHaveCount(0);
  await expect(rows.nth(1).locator('.claim a')).toHaveText('rtamt4ros2');
  await expect(page.locator('#other h2')).toHaveText('Other projects');
  await expect(page.locator('.proj[data-node="drone-racing"] .meta')).toHaveText('Teaching · MIT BWSI · 2024 to present');
  await page.goto('/teaching/');
  await expect(page.getByRole('link', { name: 'Drone platform' })).toHaveAttribute('href', '/research/drone-racing/');
  await expect(page.locator('main')).toContainText('Lead instructor, MIT Beaver Works Summer Institute');
  await page.goto('/research/measurement-selection/');
  await expect(page.locator('.media, [data-monitor], .graph-tile')).toHaveCount(0);
  expect(await page.locator('main').innerText()).toMatch(/A manuscript is in preparation\./);
  await expect(page.locator('aside [data-neighbour]')).toHaveText('Optimization');
  await page.goto('/research/specola/');
  await expect(page.locator('.media > .clip-cap')).toContainText('stack bowls in RoboDojo');
  await expect(page.locator('.monitor-wrap')).toHaveJSProperty('open', false);
  await expect(page.locator('[data-monitor]')).toBeHidden();
  await expect(page.locator('[data-monitor]')).toHaveAttribute('data-state', 'static');
  const toggle = page.locator('.monitor-wrap summary');
  await expect(toggle).toContainText('synthetic example');
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-monitor] .m-foot')).toContainText('synthetic data');
  expect((await page.locator('[data-monitor]').boundingBox())!.y).toBeGreaterThanOrEqual(
    await page.locator('.prose').evaluate(el => el.getBoundingClientRect().bottom));
});

test('visibility threshold and changing reduced-motion preference stop and resume playback', async ({ page }) => {
  // Leave enough scroll room to cross the observer threshold on the project page.
  await page.setViewportSize({ ...page.viewportSize()!, height: 400 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/research/specola/');
  await page.locator('.monitor-wrap summary').click();
  const card = page.locator('[data-monitor]');
  await card.scrollIntoViewIfNeeded();
  await expect(card).toHaveAttribute('data-state', 'running');
  await card.evaluate(el => {
    const r = el.getBoundingClientRect();
    scrollTo({ top: scrollY + r.top + r.height * 0.8, behavior: 'instant' });
  });
  await expect(card).toBeInViewport({ ratio: 0.15 });
  await expect(card).not.toBeInViewport({ ratio: 0.25 });
  await page.waitForTimeout(100);
  const before = await card.evaluate(el => el.outerHTML);
  await page.waitForTimeout(1000);
  expect(await card.evaluate(el => el.outerHTML)).toBe(before);
  await card.scrollIntoViewIfNeeded();
  await expect.poll(() => card.evaluate(el => el.outerHTML)).not.toBe(before);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(card).toHaveAttribute('data-state', 'static');
  await expect(card).toHaveAttribute('data-rho', '-0.042');
  const reduced = await card.evaluate(el => el.outerHTML);
  await page.waitForTimeout(1000);
  expect(await card.evaluate(el => el.outerHTML)).toBe(reduced);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(card).toHaveAttribute('data-state', 'running');
  await expect(card).toHaveAttribute('data-episode', 'a');
});
