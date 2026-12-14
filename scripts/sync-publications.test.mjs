import assert from 'node:assert/strict';
import { mkdtemp, readFile, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { parse } from 'yaml';
import { fetchWorks, mergePublications, syncPublications } from './sync-publications.mjs';

const manual = {
  id: 'manual-paper', title: 'A soft-robot: Feedback control!',
  authors: ['Immanuel Ampomah Mensah'], venue: 'Test venue', year: 2026,
  status: 'published', doi: '10.1234/example', source: 'manual',
};
const fetched = { ...manual, id: 'openalex-w1', source: 'openalex' };
const work = (overrides = {}) => ({
  id: 'https://openalex.org/W1', title: 'A new paper', doi: 'https://doi.org/10.1234/new',
  publication_year: 2026, type: 'article',
  authorships: [{ author: { id: 'https://openalex.org/A1', display_name: 'Immanuel Ampomah Mensah' } }],
  primary_location: { source: { display_name: 'Test venue' } }, ...overrides,
});
const response = (results, count = results.length) => new Response(JSON.stringify({
  meta: { count }, results,
}));

test('merge drops a DOI duplicate including URL prefixes and case', () => {
  assert.deepEqual(mergePublications([manual], [{ ...fetched, doi: 'HTTPS://DOI.ORG/10.1234/EXAMPLE' }]), [manual]);
});

test('merge drops a title duplicate differing in case and punctuation', () => {
  assert.deepEqual(mergePublications([manual], [{ ...fetched, doi: undefined, title: 'A SOFT ROBOT feedback control' }]), [manual]);
});

test('merge preserves a manual to appear entry and reports now indexed', () => {
  const accepted = Object.freeze({ ...manual, status: 'to appear', draft: true });
  const reports = [];
  const merged = mergePublications([accepted], [fetched], (event) => reports.push(event));
  assert.equal(merged[0], accepted);
  assert.equal(merged.length, 1);
  assert.equal(reports[0].kind, 'now indexed');
});

test('merge appends a new work as openalex without reordering or mutating inputs', () => {
  const entries = Object.freeze([Object.freeze({ ...manual })]);
  const newEntry = Object.freeze({ ...fetched, id: 'openalex-w2', title: 'New work', doi: '10.1234/new', source: 'manual' });
  assert.deepEqual(mergePublications(entries, [newEntry, newEntry]), [...entries, { ...newEntry, source: 'openalex' }]);
  assert.equal(newEntry.source, 'manual');
});

test('merge reports metadata conflicts and retains existing fetched entries too', () => {
  const reports = [];
  assert.deepEqual(mergePublications([fetched], [{ ...fetched, year: 2027 }], (event) => reports.push(event)), [fetched]);
  assert.equal(reports[0].kind, 'conflict');
  assert.ok(reports[0].fields.includes('year'));
});

test('merge reports an id collision instead of appending invalid duplicate ids', () => {
  const reports = [];
  assert.deepEqual(mergePublications([manual], [{ ...fetched, id: manual.id, title: 'Different', doi: '10.9999/other' }], (event) => reports.push(event)), [manual]);
  assert.equal(reports[0].kind, 'conflict');
});

test('fetch uses anonymous page pagination and ORs author ids', async () => {
  const calls = [];
  const results = await fetchWorks(['A1', 'A2'], async (url) => {
    calls.push(new URL(url));
    return calls.length === 1 ? response(Array.from({ length: 100 }, (_, i) => work({ id: `https://openalex.org/W${i + 1}` })), 101) : response([work({ id: 'https://openalex.org/W101' })], 101);
  }, '');
  assert.equal(results.length, 101);
  assert.deepEqual(calls.map((url) => url.searchParams.get('page')), ['1', '2']);
  for (const url of calls) {
    assert.equal(url.origin, 'https://api.openalex.org');
    assert.equal(url.searchParams.get('filter'), 'authorships.author.id:A1|A2');
    assert.deepEqual([...url.searchParams.keys()].sort(), ['filter', 'page', 'per_page']);
  }
});

test('fetch rejects HTTP errors and incomplete pages', async () => {
  await assert.rejects(fetchWorks(['A1'], async () => new Response('limited', { status: 429 })), /429/);
  await assert.rejects(fetchWorks(['A1'], async () => response([], 1)), /incomplete/i);
});

async function fixture(t) {
  const { rm } = await import('node:fs/promises');
  const directory = await mkdtemp(join(tmpdir(), 'publication-sync-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const filePath = join(directory, 'publications.yaml');
  const text = '# Keep this comment and formatting.\n- id: manual-paper\n  title: "A soft-robot: Feedback control!"\n  authors:\n  - Immanuel Ampomah Mensah\n  venue: Test venue\n  year: 2026\n  status: published\n  doi: 10.1234/example\n  source: manual\n';
  await writeFile(filePath, text);
  return { filePath, text, authorIds: ['A1'], log: () => {} };
}

test('default allow rule excludes unknown works and reports them', async (t) => {
  const options = await fixture(t);
  const reports = [];
  const result = await syncPublications({ ...options, log: (line) => reports.push(line), fetchImpl: async () => response([work()]) });
  assert.equal(result.additions.length, 0);
  assert.equal(await readFile(options.filePath, 'utf8'), options.text);
  assert.ok(reports.some((line) => line.includes('Not allowed: A new paper')));
});

test('dry run prints allowed additions and conflicts without writing', async (t) => {
  const options = await fixture(t);
  const before = await stat(options.filePath);
  const reports = [];
  const result = await syncPublications({ ...options, dryRun: true, allowWorkIds: ['W1'], log: (line) => reports.push(line), fetchImpl: async () => response([
    work(), work({ id: 'https://openalex.org/W2', title: manual.title, doi: 'https://doi.org/10.1234/example', publication_year: 2027 }),
  ]) });
  assert.equal(result.additions.length, 1);
  assert.ok(reports.some((line) => line.includes('Addition: A new paper')));
  assert.ok(reports.some((line) => line.includes('Conflict:')));
  assert.equal(await readFile(options.filePath, 'utf8'), options.text);
  assert.equal((await stat(options.filePath)).mtimeMs, before.mtimeMs);
});

test('write appends YAML in the existing style and a second run writes nothing', async (t) => {
  const options = await fixture(t);
  const settings = { ...options, allowDois: ['10.1234/new'], fetchImpl: async () => response([work({ type: 'preprint' })]) };
  await syncPublications(settings);
  const written = await readFile(options.filePath, 'utf8');
  assert.ok(written.startsWith(options.text));
  const entries = parse(written);
  assert.deepEqual(entries[0], manual);
  assert.deepEqual(entries[1], { ...fetched, id: 'openalex-w1', title: 'A new paper', doi: '10.1234/new', status: 'preprint' });
  const before = await stat(options.filePath);
  await syncPublications(settings);
  assert.equal(await readFile(options.filePath, 'utf8'), written);
  assert.equal((await stat(options.filePath)).mtimeMs, before.mtimeMs);
});

test('failed fetch leaves the file unchanged', async (t) => {
  const options = await fixture(t);
  await assert.rejects(syncPublications({ ...options, fetchImpl: async () => new Response('failure', { status: 500 }) }), /500/);
  assert.equal(await readFile(options.filePath, 'utf8'), options.text);
});

test('sync reads the optional API key from the environment without logging it', async (t) => {
  const options = await fixture(t);
  const previous = process.env.OPENALEX_API_KEY;
  t.after(() => {
    if (previous === undefined) delete process.env.OPENALEX_API_KEY;
    else process.env.OPENALEX_API_KEY = previous;
  });
  process.env.OPENALEX_API_KEY = 'test-secret+with&characters';
  const logs = [];
  await syncPublications({ ...options, log: line => logs.push(line), fetchImpl: async url => {
    assert.equal(url.searchParams.get('api_key'), process.env.OPENALEX_API_KEY);
    return response([]);
  } });
  assert.ok(logs.every(line => !line.includes(process.env.OPENALEX_API_KEY)));
  await assert.rejects(syncPublications({ ...options, fetchImpl: async url => {
    throw new Error(`Network error for ${url}`);
  } }), error => !error.message.includes('test-secret') && /request failed/i.test(error.message));
});

test('incomplete works are reported and skipped while later valid works are appended', async (t) => {
  const options = await fixture(t);
  const logs = [];
  const result = await syncPublications({ ...options, allowWorkIds: ['W1', 'W2', 'W3', 'W4'],
    log: line => logs.push(line), fetchImpl: async () => response([
      work({ title: null }), work({ id: 'https://openalex.org/W2', publication_year: null }),
      work({ id: 'https://openalex.org/W3', is_authors_truncated: true }),
      work({ id: 'https://openalex.org/W4' }),
    ]),
  });
  assert.equal(result.additions.length, 1);
  assert.equal(result.additions[0].id, 'openalex-w4');
  assert.ok(logs.some(line => /W1.*missing title/i.test(line)));
  assert.ok(logs.some(line => /W2.*missing publication year/i.test(line)));
  assert.ok(logs.some(line => /W3.*incomplete author list/i.test(line)));
  assert.equal(parse(await readFile(options.filePath, 'utf8')).length, 2);
});

test('an explicit allow still requires authorship from the configured list', async (t) => {
  const options = await fixture(t);
  const result = await syncPublications({ ...options, allowWorkIds: ['W1'], fetchImpl: async () => response([work({ authorships: [{ author: { id: 'https://openalex.org/A99', display_name: 'Other person' } }] })]) });
  assert.equal(result.additions.length, 0);
  assert.equal(await readFile(options.filePath, 'utf8'), options.text);
});

test('a coauthor without an OpenAlex ID does not hide the configured author', async (t) => {
  const options = await fixture(t);
  const result = await syncPublications({ ...options, dryRun: true, allowWorkIds: ['W1'], fetchImpl: async () => response([work({
    authorships: [{ author: { id: null, display_name: 'Unidentified coauthor' } }, ...work().authorships],
  })]) });
  assert.equal(result.additions.length, 1);
  assert.deepEqual(result.additions[0].authors, ['Unidentified coauthor', 'Immanuel Ampomah Mensah']);
});
