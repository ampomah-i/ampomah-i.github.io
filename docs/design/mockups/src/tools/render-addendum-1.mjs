// Renders the addendum 1 mockups (four-thread home, monitor figure, Specola page) and sweeps labels on the 33-node graph.
import { chromium } from 'playwright-core';
const M = new URL('../..', import.meta.url).pathname.replace(/\/$/, '');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const overlaps = () => { const L = [...document.querySelectorAll('.s-label.show')].map(t => [t.textContent, t.getBoundingClientRect()]); const out = [];
  for (let i = 0; i < L.length; i++) for (let k = i + 1; k < L.length; k++) { const a = L[i][1], c = L[k][1]; if (a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom) out.push(L[i][0] + ' x ' + L[k][0]); } return [L.length, out]; };
const SAT = 3.0, VIO = 4 + 1.2 + 3.2;
for (const [w, h] of [[1440, 900], [1280, 720], [1024, 768], [390, 844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
  p.on('pageerror', e => console.log(w, 'page error:', e.message));
  await p.goto(`file://${M}/home-4.html`); await p.waitForTimeout(500);
  await p.evaluate(t => monitors.forEach(m => m.draw(t)), SAT);
  await p.screenshot({ path: `${M}/home-4-${w}x${h}.png` });
  if (w === 1440 || w === 390) await p.screenshot({ path: `${M}/home-4-${w}-full.png`, fullPage: true });
  console.log(w, h, JSON.stringify(await p.evaluate(() => { const q = s => document.querySelector(s), r = e => Math.round(e.getBoundingClientRect().height); const rows = [...document.querySelectorAll('.thread')];
    return { rows: rows.map(r), threads: r(q('.threads')), researchEnd: Math.round(q('.threads').getBoundingClientRect().bottom), otherTop: Math.round(q('#other').getBoundingClientRect().top), monitor: [Math.round(q('.monitor').getBoundingClientRect().width), r(q('.monitor'))], R: q('.s-ball') && q('.s-ball').getAttribute('r') ? Math.round(q('.s-ball').getAttribute('r') / 1.0447) : null }; })));
  if (w >= 1024) { const y0 = await p.evaluate(() => sphere.get()); let worst = 0, min = 99, max = 0;
    for (let i = 0; i < 16; i++) { await p.evaluate(a => sphere.set(a), y0 + i * Math.PI / 8); await p.waitForTimeout(260); const [n, bad] = await p.evaluate(overlaps); worst += bad.length; min = Math.min(min, n); max = Math.max(max, n); if (bad.length) console.log(w, i, bad); }
    console.log(`${w}x${h}: 16 angles, overlapping pairs ${worst}, labels shown ${min} to ${max}, nodes ${await p.evaluate(() => sphere.nodes.length)}`); }
  await p.close();
}
for (const [w, h] of [[1440, 900], [390, 844]]) for (const [name, t] of [['satisfied', SAT], ['violated', VIO]]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
  p.on('pageerror', e => console.log(w, 'page error:', e.message));
  await p.goto(`file://${M}/monitor.html`); await p.waitForTimeout(400);
  if (name === 'satisfied' && w === 1440) console.log('static frame hooks:', JSON.stringify(await p.evaluate(() => ({ ...document.querySelector('[data-monitor]').dataset }))));
  await p.evaluate(t => monitors.forEach(m => m.draw(t)), t);
  console.log(name, w, JSON.stringify(await p.evaluate(() => ({ ...document.querySelector('[data-monitor]').dataset, text: document.querySelector('.m-verdict').textContent, rho: document.querySelector('.m-rho').textContent }))));
  await p.screenshot({ path: `${M}/monitor-${name}-${w}.png`, fullPage: true });
  await p.close();
}
{ const p = await b.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }); await p.goto(`file://${M}/specola.html`); await p.waitForTimeout(400);
  await p.evaluate(t => monitors.forEach(m => m.draw(t)), VIO); await p.screenshot({ path: `${M}/specola-1440x900.png` }); await p.close();
  const q = await b.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }); await q.goto(`file://${M}/specola.html`); await q.waitForTimeout(400); await q.screenshot({ path: `${M}/specola-390x844.png` }); await q.close(); }
await b.close();
