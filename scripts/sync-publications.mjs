/**
 * OpenAlex audit, 2026-12-13 (public API, no key or email): A5093679039 has
 * seven works. Both 10.1038/s44182-026-00103-1 and 10.3389/frobt.2024.1396082
 * name this author. Searches for Immanuel Ampomah Mensah / Immanuel Mensah
 * find this ID; I. Ampomah Mensah returns no result. No split was found.
 * Six works match publications.yaml and ../cv/main.tex. W7224018422,
 * "SPECOLA: A Tool for Specification Driven Robot Evaluation", matches neither
 * publication list and remains uncleared in the brief. Do not infer approval.
 * Allow rule: a configured author AND an existing publication DOI/title match,
 * or that author AND an explicitly approved work ID/DOI below or on the CLI.
 * Unknown works are reported and excluded. Review new approvals before adding
 * --allow-work W... or --allow-doi 10...; --author-ids A...,A... supports splits.
 * Existing entries, including drafts, are never edited or reordered.
 * API: https://help.openalex.org/api/filtering/ and /api/paging/ (page-based
 * pagination permits anonymous requests; cursor continuation requires a key).
 */
import { readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { parse, stringify } from 'yaml';

/** @typedef {import('../src/content.config.ts').Publication} Publication */
export const AUTHOR_IDS = ['A5093679039'];
// Add new works here only after checking authorship and clearance to publish.
export const ALLOW_WORK_IDS = [];
export const ALLOW_DOIS = [];
const publicationsPath = new URL('../src/data/publications.yaml', import.meta.url);

const doiKey = (value = '') => value.trim().toLowerCase().replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/, '');
const titleKey = (value = '') => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const openAlexId = (value) => typeof value === 'string' ? value.replace(/^https:\/\/openalex\.org\//, '') : '';
const matches = (a, b) => Boolean(
  (doiKey(a.doi) && doiKey(a.doi) === doiKey(b.doi)) ||
  (titleKey(a.title) && titleKey(a.title) === titleKey(b.title)),
);

/**
 * @param {Publication[]} manual Existing entries, including prior fetched entries.
 * @param {Publication[]} fetched
 * @param {(event: object) => void} report
 * @returns {Publication[]}
 */
export function mergePublications(manual, fetched, report = () => {}) {
  const merged = [...manual];
  for (const candidate of fetched) {
    const existing = merged.find((entry) => matches(entry, candidate) || entry.id === candidate.id);
    if (!existing) {
      const addition = { ...candidate, source: 'openalex' };
      merged.push(addition);
      report({ kind: 'addition', entry: addition });
      continue;
    }
    if (existing.source === 'manual' && existing.status === 'to appear' && candidate.status === 'published') {
      report({ kind: 'now indexed', entry: existing, fetched: candidate });
    }
    const fields = ['title', 'doi', 'year', 'status', 'venue', 'authors'].filter((field) => {
      if (field === 'title') return titleKey(existing.title) !== titleKey(candidate.title);
      if (field === 'doi') return doiKey(existing.doi) !== doiKey(candidate.doi);
      return JSON.stringify(existing[field]) !== JSON.stringify(candidate[field]);
    });
    if (fields.length) report({ kind: 'conflict', entry: existing, fetched: candidate, fields });
  }
  return merged;
}

export async function fetchWorks(authorIds, fetchImpl = fetch, apiKey = process.env.OPENALEX_API_KEY) {
  if (!authorIds.length || authorIds.length > 100 || authorIds.some((id) => !/^A\d+$/.test(id))) {
    throw new Error('Provide 1 to 100 OpenAlex author IDs (A followed by digits).');
  }
  const works = [];
  for (let page = 1; page <= 100; page += 1) {
    const url = new URL('https://api.openalex.org/works');
    url.searchParams.set('filter', `authorships.author.id:${authorIds.join('|')}`);
    url.searchParams.set('per_page', '100');
    url.searchParams.set('page', String(page));
    if (apiKey) url.searchParams.set('api_key', apiKey);
    // Transport errors may include the request URL, which contains the key.
    let response;
    try {
      response = await fetchImpl(url, { signal: AbortSignal.timeout(30_000) });
    } catch {
      throw new Error('OpenAlex request failed: network error or timeout.');
    }
    if (!response.ok) throw new Error(`OpenAlex request failed: HTTP ${response.status}`);
    let data;
    try { data = await response.json(); }
    catch { throw new Error('OpenAlex returned an invalid JSON response.'); }
    if (!Array.isArray(data.results) || !Number.isInteger(data.meta?.count) || data.meta.count < 0) {
      throw new Error('OpenAlex returned an invalid works response.');
    }
    if (data.meta.count > 10_000) throw new Error('OpenAlex exceeds the 10,000-work anonymous paging limit.');
    works.push(...data.results);
    if (works.length >= data.meta.count) return works;
    if (data.results.length < 100) throw new Error('OpenAlex returned incomplete results.');
  }
  throw new Error('OpenAlex returned incomplete results at the paging limit.');
}

function toPublication(work) {
  const workId = openAlexId(work?.id);
  if (!/^W\d+$/.test(workId)) throw new Error('OpenAlex work has an invalid ID.');
  if (typeof work.title !== 'string' || !work.title.trim()) throw new Error(`${workId}: missing title.`);
  if (!Number.isInteger(work.publication_year)) throw new Error(`${workId}: missing publication year.`);
  const authors = work.authorships?.map((authorship) => authorship.author?.display_name);
  if (!authors?.length || authors.some((name) => typeof name !== 'string' || !name.trim()) || work.is_authors_truncated) {
    throw new Error(`${workId}: incomplete author list.`);
  }
  const doi = doiKey(work.doi ?? '');
  return {
    id: `openalex-${workId.toLowerCase()}`, title: work.title, authors,
    venue: work.primary_location?.source?.display_name ?? '',
    year: work.publication_year, status: work.type === 'preprint' ? 'preprint' : 'published',
    source: 'openalex', ...(doi ? { doi } : {}),
  };
}

export async function syncPublications({
  filePath = publicationsPath, dryRun = false, authorIds = AUTHOR_IDS,
  allowWorkIds = ALLOW_WORK_IDS, allowDois = ALLOW_DOIS, fetchImpl = fetch, log = console.log,
} = {}) {
  if (allowWorkIds.some((id) => !/^W\d+$/.test(id)) || allowDois.some((doi) => !/^10\.\d{4,9}\/\S+$/i.test(doiKey(doi)))) {
    throw new Error('Allow rules require OpenAlex work IDs (W followed by digits) or DOIs.');
  }
  const original = await readFile(filePath, 'utf8');
  const existing = parse(original);
  if (!Array.isArray(existing)) throw new Error('publications.yaml must contain a publication list.');
  const works = await fetchWorks(authorIds, fetchImpl);
  const allowed = [];
  let excluded = 0;
  let skipped = 0;
  for (const work of works) {
    let candidate;
    try { candidate = toPublication(work); }
    catch (error) {
      skipped += 1;
      log(`Skipped ${work?.id ?? '(missing work ID)'}: ${error.message}`);
      continue;
    }
    const hasAuthor = work.authorships?.some(({ author }) => authorIds.includes(openAlexId(author?.id)));
    const approved = allowWorkIds.includes(openAlexId(work.id)) ||
      allowDois.some((doi) => doiKey(doi) === doiKey(work.doi ?? '')) ||
      existing.some((entry) => matches(entry, { title: work.title ?? '', doi: work.doi ?? '' }));
    if (!hasAuthor || !approved) {
      excluded += 1;
      log(`Not allowed: ${work.title ?? '(untitled)'} (${openAlexId(work.id)})`);
      continue;
    }
    allowed.push(candidate);
  }
  const reports = [];
  const merged = mergePublications(existing, allowed, (event) => reports.push(event));
  const additions = merged.slice(existing.length);
  for (const event of reports) {
    if (event.kind === 'addition') log(`Addition: ${event.entry.title} (${event.entry.id})`);
    if (event.kind === 'now indexed') log(`Now indexed: ${event.entry.title}; manual to appear entry unchanged.`);
    if (event.kind === 'conflict') log(`Conflict: ${event.entry.title} [${event.fields.join(', ')}]; existing entry unchanged.`);
  }
  log(`Authors: ${authorIds.join(', ')}; fetched ${works.length} works; ${additions.length} additions; ${reports.filter((event) => event.kind === 'conflict').length} conflicts; ${excluded} not allowed; ${skipped} incomplete.`);
  if (additions.length && !dryRun) {
    // Preserve the entire original document, including comments and manual order.
    await writeFile(filePath, original + (original.endsWith('\n') ? '' : '\n') + stringify(additions, { indentSeq: false, lineWidth: 0 }));
    log(`Appended ${additions.length} publications.`);
  } else {
    log(dryRun ? 'Dry run: no files written.' : 'No changes; no files written.');
  }
  return { additions, reports, excluded, skipped };
}

if (import.meta.main) {
  try {
    const { values } = parseArgs({ options: {
      'dry-run': { type: 'boolean', default: false },
      'author-ids': { type: 'string' },
      'allow-work': { type: 'string', multiple: true },
      'allow-doi': { type: 'string', multiple: true },
    } });
    await syncPublications({
      dryRun: values['dry-run'],
      authorIds: values['author-ids']?.split(',').map((id) => id.trim()) ?? AUTHOR_IDS,
      allowWorkIds: [...ALLOW_WORK_IDS, ...(values['allow-work'] ?? [])],
      allowDois: [...ALLOW_DOIS, ...(values['allow-doi'] ?? [])],
    });
  } catch (error) {
    console.error(`Publication sync failed: ${error.message}`);
    process.exitCode = 1;
  }
}
