import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
const BASE = 'http://127.0.0.1:4333';
const OUT = '/tmp/claude-1000/s/382581882344/scratchpad/qa2/extra'; fs.mkdirSync(OUT, { recursive: true });
const R = {};
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: false, args: ['--no-sandbox', '--window-position=0,0'] });
const open = async (w, h, opts = {}) => { const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...opts }); const page = await ctx.newPage(); return { ctx, page }; };
{ const { ctx, page } = await open(800, 600); await page.goto(BASE + '/');
  R.gpu = await page.evaluate(() => { const c = document.createElement('canvas'); const gl = c.getContext('webgl'); if (!gl) return 'no webgl'; const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_VENDOR_WEBGL) + ' | ' + gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'no ext'; });
  R.ua = await page.evaluate(() => navigator.userAgent); await ctx.close(); }
// monitor card across widths
R.monitor = [];
for (const [w, h, url] of [[768, 1024, '/'], [780, 1024, '/'], [820, 1024, '/'], [840, 1024, '/'], [376, 800, '/'], [340, 700, '/'], [800, 1024, '/'], [900, 1024, '/'], [1023, 768, '/'], [1024, 768, '/'], [1100, 800, '/'], [1280, 720, '/'], [1440, 900, '/'], [390, 844, '/'], [360, 740, '/'], [320, 640, '/'], [768, 1024, '/research/'], [1024, 768, '/research/'], [768, 1024, '/research/specola/'], [320, 640, '/research/specola/']]) {
  const { ctx, page } = await open(w, h, { reducedMotion: 'reduce' }); await page.goto(BASE + url, { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready);
  const m = page.locator('[data-monitor]').first(); await m.scrollIntoViewIfNeeded();
  const d = await m.evaluate(el => { const r = el.getBoundingClientRect(); const kids = [...el.querySelectorAll('.m-formula,.m-verdict,.m-lab,.m-foot > span,.m-rho,.m-head,.m-foot')].map(k => { const b = k.getBoundingClientRect(); return { c: k.className, t: k.textContent.slice(0, 40), l: Math.round(b.left - r.left), r: Math.round(b.right - r.left), fs: getComputedStyle(k).fontSize, disp: getComputedStyle(k).display }; }); return { w: Math.round(r.width * 10) / 10, h: Math.round(r.height), wrapW: el.parentElement.getBoundingClientRect().width, sw: el.scrollWidth, cw: el.clientWidth, clipped: kids.filter(k => k.disp !== 'none' && (k.r > Math.round(r.width) || k.l < 0)).map(k => `${k.c} "${k.t}" ${k.l}..${k.r}`), overlapHead: (() => { const a = el.querySelector('.m-formula').getBoundingClientRect(), b = el.querySelector('.m-verdict').getBoundingClientRect(); return Math.round(b.left - a.right); })(), overlapFoot: (() => { const a = el.querySelector('.m-foot > span').getBoundingClientRect(), b = el.querySelector('.m-rho').getBoundingClientRect(); return Math.round(b.left - a.right); })(), headFs: getComputedStyle(el.querySelector('.m-head')).fontSize, labs: kids.filter(k => k.c.includes('m-lab')).map(k => k.disp)[0] }; });
  R.monitor.push({ vp: `${w}x${h}`, url, ...d });
  await m.screenshot({ path: path.join(OUT, `monitor-${w}-${url.replace(/\W+/g, '_')}.png`) });
  await ctx.close();
}
// tiles, cards, misc measures at 1440
{ const { ctx, page } = await open(1440, 900, { deviceScaleFactor: 2 }); await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500);
  R.tiles = await page.evaluate(() => [...document.querySelectorAll('.graph-tile')].map(t => { const r = t.getBoundingClientRect(); return [...t.querySelectorAll('text')].map(x => { const b = x.getBoundingClientRect(); return `${x.textContent}: right ${Math.round(b.right - r.left)} of ${Math.round(r.width)}`; }); }));
  await page.locator('.thread').nth(2).screenshot({ path: path.join(OUT, 'tile-soft-2x.png') });
  await page.locator('.pane').screenshot({ path: path.join(OUT, 'pane-1440-2x.png') });
  await page.locator('.thread').nth(0).screenshot({ path: path.join(OUT, 'lead-1440-2x.png') });
  // row hover colours
  const b = await page.locator('.thread').nth(1).boundingBox(); await page.mouse.move(b.x + 400, b.y + 20); await page.waitForTimeout(500);
  R.rowHover = await page.evaluate(() => { const a = document.querySelectorAll('.thread')[1].querySelector('.claim a'); const c = getComputedStyle(a); return { color: c.color, deco: c.textDecorationLine + ' ' + c.textDecorationColor, rowBg: getComputedStyle(document.querySelectorAll('.thread')[1]).backgroundColor }; });
  await page.screenshot({ path: path.join(OUT, 'row-hover-1440-2x.png'), clip: { x: 0, y: 0, width: 1440, height: 900 } });
  const pb = await page.locator('.proj').nth(1).boundingBox(); await page.mouse.move(pb.x + 200, pb.y + 30); await page.mouse.wheel(0, 300); await page.waitForTimeout(700);
  const pb2 = await page.locator('.proj').nth(1).boundingBox(); await page.mouse.move(pb2.x + 200, pb2.y + 30); await page.waitForTimeout(600);
  R.cardHover = await page.evaluate(() => { const p = document.querySelectorAll('.proj')[1]; const a = p.querySelector('h3 a'); return { color: getComputedStyle(a).color, bg: getComputedStyle(p).backgroundColor, lit: p.classList.contains('is-lit'), litNodes: document.querySelectorAll('.s-node.is-lit').length }; });
  await page.screenshot({ path: path.join(OUT, 'card-hover-1440-2x.png') });
  // publication row hover on home
  await page.locator('#publications .pub').nth(2).scrollIntoViewIfNeeded(); const qb = await page.locator('#publications .pub').nth(2).boundingBox(); await page.mouse.move(qb.x + 300, qb.y + 20); await page.waitForTimeout(700);
  R.pubHover = await page.evaluate(() => ({ lit: [...document.querySelectorAll('.scroll .is-lit')].map(r => r.dataset.node), nodes: document.querySelectorAll('.s-node.is-lit').length }));
  await page.screenshot({ path: path.join(OUT, 'pub-hover-1440-2x.png') });
  await page.goto(BASE + '/publications/', { waitUntil: 'networkidle' }); await page.locator('.pub').nth(2).screenshot({ path: path.join(OUT, 'pubrow-2x.png') }); await page.locator('.pub').nth(3).screenshot({ path: path.join(OUT, 'pubrow-specola-2x.png') });
  await page.goto(BASE + '/research/', { waitUntil: 'networkidle' });
  R.indexCards = await page.evaluate(() => [...document.querySelectorAll('.project-grid .proj')].map(p => { const i = p.querySelector('img').getBoundingClientRect(), m = p.querySelector('.meta').getBoundingClientRect(); return { img: [Math.round(i.width), Math.round(i.height * 10) / 10], natural: [p.querySelector('img').naturalWidth, p.querySelector('img').naturalHeight], metaTop: Math.round(m.top - i.top), imgTop: Math.round(i.top), divGap: getComputedStyle(p).gap, align: getComputedStyle(p).alignItems }; }));
  await page.goto(BASE + '/research/measurement-selection/', { waitUntil: 'networkidle' });
  R.measurement = await page.evaluate(() => ({ asideTop: Math.round(document.querySelector('.cols aside').getBoundingClientRect().top), proseTop: Math.round(document.querySelector('.prose').getBoundingClientRect().top), statusBottom: Math.round(document.querySelector('.page-head').getBoundingClientRect().bottom) }));
  await ctx.close(); }
