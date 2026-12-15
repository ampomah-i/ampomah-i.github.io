import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

const projects = parse(readFileSync('src/data/projects.yaml', 'utf8')).filter(p => !p.draft);

test('S17 project aside graphs stay within 340px at tablet width', async ({ page }, info) => {
  test.skip(info.project.name !== 'tablet');
  await page.setViewportSize({ width: 768, height: 1024 });
  let graphs = 0;
  for (const project of projects) {
    await page.goto(`/research/${project.id}/`);
    for (const graph of await page.locator('.cols aside .local').all()) {
      graphs++;
      expect.soft((await graph.boundingBox())!.width, project.id).toBeLessThanOrEqual(340);
    }
  }
  expect(graphs).toBeGreaterThan(0);
});

test('N14 remaining phone links have targets at least 24px high', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone');
  const cases = [
    ['/', '.proj[data-node="drone-racing"] h3 a, .pub a.project-link'],
    ['/publications/', '.bar .home, .bibliography .more, .pub a.project-link'],
    ['/teaching/', '.bar .home, .teaching-rows a'],
    ...projects.map(p => [`/research/${p.id}/`, '.bar .home, footer a, .pub a.project-link, .local a']),
  ];
  for (const [route, selector] of cases) {
    await page.goto(route);
    const links = page.locator(selector);
    expect(await links.count(), route).toBeGreaterThan(0);
    for (const link of await links.all()) {
      expect.soft((await link.boundingBox())!.height, `${route} ${await link.textContent()}`).toBeGreaterThanOrEqual(24);
    }
  }
});
