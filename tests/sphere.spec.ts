import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { neighbours, publicGraph } from '../src/lib/graph';

const raw = parse(readFileSync('src/data/graph.yaml', 'utf8'));
const graph = publicGraph(raw);
const projects = parse(readFileSync('src/data/projects.yaml', 'utf8')).filter(p => !p.draft);
const node = (page: Page, id: string) => page.locator(`.s-node[data-id="${id}"]`);
const positions = (page: Page) => page.locator('.s-node').evaluateAll(ns => Object.fromEntries(ns.map(n => [n.getAttribute('data-id'), n.getAttribute('transform')])));
async function ready(page: Page, reduced = true) {
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
  await page.goto('/');
  await expect(page.locator('.sphere')).toHaveAttribute('data-mounted', 'true');
}
async function drag(page: Page, dx: number, dy = 0) {
  const sphere = page.locator('.sphere');
  const box = (await sphere.boundingBox())!;
  const cy = Number(await page.locator('.s-ball').getAttribute('cy'));
  await page.mouse.move(box.x + 20, box.y + cy);
  await page.mouse.down();
  await page.mouse.move(box.x + 26, box.y + cy);
  await page.mouse.move(box.x + 26 + dx, box.y + cy + dy, { steps: 10 });
  await page.mouse.up();
  await page.mouse.move(box.x + box.width + 5, 5);
}

test('public nodes, decorative dust and build-time payload', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.s-node')).toHaveCount(graph.length);
  // Design section 6.1 also removes disconnected components.
  expect(graph.every(n => !n.draft)).toBe(true);
  await expect(page.locator('.s-dust circle')).toHaveCount(96);
  await expect(page.locator('.s-dust .s-node')).toHaveCount(0);
  const data = JSON.parse(await page.locator('[data-sphere-data]').textContent() ?? '{}');
  expect(data.nodes.map(n => n.id)).toEqual(graph.map(n => n.id));
  expect(data.nodes.every(n => n.position.length === 3)).toBe(true);
  expect(data.nodes.filter(n => n.featured).map(n => n.id).sort()).toEqual(projects.filter(p => p.tier === 'research').map(p => p.id).sort());
});

test('phone hides the sphere and does not mount interactions', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone');
  await page.goto('/');
  await expect(page.locator('.sphere')).toBeHidden();
  await expect(page.locator('.sphere')).not.toHaveAttribute('data-mounted', 'true');
  await expect(page.locator('#research .thread')).toHaveCount(4);
  await page.locator('.thread .claim a').first().focus();
  await expect(page.locator('.thread.is-lit')).toHaveCount(0);
});

test('local graphs list exactly the public neighbours', async ({ page }) => {
  for (const project of projects) {
    await page.goto(`/research/${project.id}/`);
    expect(await page.locator('.local [data-neighbour]').evaluateAll(ns => ns.map(n => n.getAttribute('data-neighbour')).sort())).toEqual(neighbours(graph, project.id).map(n => n.id).sort());
  }
});

