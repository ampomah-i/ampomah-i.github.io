# Immanuel Ampomah Mensah's website

You can explore research, publications and teaching through a static Astro site
and its linked research graph. You can read every page without JavaScript,
including on a phone. Pages serve their fonts, images and clips from this site.

## Run locally

Use Node 24 and npm. Install the development tools and start the site:

```sh
export ASTRO_TELEMETRY_DISABLED=1
npm ci
npm run dev
```

Open the local address printed by Astro. To preview the production build:

```sh
npm run build
npm run preview -- --ignore-lock
```

## Run the checks

Install system Google Chrome before running the browser tests. Playwright uses
`channel: 'chrome'` at desktop 1440 by 900, touch tablet 1024 by 768, and phone
390 by 844. Run the same checks you use before a release:

```sh
export ASTRO_TELEMETRY_DISABLED=1
node --test src/lib/ scripts/ && npm run build && npx playwright test
```

You get browser failure traces and frame samples in `test-results/`.
See [the test fixtures](tests/fixtures/README.md) for media and performance checks.

## Add a publication

Add an entry to [publications.yaml](src/data/publications.yaml). Replace the
example text with verified publication details and use `source: manual` for
an entry you maintain:

```yaml
- id: example-paper
  title: Replace with the published title
  authors: [Author Name]
  venue: Replace with the venue
  year: 2026
  status: published
  source: manual
```

Use `status: to appear` for accepted work without a displayed publication year,
or `preprint` for a preprint. Add a bare DOI in `doi` when available. Add a graph
node with the same id to connect the paper to its project. Check optional
metadata in [the schemas](src/lib/schemas.ts), then run the checks.

## Add a project

Add an entry to [projects.yaml](src/data/projects.yaml). Use `research` for a
research thread or `other` for a class or teaching project. Research threads
appear in file order; Home shows the first four.

```yaml
- id: example-project
  title: Replace with the project title
  tier: other
  context: Class project
  year: 2026
  claim: Replace with a sourced claim.
  summary: Replace with a one-sentence description.
  body: Replace with the project description.
  links: []
```

You get `/research/example-project/`. Add `result` only for a supported result.
For a still image, put the file under `public/images/` and add
`image: { src: /images/example.jpg, alt: Replace with a description }`.
Add a graph node with the project id to connect the page to related work.

## Add a graph node

Add an entry to [graph.yaml](src/data/graph.yaml), using existing ids in `links`:

```yaml
- id: example-project
  title: Replace with a short label
  kind: project
  links: [runtime-verification]
  href: /research/example-project/
```

Choose `topic`, `project`, `paper`, `skill` or `class`. For a paper, use
`href: /publications/#example-paper`. Omit `href` for a node without a page.
Connect your node to the main graph to include it in the sphere. Run the checks
to catch unknown ids and broken destinations.

## Add a clip

Put an approved clip and its poster under `public/clips/`, then add this block
to its project entry:

```yaml
  video:
    src: /clips/example.mp4
    poster: /clips/example.jpg
    description: Describe the action visible in the recording.
    cleared: true
```

Use a poster that shows the robot and task. Use the description for the caption and
alternative text. The project summary is the fallback. Add `full` for an optional full-video link.
Keep `src` and `poster` local; use `cleared: true` only for approved media.
See [the media specification](docs/design/design-spec.md#7-media) for playback
and reduced-motion behavior.

## Keep drafts private

You can set `draft: true` on a project, publication or graph entry to exclude it
from the build. Mark its matching graph entry as a draft too. The build checks
output files for draft ids in routes, id attributes, fragments and JSON string
values. It also checks HTML-unescaped visible titles, claims and summaries,
with whitespace normalized, and fails on a leak.

This repository is public. A draft flag does not hide source files or Git
history. Keep unreleased text and media outside this repository, including
from the public CV. Use synthetic entries to test draft behavior, as in
[the draft-check tests](scripts/check-drafts.test.mjs).

## Review publication updates

Run a preview of the OpenAlex sync without changing files:

```sh
node scripts/sync-publications.mjs --dry-run
```

The workflow runs each Monday at 09:17 UTC, or when you run **Sync publications**
in GitHub Actions. When approved additions exist, you get a pull request from
`publication-sync` against `main` to review before merging. Existing entries
stay unchanged; unknown works need your authorship and release check before
you add their ids or DOIs to the
allow lists in [the sync script](scripts/sync-publications.mjs).

Each run recreates `publication-sync` from `main`. When additions exist, it
refreshes the open pull request, or opens one when none is open. If you close
a proposal without merging, works that remain allowed can appear again. The
new proposal lists them as additions against `main`.

For authenticated requests, add a repository secret named `OPENALEX_API_KEY`
under **Settings → Secrets and variables → Actions → New repository secret**.
Use your OpenAlex API key as its value. The workflow passes it to the sync
script, which sends the documented
[`api_key` query parameter](https://help.openalex.org/api/authentication/).
For local runs, set `OPENALEX_API_KEY` in your environment. Without the secret
or environment variable, the script uses anonymous access. It reports and
skips incomplete work records; a failed fetch stops the sync without writing.

## Keep the CV addresses working

Update `public/cv.pdf` with the approved public CV. Keep
`public/uploads/resume.pdf` as a relative symlink to `../cv.pdf`, so the old
`/uploads/resume.pdf` address serves the same PDF. Astro copies the target into
the build, and the browser suite checks that both output files are byte-identical.

## Deploy to GitHub Pages

Set the repository's **Settings → Pages → Build and deployment → Source** to
**GitHub Actions**. After the cutover is approved, a push to `main` runs unit
tests and the build's draft check, builds the Pages artifact with
`withastro/action`, and deploys only when both jobs pass. You can also select
`main` when running **Deploy Astro site to Pages** manually.

See [the deployment workflow](.github/workflows/deploy.yml) and the
[official Astro guide](https://docs.astro.build/en/guides/deploy/github/).
Keep the preserved old addresses in [the redirect map](src/data/redirects.json)
when you change routes. Work on `astro` stays local until the owner approves
cutover; this rebuild does not itself merge or publish anything.
