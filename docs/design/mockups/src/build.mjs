// Inlines shared CSS, the sphere script, fonts and thumbnails so each mockup is one self-contained file.
// Run: node docs/design/mockups/src/build.mjs
import { readFileSync as rd, writeFileSync as wr } from 'node:fs';
const d = new URL('.', import.meta.url).pathname;
const mime = { jpg: 'image/jpeg', woff2: 'font/woff2' };
const inline = s => s
  .replace(/@@inc:([\w.-]+)@@/g, (_, f) => inline(rd(d + f, 'utf8')))
  .replace(/@@REL:([^@]+)@@/g, (_, l) => `\n  <p class="rel">Linked to ${l.split(',').map(t => `<a class="chip" href="#">${t}</a>`).join('')}</p>`)
  .replace(/@@b64:([\w.-]+)@@/g, (_, f) => `data:${mime[f.split('.').pop()]};base64,${rd(d + 'assets/' + f).toString('base64')}`);
for (const v of ['home', 'project', 'publications', 'home-4', 'specola', 'monitor']) wr(d + `../${v}.html`, inline(rd(d + `${v}.html`, 'utf8')));