// focus visibility with settle time
{ const { ctx, page } = await open(1440, 900); await page.goto(BASE + '/', { waitUntil: 'networkidle' }); const out = [];
  for (let i = 0; i < 52; i++) { await page.keyboard.press('Tab'); await page.waitForTimeout(650); const d = await page.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return null; const r = a.getBoundingClientRect(); return { t: (a.getAttribute('aria-label') || a.textContent).trim().slice(0, 30), top: Math.round(r.top), bottom: Math.round(r.bottom), inView: r.top >= 0 && r.bottom <= innerHeight, sphere: !!a.closest('.sphere'), z: a.querySelector?.('.s-node')?.dataset.depth, lit: document.querySelectorAll('.scroll .is-lit').length, yaw: document.querySelector('.sphere').dataset.yaw, sy: Math.round(scrollY) }; }); if (!d) break; out.push(d); if (i === 33 || i === 36 || i === 40) await page.screenshot({ path: path.join(OUT, `kbd-tab-${i}.png`) }); }
  R.focus = out.filter(d => !d.inView || d.sphere).map(d => `${d.t} top=${d.top} inView=${d.inView} z=${d.z ? (+d.z).toFixed(2) : ''}`); R.focusN = out.length;
  // shift+tab back into the sphere
  await ctx.close(); }
