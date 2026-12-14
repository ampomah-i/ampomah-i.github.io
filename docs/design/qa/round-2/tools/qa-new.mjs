// QA round 2: checks that the round 1 scripts do not cover.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
const BASE = process.env.BASE || 'http://127.0.0.1:4333';
const OUT = process.env.OUT || '/tmp/claude-1000/s/382581882344/scratchpad/qa2/new'; fs.mkdirSync(OUT, { recursive: true });
const IDS = ['specola', 'rtamt4ros2', 'soft-origami-robots', 'measurement-selection', 'formal-methods', 'drone-racing', 'inverse-kinematics-origami-trunk', 'autonomous-car-racing'];
const ROUTES = ['/', '/research/', '/publications/', '/teaching/', ...IDS.map(i => `/research/${i}/`)];
const R = {};
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: false, args: ['--no-sandbox', '--window-position=0,0'] });
const open = async (w, h, opts = {}) => { const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...opts }); const page = await ctx.newPage(); return { ctx, page }; };
const sph = page => page.evaluate(() => { const s = document.querySelector('.sphere'); return { yaw: +s.dataset.yaw, pitch: +s.dataset.pitch, lit: [...document.querySelectorAll('.s-node.is-lit')].map(n => n.dataset.id), t: performance.now() }; });
const nodeAt = (page, minDepth = 0.3) => page.evaluate(d => { const n = [...document.querySelectorAll('.s-node')].filter(n => +n.dataset.depth > d && n.closest('a')).sort((a, b) => +b.dataset.depth - +a.dataset.depth)[0]; const r = n.getBoundingClientRect(); return { id: n.dataset.id, x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, minDepth);

// S3: pointer parked where a node will arrive; sphere must keep turning. Then real hover must still focus.
for (const [w, h] of [[1440, 900], [1024, 768]]) { const { ctx, page } = await open(w, h); await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await page.waitForTimeout(600);
  const out = {};
  // park on the path ahead of a front node: same y, 40 px to the right (nodes move right at the front for positive yaw rate, check both sides)
  for (const side of [40, -40]) {
    const n = await nodeAt(page); await page.mouse.move(n.x + side, n.y, { steps: 4 }); await page.waitForTimeout(300);
    const a = await sph(page); const series = [];
    for (let i = 0; i < 40; i++) { await page.waitForTimeout(250); const s = await sph(page); series.push(s); }
    const b = series.at(-1);
    out['park' + side] = { node: n.id, seconds: +((b.t - a.t) / 1000).toFixed(2), yawRate: +((b.yaw - a.yaw) / ((b.t - a.t) / 1000)).toFixed(4), everLit: [...new Set(series.flatMap(s => s.lit))], stalls: series.filter((s, i) => i && Math.abs(s.yaw - series[i - 1].yaw) < 0.005).length };
    await page.mouse.move(5, 5); await page.waitForTimeout(300);
  }
  // real hover after a 1.5 s pause: one-step move onto a node, and a multi-step move
  for (const steps of [1, 8]) {
    await page.mouse.move(5, 5); await page.waitForTimeout(1500);
    const n = await nodeAt(page, 0.6); await page.mouse.move(n.x, n.y, { steps }); await page.waitForTimeout(350);
    const s = await sph(page); out['hoverSteps' + steps] = { node: n.id, lit: s.lit.includes(n.id), litCount: s.lit.length };
    if (steps === 1 && !s.lit.includes(n.id)) { await page.mouse.move(n.x + 1, n.y); await page.waitForTimeout(300); out.hoverAfterNudge = (await sph(page)).lit.length; }
  }
  // hover holds the sphere still, leave resumes
  const h0 = await sph(page); await page.waitForTimeout(1000); const h1 = await sph(page); out.hoverHolds = +(h1.yaw - h0.yaw).toFixed(4);
  await page.mouse.move(5, 5); await page.waitForTimeout(1000); const h2 = await sph(page); await page.waitForTimeout(1000); const h3 = await sph(page); out.resumeRate = +((h3.yaw - h2.yaw) / ((h3.t - h2.t) / 1000)).toFixed(4);
  // S4: threshold crossing
  const b = await page.locator('.s-ball').boundingBox(); const cx = b.x + b.width * 0.5, cy = b.y + b.height * 0.75;
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.waitForTimeout(200);
  await page.mouse.move(cx, cy); const d0 = await sph(page); await page.mouse.down(); const seq = [];
  for (let i = 1; i <= 12; i++) { await page.mouse.move(cx + i, cy); const s = await sph(page); seq.push(+((s.yaw - d0.yaw) * 180 / Math.PI).toFixed(3)); }
  await page.mouse.move(cx + 112, cy, { steps: 10 }); const d1 = await sph(page); await page.mouse.up();
  out.dragStartDegPerPx = seq; out.dragTotalDeg = +((d1.yaw - d0.yaw) * 180 / Math.PI).toFixed(2); out.dragExpectedDeg = +((112 - 6) * 0.006 * 180 / Math.PI).toFixed(2);
  out.selection = await page.evaluate(() => ({ collapsed: getSelection().isCollapsed, text: getSelection().toString().slice(0, 60) }));
  // click still navigates after a drag
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const n = await nodeAt(page, 0.6); await page.mouse.move(n.x, n.y, { steps: 5 }); await page.waitForTimeout(200); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(700); out.clickAfterDrag = { node: n.id, url: page.url().replace(BASE, '') };
  (R.pointer ||= {})[`${w}x${h}`] = out; await ctx.close(); }

// S5 focus ring geometry and screenshots; S6 tab order; S13
{ const { ctx, page } = await open(1440, 900, { reducedMotion: 'reduce' }); await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  const order = [];
  for (let i = 0; i < 60; i++) { await page.keyboard.press('Tab'); const d = await page.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return null; return a.closest('.sphere') ? 'sphere:' + (a.getAttribute('aria-label') || a.textContent.trim()).slice(0, 24) : (a.closest('.nav') ? 'nav:' : a.closest('.actions') ? 'intro:' : a.closest('.thread') ? 'row:' : a.closest('.proj') ? 'card:' : '') + a.textContent.trim().slice(0, 28); }); if (!d) break; order.push(d); }
  R.tabOrder = order;
  R.rings = [];
  for (const sel of ['.thread.lead', '.thread.compact', '.proj']) { const row = page.locator(sel).first(); const link = row.locator('h3 a').first(); await page.keyboard.press('Tab'); await link.focus(); await page.waitForTimeout(700);
    R.rings.push(await row.evaluate((el, s) => { const a = el.querySelector('h3 a'); const c = getComputedStyle(el), ca = getComputedStyle(a); const r = el.getBoundingClientRect(); return { sel: s, rowOutline: c.outline, offset: c.outlineOffset, linkOutline: ca.outlineStyle, rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], inView: r.top >= 0 && r.bottom <= innerHeight, clippedBy: (() => { let p = el.parentElement; while (p) { const o = getComputedStyle(p).overflow; if (o !== 'visible') { const pr = p.getBoundingClientRect(); return `${p.tagName}.${p.className} ${o} left gap ${Math.round(r.left - pr.left)} right gap ${Math.round(pr.right - r.right)}`; } p = p.parentElement; } return null; })() }; }, sel));
    const bb = await row.boundingBox(); await page.screenshot({ path: path.join(OUT, `s5-ring-${sel.replace(/\W+/g, '')}.png`), clip: { x: Math.max(0, bb.x - 12), y: Math.max(0, bb.y - 12), width: Math.min(1440 - Math.max(0, bb.x - 12), bb.width + 24), height: Math.min(900, bb.height + 24) } }); }
  // other focusable things keep their own ring
  R.otherRings = await page.evaluate(() => { const out = {}; for (const s of ['.nav a', '.actions a', '.pub a', '.links a', '.more a', 'a.s-hit, .sphere a']) { const a = document.querySelector(s); if (!a) { out[s] = 'none found'; continue; } a.focus(); out[s] = getComputedStyle(a).outline; } return out; });
  R.current = {}; for (const u of ['/', '/#about', '/research/', '/publications/', '/teaching/', '/research/specola/']) { await page.goto(BASE + u, { waitUntil: 'networkidle' }); R.current[u] = await page.evaluate(() => [...document.querySelectorAll('.nav [aria-current]')].map(a => a.textContent.trim())); }
  await ctx.close(); }

