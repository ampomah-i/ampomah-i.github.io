import { readdir, readFile } from 'node:fs/promises';
import { extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { parse as parseHTML, TEXT_NODE } from 'ultrahtml';
import { decodeHTML, decodeHTMLAttribute } from 'entities';

const root = new URL('../', import.meta.url);
const normalize = value => value.toLowerCase().replace(/\s+/gu, ' ').trim();
const blocks = new Set('address article aside blockquote br caption dd div dl dt figcaption figure footer form h1 h2 h3 h4 h5 h6 header hr li main nav ol p pre section table td th tr ul'.split(' '));

function htmlContent(contents) {
  const ids = new Set(), values = [], scripts = [];
  function visit(node) {
    if (node.type === TEXT_NODE) return decodeHTML(node.value);
    for (const [name, encoded] of Object.entries(node.attributes ?? {})) {
      const value = decodeHTMLAttribute(encoded).toLowerCase();
      values.push(value);
      if (name === 'id' || name === 'data-id') ids.add(value);
    }
    if (node.name === 'script') scripts.push((node.children ?? []).map(child => child.value ?? '').join(''));
    if (['script', 'style', 'template'].includes(node.name)) return '';
    const text = (node.children ?? []).map(visit).join('');
    return blocks.has(node.name) ? ` ${text} ` : text;
  }
  return { visible: normalize(visit(parseHTML(contents))), ids, values, scripts };
}

// JSON strings also occur in inline data and generated JavaScript. Ignore keys.
function jsonValues(contents) {
  const values = [];
  for (const match of contents.matchAll(/"(?:[^"\\]|\\.)*"/g)) {
    if (/^\s*:/.test(contents.slice(match.index + match[0].length))) continue;
    try { values.push(JSON.parse(match[0]).toLowerCase()); } catch { /* Not a JSON string. */ }
  }
  return values;
}

export async function checkDrafts(directory, dataDirectory = fileURLToPath(new URL('src/data/', root))) {
  const ids = new Set(), copy = new Set();
  for (const name of ['graph', 'projects', 'publications']) {
    const entries = parse(await readFile(join(dataDirectory, `${name}.yaml`), 'utf8'));
    for (const entry of entries.filter(entry => entry.draft)) {
      if (entry.id) ids.add(entry.id.toLowerCase());
      for (const value of [entry.title, entry.claim, entry.summary]) if (value) copy.add(normalize(value));
    }
  }
  let files = 0;
  const leaks = [];
  async function check(folder) {
    for (const entry of await readdir(folder, { withFileTypes: true })) {
      const path = join(folder, entry.name);
      if (entry.isDirectory()) await check(path);
      else {
        const contents = (await readFile(path)).toString('utf8');
        files += 1;
        const isHTML = ['.html', '.svg'].includes(extname(path));
        const html = isHTML ? htmlContent(contents) : { visible: '', ids: new Set(), values: [], scripts: [] };
        const strings = (isHTML ? html.scripts : [contents]).flatMap(jsonValues);
        const values = [...html.values, ...strings, `/${relative(directory, path).replaceAll('\\', '/').toLowerCase()}`];
        const leaked = new Set();
        for (const id of ids) {
          if (html.ids.has(id) || strings.includes(id) || values.some(value =>
            value.includes(`/research/${id}/`) || value.split('#')[1] === id,
          )) leaked.add(id);
        }
        for (const term of copy) if (html.visible.includes(term)) leaked.add(term);
        for (const term of leaked) leaks.push(`Draft leak in ${path}: "${term}"`);
      }
    }
  }
  await check(directory);
  return { files, terms: new Set([...ids, ...copy]), leaks };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { files, terms, leaks } = await checkDrafts(fileURLToPath(new URL('dist/', root)));
  if (leaks.length) {
    leaks.forEach(leak => console.error(leak));
    process.exitCode = 1;
  } else console.log(`Draft check passed: ${files} files scanned for ${terms.size} draft ids and text fields.`);
}