// odd sizes
for (const [w, h, url, name] of [[1920, 1080, '/', 'home'], [2560, 1440, '/', 'home'], [1920, 1080, '/research/specola/', 'specola'], [1280, 680, '/', 'home'], [1366, 650, '/', 'home'], [1280, 600, '/', 'home'], [1280, 560, '/', 'home'], [1280, 559, '/', 'home'], [1100, 800, '/research/', 'research'], [1099, 800, '/research/', 'research'], [1440, 800, '/', 'home'], [1024, 700, '/', 'home'], [1100, 800, '/', 'home'], [1099, 800, '/', 'home'], [1366, 768, '/', 'home'], [767, 900, '/', 'home'], [320, 640, '/', 'home'], [320, 640, '/publications/', 'publications'], [320, 640, '/research/specola/', 'specola'], [320, 640, '/teaching/', 'teaching']]) {
  const { ctx, page } = await open(w, h); await page.goto(BASE + url, { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT, `${name}-${w}x${h}.png`) });
  const d = await page.evaluate(() => { const q = s => document.querySelector(s); const b = q('.s-ball'); return { sw: document.documentElement.scrollWidth, iw: innerWidth, panePos: q('.pane') && getComputedStyle(q('.pane')).position, paneH: q('.pane')?.getBoundingClientRect().height, R: b ? +b.getAttribute('r') / 1.0447 : null, labels: document.querySelectorAll('.s-label.show').length, scrollRight: q('.scroll')?.getBoundingClientRect().right, wide: [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).slice(0, 4).map(e => e.tagName + '.' + (e.className.baseVal ?? e.className)) }; });
  (R.sizes ||= {})[`${name} ${w}x${h}`] = d;
  if (h === 680 || h === 650 || h === 560) { await page.mouse.wheel(0, 500); await page.waitForTimeout(600); await page.screenshot({ path: path.join(OUT, `${name}-${w}x${h}-scrolled.png`) }); }
  await ctx.close();
}
// small targets on phone
{ const { ctx, page } = await open(390, 844, { hasTouch: true, isMobile: true });
  for (const url of ['/', '/publications/', '/research/specola/']) { await page.goto(BASE + url, { waitUntil: 'networkidle' }); (R.targets ||= {})[url] = await page.evaluate(() => [...document.querySelectorAll('a')].filter(a => a.offsetParent).map(a => { const r = a.getBoundingClientRect(); return { t: a.textContent.trim().slice(0, 28), w: Math.round(r.width), h: Math.round(r.height) }; }).filter(o => o.h < 24).map(o => `${o.t} ${o.w}x${o.h}`)); }
  await ctx.close(); }
// touch drag at tablet via CDP
{ const { ctx, page } = await open(768, 1024, { hasTouch: true }); await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await page.waitForTimeout(400);
  const cdp = await ctx.newCDPSession(page); const b = await page.locator('.s-ball').boundingBox(); const x = b.x + b.width / 2, y = b.y + b.height * 0.7;
  const g = () => page.evaluate(() => ({ yaw: +document.querySelector('.sphere').dataset.yaw, pitch: +document.querySelector('.sphere').dataset.pitch, sy: scrollY }));
  const swipe = async (dx, dy) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * i / 12, y: y + dy * i / 12 }] }); await page.waitForTimeout(16); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(100); };
  const a = await g(); await swipe(-120, 5); const c = await g(); await swipe(4, -160); await page.waitForTimeout(500); const d = await g();
  R.touch = { horizontal: { dyawDeg: +((c.yaw - a.yaw) * 180 / Math.PI).toFixed(1), dpitch: c.pitch - a.pitch, scrolled: c.sy - a.sy }, vertical: { dyawDeg: +((d.yaw - c.yaw) * 180 / Math.PI).toFixed(1), dpitch: d.pitch - c.pitch, scrolled: d.sy - c.sy } };
  await ctx.close(); }
// hash landing
{ const { ctx, page } = await open(1440, 900); for (const hsh of ['#about', '#publications', '#other']) { await page.goto('about:blank'); await page.goto(BASE + '/' + hsh, { waitUntil: 'networkidle' }); await page.waitForTimeout(900); (R.hash ||= {})[hsh] = await page.evaluate(h => ({ top: Math.round(document.querySelector(h).getBoundingClientRect().top), sy: Math.round(scrollY), max: document.documentElement.scrollHeight - innerHeight }), hsh); } await page.screenshot({ path: path.join(OUT, 'hash-other-1440.png') }); await ctx.close(); }
await browser.close();
fs.writeFileSync(path.join(OUT, '..', 'extra.json'), JSON.stringify(R, null, 1));
console.log(JSON.stringify(R, null, 1));
