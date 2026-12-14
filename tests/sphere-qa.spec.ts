import { test, expect } from '@playwright/test';
import { writeFile } from 'node:fs/promises';

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name === 'phone');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.sphere')).toHaveAttribute('data-mounted', 'true');
  await page.evaluate(() => document.fonts.ready);
});

test('B1 mouse drag leaves no selected text', async ({ page }) => {
  const box = (await page.locator('.s-ball').boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 100, box.y + box.height / 2, { steps: 20 });
  await page.mouse.up();
  expect(await page.evaluate(() => getSelection()!.isCollapsed)).toBe(true);
  await expect(page.locator('.sphere')).toHaveCSS('user-select', 'none');
});

test('S4 crossing the drag threshold has no yaw or pitch jump', async ({ page }) => {
  const ball = (await page.locator('.s-ball').boundingBox())!;
  const x = ball.x + ball.width / 2, y = ball.y + ball.height / 2;
  const angles = () => page.locator('.sphere').evaluate(el => [Number(el.getAttribute('data-yaw')), Number(el.getAttribute('data-pitch'))]);
  const before = await angles();
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 6, y + 6);
  await expect(page.locator('.sphere')).toHaveClass(/dragging/);
  expect(await angles()).toEqual(before);
  await page.mouse.move(x + 16, y + 16);
  const after = await angles();
  expect(after[0] - before[0]).toBeCloseTo(.06, 6);
  expect(after[1] - before[1]).toBeCloseTo(-.06, 6);
  await page.mouse.up();
});

test('S3 a node rotating beneath a resting pointer does not stop idle spin', async ({ page }) => {
  // Park in empty space now that a node will cross during the idle run.
  const point = await page.evaluate(() => {
    const svg = document.querySelector('.sphere')!.getBoundingClientRect();
    const node = document.querySelector('.s-node[data-id="specola"]')!.getBoundingClientRect();
    return { x: Math.min(svg.right - 20, node.x + node.width / 2 + 45), y: node.y + node.height / 2 };
  });
  await page.mouse.move(point.x, point.y);
  await page.waitForTimeout(150);
  // Reproduce geometry entry without pointer movement, independently of layout.
  await page.locator('.s-node[data-id="specola"]').dispatchEvent('pointerenter', { pointerType: 'mouse' });
  await expect(page.locator('.s-node.is-lit')).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const before = Number(await page.locator('.sphere').getAttribute('data-yaw'));
  await page.waitForTimeout(1200);
  expect(Number(await page.locator('.sphere').getAttribute('data-yaw')) - before).toBeGreaterThan(.10);
  await expect(page.locator('.s-node.is-lit')).toHaveCount(0);
});

test('S12 short sticky pane uses the caption room and fits the sphere', async ({ page }, info) => {
  const measurements: object[] = [];
  for (const height of [680, 650, 600, 560]) {
    await page.setViewportSize({ width: 1280, height });
    await expect(page.locator('.pane')).toHaveCSS('position', 'sticky');
    await expect(page.locator('#figcap')).toBeHidden();
    await page.waitForTimeout(100);
    const ball = (await page.locator('.s-ball').boundingBox())!;
    const intro = (await page.locator('#intro').boundingBox())!;
    expect(ball.y).toBeGreaterThan(intro.y + intro.height);
    expect(ball.y + ball.height).toBeLessThan(height);
    const radius = Number(await page.locator('.s-ball').getAttribute('r')) / 1.0447;
    measurements.push({ height, radius });
    await page.evaluate(() => scrollTo({ top: 400, behavior: 'instant' }));
    expect((await page.locator('.pane').boundingBox())!.y).toBe(0);
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  }
  await info.attach('short-pane-radii', { body: JSON.stringify(measurements), contentType: 'application/json' });
  console.log('S12 radii', measurements);
  await page.setViewportSize({ width: 1280, height: 559 });
  await expect(page.locator('.pane')).toHaveCSS('position', 'relative');
  await expect(page.locator('.pane')).toHaveCSS('height', '700px');
});

