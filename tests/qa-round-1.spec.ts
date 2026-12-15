import { test, expect } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';
import { parse } from 'yaml';
const projects = parse(readFileSync('src/data/projects.yaml', 'utf8')).filter(p => !p.draft);
const routes = ['/', '/research/', '/publications/', '/teaching/', ...projects.map(p => `/research/${p.id}/`)];

test('S13 Home has no current navigation item, including About', async ({ page }) => {
  for (const url of ['/', '/#about']) {
    await page.goto(url);
    await expect(page.locator('.nav [aria-current]')).toHaveCount(0);
  }
});

test('N5 every page accepts both slash forms and builds a directory index', async ({ page }) => {
  for (const route of routes.filter(r => r !== '/')) {
    expect(existsSync(`dist${route}index.html`), route).toBe(true);
    for (const url of [route, route.slice(0, -1)]) {
      expect((await page.goto(url))!.status(), url).toBe(200);
      await expect(page.locator('h1')).toBeVisible();
    }
  }
});

for (const width of [320, 360]) test(`S15 every page fits ${width}px with and without script`, async ({ browser }, info) => {
  test.skip(info.project.name !== 'phone');
  for (const javaScriptEnabled of [true, false]) {
    const context = await browser.newContext({ viewport: { width, height: 740 }, isMobile: true, hasTouch: true, javaScriptEnabled });
    const page = await context.newPage();
    for (const route of [...routes, '/404.html']) {
      await page.goto(`http://127.0.0.1:4321${route}`);
      await page.evaluate(() => document.fonts.ready);
      const widths = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: innerWidth }));
      expect.soft(widths.inner, route).toBe(width);
      expect.soft(widths.scroll, route).toBeLessThanOrEqual(widths.inner);
    }
    await context.close();
  }
});

