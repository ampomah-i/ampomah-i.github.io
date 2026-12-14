import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, writeFile, rm, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { stringify } from 'yaml';
import { checkDrafts } from './check-drafts.mjs';

test('the draft check scans nested output for fixture ids and titles from every collection', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'astro-draft-test-'));
  const data = join(directory, 'data'), output = join(directory, 'output');
  try {
    await mkdir(data);
    await mkdir(join(output, 'assets'), { recursive: true });
    const drafts = ['graph', 'projects', 'publications'].map(name => ({
      id: `fixture-${name}-draft`, title: `Unreleased fixture ${name}`, draft: true,
    }));
    for (const [i, name] of ['graph', 'projects', 'publications'].entries()) {
      await writeFile(join(data, `${name}.yaml`), stringify([
        drafts[i], { id: `public-${name}`, title: `Public ${name}` },
      ]));
    }
    await writeFile(join(output, 'index.html'), 'public-projects Public projects');
    const clean = await checkDrafts(output, data);
    assert.deepEqual([...clean.terms].sort(), drafts.flatMap(d => [d.id, d.title.toLowerCase()]).sort());
    assert.deepEqual(clean.leaks, []);
    for (const [i, draft] of drafts.entries()) {
      await writeFile(join(output, 'assets', `leak-${i}.js`), JSON.stringify({ id: draft.id.toUpperCase() }));
      await writeFile(join(output, `leak-${i}.svg`), `<title>${draft.title}</title>`);
    }
    const leaked = await checkDrafts(output, data);
    assert.equal(leaked.leaks.length, 6);
    assert.equal(leaked.files, 7);
    for (const draft of drafts) {
      assert.ok(leaked.leaks.some(leak => leak.includes(draft.id)));
      assert.ok(leaked.leaks.some(leak => leak.includes(draft.title.toLowerCase())));
    }
    for (const name of ['graph', 'projects', 'publications']) await writeFile(join(data, `${name}.yaml`), '[]\n');
    const empty = await checkDrafts(output, data);
    assert.equal(empty.terms.size, 0);
    assert.equal(empty.files, 7);
    assert.deepEqual(empty.leaks, []);
  } finally { await rm(directory, { recursive: true, force: true }); }
});

async function fixture(t, drafts) {
  const directory = await mkdtemp(join(tmpdir(), 'astro-draft-context-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const data = join(directory, 'data'), output = join(directory, 'output');
  await mkdir(data);
  await mkdir(output);
  for (const name of ['graph', 'projects', 'publications']) {
    await writeFile(join(data, `${name}.yaml`), stringify(drafts[name] ?? []));
  }
  return { data, output };
}

test('common draft ids do not match prose, longer ids, JSON keys or status substrings', async t => {
  const { data, output } = await fixture(t, {
    graph: [{ id: 'python', draft: true }], publications: [{ id: 'preprint', draft: true }],
  });
  await writeFile(join(output, 'index.html'), `<p>Python examples and preprint papers.</p>
    <a href="/research/python-tools/#preprint-notes">Read</a><div id="python-tools" data-id="preprints" class="python" data-status="preprint"></div>
    <script type="application/json">{"python":true,"status":"preprint pending"}</script>`);
  assert.deepEqual((await checkDrafts(output, data)).leaks, []);
});

for (const [name, contents] of Object.entries({
  route: '<a href="/research/python/">Read</a>',
  attribute: '<g id="python"></g>',
  dataAttribute: "<g data-id='python'></g>",
  fragment: '<a href="/publications/#python">Read</a>',
  json: '{"node":"python"}',
  escapedJson: '{"nodes":["pyth\\u006fn"]}',
})) test(`draft ids are detected in ${name} context`, async t => {
  const { data, output } = await fixture(t, { graph: [{ id: 'python', draft: true }] });
  await writeFile(join(output, name.toLowerCase().includes('json') ? 'data.json' : 'index.html'), contents);
  assert.equal((await checkDrafts(output, data)).leaks.length, 1);
});

for (const entity of ['&#39;', '&#x27;', '&apos;']) test(`draft titles decode ${entity} and normalize visible whitespace`, async t => {
  const { data, output } = await fixture(t, { projects: [{ id: 'private-project', title: "A robot's private study", draft: true }] });
  await writeFile(join(output, 'index.html'), `<h1>A robot${entity}s <em>private</em>\n study</h1>`);
  assert.equal((await checkDrafts(output, data)).leaks.length, 1);
});

for (const field of ['claim', 'summary']) test(`draft ${field} is checked as visible text`, async t => {
  const { data, output } = await fixture(t, { projects: [{ id: 'private-project', [field]: 'Private robots & sensor studies.', draft: true }] });
  await writeFile(join(output, 'index.html'), '<p>Private robots &amp;\n <strong>sensor</strong> studies.</p>');
  assert.equal((await checkDrafts(output, data)).leaks.length, 1);
});
