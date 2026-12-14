import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, writeFile, symlink, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { parse, stringify } from 'yaml';
import { syncPublications } from './sync-publications.mjs';

const workflow = parse(await readFile(new URL('../.github/workflows/sync-publications.yml', import.meta.url), 'utf8'));
const steps = workflow.jobs.sync.steps;

// Run the actual workflow shell against stubs. No Git branch or remote is changed.
for (const openPR of ['', '42']) test(`sync rebuilds its proposal from main with ${openPR ? 'an open' : 'a closed-unmerged'} PR`, async t => {
  const directory = await mkdtemp(join(tmpdir(), 'publication-workflow-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await mkdir(join(directory, 'bin'));
  await mkdir(join(directory, 'src/data'), { recursive: true });
  await symlink(fileURLToPath(new URL('../node_modules', import.meta.url)), join(directory, 'node_modules'));
  const base = [{ id: 'manual', title: 'Accepted paper', authors: ['Owner'], year: 2026, venue: '', status: 'published', source: 'manual' }];
  const stale = [...base, { ...base[0], id: 'openalex-w1', title: 'Previously rejected paper', source: 'openalex' }];
  await writeFile(join(directory, 'base.yaml'), stringify(base));
  await writeFile(join(directory, 'stale.yaml'), stringify(stale));
  await writeFile(join(directory, 'src/data/publications.yaml'), stringify(base));
  const stub = `#!/usr/bin/env node
import { appendFileSync, copyFileSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
const name = basename(process.argv[1]), args = process.argv.slice(2);
appendFileSync('calls.jsonl', JSON.stringify({ name, args }) + '\\n');
if (name === 'git') {
  if (args[0] === 'ls-remote') console.log('stale-sha refs/heads/publication-sync');
  if (args[0] === 'switch') copyFileSync(args.includes('-C') && args.at(-1) === 'origin/main' ? 'base.yaml' : 'stale.yaml', 'src/data/publications.yaml');
  if (args[0] === 'branch') console.log('publication-sync');
  if (args[0] === 'diff') process.exit(readFileSync('base.yaml', 'utf8') === readFileSync('src/data/publications.yaml', 'utf8') ? 0 : 1);
  if (args[0] === 'show') process.stdout.write(readFileSync('base.yaml'));
} else if (args[1] === 'list') console.log(process.env.TEST_OPEN_PR);
`;
  for (const name of ['git', 'gh']) await writeFile(join(directory, 'bin', name), stub, { mode: 0o755 });
  const env = { ...process.env, PATH: `${directory}/bin:${process.env.PATH}`, RUNNER_TEMP: directory, TEST_OPEN_PR: openPR };
  const run = name => execFileSync('bash', ['-c', steps.find(step => step.name === name).run], { cwd: directory, env, encoding: 'utf8' });
  run('Prepare the publication branch');
  const report = [];
  await syncPublications({ filePath: join(directory, 'src/data/publications.yaml'), authorIds: ['A1'], allowWorkIds: ['W1'], log: line => report.push(line),
    fetchImpl: async () => new Response(JSON.stringify({ meta: { count: 1 }, results: [{
      id: 'https://openalex.org/W1', title: 'Previously rejected paper', publication_year: 2026,
      authorships: [{ author: { id: 'https://openalex.org/A1', display_name: 'Owner' } }],
    }] })),
  });
  await writeFile(join(directory, 'publication-sync-report.txt'), report.join('\n'));
  run('Propose publication changes');
  const body = await readFile(join(directory, 'publication-sync-pr.md'), 'utf8');
  assert.match(body, /- Previously rejected paper \(2026\)/);
  assert.match(body, /Addition: Previously rejected paper/);
  const calls = (await readFile(join(directory, 'calls.jsonl'), 'utf8')).trim().split('\n').map(JSON.parse);
  assert.ok(calls.some(call => call.name === 'git' && call.args.join(' ') === 'push --force-with-lease origin HEAD:refs/heads/publication-sync'));
  const mutation = calls.filter(call => call.name === 'gh' && ['edit', 'create'].includes(call.args[1]));
  assert.equal(mutation.length, 1);
  assert.equal(mutation[0].args[1], openPR ? 'edit' : 'create');
  if (openPR) assert.equal(mutation[0].args[2], openPR);
  assert.ok(mutation[0].args.includes('--body-file'));
});
