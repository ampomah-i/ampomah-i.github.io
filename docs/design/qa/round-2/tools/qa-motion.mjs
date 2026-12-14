// QA round 1 motion: video, per-frame samples, CLS, label overlap on the live build.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
const BASE = process.env.BASE || 'http://127.0.0.1:4333';
const ROOT = '/tmp/claude-1000/s/382581882344/scratchpad/qa2';
const OUT = path.join(ROOT, 'motion'); fs.mkdirSync(OUT, { recursive: true });
const R = {};
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: false, args: ['--no-sandbox', '--window-position=0,0'] });
const init = () => {
  window.__cls = [];
  new PerformanceObserver(l => { for (const e of l.getEntries()) window.__cls.push({ t: Math.round(e.startTime), v: e.value, input: e.hadRecentInput, src: (e.sources || []).map(s => (s.node?.nodeName || '?') + '.' + (s.node?.className?.baseVal ?? s.node?.className ?? '') + ' ' + JSON.stringify(s.previousRect) + '>' + JSON.stringify(s.currentRect)) }); }).observe({ type: 'layout-shift', buffered: true });
  // per-frame sampler
  window.__sample = (ms, what) => new Promise(done => {
    const out = [], t0 = performance.now(); const sp = document.querySelector('.sphere');
    const boxes = () => [...sp.querySelectorAll('.s-label')].map(l => { const o = +getComputedStyle(l).opacity; if (o < 0.05 && !l.classList.contains('show')) return null; const r = l.getBoundingClientRect(); return { t: l.textContent, show: l.classList.contains('show'), o, x0: r.left, x1: r.right, y0: r.top, y1: r.bottom }; }).filter(Boolean);
    const hit = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
    function f(now) {
      const s = { t: now - t0, yaw: +sp.dataset.yaw, pitch: +sp.dataset.pitch };
      if (what.includes('labels')) {
        const b = boxes(); s.shown = b.filter(x => x.show).map(x => x.t); s.n = s.shown.length;
        const pairs = []; for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) if (hit(b[i], b[j])) pairs.push([b[i].t, b[j].t, b[i].show && b[j].show ? 'both-shown' : `fading(${b[i].o.toFixed(2)},${b[j].o.toFixed(2)})`]);
        if (pairs.length) s.pairs = pairs;
        const ex = [document.querySelector('#intro'), document.querySelector('#figcap')].map(e => e.getBoundingClientRect());
        if (innerWidth >= 1024) { const bad = b.filter(x => x.show && ex.some(e => hit(x, { x0: e.left, x1: e.right, y0: e.top, y1: e.bottom }))).map(x => x.t); if (bad.length) s.onText = bad; }
        const sb = sp.getBoundingClientRect(); const cut = b.filter(x => x.show && (x.x0 < sb.left || x.x1 > sb.right || y0(x) < sb.top || x.y1 > sb.bottom)).map(x => x.t); if (cut.length) s.cut = cut;
        function y0(x) { return x.y0; }
      }
      if (what.includes('monitor')) { const m = document.querySelector('[data-monitor]'); s.m = m.dataset.episode + '/' + m.dataset.state + '/' + m.dataset.verdict + '/' + m.dataset.rho; s.mo = getComputedStyle(m.querySelector('.m-run')).opacity; s.mv = m.querySelector('.m-verdict').textContent; s.mc = getComputedStyle(m.querySelector('.m-verdict')).color; }
      if (what.includes('fade')) { const ns = [...sp.querySelectorAll('.s-node')]; s.ops = ns.slice(0, 33).map(n => +(+getComputedStyle(n).opacity).toFixed(3)); s.lit = ns.filter(n => n.classList.contains('is-lit')).length; s.lab = [...sp.querySelectorAll('.s-label')].map(l => +(+getComputedStyle(l).opacity).toFixed(2)); s.rows = [...document.querySelectorAll('.scroll [data-node]')].map(r => getComputedStyle(r).backgroundColor); }
      out.push(s);
      if (now - t0 < ms) requestAnimationFrame(f); else done(out);
    }
    requestAnimationFrame(f);
  });
};
const stats = a => { const s = [...a].sort((x, y) => x - y); return { n: a.length, min: +s[0].toFixed(4), med: +s[s.length >> 1].toFixed(4), p95: +s[Math.floor(s.length * .95)].toFixed(4), max: +s[s.length - 1].toFixed(4) }; };
const toggles = samples => { // label show/hide events, completed show spans and hidden spans
  const state = new Map(), ev = [], flick = [], shows = [], hides = [];
  let prev = null;
  for (const s of samples) { const cur = new Set(s.shown);
    if (prev === null) { for (const t of cur) state.set(t, { on: -1 }); prev = cur; continue; }
    for (const t of cur) if (!prev.has(t)) { const last = state.get(t); if (last && last.off !== undefined) { const d = s.t - last.off; hides.push(d); if (d < 600) flick.push(`${t}: hidden ${Math.round(d)} ms then back at ${Math.round(s.t)}`); } state.set(t, { on: s.t }); ev.push([Math.round(s.t), '+', t]); }
    for (const t of prev) if (!cur.has(t)) { const st = state.get(t) || { on: -1 }; if (st.on >= 0) { const d = s.t - st.on; shows.push(d); if (d < 500) flick.push(`${t}: shown only ${Math.round(d)} ms at ${Math.round(s.t)}`); } state.set(t, { ...st, off: s.t }); ev.push([Math.round(s.t), '-', t]); }
    prev = cur; }
  const mn = a => a.length ? Math.round(Math.min(...a)) : null;
  return { events: ev.length, flick, ev, minShow: mn(shows), minHidden: mn(hides), showsUnder1000: shows.filter(d => d < 995).length, n: [shows.length, hides.length] };
};
for (const [w, h] of [[1440, 900], [1024, 768]]) {
  const vp = `${w}x${h}`; const r = R[vp] = {};
  const vdir = path.join(OUT, 'video-' + vp);
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, recordVideo: { dir: vdir, size: { width: w, height: h } } });
  await ctx.addInitScript(init);
  const page = await ctx.newPage(); const tStart = Date.now(); const mark = n => (r.marks ||= []).push([n, ((Date.now() - tStart) / 1000).toFixed(2)]);
  const shot = n => page.screenshot({ path: path.join(OUT, `${vp}-${n}.png`) });
  page.on('console', m => { if (m.type() === 'error') (r.console ||= []).push(m.text()); });
  await page.goto(BASE + '/', { waitUntil: 'load' }); await shot('load-0');
  await page.waitForTimeout(1500);
  r.clsLoad = await page.evaluate(() => window.__cls);
  // 1. rest rotation, 8 s
  mark('rest'); await page.mouse.move(w - 5, h - 5);
  let s = await page.evaluate(() => window.__sample(8000, ['labels']));
  const rate = []; const dts = []; for (let i = 1; i < s.length; i++) { const dt = s[i].t - s[i - 1].t; dts.push(dt); if (dt > 0) rate.push((s[i].yaw - s[i - 1].yaw) / dt * 1000); }
  r.rest = { frames: s.length, dt: stats(dts), rateRadPerS: stats(rate), meanRate: +((s.at(-1).yaw - s[0].yaw) / (s.at(-1).t - s[0].t) * 1000).toFixed(4), pitch: [s[0].pitch, s.at(-1).pitch], labels: stats(s.map(x => x.n)) };
  await shot('rest');
  // 2. full rotation label sweep, 62 s
  mark('sweep');
  s = await page.evaluate(() => window.__sample(62000, ['labels']));
  { const tg = toggles(s); const bad = s.filter(x => x.pairs); const both = bad.filter(x => x.pairs.some(p => p[2] === 'both-shown'));
    r.sweep = { frames: s.length, yawSpanDeg: +((s.at(-1).yaw - s[0].yaw) * 180 / Math.PI).toFixed(1), labels: stats(s.map(x => x.n)), framesWithOverlap: bad.length, framesBothShown: both.length, overlapExamples: [...new Set(bad.flatMap(x => x.pairs.map(p => p.join(' | '))))].slice(0, 12), onText: [...new Set(s.flatMap(x => x.onText || []))], cut: [...new Set(s.flatMap(x => x.cut || []))], toggles: tg.events, flicker: tg.flick, minShow: tg.minShow, minHidden: tg.minHidden, showsUnder1000: tg.showsUnder1000, spans: tg.n, zeroLabelFrames: s.filter(x => x.n === 0).length, featuredShownShare: Object.fromEntries(['Specola', 'rtamt4ros2', 'Soft origami robots', 'Measurement selection'].map(t => [t, +(s.filter(x => x.shown.includes(t)).length / s.length).toFixed(2)])), dt: stats(s.slice(1).map((x, i) => x.t - s[i].t)) };
    if (bad.length) { /* capture one overlap state again is not possible; keep data */ } }
  // 3. drag with release and pitch recovery
  mark('drag');
  const ball = await page.locator('.s-ball').boundingBox(); const cx = ball.x + ball.width / 2, cy = ball.y + ball.height * 0.62;
  await page.mouse.move(cx - 60, cy); await page.waitForTimeout(300);
  const pre = await page.evaluate(() => ({ yaw: +document.querySelector('.sphere').dataset.yaw, pitch: +document.querySelector('.sphere').dataset.pitch, focused: document.querySelectorAll('.s-node.is-lit').length }));
  const sampling = page.evaluate(() => window.__sample(9000, ['labels']));
  await page.waitForTimeout(400);
  await page.mouse.down(); await shot('drag-0-down');
  const path1 = []; for (let i = 1; i <= 40; i++) path1.push([cx - 60 + i * 5, cy - i * 3]); // 200 px right, 120 px up
  for (const [x, y] of path1) { await page.mouse.move(x, y); await page.waitForTimeout(16); }
  await shot('drag-1-mid');
  for (let i = 1; i <= 40; i++) { await page.mouse.move(cx + 140 - i * 2, cy - 120 - i * 3); await page.waitForTimeout(16); } // to clamp
  await page.waitForTimeout(300); await shot('drag-2-pitched');
  const held = await page.evaluate(() => ({ yaw: +document.querySelector('.sphere').dataset.yaw, pitch: +document.querySelector('.sphere').dataset.pitch, cursor: getComputedStyle(document.querySelector('.sphere')).cursor }));
  await page.mouse.up(); mark('release');
  await page.mouse.move(w - 5, h - 5);
  for (const t of [100, 400, 1000, 2000]) { await page.waitForTimeout(t === 100 ? 100 : t - [0, 100, 400, 1000][[100, 400, 1000, 2000].indexOf(t)]); await shot(`drag-3-release+${t}`); }
  s = await sampling;
  { const iDown = s.findIndex(x => Math.abs(x.pitch - pre.pitch) > 1e-6 || false); // first pitch change marks drag start
    const jumps = []; for (let i = 1; i < s.length; i++) { const d = Math.abs(s[i].yaw - s[i - 1].yaw); if (d > 0.045) jumps.push({ t: Math.round(s[i].t), dyawDeg: +(d * 180 / Math.PI).toFixed(2), dpitch: +(s[i].pitch - s[i - 1].pitch).toFixed(3) }); }
    // release: the frame after which pitch moves toward rest monotonically
    let iMin = 0; s.forEach((x, i) => { if (x.pitch > s[iMin].pitch) iMin = i; });
    const rec = s.slice(iMin); const pRel = rec.filter(x => x.pitch < held.pitch - 1e-6);
    const t0 = pRel[0]?.t; const fit = pRel.filter(x => x.t - t0 > 100 && x.t - t0 < 1500).map(x => [(x.t - t0) / 1000, Math.log(Math.abs(x.pitch + 0.28))]);
    let k = null; if (fit.length > 5) { const n = fit.length, sx = fit.reduce((a, b) => a + b[0], 0), sy = fit.reduce((a, b) => a + b[1], 0), sxx = fit.reduce((a, b) => a + b[0] * b[0], 0), sxy = fit.reduce((a, b) => a + b[0] * b[1], 0); k = -(n * sxy - sx * sy) / (n * sxx - sx * sx); }
    const tg = toggles(s); const bad = s.filter(x => x.pairs);
    r.drag = { pre, held, firstMoveIndex: iDown, bigFrameJumps: jumps.slice(0, 8), yawRateAfterRelease: pRel.length > 30 ? +((pRel[30].yaw - pRel[5].yaw) / (pRel[30].t - pRel[5].t) * 1000).toFixed(4) : null, recoveryRatePerS: k && +k.toFixed(3), pitchAfter: s.at(-1).pitch, framesWithOverlap: bad.length, framesBothShown: bad.filter(x => x.pairs.some(p => p[2] === 'both-shown')).length, overlapExamples: [...new Set(bad.flatMap(x => x.pairs.map(p => p.join(' | '))))].slice(0, 10), toggles: tg.events, flicker: tg.flick, minShow: tg.minShow, minHidden: tg.minHidden, firstDragFrames: s.slice(Math.max(0,iDown-2), iDown+4).map(x => [Math.round(x.t), +x.yaw.toFixed(4), +x.pitch.toFixed(4)]), labels: stats(s.map(x => x.n)), onText: [...new Set(s.flatMap(x => x.onText || []))], cut: [...new Set(s.flatMap(x => x.cut || []))] };
  }
  // 3b. held pitches: label overlap at fixed pitch across yaw
  mark('pitch-sweep');
  { const res = [];
    for (const dyPx of [-120, 120]) { // pitch down / up from rest by 0.72 rad
      await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx, cy + dyPx, { steps: 10 });
      const sm = page.evaluate(() => window.__sample(5200, ['labels']));
      for (let i = 1; i <= 150; i++) { await page.mouse.move(cx + i * 7, cy + dyPx); await page.waitForTimeout(18); } // 1050 px = 6.3 rad
      const q = await sm; await shot(`pitch-${dyPx}`); await page.mouse.up(); await page.mouse.move(w - 5, h - 5); await page.waitForTimeout(2500);
      const bad = q.filter(x => x.pairs);
      res.push({ dyPx, pitch: stats(q.map(x => x.pitch)), yawSpanDeg: +((q.at(-1).yaw - q[0].yaw) * 180 / Math.PI).toFixed(0), framesWithOverlap: bad.length, framesBothShown: bad.filter(x => x.pairs.some(p => p[2] === 'both-shown')).length, examples: [...new Set(bad.flatMap(x => x.pairs.map(p => p.join(' | '))))].slice(0, 8), labels: stats(q.map(x => x.n)), onText: [...new Set(q.flatMap(x => x.onText || []))], cut: [...new Set(q.flatMap(x => x.cut || []))], flicker: toggles(q).flick.length, toggles: toggles(q).events });
    }
    r.pitchSweep = res; }
  // 4. row hover brings node to front
  mark('row-hover'); r.rows = [];
  const nRows = await page.locator('.thread').count();
  for (let i = 0; i < nRows; i++) {
    const row = page.locator('.thread').nth(i); await row.scrollIntoViewIfNeeded(); const b = await row.boundingBox(); const id = await row.getAttribute('data-node');
    await page.mouse.move(w - 5, 80); await page.waitForTimeout(1200);
    const sm = page.evaluate(() => window.__sample(2600, ['labels', 'fade']));
    await page.waitForTimeout(200); await page.mouse.move(b.x + b.width - 40, b.y + 14);
    const shots = []; for (const t of [60, 180, 320, 520, 1000]) { await page.waitForTimeout(t - (shots.at(-1) || 0)); shots.push(t); await shot(`row${i}-${id}+${t}`); }
    await page.mouse.move(w - 5, 80); await page.waitForTimeout(150); await shot(`row${i}-${id}-leave+150`);
    const q = await sm;
    const depth = await page.evaluate(i => +document.querySelector(`.s-node[data-id="${i}"]`).dataset.depth, id);
    const iLit = q.findIndex(x => x.lit > 0); const tLit = q[iLit]?.t; const yawEnd = q.filter(x => x.lit > 0).at(-1)?.yaw; const yaw0 = q[iLit]?.yaw;
    const total = yawEnd - yaw0; const i90 = q.findIndex(x => x.lit > 0 && Math.abs(x.yaw - yaw0) >= 0.9 * Math.abs(total));
    const maxStep = Math.max(...q.slice(1).map((x, j) => Math.abs(x.yaw - q[j].yaw)));
    const rowIdx = await page.evaluate(i => [...document.querySelectorAll('.scroll [data-node]')].findIndex(r => r.dataset.node === i && r.classList.contains('thread')), id);
    const bg = q.map(x => x.rows[rowIdx]); const iBg0 = bg.findIndex(c => c !== bg[0]); const iBg1 = bg.findIndex(c => c === 'rgb(236, 232, 251)');
    const bad = q.filter(x => x.pairs); const tg = toggles(q);
    r.rows.push({ id, turnDeg: +(total * 180 / Math.PI).toFixed(1), msTo90: i90 >= 0 ? Math.round(q[i90].t - tLit) : null, maxFrameStepDeg: +(maxStep * 180 / Math.PI).toFixed(2), litNodes: Math.max(...q.map(x => x.lit)), rowTintMs: iBg0 >= 0 && iBg1 >= 0 ? Math.round(q[iBg1].t - q[iBg0 - 1].t) : null, framesWithOverlap: bad.length, bothShown: bad.filter(x => x.pairs.some(p => p[2] === 'both-shown')).length, examples: [...new Set(bad.flatMap(x => x.pairs.map(p => p.join(' | '))))].slice(0, 6), toggles: tg.events, flicker: tg.flick, shownSeries: (() => { const out = []; let last = ''; for (const x of q) { const k = x.shown.join(', '); if (k !== last) { out.push([Math.round(x.t - (tLit || 0)), k]); last = k; } } return out.slice(0, 14); })(), labelsDuring: q.filter(x => x.lit > 0).at(-1)?.shown, litRows: await page.evaluate(() => 0) });
  }
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(800);
  // 5. node hover highlight
  mark('node-hover');
  { const front = await page.evaluate(() => [...document.querySelectorAll('.sphere .s-node')].map(g => ({ id: g.dataset.id, z: +g.dataset.depth, r: g.getBoundingClientRect() })).filter(o => o.z > 0.6).sort((a, b) => b.z - a.z).map(c => ({ id: c.id, x: c.r.x + c.r.width / 2, y: c.r.y + c.r.height / 2 }))[0]);
    await page.mouse.move(front.x + 60, front.y + 60); await page.waitForTimeout(100);
    const sm = page.evaluate(() => window.__sample(2400, ['labels', 'fade']));
    await page.waitForTimeout(150);
    // the sphere turns while we wait: re-read position, then enter
    const p = await page.evaluate(i => { const r = document.querySelector(`.s-node[data-id="${i}"]`).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, front.id);
    await page.mouse.move(p.x, p.y);
    const ts = [0, 50, 100, 180, 300, 600]; let lastT = 0; for (const t of ts) { await page.waitForTimeout(t - lastT); lastT = t; await shot(`node-${front.id}+${t}`); }
    const cursor = await page.evaluate(([x, y]) => getComputedStyle(document.elementFromPoint(x, y)).cursor, [p.x, p.y]);
    await page.waitForTimeout(300); await page.mouse.move(p.x + 90, p.y + 90); await page.waitForTimeout(60); await shot(`node-${front.id}-leave+60`); await page.waitForTimeout(240); await shot(`node-${front.id}-leave+300`);
    const q = await sm; const iOn = q.findIndex(x => x.lit > 0); const iOff = q.findIndex((x, i) => i > iOn && x.lit === 0);
    // fade time: a node whose opacity ends near .12
    const end = q[iOff - 1] || q.at(-1); const k = end.ops.findIndex(o => Math.abs(o - 0.12) < 0.005 && q[iOn - 1].ops[end.ops.indexOf(o)] > 0.4);
    const kk = end.ops.findIndex((o, j) => Math.abs(o - 0.12) < 0.005 && q[iOn - 1].ops[j] > 0.4);
    const series = q.slice(iOn - 1, iOn + 30).map(x => [Math.round(x.t - q[iOn].t), x.ops[kk]]);
    const settle = series.find(([t, o]) => Math.abs(o - 0.12) < 0.01);
    const li = end.lab.findIndex((o, j) => o > 0.95 && q[iOn - 1].lab[j] < 0.05); const lseries = q.slice(iOn - 1, iOn + 30).map(x => [Math.round(x.t - q[iOn].t), x.lab[li]]); const lsettle = lseries.find(([t, o]) => o > 0.97);
    const yawWhile = q.slice(iOn + 2, iOff - 1).map(x => x.yaw);
    const outSeries = q.slice(iOff - 1, iOff + 30).map(x => [Math.round(x.t - q[iOff].t), x.ops[kk]]);
    r.nodeHover = { id: front.id, cursor, lit: end.lit, nodeFadeSeries: series.slice(0, 16), nodeFadeMs: settle?.[0], labelFadeSeries: lseries.slice(0, 18), labelFadeMs: lsettle?.[0], rotatedWhileFocusedDeg: yawWhile.length ? +((Math.max(...yawWhile) - Math.min(...yawWhile)) * 180 / Math.PI).toFixed(3) : null, fadeOutSeries: outSeries.slice(0, 16), litRows: [...new Set(q.flatMap(x => x.rows.map((c, j) => c === 'rgb(236, 232, 251)' ? j : -1).filter(j => j >= 0)))], overlapFrames: q.filter(x => x.pairs).length, overlapExamples: [...new Set(q.filter(x => x.pairs).flatMap(x => x.pairs.map(p => p.join(' | '))))].slice(0, 6), shownWhile: end.shown };
  }
  // 5b. stationary pointer over the sphere: does a node rotating under it stop the spin?
  { const b2 = await page.locator('.s-ball').boundingBox(); await page.mouse.move(b2.x + b2.width / 2 + 3, b2.y + b2.height * 0.5 + 2); const q = await page.evaluate(() => window.__sample(12000, [])); const stalls = []; for (let i = 1; i < q.length; i++) if (q[i].yaw === q[i - 1].yaw) stalls.push(Math.round(q[i].t)); r.stationaryPointer = { stalledFrames: stalls.length, of: q.length, firstStallMs: stalls[0], lastStallMs: stalls.at(-1) }; await shot('stationary-pointer-end'); await page.mouse.move(w - 5, h - 5); }
  // 6. monitor loop
  mark('monitor');
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300);
  { const q = await page.evaluate(() => window.__sample(12500, ['monitor']));
    const tr = []; for (let i = 1; i < q.length; i++) if (q[i].m.split('/').slice(0, 3).join() !== q[i - 1].m.split('/').slice(0, 3).join()) tr.push([Math.round(q[i].t), q[i - 1].m, '>', q[i].m, 'verdict text', q[i].mv, q[i].mc, 'opacity', q[i].mo]);
    const iB = q.findIndex((x, i) => i > 0 && x.m.startsWith('b/running') && !q[i - 1].m.startsWith('b/running'));
    r.monitor = { transitions: tr, fadeAtEpisodeB: q.slice(Math.max(0, iB - 1), iB + 18).map(x => [Math.round(x.t - q[iB].t), x.mo]), dt: stats(q.slice(1).map((x, i) => x.t - q[i].t)) };
    // screenshots around the flip: find loop phase and wait
    const mon = page.locator('[data-monitor]');
    const wait = async pred => { for (let i = 0; i < 1500; i++) { const d = await mon.evaluate(m => ({ ...m.dataset })); if (pred(d)) return d; await page.waitForTimeout(12); } };
    await wait(d => d.episode === 'a' && d.state === 'running' && +d.rho < 0.02); await mon.screenshot({ path: path.join(OUT, `${vp}-monitor-a-running.png`) });
    await wait(d => d.episode === 'a' && d.state === 'hold'); await mon.screenshot({ path: path.join(OUT, `${vp}-monitor-a-hold.png`) });
    await wait(d => d.episode === 'b' && d.state === 'running'); await mon.screenshot({ path: path.join(OUT, `${vp}-monitor-b-start.png`) });
    await wait(d => d.episode === 'b' && +d.rho < 0.006); await mon.screenshot({ path: path.join(OUT, `${vp}-monitor-b-before-flip.png`) });
    await wait(d => d.verdict === 'violated'); await mon.screenshot({ path: path.join(OUT, `${vp}-monitor-b-flip.png`) }); await shot('monitor-flip-context');
    await wait(d => d.episode === 'b' && d.state === 'hold'); await mon.screenshot({ path: path.join(OUT, `${vp}-monitor-b-hold.png`) });
    r.monitorBox = await mon.boundingBox();
    r.monitorText = await mon.evaluate(m => [...m.querySelectorAll('.m-formula,.m-verdict,.m-lab,.m-foot span')].map(e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return `${e.className}: "${e.textContent}" ${c.fontSize} ${c.display} w${Math.round(r.width)} sw${e.scrollWidth}`; }));
  }
  // 7. scroll with pinned pane
  mark('scroll');
  { const sm = page.evaluate(() => window.__sample(2500, [])); await page.mouse.move(w - 200, h / 2); for (let i = 0; i < 20; i++) { await page.mouse.wheel(0, 90); await page.waitForTimeout(50); } await shot('scrolled'); const q = await sm;
    r.scroll = { paneTop: await page.evaluate(() => Math.round(document.querySelector('.pane').getBoundingClientRect().top)), scrollY: await page.evaluate(() => scrollY), dt: stats(q.slice(1).map((x, i) => x.t - q[i].t)), spunDeg: +((q.at(-1).yaw - q[0].yaw) * 180 / Math.PI).toFixed(1) };
    // wheel over the sphere scrolls the page
    await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, 0); }); const bb = await page.locator('.s-ball').boundingBox(); await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.mouse.wheel(0, 300); await page.waitForTimeout(400); r.scroll.wheelOverSphere = await page.evaluate(() => scrollY); }
  r.cls = await page.evaluate(() => window.__cls);
  r.clsTotal = r.cls.filter(e => !e.input).reduce((a, e) => a + e.v, 0);
  mark('end');
  await ctx.close();
  const vid = fs.readdirSync(vdir).find(f => f.endsWith('.webm')); if (vid) fs.renameSync(path.join(vdir, vid), path.join(OUT, `sphere-${vp}.webm`));
}
await browser.close();
fs.writeFileSync(path.join(ROOT, 'motion.json'), JSON.stringify(R, null, 1));
console.log('done');