test('S1 S18 turns admit the focused label once below 0.6rad', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  // Hold the starting angle, then focus a distant research row by keyboard.
  await page.keyboard.press('Tab');
  const samples = await page.evaluate(async () => {
    const data = JSON.parse(document.querySelector('[data-sphere-data]')!.textContent!);
    const svg = document.querySelector('.sphere')!;
    const node = data.nodes.find(n => n.id === 'soft-origami-robots');
    const goal = Math.atan2(-node.position[0], node.position[2]);
    const error = () => Math.abs(Math.atan2(Math.sin(goal - Number(svg.getAttribute('data-yaw'))), Math.cos(goal - Number(svg.getAttribute('data-yaw')))));
    const initial = error();
    (document.querySelector('.thread[data-node="soft-origami-robots"] .claim a') as HTMLElement).focus({ preventScroll: true });
    const samples: { t: number; error: number; shown: string[] }[] = [{ t: 0, error: error(), shown: [...svg.querySelectorAll('.s-label.show')].map(el => el.getAttribute('data-id')!) }];
    const start = performance.now();
    await new Promise<void>(resolve => {
      function sample(now: number) {
        samples.push({ t: now - start, error: error(), shown: [...svg.querySelectorAll('.s-label.show')].map(el => el.getAttribute('data-id')!) });
        if (now - start >= 2600) resolve(); else requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    });
    return { initial, samples };
  });
  expect(samples.initial).toBeGreaterThan(.6);
  for (const sample of samples.samples.filter(s => s.error >= .05)) expect(sample.shown.filter(id => id !== 'soft-origami-robots')).toEqual([]);
  for (const sample of samples.samples.filter(s => s.error >= .6)) expect(sample.shown).toEqual([]);
  const focused = samples.samples.map(s => s.shown.includes('soft-origami-robots'));
  expect(focused.filter((visible, i) => visible && !focused[i - 1])).toHaveLength(1);
  expect(focused.slice(focused.indexOf(true)).every(Boolean)).toBe(true);
  const ninety = samples.samples.find(s => s.error <= samples.initial * .1)!;
  expect(ninety.t).toBeGreaterThanOrEqual(400);
  expect(ninety.t).toBeLessThanOrEqual(550);
  let events = 0;
  for (let i = 1; i < samples.samples.length; i++) {
    const previous = samples.samples[i - 1].shown, current = samples.samples[i].shown;
    events += previous.filter(id => !current.includes(id)).length + current.filter(id => !previous.includes(id)).length;
  }
  expect(events).toBeLessThanOrEqual(20);
});

test('S2 N12 idle labels stay hidden for two seconds over a full rotation', async ({ page }, info) => {
  test.setTimeout(80000);
  await page.mouse.move(0, 0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const result = await page.evaluate(async () => {
    const svg = document.querySelector('.sphere')!;
    const labels = [...svg.querySelectorAll('.s-label')];
    const events: { id: string; shown: boolean; t: number; duration: number | null }[] = [];
    const states = labels.map(el => ({ shown: el.classList.contains('show'), since: null as number | null }));
    const yaw0 = Number(svg.getAttribute('data-yaw'));
    const start = performance.now();
    await new Promise<void>(resolve => {
      function sample(now: number) {
        labels.forEach((el, i) => {
          const shown = el.classList.contains('show'), state = states[i];
          if (shown !== state.shown) {
            events.push({ id: el.getAttribute('data-id')!, shown, t: now - start, duration: state.since === null ? null : now - state.since });
            state.shown = shown; state.since = now;
          }
        });
        if (now - start >= 62000) resolve(); else requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    });
    return { events, rotation: Number(svg.getAttribute('data-yaw')) - yaw0 };
  });
  await writeFile(`test-results/labels-${info.project.name}.json`, JSON.stringify(result, null, 2));
  expect(result.rotation).toBeGreaterThanOrEqual(2 * Math.PI);
  expect(result.events.length).toBeLessThanOrEqual(info.project.name === 'desktop' ? 71 : 99);
  const completed = result.events.filter(e => !e.shown && e.duration !== null);
  expect(completed.filter(e => e.t < 20000).length).toBeGreaterThan(0);
  for (const event of completed) expect(event.duration, event.id).toBeGreaterThanOrEqual(500);
  const returns = result.events.filter(e => e.shown && e.duration !== null);
  expect(returns.length).toBeGreaterThan(0);
  for (const event of returns) expect(event.duration, event.id).toBeGreaterThanOrEqual(2000);
});
