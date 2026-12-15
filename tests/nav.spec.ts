import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { neighbours, publicGraph } from '../src/lib/graph';

const projects = parse(readFileSync('src/data/projects.yaml', 'utf8')).filter(p => !p.draft);
const graph = publicGraph(parse(readFileSync('src/data/graph.yaml', 'utf8')));
const publications = parse(readFileSync('src/data/publications.yaml', 'utf8')).filter(p => !p.draft);
const pages = [
  ['/', 'Immanuel Ampomah Mensah', ''],
  ['/research/', 'Research', 'Research'],
  ['/publications/', 'Publications', 'Publications'],
  ['/teaching/', 'Teaching', 'Teaching'],
  ...projects.map(p => [`/research/${p.id}/`, p.title, 'Research']),
];

test('navigation links, headings, current state and PDF', async ({ page, request }) => {
  await page.goto('/');
  for (const [label, url, heading] of [
    ['About', '/#about', 'Immanuel Ampomah Mensah'],
    ['Research', '/research/', 'Research'],
    ['Publications', '/publications/', 'Publications'],
    ['Teaching', '/teaching/', 'Teaching'],
  ]) {
    expect((await request.get(url)).status()).toBe(200);
    await page.getByRole('navigation').getByRole('link', { name: label, exact: true }).click();
    await expect(page).toHaveURL(url);
    await expect(page.locator('h1')).toHaveText(heading);
    if (label === 'About') await expect(page.locator('.nav [aria-current]')).toHaveCount(0);
    else await expect(page.getByRole('navigation').getByRole('link', { name: label, exact: true })).toHaveAttribute('aria-current', 'page');
  }
  await expect(page.getByRole('navigation').getByRole('link', { name: 'CV', exact: true })).toHaveAttribute('href', '/cv.pdf');
  const cv = await request.get('/cv.pdf');
  expect(cv.status()).toBe(200);
  expect((await cv.body()).subarray(0, 5).toString()).toBe('%PDF-');
});

test('the legacy CV URL serves the same built PDF', async ({ request }) => {
  const current = readFileSync('dist/cv.pdf');
  expect(readFileSync('dist/uploads/resume.pdf')).toEqual(current);
  expect(current).toEqual(readFileSync('public/cv.pdf'));
  const legacy = await request.get('/uploads/resume.pdf');
  expect(legacy.status()).toBe(200);
  expect(await legacy.body()).toEqual(current);
});

for (const [url, heading, current] of pages) test(`${url} reads without errors or external requests`, async ({ page }) => {
  const errors: string[] = []; const external: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('request', request => { if (!request.url().startsWith('http://127.0.0.1:4321/')) external.push(request.url()); });
  expect((await page.goto(url))!.status()).toBe(200);
  await expect(page.locator('h1')).toHaveText(heading);
  if (current) await expect(page.getByRole('navigation').getByRole('link', { name: current, exact: true })).toHaveAttribute('aria-current', 'page');
  else await expect(page.locator('.nav [aria-current]')).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.locator('iframe')).toHaveCount(0);
  await expect(page.locator('[data-monitor]')).toHaveCount(url === '/research/specola/' ? 1 : 0);
  const shownProjects = url === '/' ? projects.filter(p => p.tier === 'research').slice(0, 4)
    : url === '/research/' ? projects.filter(p => p.tier === 'research')
    : projects.filter(p => url === `/research/${p.id}/`);
  await expect(page.locator('video')).toHaveCount(shownProjects.filter(p => p.video?.cleared).length);
  for (const video of await page.locator('video').all()) {
    await expect(video).toHaveAttribute('preload', 'none');
    await expect(video).toHaveAttribute('muted', '');
    await expect(video).toHaveAttribute('playsinline', '');
    await expect(video).toHaveJSProperty('muted', true);
    for (const attribute of ['src', 'poster']) {
      await expect(video).toHaveAttribute(attribute, /\S/);
      expect(new URL((await video.getAttribute(attribute))!, page.url()).origin).toBe(new URL(page.url()).origin);
    }
  }
  const copy = await page.evaluate(() => [
    document.body.innerText, document.title, document.querySelector<HTMLMetaElement>('meta[name="description"]')?.content,
    ...[...document.querySelectorAll('[alt],[aria-label]')].map(el => el.getAttribute('alt') || el.getAttribute('aria-label')),
  ].join(' '));
  expect(copy).not.toMatch(/—|\b(very|clearly|significantly|obviously|corpus)\b/i);
  expect(errors).toEqual([]); expect(external).toEqual([]);
  for (const img of await page.locator('img').all()) {
    await expect(img).toHaveAttribute('alt', /\S/);
    expect(await img.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0)).toBe(true);
  }
});

