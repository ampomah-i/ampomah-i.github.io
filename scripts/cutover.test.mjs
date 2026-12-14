import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { parse } from 'yaml';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('Pages deployment requires tests and builds with the official Astro actions', () => {
  const workflow = parse(read('.github/workflows/deploy.yml'));
  assert.deepEqual(workflow.on.push.branches, ['main']);
  assert.ok(Object.hasOwn(workflow.on, 'workflow_dispatch'));
  assert.equal(String(workflow.env.ASTRO_TELEMETRY_DISABLED), '1');
  assert.deepEqual(workflow.permissions, { contents: 'read', pages: 'write', 'id-token': 'write' });
  const { test: gate, build, deploy } = workflow.jobs;
  assert.ok(deploy.needs.includes('test'));
  assert.ok(deploy.needs.includes('build'));
  const commands = gate.steps.map(s => s.run ?? '').join('\n');
  assert.match(commands, /npm ci/);
  assert.match(commands, /node --test src\/lib\/ scripts\//);
  assert.match(commands, /npm run build/);
  assert.match(JSON.parse(read('package.json')).scripts.build, /node scripts\/check-drafts\.mjs/);
  assert.ok(gate.steps.some(s => s.uses === 'actions/setup-node@v7' && String(s.with['node-version']) === '24'));
  assert.ok(build.steps.some(s => s.uses === 'actions/checkout@v7'));
  assert.ok(build.steps.some(s => s.uses === 'withastro/action@v6' && String(s.with['node-version']) === '24'));
  assert.equal(deploy.environment.name, 'github-pages');
  assert.equal(deploy.environment.url, '${{ steps.deployment.outputs.page_url }}');
  assert.ok(deploy.steps.some(s => s.id === 'deployment' && s.uses === 'actions/deploy-pages@v5'));
});

test('publication sync checks out, compares and proposes against main', () => {
  const source = read('.github/workflows/sync-publications.yml');
  const workflow = parse(source);
  assert.equal(workflow.jobs.sync.steps.find(s => s.uses?.startsWith('actions/checkout@')).with.ref, 'main');
  assert.doesNotMatch(source, /origin\/astro|--base astro|ref: astro/);
  for (const operation of ['git switch -C publication-sync origin/main', 'git diff --quiet origin/main HEAD', 'git show origin/main:src/data/publications.yaml', 'gh pr list --state open --base main', 'gh pr create --base main', 'git push --force-with-lease origin HEAD:refs/heads/publication-sync', 'gh pr edit "$pr" --body-file']) assert.ok(source.includes(operation), operation);
  assert.doesNotMatch(source, /git merge|git switch --create/);
  assert.equal(workflow.jobs.sync.steps.find(s => s.name === 'Test and sync').env.OPENALEX_API_KEY, '${{ secrets.OPENALEX_API_KEY }}');
});

test('the public source contains no draft content entries', () => {
  for (const name of ['projects', 'graph', 'publications']) {
    assert.deepEqual(parse(read(`src/data/${name}.yaml`)).filter(entry => entry.draft), [], name);
  }
});

test('the cutover retains 27 redirects without Hugo sources', () => {
  const redirects = JSON.parse(read('src/data/redirects.json'));
  assert.equal(Object.keys(redirects).length, 27);
  assert.equal(redirects['/project/formal_methods/'], '/research/formal-methods/');
  assert.equal(redirects['/publication/npj-robotics-2026/'], '/publications/#npj-robotics-2026');
  assert.equal(redirects['/projects/'], '/research/');
  for (const path of ['legacy', 'netlify.toml', 'go.mod', 'go.sum', 'hugoblox.yaml', 'hugo_stats.json', '.github/FUNDING.yml', '.github/preview.webp']) assert.equal(existsSync(new URL(`../${path}`, import.meta.url)), false, path);
  for (const name of readdirSync(new URL('../.github/workflows/', import.meta.url))) assert.doesNotMatch(read(`.github/workflows/${name}`), /hugoblox|actions-hugo|hugo --/i);
});

test('generated files stay ignored', () => {
  const paths = ['node_modules/example', 'dist/index.html', '.astro/example', 'test-results/example', 'playwright-report/index.html'];
  const ignored = execFileSync('git', ['check-ignore', '--no-index', ...paths], { encoding: 'utf8' }).trim().split('\n');
  assert.deepEqual(ignored, paths);
});