// S7, S10, N4 content of project pages; S8/S9 index
{ const { ctx, page } = await open(1440, 900); R.projects = {};
  for (const id of IDS) { await page.goto(BASE + `/research/${id}/`, { waitUntil: 'networkidle' });
    R.projects[id] = await page.evaluate(() => { const q = s => document.querySelector(s), t = e => e?.innerText.replace(/\s+/g, ' ').trim(); const main = q('.cols > div'); return { crumb: t(q('.page-head .meta')), lede: t(q('.lede')), prose: [...document.querySelectorAll('.prose')].map(p => t(p).slice(0, 90)), proseRepeatsLede: [...document.querySelectorAll('.prose p, .prose')].some(p => t(p) === t(q('.lede'))), mainKids: [...main.children].map(c => c.tagName + '.' + c.className), graphsInMain: main.querySelectorAll('.graph-tile, .local').length, graphsInAside: document.querySelectorAll('aside .local, aside .graph-tile').length, mainEmpty: main.children.length === 0, mainH: Math.round(main.getBoundingClientRect().height), asideH: Math.round(q('aside').getBoundingClientRect().height), proseTop: q('.prose') ? Math.round(q('.prose').getBoundingClientRect().top) : null, asideTop: Math.round(q('aside').getBoundingClientRect().top), selfChips: [...document.querySelectorAll('.pub a.chip')].filter(a => a.pathname === location.pathname).length, chips: [...document.querySelectorAll('.pub .chip')].map(c => c.tagName + ':' + c.textContent) }; });
    await page.screenshot({ path: path.join(OUT, `project-${id}-1440.png`) }); }
  R.index = {};
  for (const w of [1440, 1366, 1100, 1099, 1024, 768, 390]) { await page.setViewportSize({ width: w, height: 900 }); await page.goto(BASE + '/research/', { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready);
    R.index[w] = await page.evaluate(() => { const r = e => e.getBoundingClientRect(); const rows = [...document.querySelectorAll('.research-list .thread')].map(t => ({ id: t.dataset.node, h: Math.round(r(t).height), cols: getComputedStyle(t).gridTemplateColumns, media: (() => { const m = t.querySelector('.graph-tile, .monitor, .media, img'); return m ? [m.className.baseVal ?? m.className, Math.round(r(m).width), Math.round(r(m).height)] : null; })(), desc: !!t.querySelector('.desc') && r(t.querySelector('.desc')).height > 0 })); const cards = [...document.querySelectorAll('.project-grid .proj')].map(p => ({ x: Math.round(r(p).x), y: Math.round(r(p).y), w: Math.round(r(p).width), h: Math.round(r(p).height), img: p.querySelector('img') ? [Math.round(r(p.querySelector('img')).width), Math.round(r(p.querySelector('img')).height)] : null, metaTop: Math.round(r(p.querySelector('.meta')).top), h3: p.querySelector('h3').innerText, h3Lines: Math.round(r(p.querySelector('h3')).height / parseFloat(getComputedStyle(p.querySelector('h3')).lineHeight)) })); return { rows, cards, gridW: Math.round(r(document.querySelector('.project-grid')).width), sw: document.documentElement.scrollWidth, iw: innerWidth }; });
    await page.screenshot({ path: path.join(OUT, `index-${w}.png`), fullPage: true }); }
  await ctx.close(); }

// S12 short heights: sticky, R, fit, labels vs intro
{ R.short = {};
  for (const [w, h] of [[1280, 720], [1280, 700], [1280, 699], [1280, 680], [1366, 650], [1280, 600], [1024, 600], [1440, 560], [1280, 560], [1024, 560], [1280, 559]]) { const { ctx, page } = await open(w, h); await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(1500);
    const m = () => page.evaluate(() => { const q = s => document.querySelector(s), r = e => e.getBoundingClientRect(); const ball = r(q('.s-ball')), intro = r(q('#intro')), pane = r(q('.pane')); const cap = q('#figcap'); const labels = [...document.querySelectorAll('.s-label.show')].map(l => ({ t: l.textContent, b: r(l) })); return { panePos: getComputedStyle(q('.pane')).position, paneTop: Math.round(pane.top), paneH: Math.round(pane.height), R: +(+q('.s-ball').getAttribute('r') / 1.0447).toFixed(1), ballTop: Math.round(ball.top), ballBottom: Math.round(ball.bottom), introBottom: Math.round(intro.bottom), gapIntroBall: Math.round(ball.top - intro.bottom), gapBallBottom: Math.round(pane.bottom - ball.bottom), cap: getComputedStyle(cap).display, labels: labels.length, labelsOverIntro: labels.filter(l => l.b.top < intro.bottom && l.b.left < intro.right).map(l => l.t), labelsClipped: labels.filter(l => l.b.bottom > pane.bottom || l.b.right > pane.right || l.b.left < pane.left).map(l => l.t), sy: Math.round(scrollY) }; });
    const top = await m(); await page.screenshot({ path: path.join(OUT, `s12-${w}x${h}.png`) });
    await page.mouse.move(w - 200, h - 100); await page.mouse.wheel(0, 500); await page.waitForTimeout(700); const sc = await m(); await page.screenshot({ path: path.join(OUT, `s12-${w}x${h}-scrolled.png`) });
    R.short[`${w}x${h}`] = { top, scrolled: { paneTop: sc.paneTop, sy: sc.sy, ballTop: sc.ballTop } }; await ctx.close(); } }

// S15, S16, B3 on narrow phones (with and without mobile emulation)
{ R.narrow = {};
  for (const [w, h, mobile] of [[360, 800, true], [320, 640, true], [360, 800, false], [320, 640, false], [375, 667, true], [390, 844, true], [399, 800, true], [400, 800, true]]) { const { ctx, page } = await open(w, h, mobile ? { isMobile: true, hasTouch: true } : {}); const out = {};
    for (const route of [...ROUTES, '/404.html']) { await page.goto(BASE + route, { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready);
      const d = await page.evaluate(() => { const r = e => e.getBoundingClientRect(); const nav = document.querySelector('.nav'); const navKids = nav ? [...nav.querySelectorAll('a')].map(a => r(a)) : []; const mon = document.querySelector('[data-monitor]'); return { sw: document.documentElement.scrollWidth, iw: innerWidth, navRows: new Set(navKids.map(k => Math.round(k.top))).size, navRight: navKids.length ? Math.round(Math.max(...navKids.map(k => k.right))) : null, navFont: nav ? getComputedStyle(nav).fontSize : null, navH: nav ? Math.round(r(nav).height) : null, mon: mon ? [mon.clientWidth, mon.scrollWidth, getComputedStyle(mon.querySelector('.m-head')).fontSize] : null, small: [...document.querySelectorAll('a')].filter(a => a.offsetParent && !a.closest('.sphere')).map(a => ({ t: a.textContent.trim().slice(0, 26), h: Math.round(r(a).height * 10) / 10, w: Math.round(r(a).width), inline: !!a.closest('p.statement, .prose, .desc, .a, .v') && !a.matches('.quiet-link') })).filter(o => o.h < 24).map(o => `${o.t} ${o.w}x${o.h}${o.inline ? ' (in sentence)' : ''}`) }; });
      out[route] = d; if (route === '/' || route === '/research/specola/' || route === '/publications/') await page.screenshot({ path: path.join(OUT, `narrow-${w}${mobile ? 'm' : ''}-${route.replace(/\W+/g, '_')}.png`) }); }
    R.narrow[`${w}x${h}${mobile ? ' mobile' : ''}`] = { overflow: Object.entries(out).filter(([, d]) => d.sw > d.iw).map(([k, d]) => `${k} ${d.sw}>${d.iw}`), innerWidths: [...new Set(Object.values(out).map(d => d.iw))], nav: out['/research/'].navRows + ' rows, right ' + out['/research/'].navRight + ', font ' + out['/research/'].navFont + ', h ' + out['/research/'].navH, homeNav: out['/'].navRows + ' rows, right ' + out['/'].navRight + ', font ' + out['/'].navFont, monitors: Object.fromEntries(Object.entries(out).filter(([, d]) => d.mon).map(([k, d]) => [k, d.mon.join('/')])), small: Object.fromEntries(Object.entries(out).filter(([, d]) => d.small.length).map(([k, d]) => [k, d.small])) }; await ctx.close(); } }

// B3 width sweep: every width 320..420 and 760..860 on Home, both verdict states not needed for width (static text widths)
{ const { ctx, page } = await open(800, 900, { reducedMotion: 'reduce' }); R.monSweep = { bad: [], steps: [] }; let lastFs = null;
  for (const url of ['/', '/research/', '/research/specola/']) for (let w = 320; w <= 1100; w += (w < 430 || (w >= 760 && w < 870)) ? 2 : 20) { await page.setViewportSize({ width: w, height: 900 }); if (w === 320) await page.goto(BASE + url, { waitUntil: 'networkidle' }); await page.waitForTimeout(30);
    const d = await page.evaluate(() => { const el = document.querySelector('[data-monitor]'); if (!el) return null; const box = el.getBoundingClientRect(); const bad = [...el.querySelectorAll('.m-head, .m-foot, .m-formula, .m-verdict, .m-rho, .m-lab')].filter(c => { const r = c.getBoundingClientRect(); return r.width && (r.left < box.left - .5 || r.right > box.right + .5 || c.scrollWidth > c.clientWidth); }).map(c => c.className); const f = el.querySelector('.m-formula').getBoundingClientRect(), v = el.querySelector('.m-verdict').getBoundingClientRect(); return { w: Math.round(box.width), sw: el.scrollWidth, cw: el.clientWidth, bad, gap: Math.round(v.left - f.right), fs: getComputedStyle(el.querySelector('.m-head')).fontSize }; });
    if (!d) continue; if (d.sw > d.cw || d.bad.length || d.gap < 4) R.monSweep.bad.push(`${url} vw ${w}: card ${d.w}, scroll ${d.sw}/${d.cw}, gap ${d.gap}, ${d.bad.join(',')}`);
    if (d.fs !== lastFs) { R.monSweep.steps.push(`${url} vw ${w}: card ${d.w} head ${d.fs}`); lastFs = d.fs; } }
  await ctx.close(); }

// N5 both slash forms
{ const { ctx, page } = await open(1024, 768); R.slash = []; for (const r of ROUTES.slice(1)) for (const u of [r, r.slice(0, -1)]) { const resp = await page.goto(BASE + u); const st = resp.status(); if (st !== 200) R.slash.push(`${u} ${st}`); } R.slashChecked = (ROUTES.length - 1) * 2;
  // relative assets on slashless form
  await page.goto(BASE + '/research/specola', { waitUntil: 'networkidle' }); R.slashlessAssets = await page.evaluate(() => ({ imgsBroken: [...document.images].filter(i => !i.complete || !i.naturalWidth).length, css: document.styleSheets.length, canonical: document.querySelector('link[rel=canonical]')?.href ?? null }));
  await ctx.close(); }

await browser.close();
fs.writeFileSync(path.join(OUT, '..', 'new.json'), JSON.stringify(R, null, 1));
console.log(JSON.stringify(R, null, 1));