test('home and every page remain readable with JavaScript disabled', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  for (const [url, heading] of pages) {
    await page.goto(`http://127.0.0.1:4321${url}`);
    await expect(page.locator('h1')).toHaveText(heading);
  }
  await page.goto('http://127.0.0.1:4321/');
  await expect(page.locator('.statement')).toContainText('runtime verification for learned robot policies');
  await expect(page.locator('#research .thread')).toHaveCount(4);
  expect(await page.locator('#research .thread').evaluateAll(rows => rows.map(row => row.getAttribute('data-node')))).toEqual(['specola', 'rtamt4ros2', 'soft-origami-robots', 'measurement-selection']);
  await context.close();
});

// Preserved addresses remain testable after removing the old source tree.
const redirects = Object.entries(JSON.parse(readFileSync('src/data/redirects.json', 'utf8'))) as [string, string][];
test('every public legacy content URL redirects to a live destination', async ({ page }) => {
  for (const [old, target] of redirects) {
    await page.goto(old);
    await expect(page).toHaveURL(target);
    if (target.includes('#') && target !== '/#about') await expect(page.locator(`#${target.split('#')[1]}`)).toBeVisible();
  }
});

test('publication count, status, equal contribution and graph links', async ({ page }) => {
  await page.goto('/publications/');
  await expect(page.locator('.pub')).toHaveCount(publications.length);
  await expect(page.locator('.pub')).toHaveCount(9);
  await expect(page.getByRole('link', { name: 'Google Scholar' })).toBeVisible();
  await expect(page.locator('.pub').first().locator('.yr')).toHaveText('To appear');
  await expect(page.locator('#preprint .au')).toContainText('I. Ampomah Mensah*');
  await expect(page.locator('#preprint .au')).toContainText('(* equal contribution)');
  await expect(page.locator('#specola-2026 .project-link')).toHaveAttribute('href', '/research/specola/');
  await page.goto('/publications/#specola-2026');
  await expect(page.locator('#specola-2026')).toHaveCSS('background-color', 'rgb(236, 232, 251)');
});

test('teaching uses factual content and hides unsupplied courses', async ({ page }) => {
  await page.goto('/teaching/');
  await expect(page.getByRole('heading', { name: 'Mentoring', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Courses', exact: true })).toHaveCount(0);
  await expect(page.locator('main')).toContainText('Julia Faubus');
  await expect(page.locator('main')).not.toContainText('Hugo Blox');
  await expect(page.getByRole('link', { name: 'Course syllabus' })).toHaveAttribute('href', 'https://bwsi-uav.github.io/website/Syllabus.html');
});

test('404 has a readable recovery path', async ({ page }) => {
  expect((await page.goto('/no-such-page/'))!.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('Page not found');
  await page.getByRole('link', { name: 'Home', exact: true }).click();
  await expect(page).toHaveURL('/');
});

test('project thumbnails retain 8:5 proportions and row links name the work', async ({ page }) => {
  await page.goto('/');
  for (const image of await page.locator('.proj img').all()) {
    const bounds = await image.boundingBox();
    expect(bounds!.width / bounds!.height).toBeCloseTo(1.6, 1);
  }
  await expect(page.locator('#research .claim a')).toHaveText(['Specola', 'rtamt4ros2', 'Soft origami robots', 'Measurement selection']);
  await expect(page.locator('#research .desc').first()).toHaveText(/^A tool /);
  await expect(page.locator('#research .thread.lead')).toHaveCount(1);
  await expect(page.locator('#research .thread.compact')).toHaveCount(3);
});

test('all local links and project graph neighbours resolve', async ({ page, request }) => {
  const checked = new Set<string>();
  for (const [url] of pages) {
    await page.goto(url);
    const id = url.startsWith('/research/') ? url.split('/')[2] : undefined;
    if (id) {
      const actual = await page.locator('aside [data-neighbour]').evaluateAll(nodes => nodes.map(n => n.getAttribute('data-neighbour')).sort());
      expect(actual).toEqual(neighbours(graph, id).map(n => n.id).sort());
    }
    const hrefs = await page.locator('a[href^="/"]').evaluateAll(links => links.map(a => a.getAttribute('href')!));
    for (const href of hrefs) {
      if (checked.has(href)) continue;
      checked.add(href);
      const response = await request.get(href);
      expect(response.status(), href).toBe(200);
      const anchor = href.split('#')[1];
      if (anchor) expect(await response.text(), href).toContain(`id="${anchor}"`);
    }
  }
});
