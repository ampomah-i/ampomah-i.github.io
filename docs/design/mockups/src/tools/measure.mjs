// Prints sphere radius, row heights and token contrast ratios quoted in design-spec.md. Needs playwright-core and Chrome.
import { chromium } from 'playwright-core';
const M = new URL('../..', import.meta.url).pathname.replace(/\/$/, '');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
for (const [w, h] of [[1440, 900], [1280, 720], [1024, 768], [1024, 700], [1280, 700], [1440, 700], [768, 1024], [390, 844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
  await p.goto(`file://${M}/home.html`); await p.waitForTimeout(400);
  console.log(w, h, JSON.stringify(await p.evaluate(() => { const q = s => document.querySelector(s), r = e => e && Math.round(e.getBoundingClientRect().height), t = e => e && Math.round(e.getBoundingClientRect().top);
    const ball = q('.s-ball'); return { R: ball && ball.getAttribute('r') ? Math.round(ball.getAttribute('r') / 1.0447) : null, pane: Math.round(q('.pane').getBoundingClientRect().width), paneH: r(q('.pane')), lead: r(q('.thread')), threads: r(q('.threads')), researchTop: t(q('#research')), otherTop: t(q('#other')), clipW: Math.round(q('.clip').getBoundingClientRect().width) }; })));
  await p.close();
}
await b.close();
const L = c => { const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const cr = (a, c) => { const [x, y] = [L(a), L(c)].sort((m, n) => n - m); return ((x + .05) / (y + .05)).toFixed(2); };
console.log('ink-3/page', cr('#635f58', '#f7f6f2'), 'ink-2/page', cr('#45423d', '#f7f6f2'), 'accent-ink/page', cr('#5f43c9', '#f7f6f2'), 'hero-ink-3/ground', cr('#a0a0a0', '#1e1e1e'), 'hero-ink-2/ground', cr('#c2c2c2', '#1e1e1e'), 'ink-2/wash', cr('#45423d', '#ece8fb'), 'ink-3/wash', cr('#635f58', '#ece8fb'), 'label/ground', cr('#e2e2e2', '#1e1e1e'));
