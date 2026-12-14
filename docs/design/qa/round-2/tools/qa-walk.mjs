// QA round 1 walk: pages x viewports, links, redirects, keyboard, reduced motion, no script.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
const BASE = process.env.BASE || 'http://127.0.0.1:4333';
const REPO = '/home/cornell/verifiable_robotics_group/website';
const OUT = process.env.OUT || '/tmp/claude-1000/s/382581882344/scratchpad/qa2/shots';
fs.mkdirSync(OUT, { recursive: true });
const VPS = [[1440, 900], [1366, 768], [1024, 768], [768, 1024], [390, 844], [360, 800]];
const IDS = ['specola', 'rtamt4ros2', 'soft-origami-robots', 'measurement-selection', 'formal-methods', 'drone-racing', 'inverse-kinematics-origami-trunk', 'autonomous-car-racing'];
const PAGES = [['home', '/'], ['research', '/research/'], ...IDS.map(i => ['p-' + i, `/research/${i}/`]), ['publications', '/publications/'], ['teaching', '/teaching/'], ['404', '/no-such-page/']];
const R = { gpu: null, pages: {}, nav: [], rows: [], nodes: [], redirects: [], history: {}, keyboard: {}, reduced: {}, noscript: {}, console: [], external: [], overflow: [] };
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: false, args: ['--no-sandbox', '--window-position=0,0'] });
const watch = (page, tag) => {
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') R.console.push(`${tag}: ${m.type()}: ${m.text()}`); });
  page.on('pageerror', e => R.console.push(`${tag}: pageerror: ${e.message}`));
  page.on('request', r => { const u = r.url(); if (!u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('chrome')) R.external.push(`${tag}: ${u}`); });
};
{ // GPU
  const ctx = await browser.newContext(); const p = await ctx.newPage();
  await p.goto('chrome://gpu'); await p.waitForTimeout(1500);
  const t = await p.evaluate(() => document.body.innerText);
  R.gpu = (t.match(/GL_RENDERER[^\n]*/) || [''])[0] + ' | ' + (t.match(/Canvas:[^\n]*/) || [''])[0] + ' | ' + (t.match(/Compositing:[^\n]*/) || [''])[0];
  await ctx.close();
}
const homeMeasure = () => {
  const q = s => document.querySelector(s), rect = e => { if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), b: Math.round(r.bottom) }; };
  const cs = (e, p) => e ? getComputedStyle(e)[p] : null;
  const root = getComputedStyle(document.documentElement);
  return {
    pane: rect(q('.pane')), panePos: cs(q('.pane'), 'position'), ballR: q('.s-ball')?.getAttribute('r'), ballC: [q('.s-ball')?.getAttribute('cx'), q('.s-ball')?.getAttribute('cy')],
    sphereDisplay: cs(q('.stage'), 'display'), mounted: q('.sphere')?.dataset.mounted,
    intro: rect(q('#intro')), figcap: rect(q('#figcap')), bar: rect(q('.bar')), scroll: rect(q('.scroll')),
    research: rect(q('#research')), threadsEnd: rect(q('.threads'))?.b, threads: [...document.querySelectorAll('.thread')].map(t => ({ ...rect(t), cols: cs(t, 'gridTemplateColumns'), media: rect(t.querySelector('.media,.monitor-wrap')) })),
    monitor: rect(q('.monitor')), other: rect(q('#other')), otherCols: cs(q('.other'), 'gridTemplateColumns'),
    gutter: root.getPropertyValue('--gutter'), paneVar: root.getPropertyValue('--pane'),
    fonts: { name: cs(q('.name'), 'font'), statement: cs(q('.statement'), 'font'), claimLead: cs(q('.thread.lead .claim'), 'font'), claim: cs(q('.thread.compact .claim'), 'font'), h2: cs(q('.head h2'), 'font'), meta: cs(q('.meta'), 'font'), nav: cs(q('.nav a'), 'font'), label: cs(q('.s-label'), 'font') },
    labels: [...document.querySelectorAll('.s-label.show')].map(l => l.textContent),
    nodeCount: document.querySelectorAll('.s-node').length, dust: document.querySelectorAll('.s-dust circle').length,
    fontsLoaded: [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family + ' ' + f.weight),
  };
};
for (const [w, h] of VPS) {
  const vp = `${w}x${h}`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 1024 ? true : false, isMobile: w < 768 });
  const page = await ctx.newPage(); watch(page, vp);
  for (const [name, url] of PAGES) {
    const resp = await page.goto(BASE + url, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(400);
    const info = await page.evaluate(() => ({ title: document.title, sw: document.documentElement.scrollWidth, iw: innerWidth, sh: document.documentElement.scrollHeight, h1: document.querySelector('h1')?.innerText, wide: [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1 && getComputedStyle(e).position !== 'fixed').slice(0, 5).map(e => e.tagName + '.' + e.className) }));
    info.status = resp.status();
    if (info.sw > info.iw) R.overflow.push(`${vp} ${name}: scrollWidth ${info.sw} > ${info.iw}; ${info.wide.join(', ')}`);
    if (name === 'home') info.m = await page.evaluate(homeMeasure);
    if (name.startsWith('p-')) info.m = await page.evaluate(() => {
      const rect = e => { if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; };
      const q = s => document.querySelector(s);
      return { crumb: q('.page-head .meta')?.innerText, lede: q('.page-head .lede')?.innerText, cols: q('.cols') && getComputedStyle(q('.cols')).gridTemplateColumns, media: rect(q('.cols .monitor, .cols .clip, .cols figure')), aside: rect(q('.cols aside')), asideText: q('.cols aside')?.innerText, figcaps: [...document.querySelectorAll('.figcap, .clip-cap, figcaption')].map(e => e.innerText), localVB: q('.local svg')?.getAttribute('viewBox'), localN: document.querySelectorAll('.local svg circle').length, prose: rect(q('.prose')), proseFont: q('.prose') && getComputedStyle(q('.prose')).font, pubs: document.querySelectorAll('.pub').length };
    });
    R.pages[`${vp} ${name}`] = info;
    await page.screenshot({ path: path.join(OUT, `${name}-${vp}.png`) });
    if (w === 1440 || w === 390 || w === 768 || w === 360) await page.screenshot({ path: path.join(OUT, `${name}-${vp}-full.png`), fullPage: true });
  }
  // nav from every page kind
  for (const [name, url] of [['home', '/'], ['research', '/research/'], ['p-specola', '/research/specola/'], ['publications', '/publications/'], ['teaching', '/teaching/'], ['404', '/no-such-page/']]) {
    for (const label of ['About', 'Research', 'Publications', 'Teaching', 'CV']) {
      await page.goto(BASE + url, { waitUntil: 'load' });
      const link = page.locator('.nav a', { hasText: new RegExp(`^${label}$`) });
      const box = await link.boundingBox();
      let dest = 'n/a';
      if (label === 'CV') { const href = await link.getAttribute('href'); const r = await ctx.request.get(BASE + href); dest = `${href} ${r.status()} ${r.headers()['content-type']}`; }
      else { await link.click(); await page.waitForTimeout(700); dest = page.url().replace(BASE, '') + ' scrollY=' + await page.evaluate(() => Math.round(scrollY)) + ' current=' + await page.evaluate(() => [...document.querySelectorAll('.nav [aria-current]')].map(a => a.textContent).join('|')); }
      R.nav.push(`${vp} ${name} > ${label}: ${dest} [target ${box ? Math.round(box.width) + 'x' + Math.round(box.height) : 'none'}]`);
    }
    const home = page.locator('.bar .home'); if (await home.count()) { await page.goto(BASE + url); await home.click(); await page.waitForTimeout(300); R.nav.push(`${vp} ${name} > name: ${page.url().replace(BASE, '')}`); }
  }
  // rows and cards on home and research index
  for (const url of ['/', '/research/']) {
    await page.goto(BASE + url, { waitUntil: 'networkidle' });
    const n = await page.locator('.thread, .proj').count();
    for (let i = 0; i < n; i++) {
      await page.goto(BASE + url, { waitUntil: 'load' });
      const el = page.locator('.thread, .proj').nth(i);
      await el.scrollIntoViewIfNeeded();
      const b = await el.boundingBox(); const want = await el.locator('.claim a, h3 a').first().getAttribute('href');
      await page.mouse.click(b.x + 30, b.y + b.height / 2); await page.waitForTimeout(400);
      const got = page.url().replace(BASE, '');
      R.rows.push(`${vp} ${url} row ${i}: want ${want} got ${got} ${got === want ? 'OK' : 'MISMATCH'}`);
      // secondary links
    }
    await page.goto(BASE + url, { waitUntil: 'load' });
    const sec = await page.$$eval('.thread .links a', as => as.map(a => a.getAttribute('href')));
    R.rows.push(`${vp} ${url} secondary: ${sec.join(' , ')}`);
  }
  // local graphs
  for (const id of IDS) {
    await page.goto(BASE + `/research/${id}/`, { waitUntil: 'load' });
    const links = await page.$$eval('.local a', as => as.map(a => (a.getAttribute('href') || a.getAttribute('xlink:href')) + '=' + a.textContent.trim()));
    const all = await page.$$eval('.local svg text', ts => ts.map(t => t.textContent.trim()));
    const clip = await page.evaluate(() => { const s = document.querySelector('.local svg'); if (!s) return null; const sb = s.getBoundingClientRect(); return [...s.querySelectorAll('text')].filter(t => t.getBoundingClientRect().right > sb.right + 0.5).map(t => t.textContent); });
    if (w === 1440 || w === 390) R.nodes.push(`${vp} local ${id}: ${all.length} labels [${all.join('; ')}] links [${links.join('; ')}] clipped [${clip}]`);
    if (w === 1440 && links.length) { // click the first local link
      const a = page.locator('.local a').first(); const href = await a.getAttribute('href'); await a.click(); await page.waitForTimeout(400);
      R.nodes.push(`${vp} local ${id} click first: want ${href} got ${page.url().replace(BASE, '')}`);
    }
  }
  // sphere nodes with a page
  if (w >= 768) {
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    const hrefs = await page.$$eval('.sphere a', as => as.map(a => [a.getAttribute('href'), a.getAttribute('aria-label'), a.querySelector('.s-node')?.dataset.id]));
    for (const [href, label, id] of hrefs) {
      await page.goto(BASE + '/', { waitUntil: 'load' }); await page.waitForTimeout(200);
      // keyboard route: focus the link and press Enter (works at any depth)
      await page.evaluate(i => { document.querySelector(`.sphere .s-node[data-id="${i}"]`).parentElement.focus(); }, id);
      await page.keyboard.press('Enter'); await page.waitForTimeout(500);
      const got = page.url().replace(BASE, '');
      const hash = got.split('#')[1];
      const tgt = hash ? await page.evaluate(h => { const e = document.getElementById(h); return e ? 'target ok bg=' + getComputedStyle(e).backgroundColor + ' top=' + Math.round(e.getBoundingClientRect().top) : 'NO TARGET'; }, hash) : '';
      if (w === 1440 || got !== href) R.nodes.push(`${vp} node ${id} (${label}): want ${href} got ${got} ${got === href ? 'OK' : 'MISMATCH'} ${tgt}`);
    }
    // pointer click on the front-most linked node
    await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await page.waitForTimeout(600);
    const front = await page.evaluate(() => { const c = [...document.querySelectorAll('.sphere a .s-node')].map(g => ({ id: g.dataset.id, z: +g.dataset.depth, r: g.getBoundingClientRect(), href: g.parentElement.getAttribute('href') })).filter(o => o.z > 0.5).sort((a, b) => b.z - a.z)[0]; return c && { id: c.id, href: c.href, x: c.r.x + c.r.width / 2, y: c.r.y + c.r.height / 2 }; });
    if (front) {
      if (w >= 1024) { await page.mouse.move(front.x, front.y); await page.waitForTimeout(350); await page.screenshot({ path: path.join(OUT, `home-${vp}-node-hover.png`) }); const lit = await page.evaluate(() => ({ nodes: document.querySelectorAll('.s-node.is-lit').length, rows: [...document.querySelectorAll('.scroll .is-lit')].map(r => r.dataset.node), labels: [...document.querySelectorAll('.s-label.show')].map(l => l.textContent), cursor: getComputedStyle(document.elementFromPoint(innerWidth * 0 + 1, 1)).cursor })); R.nodes.push(`${vp} hover ${front.id}: ${JSON.stringify(lit)}`); await page.mouse.click(front.x, front.y); }
      else await page.touchscreen.tap(front.x, front.y);
      await page.waitForTimeout(500);
      R.nodes.push(`${vp} ${w >= 1024 ? 'click' : 'tap'} front node ${front.id}: want ${front.href} got ${page.url().replace(BASE, '')}`);
    }
  }
  // history
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, 900); }); await page.waitForTimeout(200);
  const y0 = await page.evaluate(() => scrollY);
  await page.locator('.proj h3 a').first().click({ force: true }); await page.waitForTimeout(500);
  const u1 = page.url();
  await page.goBack(); await page.waitForTimeout(700);
  const back = await page.evaluate(() => ({ url: location.pathname, y: scrollY, mounted: document.querySelector('.sphere')?.dataset.mounted, yaw: document.querySelector('.sphere')?.dataset.yaw }));
  await page.waitForTimeout(500); const yaw2 = await page.evaluate(() => document.querySelector('.sphere')?.dataset.yaw);
  await page.goForward(); await page.waitForTimeout(500);
  R.history[vp] = { y0, went: u1.replace(BASE, ''), back, spinningAfterBack: back.yaw !== yaw2, forward: page.url().replace(BASE, '') };
  await ctx.close();
}
// redirects
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const page = await ctx.newPage(); watch(page, 'redirects');
  const legacy = [];
  const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.isDirectory()) walk(path.join(d, e.name)); else if (e.name === 'index.html') legacy.push('/' + path.relative(REPO + '/dist', d) + '/'); } };
  for (const d of ['event', 'post', 'project', 'projects', 'publication', 'teaching/python']) walk(path.join(REPO, 'dist', d));
  for (const u of legacy) {
    const t0 = Date.now(); await page.goto(BASE + u, { waitUntil: 'load' });
    try { await page.waitForURL(x => !x.toString().endsWith(u), { timeout: 4000 }); } catch {}
    await page.waitForTimeout(300);
    const got = page.url().replace(BASE, ''); const hash = got.split('#')[1];
    const ok = hash ? await page.evaluate(h => !!document.getElementById(h), hash) : true;
    R.redirects.push(`${u} -> ${got} (${Date.now() - t0} ms) ${ok ? '' : 'HASH TARGET MISSING'} h1=${await page.evaluate(() => document.querySelector('h1')?.innerText.replace(/\n/g, ' '))}`);
  }
  // also without trailing slash and uppercase guess
  for (const u of ['/project/soft_origami_robots', '/publication/npj-robotics-2026', '/research', '/publications', '/teaching', '/research/specola']) { const r = await page.goto(BASE + u).catch(e => null); await page.waitForTimeout(800); R.redirects.push(`${u} -> ${page.url().replace(BASE, '')} status ${r?.status()}`); }
  await ctx.close();
}
// keyboard
for (const [w, h] of [[1440, 900], [1024, 768]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } }); const page = await ctx.newPage(); watch(page, 'kbd');
  const seq = [];
  for (const url of ['/', '/research/specola/', '/publications/', '/teaching/', '/no-such-page/']) {
    await page.goto(BASE + url, { waitUntil: 'networkidle' }); await page.waitForTimeout(300);
    for (let i = 0; i < 90; i++) {
      await page.keyboard.press('Tab'); await page.waitForTimeout(i < 3 ? 250 : 60);
      const d = await page.evaluate(() => {
        const a = document.activeElement; if (!a || a === document.body) return null;
        const r = a.getBoundingClientRect(), c = getComputedStyle(a);
        const inSphere = !!a.closest('.sphere'); const dot = inSphere && a.querySelector('.s-dot');
        return { tag: a.tagName, text: (a.getAttribute('aria-label') || a.textContent || '').trim().slice(0, 50), href: a.getAttribute('href'), outline: `${c.outlineStyle} ${c.outlineWidth} ${c.outlineColor} off ${c.outlineOffset}`, dotStroke: dot ? getComputedStyle(dot).stroke + ' ' + getComputedStyle(dot).strokeWidth : undefined, inView: r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth, y: Math.round(r.top), x: Math.round(r.left), inSphere, depth: inSphere ? a.querySelector('.s-node')?.dataset.depth : undefined, where: a.closest('.nav') ? 'nav' : a.closest('.pane') ? 'pane' : a.closest('main,.scroll') ? 'main' : a.closest('footer') ? 'footer' : a.className };
      });
      if (!d) { seq.push({ url, i, end: true }); break; }
      seq.push({ url, i, ...d });
      if (url === '/' && i === 0) { await page.screenshot({ path: path.join(OUT, `kbd-${w}-skip.png`) }); }
      if (url === '/' && d.inSphere && !seq.shotNode) { seq.shotNode = true; await page.waitForTimeout(600); await page.screenshot({ path: path.join(OUT, `kbd-${w}-node-focus.png`) }); const st = await page.evaluate(() => ({ depth: document.activeElement.querySelector('.s-node')?.dataset.depth, lit: document.querySelectorAll('.s-node.is-lit').length, rows: [...document.querySelectorAll('.scroll .is-lit')].map(r => r.dataset.node) })); seq.push({ url, i, afterTurn: st }); }
      if (url === '/' && d.where === 'main' && d.text.startsWith('Success rate')) { await page.waitForTimeout(600); await page.screenshot({ path: path.join(OUT, `kbd-${w}-row-focus.png`) }); }
    }
  }
  // skip link action
  await page.goto(BASE + '/', { waitUntil: 'load' }); await page.keyboard.press('Tab'); await page.keyboard.press('Enter'); await page.waitForTimeout(300); await page.keyboard.press('Tab');
  const afterSkip = await page.evaluate(() => ({ hash: location.hash, active: document.activeElement?.textContent?.trim().slice(0, 40), where: document.activeElement?.closest('.scroll') ? 'main' : 'elsewhere' }));
  R.keyboard[w] = { seq, afterSkip };
  await ctx.close();
}
// reduced motion
for (const [w, h] of [[1440, 900], [1024, 768]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }); const page = await ctx.newPage(); watch(page, 'reduced');
  await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await page.waitForTimeout(500);
  const g = () => page.evaluate(() => ({ yaw: document.querySelector('.sphere').dataset.yaw, pitch: document.querySelector('.sphere').dataset.pitch, mon: { ...document.querySelector('[data-monitor]').dataset }, labels: [...document.querySelectorAll('.s-label.show')].map(l => l.textContent) }));
  const a = await g(); await page.waitForTimeout(1500); const b = await g();
  const row = await page.locator('.thread').nth(2).boundingBox(); await page.mouse.move(row.x + 300, row.y + row.height / 2); await page.waitForTimeout(500);
  const c = await g(); const lit = await page.evaluate(() => { const n = document.querySelector('.s-node[data-id="soft-origami-robots"]'); return { lit: n.classList.contains('is-lit'), op: n.getAttribute('opacity'), depth: n.dataset.depth, dur: getComputedStyle(n).transitionDuration, rowBg: getComputedStyle(document.querySelectorAll('.thread')[2]).backgroundColor, labelDur: getComputedStyle(document.querySelector('.s-label')).transitionDuration }; });
  await page.screenshot({ path: path.join(OUT, `reduced-${w}-row-hover.png`) });
  await page.mouse.move(5, 5); await page.waitForTimeout(100);
  const ball = await page.locator('.s-ball').boundingBox(); const cx = ball.x + ball.width / 2, cy = ball.y + ball.height * 0.8;
  await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + 120, cy + 40, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(1200);
  const d = await g();
  R.reduced[w] = { still: a.yaw === b.yaw, monitor: b.mon, hoverTurned: c.yaw !== b.yaw, lit, afterDrag: { yaw: d.yaw, pitch: d.pitch }, before: { yaw: b.yaw, pitch: b.pitch } };
  await page.screenshot({ path: path.join(OUT, `reduced-${w}.png`) });
  await ctx.close();
}
// no script
for (const [w, h] of VPS) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, javaScriptEnabled: false }); const page = await ctx.newPage();
  const out = {};
  for (const [name, url] of [['home', '/'], ['p-specola', '/research/specola/'], ['publications', '/publications/']]) {
    await page.goto(BASE + url, { waitUntil: 'load' }); await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT, `nojs-${name}-${w}x${h}.png`) });
  }
  await page.goto(BASE + '/', { waitUntil: 'load' });
  const sp = page.locator('.sphere');
  out.sphere = await sp.count() ? await sp.evaluate(s => { const r = s.getBoundingClientRect(); const b = s.querySelector('.s-ball').getBoundingClientRect(); const labs = [...s.querySelectorAll('.s-label')].filter(l => getComputedStyle(l).opacity === '1').map(l => { const r = l.getBoundingClientRect(); return { t: l.textContent, x0: r.left, x1: r.right, y0: r.top, y1: r.bottom }; }); let ov = 0; for (let i = 0; i < labs.length; i++) for (let j = i + 1; j < labs.length; j++) if (labs[i].x0 < labs[j].x1 && labs[j].x0 < labs[i].x1 && labs[i].y0 < labs[j].y1 && labs[j].y0 < labs[i].y1) ov++; const intro = document.querySelector('#intro').getBoundingClientRect(), cap = document.querySelector('#figcap').getBoundingClientRect(); return { display: getComputedStyle(s.parentElement).display, box: [r.x, r.y, r.width, r.height].map(Math.round), ball: [b.x, b.y, b.width, b.height].map(Math.round), labels: labs.map(l => l.t), overlaps: ov, introBottom: Math.round(intro.bottom), capTop: Math.round(cap.top), links: s.querySelectorAll('a').length, labelsOutside: labs.filter(l => l.x0 < r.left || l.x1 > r.right).map(l => l.t) }; }) : null;
  out.monitor = await page.evaluate(() => ({ ...document.querySelector('[data-monitor]').dataset }));
  if (await page.locator('.sphere a').count() && w >= 768) { const href = await page.locator('.sphere a').first().getAttribute('href'); await page.locator('.sphere a').first().click({ force: true }); await page.waitForTimeout(300); out.nodeLink = `want ${href} got ${page.url().replace(BASE, '')}`; }
  R.noscript[`${w}x${h}`] = out;
  await ctx.close();
}
await browser.close();
fs.writeFileSync(path.join(OUT, '..', 'walk.json'), JSON.stringify(R, null, 1));
console.log('gpu:', R.gpu, '\nconsole:', R.console.length, 'external:', R.external.length, 'overflow:', R.overflow.length);