test.describe('displayed sphere', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name === 'phone'));

  test('hover highlights exactly the node and its neighbours and tints rows', async ({ page }) => {
    await ready(page);
    const id = 'specola';
    await node(page, id).hover();
    const lit = [id, ...neighbours(graph, id).map(n => n.id)];
    expect(await page.locator('.s-node.is-lit').evaluateAll(ns => ns.map(n => n.getAttribute('data-id')).sort())).toEqual(lit.sort());
    for (const row of await page.locator('.scroll [data-node]').all()) {
      expect(await row.evaluate(e => e.classList.contains('is-lit'))).toBe(lit.includes((await row.getAttribute('data-node'))!));
    }
    const before = await positions(page);
    await page.waitForTimeout(300);
    expect(await positions(page)).toEqual(before);
    await page.mouse.move(1400, 0);
    await expect(page.locator('.s-node.is-lit')).toHaveCount(0);
  });

  test('idle depth has no opacity transitions and focus retains its fade', async ({ page }) => {
    await ready(page, false);
    await page.waitForTimeout(300);
    const depthTransitions = () => page.evaluate(() => document.getAnimations().filter(animation => {
      const transition = animation as CSSTransition;
      const target = (animation.effect as KeyframeEffect).target;
      return transition.transitionProperty === 'opacity' && target?.matches('.s-node, .s-link');
    }).length);
    expect(await depthTransitions()).toBe(0);
    await node(page, 'specola').hover({ force: true });
    await expect(node(page, 'specola')).toHaveCSS('transition-duration', '0.18s');
    await expect.poll(depthTransitions).toBeGreaterThan(0);
    await node(page, 'specola').dispatchEvent('pointerleave');
    await expect(page.locator('.sphere')).toHaveClass(/focus-fade/);
    await page.waitForTimeout(300);
    expect(await depthTransitions()).toBe(0);
  });

  test('selecting a linked node follows its destination', async ({ page }) => {
    await ready(page);
    await node(page, 'specola').click();
    await expect(page).toHaveURL('/research/specola/');
  });

  test('Tab reaches linked nodes in file order with visible dot focus', async ({ page }) => {
    await ready(page);
    const expected = graph.filter(n => n.href).map(n => n.id);
    const visited: string[] = [];
    for (let i = 0; i < 60 && visited.length < expected.length; i++) {
      await page.keyboard.press('Tab');
      const focused = page.locator('.sphere a:focus .s-node');
      if (await focused.count()) {
        visited.push((await focused.getAttribute('data-id'))!);
        await expect(focused.locator('.s-dot')).toHaveCSS('stroke', 'rgb(255, 255, 255)');
        await expect(focused.locator('.s-dot')).toHaveCSS('stroke-width', '2px');
      }
    }
    expect(visited).toEqual(expected);
  });

  test('stationary mouse does not steal animated keyboard focus', async ({ page }) => {
    await ready(page);
    await node(page, 'specola').hover();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const expected = graph.filter(n => n.href).slice(0, 3);
    let reached = 0;
    for (let i = 0; i < 20 && reached < expected.length; i++) {
      await page.keyboard.press('Tab');
      const focused = page.locator('.sphere a:focus .s-node');
      if (!(await focused.count())) continue;
      const id = (await focused.getAttribute('data-id'))!;
      expect(id).toBe(expected[reached++].id);
      await page.waitForTimeout(700);
      const lit = [id, ...neighbours(graph, id).map(n => n.id)].sort();
      expect(await page.locator('.s-node.is-lit').evaluateAll(ns => ns.map(n => n.getAttribute('data-id')).sort())).toEqual(lit);
    }
    expect(reached).toBe(expected.length);
    // Actual mouse movement can take ownership even while a link has focus.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await node(page, 'specola').hover();
    const lit = ['specola', ...neighbours(graph, 'specola').map(n => n.id)].sort();
    expect(await page.locator('.s-node.is-lit').evaluateAll(ns => ns.map(n => n.getAttribute('data-id')).sort())).toEqual(lit);
  });

  test('mouse hover still works after Tab navigation', async ({ page }) => {
    await ready(page);
    await page.keyboard.press('Tab');
    await node(page, 'specola').hover();
    await expect(node(page, 'specola')).toHaveClass(/is-lit/);
  });

  test('keyboard activation still works after dragging a node', async ({ page }) => {
    await ready(page);
    await drag(page, 80);
    await page.locator('.sphere a[href="/research/specola/"]').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/research/specola/');
  });

  test('horizontal drag rotates; mouse pitch recovers while idle', async ({ page }) => {
    await ready(page);
    const before = await positions(page);
    await drag(page, 100, 60);
    expect(await positions(page)).not.toEqual(before);
    const pitch = Number(await page.locator('.sphere').getAttribute('data-pitch'));
    expect(pitch).toBeCloseTo(-0.64, 2);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect.poll(async () => Math.abs(Number(await page.locator('.sphere').getAttribute('data-pitch')) + 0.28)).toBeLessThan(0.08);
  });

  test('idle rotation stops when reduced motion changes and a drag does not navigate', async ({ page }) => {
    await ready(page, false);
    const initial = Number(await page.locator('.sphere').getAttribute('data-yaw'));
    await expect.poll(async () => Number(await page.locator('.sphere').getAttribute('data-yaw')) - initial).toBeGreaterThan(0.03);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const still = await positions(page);
    await page.waitForTimeout(1000);
    expect(await positions(page)).toEqual(still);
    const box = (await node(page, 'specola').boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 100, box.y + box.height / 2, { steps: 10 });
    await page.mouse.up();
    await expect(page).toHaveURL('/');
    expect(await positions(page)).not.toEqual(still);
  });

  test('wheel scrolls the page without zooming nodes', async ({ page }) => {
    await ready(page);
    const radii = await page.locator('.s-dot').evaluateAll(ns => ns.map(n => n.getAttribute('r')));
    await page.mouse.move(30, 500);
    await page.mouse.wheel(0, 500);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
    expect(await page.locator('.s-dot').evaluateAll(ns => ns.map(n => n.getAttribute('r')))).toEqual(radii);
  });

  test('vertical tablet touch scrolls; horizontal touch rotates yaw only', async ({ page, context }, info) => {
    test.skip(info.project.name !== 'tablet');
    await ready(page);
    const session = await context.newCDPSession(page);
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 30, y: 620 }] });
    for (let y = 600; y >= 320; y -= 20) {
      await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 30, y }] });
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
    await expect(page.locator('.sphere')).not.toHaveClass(/dragging/);
    await page.evaluate(() => scrollTo(0, 0));
    // Start on children that receive implicit touch capture, not the SVG edge.
    for (const width of [768, 1024]) for (const startOn of ['.s-ball', '.s-node[data-id="specola"]']) {
      await page.setViewportSize({ width, height: width === 768 ? 1024 : 768 });
      await ready(page, false);
      await page.evaluate(() => document.fonts.ready);
      const box = (await page.locator(startOn).boundingBox())!;
      const x = box.x + box.width / 2, y = box.y + box.height / 2;
      const before = await page.locator('.sphere').evaluate(el => ({ yaw: Number(el.getAttribute('data-yaw')), now: performance.now() }));
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (let dx = 8; dx <= 120; dx += 8) await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx, y }] });
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      const after = await page.locator('.sphere').evaluate(el => ({ yaw: Number(el.getAttribute('data-yaw')), now: performance.now() }));
      // Subtract the maximum idle contribution over the entire gesture.
      const rotation = after.yaw - before.yaw - 0.105 * (after.now - before.now) / 1000;
      expect(rotation * 180 / Math.PI, startOn).toBeGreaterThanOrEqual(30);
      expect(after.yaw - before.yaw).toBeLessThanOrEqual(120 * .006 + .02);
      expect(Number(await page.locator('.sphere').getAttribute('data-pitch'))).toBe(-0.28);
      await expect(page).toHaveURL('/');
    }
  });

  test('reduced motion stays still including row focus', async ({ page }) => {
    await ready(page);
    const before = await positions(page);
    await page.waitForTimeout(1000);
    expect(await positions(page)).toEqual(before);
    await page.locator('.thread[data-node="rtamt4ros2"]').hover();
    await expect(node(page, 'rtamt4ros2')).toHaveClass(/is-lit/);
    await page.waitForTimeout(1000);
    expect(await positions(page)).toEqual(before);
  });

  test('research row hover turns its highlighted node to the front', async ({ page }) => {
    await ready(page, false);
    const id = 'rtamt4ros2';
    await page.locator(`.thread[data-node="${id}"]`).hover();
    await expect(node(page, id)).toHaveClass(/is-lit/);
    await expect.poll(async () => Number(await node(page, id).getAttribute('data-depth'))).toBeGreaterThan(0.95);
    await expect(node(page, id)).toHaveAttribute('opacity', '1');
    await page.mouse.move(1400, 0);
    await expect(page.locator('.s-node.is-lit')).toHaveCount(0);
    await page.locator('.thread[data-node="specola"] .claim a').focus();
    await expect.poll(async () => Number(await node(page, 'specola').getAttribute('data-depth'))).toBeGreaterThan(0.95);
  });

  test('resting label boxes never intersect at 16 rotation angles', async ({ page }) => {
    await ready(page);
    for (let angle = 0; angle < 16; angle++) {
      await page.waitForTimeout(250);
      const boxes = await page.locator('.s-label.show').evaluateAll(labels => labels.map(label => {
        const text = label as SVGTextElement;
        const x = Number(text.getAttribute('x')), y = Number(text.getAttribute('y'));
        const w = text.getComputedTextLength();
        return { id: text.textContent, x0: x - w / 2 - 6, x1: x + w / 2 + 6, y0: y - 13, y1: y + 7 };
      }));
      expect(boxes.length).toBeGreaterThan(0);
      expect(boxes.length).toBeLessThanOrEqual(8);
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i], b = boxes[j];
        expect(a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1, `${angle}: ${a.id}, ${b.id}`).toBe(false);
      }
      await drag(page, Math.PI / 8 / 0.006);
    }
  });

  test('tablet layout, phone resize and short viewport unpin', async ({ page }) => {
    await ready(page, false);
    await page.waitForTimeout(150);
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(page.locator('.sphere')).toBeVisible();
    const box = (await page.locator('.sphere').boundingBox())!;
    expect(box.x).toBeCloseTo(768 * 0.52, 0);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator('.sphere')).not.toHaveAttribute('data-mounted', 'true');
    await page.setViewportSize({ width: 1440, height: 650 });
    await expect(page.locator('.sphere')).toHaveAttribute('data-mounted', 'true');
    await page.locator('.thread[data-node="specola"] .claim a').focus();
    await expect(node(page, 'specola')).toHaveClass(/is-lit/);
    await expect.poll(async () => Number(await node(page, 'specola').getAttribute('data-depth'))).toBeGreaterThan(0.95);
    await expect(page.locator('.pane')).toHaveCSS('position', 'sticky');
    await expect(page.locator('#figcap')).toBeHidden();
    await page.setViewportSize({ width: 1440, height: 550 });
    await expect(page.locator('.pane')).toHaveCSS('position', 'relative');
    await expect(page.locator('.pane')).toHaveCSS('height', '700px');
    await page.mouse.move(30, 500);
    await page.mouse.wheel(0, 350);
    await expect.poll(async () => (await page.locator('.pane').boundingBox())!.y).toBeLessThan(-100);
  });

  test('no-script sphere remains linked and labelled', async ({ browser }, info) => {
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: info.project.use.viewport });
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4321/');
    await expect(page.locator('.sphere')).toBeVisible();
    await expect(page.locator('.s-node')).toHaveCount(graph.length);
    expect(await page.locator('.s-label.show').count()).toBeGreaterThan(0);
    await page.setViewportSize({ width: 1280, height: 700 });
    await page.evaluate(() => document.fonts.ready);
    const limb = (await page.locator('.s-ball').boundingBox())!;
    const intro = (await page.locator('#intro').boundingBox())!;
    const caption = (await page.locator('#figcap').boundingBox())!;
    expect(limb.y).toBeGreaterThanOrEqual(intro.y + intro.height);
    expect(limb.y + limb.height).toBeLessThanOrEqual(caption.y);
    await page.locator('.sphere a[href="/research/specola/"]').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/research/specola/');
    await context.close();
  });
});
