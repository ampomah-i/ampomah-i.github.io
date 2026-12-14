// Renders the mockup screenshots and sweeps 16 yaw angles for label overlap. Needs playwright-core and Chrome.
// Run with NODE_PATH pointing at a directory that has playwright-core installed (never install it in this repo).
import { chromium } from 'playwright-core';
const M = new URL('../..', import.meta.url).pathname.replace(/\/$/, '');
const S = process.env.SWEEP_DIR || '/tmp';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const overlaps = () => { const L = [...document.querySelectorAll('.s-label.show')].map(t => [t.textContent, t.getBoundingClientRect()]); const out = [];
  for (let i = 0; i < L.length; i++) for (let k = i + 1; k < L.length; k++) { const a = L[i][1], c = L[k][1]; if (a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom) out.push(L[i][0] + ' x ' + L[k][0]); } return [L.length, out]; };
for (const [w, h, touch] of [[1440, 900], [1280, 720], [1024, 768, true], [768, 1024, true], [390, 844, true]]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce', hasTouch: !!touch });
  p.on('console', m => m.type() === 'error' && console.log(w, 'console error:', m.text())); p.on('pageerror', e => console.log(w, 'page error:', e.message));
  await p.goto(`file://${M}/home.html`); await p.waitForTimeout(500);
  await p.screenshot({ path: `${M}/home-${w}x${h}.png` });
  if (w === 1440 || w === 390) await p.screenshot({ path: `${M}/home-${w}-full.png`, fullPage: true });
  if (w >= 768) { // sweep 16 yaw angles, labels settle between steps so stickiness is exercised
    const y0 = await p.evaluate(() => sphere.get()); let worst = 0, min = 99, max = 0;
    for (let i = 0; i < 16; i++) { await p.evaluate(a => sphere.set(a), y0 + i * Math.PI / 8); await p.waitForTimeout(260);
      const [n, bad] = await p.evaluate(overlaps); worst += bad.length; min = Math.min(min, n); max = Math.max(max, n); if (bad.length) console.log(w, 'angle', i, bad);
      if (w === 1440 && i % 2 === 0) await p.screenshot({ path: `${S}/a${String(i).padStart(2, '0')}.png`, clip: { x: 0, y: 0, width: 533, height: 900 } }); }
    console.log(`${w}x${h}: 16 angles, overlapping pairs ${worst}, labels shown ${min} to ${max}`);
    await p.evaluate(a => sphere.set(a), y0);
  }
  if (w === 1440) { await p.hover('[data-node="soft-origami-robots"]'); await p.waitForTimeout(1300); await p.screenshot({ path: `${M}/home-1440x900-row-hover.png` }); }
  await p.close();
}
for (const v of ['project', 'publications']) for (const [w, h] of [[1440, 900], [390, 844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await p.goto(`file://${M}/${v}.html`); await p.waitForTimeout(400);
  await p.screenshot({ path: `${M}/${v}-${w}${w === 1440 ? 'x900' : '-full'}.png`, fullPage: w !== 1440 });
  if (w === 1440) await p.screenshot({ path: `${M}/${v}-1440-full.png`, fullPage: true });
  await p.close();
}
await b.close();
