import { test, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

// One browser worker in playwright.config.ts prevents cross-test contention.
// Trace collection is disabled because tracing changes the measured workload.
test.use({ trace: 'off' });
for (const graph of ['real', '80']) for (const rate of [1, 4]) for (const activity of graph === 'real' ? ['rotation', 'drag', 'monitor'] : ['rotation', 'drag']) {
  test(`${graph} ${activity} at ${rate}x CPU`, async ({ page, context, browser }, info) => {
    test.skip(info.project.name === 'phone' && activity !== 'monitor', 'The phone design hides the sphere.');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(activity === 'monitor' ? '/research/specola/' : graph === 'real' ? '/' : 'http://127.0.0.1:4322/__fixtures/graph-80/');
    await page.evaluate(() => document.fonts.ready);
    const sphere = page.locator('.sphere');
    await expect(page.locator('.s-node')).toHaveCount(activity === 'monitor' ? 0 : graph === '80' ? 80 : 33);
    if (activity !== 'monitor' && info.project.name !== 'phone') await expect(sphere).toHaveAttribute('data-mounted', 'true');
    const monitor = page.locator('[data-monitor]');
    if (activity === 'monitor') {
      await page.locator('.monitor-wrap summary').click();
      await monitor.scrollIntoViewIfNeeded();
      await expect(monitor).toHaveAttribute('data-state', 'running');
      // Include episode B's negative trace and verdict transition, not only A.
      await expect(monitor).toHaveAttribute('data-episode', 'b', { timeout: 10000 });
    }
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate });
    // Warm the fonts, observer, script and raster caches before the window.
    await page.waitForTimeout(1000);
    let start = { x: 20, y: 500 };
    if (activity === 'drag') {
      const box = (await sphere.boundingBox())!;
      start = { x: box.x + 20, y: box.y + Number(await page.locator('.s-ball').getAttribute('cy')) };
      await page.mouse.move(start.x, start.y);
      await page.mouse.down();
      await page.mouse.move(start.x + 10, start.y);
      await expect(sphere).toHaveClass(/dragging/);
    } else await page.mouse.move(0, 0);
    const initial = activity === 'monitor' ? await monitor.locator('.m-sig').getAttribute('points') : await sphere.getAttribute('data-yaw');
    // Sampling does no layout reads. The independent driver sends real CDP
    // mouse moves for the entire five-second sample, not a burst beforehand.
    const recording = page.evaluate(() => new Promise<number[]>(resolve => {
      const intervals: number[] = [];
      let start = 0, previous = 0;
      function sample(now: number) {
        if (!start) start = now;
        if (previous) intervals.push(now - previous);
        previous = now;
        if (now - start >= 5000) resolve(intervals);
        else requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    }));
    const driver = activity === 'drag' ? (async () => {
      const startTime = performance.now();
      while (performance.now() - startTime < 5200) {
        const t = (performance.now() - startTime) / 1000;
        await page.mouse.move(start.x + 100 + 80 * Math.sin(t * 3), start.y + 30 * Math.sin(t * 2));
        await new Promise(resolve => setTimeout(resolve, 16));
      }
    })() : Promise.resolve();
    const intervals = await recording;
    await driver;
    if (activity === 'drag') await page.mouse.up();
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const sorted = [...intervals].sort((a, b) => a - b);
    const stats = { median: (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.floor(sorted.length / 2)]) / 2, p95: sorted[Math.ceil(sorted.length * .95) - 1], max: sorted.at(-1)! };
    const result = { graph, nodes: activity === 'monitor' ? 0 : graph === '80' ? 80 : 33, activity, rate, project: info.project.name, viewport: page.viewportSize(), browser: browser.version(), duration: intervals.reduce((a, b) => a + b, 0), ...stats, intervals };
    await mkdir('test-results', { recursive: true });
    const file = `test-results/frames-${info.project.name}-${graph}-${activity}-${rate}x.json`;
    await writeFile(file, JSON.stringify(result, null, 2) + '\n');
    await info.attach('frames', { path: file, contentType: 'application/json' });
    console.log(`${info.project.name} ${graph} ${activity} ${rate}x: median=${stats.median.toFixed(2)} p95=${stats.p95.toFixed(2)} max=${stats.max.toFixed(2)} ms (n=${intervals.length})`);
    expect(result.duration).toBeGreaterThanOrEqual(5000);
    if (activity !== 'monitor') expect(await sphere.getAttribute('data-yaw')).not.toBe(initial);
    else expect(await monitor.locator('.m-sig').getAttribute('points')).not.toBe(initial);
    if (rate === 1) {
      expect.soft(stats.median).toBeLessThanOrEqual(17.5);
      expect.soft(stats.p95).toBeLessThanOrEqual(25);
      expect.soft(stats.max).toBeLessThanOrEqual(50);
    } else expect(stats.p95).toBeLessThanOrEqual(34);
  });
}

test('80-node resting labels do not overlap through a full rotation', async ({ page }, info) => {
  test.skip(info.project.name === 'phone');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('http://127.0.0.1:4322/__fixtures/graph-80/');
  await expect(page.locator('.s-node')).toHaveCount(80);
  await page.evaluate(() => document.fonts.ready);
  const box = (await page.locator('.sphere').boundingBox())!;
  const cy = Number(await page.locator('.s-ball').getAttribute('cy'));
  for (let angle = 0; angle < 16; angle++) {
    const boxes = await page.locator('.s-label.show').evaluateAll(labels => labels.map(label => {
      const text = label as SVGTextElement, x = Number(text.getAttribute('x')), y = Number(text.getAttribute('y'));
      const w = text.getComputedTextLength();
      return { x0: x - w / 2 - 6, x1: x + w / 2 + 6, y0: y - 13, y1: y + 7 };
    }));
    expect(boxes.length).toBeGreaterThan(0);
    expect(boxes.length).toBeLessThanOrEqual(8);
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i], b = boxes[j];
      expect(a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1, `angle ${angle}`).toBe(false);
    }
    await page.mouse.move(box.x + 20, box.y + cy);
    await page.mouse.down();
    await page.mouse.move(box.x + 26, box.y + cy);
    await page.mouse.move(box.x + 26 + Math.PI / 8 / .006, box.y + cy, { steps: 5 });
    await page.mouse.up();
    await page.mouse.move(0, 0);
  }
});