for (const width of [360, 768, 800]) test(`B3 full monitor verdict and readout fit at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 1024 });
  for (const route of ['/research/specola/']) {
    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);
    await page.locator('.monitor-wrap summary').click();
    const card = page.locator('[data-monitor]');
    await card.scrollIntoViewIfNeeded();
    for (const verdict of ['pending', 'satisfied', 'violated']) {
      await expect(card).toHaveAttribute('data-verdict', verdict, { timeout: 12000 });
      expect.soft(await card.evaluate(el => {
        const box = el.getBoundingClientRect();
        return el.scrollWidth <= el.clientWidth && [...el.querySelectorAll('.m-head, .m-foot, .m-formula, .m-verdict, .m-rho, .m-lab')].every(child => {
          const r = child.getBoundingClientRect();
          return !r.width || (r.left >= box.left && r.right <= box.right && child.scrollWidth <= child.clientWidth);
        });
      }), `${route} ${verdict}`).toBe(true);
      await expect(card.locator('.m-verdict')).toHaveText(verdict);
      await expect(card.locator('.m-rho')).toHaveText(/ρ = [−+]0\.\d{3}/);
    }
  }
});

test('S5 row and card focus rings enclose one target', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (const selector of ['.thread', '.proj']) {
    const row = page.locator(selector).first(), link = row.locator('h3 a');
    await page.keyboard.press('Tab');
    await link.focus();
    await expect(link).toHaveCSS('outline-style', 'none');
    await expect(row).toHaveCSS('outline', 'rgb(95, 67, 201) solid 2px');
    await expect(row).toHaveCSS('outline-offset', '2px');
  }
});

test('S6 introduction actions precede sphere nodes in Tab order', async ({ page }, info) => {
  test.skip(info.project.name === 'phone');
  await page.goto('/');
  const visited: string[] = [];
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press('Tab');
    const entry = await page.evaluate(() => {
      const el = document.activeElement;
      return el?.closest('.sphere') ? 'sphere' : el?.closest('.actions') ? el.textContent : null;
    });
    if (entry) visited.push(entry);
    if (entry === 'sphere') break;
  }
  expect(visited).toEqual(['CV (PDF)', 'Google Scholar', 'GitHub', 'Email', 'sphere']);
});

test('S7 project references appear as text in the aside, separate from footage', async ({ page }) => {
  for (const id of ['rtamt4ros2', 'soft-origami-robots']) {
    await page.goto(`/research/${id}/`);
    await expect(page.locator('.cols > div .graph-tile')).toHaveCount(0);
    await expect(page.locator('.cols > div .media')).toHaveCount(id === 'soft-origami-robots' ? 1 : 0);
    if (id === 'soft-origami-robots') await expect(page.locator('.cols > div video')).toHaveAttribute('src', '/clips/origami.mp4');
    await expect(page.locator('aside dl.local')).toBeVisible();
    await expect(page.locator('aside svg')).toHaveCount(0);
  }
});

test('S8 index text spans the row without media, clips use lead rows and both retain descriptions', async ({ page }, info) => {
  test.skip(info.project.name === 'phone');
  await page.goto('/research/');
  for (const id of ['rtamt4ros2', 'soft-origami-robots']) {
    const row = page.locator(`.thread[data-node="${id}"]`);
    if (id === 'rtamt4ros2') {
      await expect(row.locator('.media, svg')).toHaveCount(0);
      const columns = await row.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').map(parseFloat));
      expect(columns).toHaveLength(1);
      expect((await row.locator('.body').boundingBox())!.width).toBeCloseTo(columns[0], 0);
    } else {
      await expect(row).toHaveClass(/lead/);
      await expect(row.locator('video')).toHaveAttribute('src', '/clips/origami.mp4');
      const columns = await row.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').map(parseFloat));
      expect(columns[0] / columns[1]).toBeCloseTo(page.viewportSize()!.width <= 1099 ? .8 : 1.05, 2);
      const clip = (await row.locator('[data-clip]').boundingBox())!;
      expect(clip.width).toBeCloseTo(columns[0], 0);
      expect(clip.width / clip.height).toBeCloseTo(16 / 9, 2);
    }
    await expect(row.locator('.desc')).toBeVisible();
  }
});

test('S9 N13 index cards use four columns from 1024px with aligned metadata', async ({ page }) => {
  for (const width of [1440, 1100, 1099, 1024, 1023, 768]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/research/');
    await page.evaluate(() => document.fonts.ready);
    const cards = await page.locator('.project-grid .proj').evaluateAll(els => els.map(el => ({ top: el.getBoundingClientRect().top, meta: el.querySelector('.meta')!.getBoundingClientRect().top })));
    const columns = width >= 1024 ? 4 : 2;
    expect(cards.filter(c => c.top === cards[0].top)).toHaveLength(columns);
    expect(new Set(cards.slice(0, columns).map(c => c.meta)).size).toBe(1);
  }
});

test('S10 other projects avoid duplicate claims and expose their context', async ({ page }) => {
  for (const p of projects.filter(p => p.tier === 'other')) {
    await page.goto(`/research/${p.id}/`);
    await expect(page.locator('.page-head .meta')).toHaveText(`Research / ${p.context} · ${p.yearText ?? p.year}`);
    expect(await page.locator('.prose').allTextContents()).not.toContain(p.claim);
    if (p.id === 'drone-racing') await expect(page.locator('.prose')).toHaveText(p.body);
    if (p.video?.cleared) {
      await expect(page.locator('figcaption')).toHaveText(p.video.description);
      expect([p.claim, p.summary, p.body]).not.toContain(p.video.description);
    }
  }
});

test('S11 prose without media aligns to the aside', async ({ page }, info) => {
  test.skip(info.project.name === 'phone');
  await page.goto('/research/measurement-selection/');
  expect((await page.locator('.prose').boundingBox())!.y).toBe((await page.locator('.cols aside').boundingBox())!.y);
});

test('S14 references wrap inside the aside without truncating labels', async ({ page }) => {
  await page.goto('/research/soft-origami-robots/');
  const labels = page.locator('aside [data-neighbour]');
  expect(await labels.count()).toBeGreaterThan(0);
  for (const label of await labels.all()) {
    expect(await label.textContent()).not.toContain('…');
    expect(await label.evaluate(el => el.getBoundingClientRect().right <= el.closest('.local')!.getBoundingClientRect().right + 1)).toBe(true);
  }
});

test('S16 phone standalone links have at least 24px targets', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone');
  for (const route of ['/', '/publications/', ...projects.map(p => `/research/${p.id}/`)]) {
    await page.goto(route);
    const links = page.locator('.links a, a.more, .more a, .actions a, .pub .v a, .page-head .meta a');
    for (const link of await links.all()) expect.soft((await link.boundingBox())!.height, `${route} ${await link.textContent()}`).toBeGreaterThanOrEqual(24);
  }
});

test('N4 citations omit the current project and retain the DOI', async ({ page }) => {
  await page.goto('/research/specola/');
  await expect(page.locator('.pub a[href="/research/specola/"], .pub .rel')).toHaveCount(0);
  await expect(page.locator('.pub .v a')).toHaveAttribute('href', 'https://doi.org/10.48550/arXiv.2610.35730');
});
