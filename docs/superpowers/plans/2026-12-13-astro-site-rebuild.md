# Astro site rebuild implementation plan

> **For agentic workers:** this plan names its own execution method (see
> "Roles and loop"). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Hugo Blox site with a hand-written Astro site whose
homepage opens with a rotating sphere of linked research nodes, with video-led
research pages and a publication list that stays current.

**Architecture:** Static Astro pages read three YAML files (graph, projects,
publications) through content collections. The sphere is one dependency-free
TypeScript module plus one component; everything else ships no client
JavaScript except a small video observer. A scheduled workflow proposes
publication updates from OpenAlex as pull requests.

**Tech stack:** Astro 7.x, TypeScript, Node 24, Playwright 1.66 for browser
tests, `node --test` for unit tests, GitHub Pages through `withastro/action`.

**Spec:** `docs/superpowers/specs/2026-12-13-site-rebuild-brief.md`

## Global constraints

- Work only on branch `astro`. Never push `main` and never merge into it
  without the owner's explicit approval: a push to `main` deploys publicly.
- Entries marked `draft: true` never reach the built site: not as pages, not
  as sphere nodes, not as text in any HTML file.
- No runtime dependencies. Client JavaScript is limited to the sphere and the
  video observer. No D3, no Three.js, no UI framework.
- Every page is readable with JavaScript off and at 390 px wide.
- Site copy follows the workspace writing rules: no em dashes, no
  intensifiers, sentence-case headings.
- Facts come from `../cv/main.tex` and the Hugo content on `main`. Do not
  invent a publication, a result number or a class.
- Old URLs (`/project/<slug>/`, `/publication/<slug>/`, `/projects/`) keep
  working through redirects.

## Roles and loop

| Role | Who | Does |
|---|---|---|
| Orchestrator | the main session | dispatches, relays owner decisions, runs gates |
| Designer | one subagent on the `fable` model, kept alive with SendMessage across the whole plan | Task 1, then the acceptance review in Task 8 |
| Implementer | Astra through Codex (`codex exec -m gpt-6-astra -s workspace-write < /dev/null`), one invocation per task; fallback is a subagent on `opus` | Tasks 2 to 7 and every fix round |
| Design second opinion | Astra through Codex with screenshots attached (`-i`) | critiques the designer's mockups in Task 1 |

The designer never edits `src/`. The implementer never edits `docs/design/`.
Each implementer task ends with its tests green and a commit; the orchestrator
checks the test output before dispatching the next task.

Astra's image generation is unverified: Codex CLI 0.163.0 shows an option to
attach images, and no option to produce them. Task 1 probes it once. If it
cannot generate images, mockups are rendered HTML, which is the default path.

## Review focus

1. A link in `graph.yaml` names a node id that does not exist: the build
   fails and prints the bad id (Task 2).
2. A draft title leaks through a neighbour list or the sphere: no built file
   contains a draft's title (Task 2, rechecked in Task 5).
3. A visitor on a touch tablet drags vertically over the sphere: the page
   scrolls; only a horizontal drag rotates (Task 5).
4. The graph grows to 80 nodes: frame times stay inside the budget and
   resting labels do not overlap (Task 7).
5. OpenAlex attaches another author's paper: nothing publishes without an
   accepted pull request, and hand-written entries win (Task 6).

---

### Task 1: Design

**Owner:** Designer. **Gate:** owner approval.

**Files:**
- Create: `docs/design/design-spec.md`
- Create: `docs/design/mockups/` (HTML files and their PNG renders)

- [ ] **Step 1: Read the brief and the six reference sites it lists.** Open
  each site in a browser at 1440 and 390 px wide and note what to borrow.
- [ ] **Step 2: Probe Astra image generation once.** Ask it for one PNG
  mockup of the homepage. Record in the design spec whether a file came back.
- [ ] **Step 3: Produce two homepage variants that differ in structure**, not
  in palette (for example: sphere beside the statement, against sphere as a
  full-bleed ground with the statement over it). Render each as static HTML
  with the real name, statement and node labels, and screenshot at 1440×900
  and 390×844.
- [ ] **Step 4: Get Astra's critique** of both variants from the screenshots.
  Record its points and which ones you accept, with reasons.
- [ ] **Step 5: Orchestrator shows both variants to the owner.** The owner
  picks one. Do not continue without that answer.
- [ ] **Step 6: Write the design spec for the chosen variant.** It must pin:
  type scale and font stack; colour tokens (hero ground, node, edge, accent,
  text, page ground); spacing scale and breakpoints (390, 768, 1024, 1440);
  layout of Home, Research index, project page, Publications, Teaching, 404;
  the video card (poster, play affordance, caption, links); and the motion
  spec: rotation speed in degrees per second, drag sensitivity, inertia or
  none, hover fade durations, which labels show at rest and the rule that
  keeps them from overlapping, behaviour under reduced motion, and the
  phone fallback.
- [ ] **Step 7: Render mockups of the project page and Publications page**
  for the chosen variant, and commit `docs/design/`.

### Task 2: Scaffold and data

**Owner:** Implementer.

**Files:**
- Create: `package.json`, `astro.config.mjs` (`site:
  'https://ampomah-i.github.io'`, no `base`), `tsconfig.json`
- Create: `src/content.config.ts`, `src/data/graph.yaml`,
  `src/data/projects.yaml`, `src/data/publications.yaml`
- Create: `src/lib/graph.ts`, `src/lib/graph.test.ts`
- Move: every Hugo file to `legacy/` (deleted in Task 9)

**Interfaces (produced):**
- `GraphNode = { id: string; kind: 'topic'|'project'|'paper'|'skill'|'class'; links: string[]; href?: string; draft?: boolean }`
- `Project = { id: string; title: string; tier: 'research'|'other'; year: number; claim: string; result?: string; body: string; video?: { src: string; poster: string; full?: string; cleared: boolean }; links: { label: string; href: string }[]; draft?: boolean }`
- `Publication = { id: string; title: string; authors: string[]; venue: string; year: number; status: 'published'|'to appear'|'preprint'; doi?: string; source: 'manual'|'openalex'; draft?: boolean }`
- `publicGraph(nodes: GraphNode[]): GraphNode[]` removes drafts and every
  link that points at one.
- `neighbours(nodes: GraphNode[], id: string): GraphNode[]`
- `validateGraph(nodes: GraphNode[]): void` throws
  `Error('graph.yaml: "<from>" links to unknown node "<to>"')`.

- [ ] **Step 1: Write the failing unit tests** in `src/lib/graph.test.ts`:
  `validateGraph` throws the message above for an unknown link;
  `publicGraph` drops a draft node and the links to it; `neighbours` is
  symmetric (if A lists B, B's neighbours include A).
- [ ] **Step 2: Run `node --test src/lib/` and confirm they fail.**
- [ ] **Step 3: Scaffold Astro and implement `src/lib/graph.ts`.** Define the
  three collections with the `file()` loader and Zod schemas matching the
  interfaces. Call `validateGraph` at build time.
- [ ] **Step 4: Migrate content.** Graph from `legacy/data/graph.yaml`, adding
  `kind`. Publications from the eight Hugo entries. Projects from the Hugo
  project pages plus Soft origami robots. Apply current release approvals;
  unreleased work stays outside the public source tree.
- [ ] **Step 5: Add a build check** `scripts/check-drafts.mjs` that fails if
  any file under `dist/` contains the title or id of a draft entry. Wire it
  into `npm run build`.
- [ ] **Step 6: Run `node --test src/lib/ && npm run build`.** Expected: tests
  pass, build succeeds, draft check passes.
- [ ] **Step 7: Commit.**

### Task 3: Layout, navigation and pages

**Owner:** Implementer.

**Files:**
- Create: `src/layouts/Base.astro`, `src/components/Nav.astro`,
  `src/styles/tokens.css` (values copied from the design spec)
- Create: `src/pages/index.astro`, `src/pages/research/index.astro`,
  `src/pages/research/[id].astro`, `src/pages/publications.astro`,
  `src/pages/teaching.astro`, `src/pages/404.astro`
- Create: `public/cv.pdf` (from the CV build), `tests/nav.spec.ts`,
  `playwright.config.ts` (projects: desktop 1440×900, tablet 1024×768 with
  touch, phone 390×844; web server `npm run preview`)

- [ ] **Step 1: Write the failing browser tests** in `tests/nav.spec.ts`:
  every nav link returns 200 and lands on a page whose `h1` matches; the
  current page is marked `aria-current="page"`; `/project/formal_methods/`,
  `/publication/npj-robotics-2026/` and `/projects/` redirect to their new
  URLs; no page logs a console error; with JavaScript disabled the homepage
  still shows the name, the statement and the research list.
- [ ] **Step 2: Run `npx playwright test tests/nav.spec.ts` and confirm
  failure.**
- [ ] **Step 3: Build the layout and pages to the design spec.** The homepage
  leaves a sized placeholder where the sphere goes. Add the old-URL map to
  `redirects` in `astro.config.mjs`. The publication list links to the
  Google Scholar profile.
- [ ] **Step 4: Run the tests on all three projects. Expected: pass.**
- [ ] **Step 5: Commit.**

### Task 4: Sphere geometry

**Owner:** Implementer.

**Files:**
- Create: `src/lib/sphere.ts`, `src/lib/sphere.test.ts`

**Interfaces (produced):**
- `Vec3 = [number, number, number]`
- `layoutOnSphere(nodes: GraphNode[], iterations = 400): Map<string, Vec3>`
  deterministic for a given input order.
- `project(p: Vec3, ry: number, rx: number, view: { cx: number; cy: number; r: number }): { x: number; y: number; z: number; k: number }`
- `restingLabels(points: { id: string; x: number; y: number; z: number; degree: number }[], minGap: number): Set<string>`
  chooses labels front-most and highest degree first, and skips any label
  closer than `minGap` px to one already chosen.

- [ ] **Step 1: Write the failing unit tests:** every laid-out point has norm
  1 within 1e-9; two runs give identical output; mean distance between linked
  pairs is smaller than between unlinked pairs on the real graph; `project`
  maps `[0,0,1]` at zero rotation to the view centre with `z = 1`;
  `restingLabels` never returns two points closer than `minGap`.
- [ ] **Step 2: Run `node --test src/lib/` and confirm failure.**
- [ ] **Step 3: Implement.** Port the layout and projection from
  `legacy/hugo-blox/blox/community/research-sphere.html`; `restingLabels` is
  new.
- [ ] **Step 4: Run the tests. Expected: pass.**
- [ ] **Step 5: Commit.**

### Task 5: Sphere and local graph components

**Owner:** Implementer.

**Files:**
- Create: `src/components/Sphere.astro`, `src/components/sphere.client.ts`,
  `src/components/LocalGraph.astro`, `tests/sphere.spec.ts`
- Modify: `src/pages/index.astro`, `src/pages/research/[id].astro`,
  `src/pages/publications.astro`

**Interfaces (consumed):** `publicGraph`, `neighbours`, `layoutOnSphere`,
`project`, `restingLabels`.

- [ ] **Step 1: Write the failing browser tests** in `tests/sphere.spec.ts`:
  the number of rendered nodes equals the number of non-draft nodes; hovering
  a node gives it and exactly its neighbours the highlighted class; selecting
  a node with `href` navigates there; nodes with `href` are links reachable
  by Tab with a visible focus ring; a horizontal drag changes node positions;
  the mouse wheel over the sphere scrolls the page and does not change node
  sizes; on the tablet project a vertical touch drag scrolls the page; under
  `prefers-reduced-motion` node positions are identical one second apart; on
  the phone project the sphere is not displayed and the research list is; no
  two resting labels' boxes intersect; a project page's local graph lists
  exactly `neighbours()` of that page.
- [ ] **Step 2: Run and confirm failure.**
- [ ] **Step 3: Implement to the motion spec.** Layout runs at build time and
  is inlined as JSON; the client script only projects, paints and handles
  pointer events. The local graph is static SVG with links, no script.
- [ ] **Step 4: Run all tests on all three projects. Expected: pass.**
- [ ] **Step 5: Run `npm run build`. Expected: the draft check still passes.**
- [ ] **Step 6: Commit.**

### Task 6: Publication sync

**Owner:** Implementer.

**Files:**
- Create: `scripts/sync-publications.mjs`, `scripts/sync-publications.test.mjs`,
  `.github/workflows/sync-publications.yml`

**Interfaces (produced):**
- `mergePublications(manual: Publication[], fetched: Publication[]): Publication[]`
  keeps every manual entry unchanged, adds a fetched entry only when no
  manual entry shares its DOI or its normalised title, and marks additions
  `source: 'openalex'`.

- [ ] **Step 1: Find the owner's OpenAlex author id** and confirm it by
  checking that its works include DOI `10.1038/s44182-026-00103-1` and
  `10.3389/frobt.2024.1396082`. If the profile is split across two author
  ids or includes works that are not the owner's, stop and report.
- [ ] **Step 2: Write the failing unit tests** for `mergePublications`: a
  fetched duplicate by DOI is dropped; a duplicate by title differing only
  in case and punctuation is dropped; a manual `to appear` entry is not
  overwritten by a fetched `published` one (it is reported instead); a new
  fetched work is appended with `source: 'openalex'`.
- [ ] **Step 3: Implement the script.** It fetches the author's works from
  the OpenAlex API, merges, and rewrites `src/data/publications.yaml` only
  when the result differs.
- [ ] **Step 4: Add the workflow:** weekly schedule and manual trigger; runs
  the script; if the file changed, opens a pull request titled "Publication
  update from OpenAlex" listing added works. It never commits to `main`.
- [ ] **Step 5: Run `node --test scripts/` and one live dry run
  (`node scripts/sync-publications.mjs --dry-run`). Expected: tests pass and
  the dry run prints zero or more additions without writing.**
- [ ] **Step 6: Commit.**

### Task 7: Video, accessibility and frame-time checks

**Owner:** Implementer.

**Files:**
- Create: `src/components/Clip.astro`, `src/components/clip.client.ts`,
  `tests/media.spec.ts`, `tests/a11y.spec.ts`, `tests/perf.spec.ts`,
  `tests/fixtures/graph-80.yaml`
- Modify: `package.json` (dev dependency `@axe-core/playwright`)

- [ ] **Step 1: Write the failing tests.**
  `media.spec.ts`: a clip below the fold requests no video bytes until it is
  scrolled into view; every clip has a poster and a text caption; a project
  whose `video.cleared` is false renders no video element.
  `a11y.spec.ts`: axe reports no serious or critical violation on Home,
  Research, one project page and Publications.
  `perf.spec.ts`: record `requestAnimationFrame` intervals for five seconds
  during automatic rotation and during a scripted drag, on the real graph and on
  the 80-node fixture, unthrottled and at 4× CPU throttle. Budgets:
  unthrottled median at most 17.5 ms, 95th percentile at most 25 ms, no
  interval above 50 ms; throttled 95th percentile at most 34 ms. Write the
  raw intervals to `test-results/frames-*.json`.
- [ ] **Step 2: Run and confirm failure.**
- [ ] **Step 3: Implement `Clip`** (muted, looping, inline, `preload="none"`,
  plays while in view, pauses when out, honours reduced motion) and fix what
  the accessibility and frame-time tests report.
- [ ] **Step 4: Run the full suite. Expected: pass.** These budgets are
  targets set in this plan, not measurements. Headless Chrome paints without
  a GPU, so its numbers guard against regressions; Task 8 judges smoothness
  on a real display.
- [ ] **Step 5: Commit.**

### Task 8: Designer acceptance

**Owner:** Designer (same agent as Task 1). **Gate:** zero blocking findings.

**Files:**
- Create: `docs/design/qa-round-<n>.md` per round

- [ ] **Step 1: Run `npm run build && npm run preview` and the full test
  suite.** Stop if anything is red.
- [ ] **Step 2: Walk the site in a headed browser** at 1440×900, 1024×768 and
  390×844: every nav item, every research card, every sphere node with a
  page, back and forward, keyboard only, and reduced motion on. Record a
  screen video of the sphere rotating and being dragged at each size.
- [ ] **Step 3: Compare each page against the design spec and mockups**,
  side by side from screenshots: spacing, type, colour, card layout, label
  behaviour, hover timing.
- [ ] **Step 4: Judge the motion from the recordings and the frame files:**
  rotation is even, drag follows the pointer without lag or jump, hover
  fades do not flicker, nothing shifts as the page loads.
- [ ] **Step 5: Write the round's findings**, each with page, viewport,
  what was expected (citing the spec section), what was seen, a screenshot
  path, and a severity: blocking, should fix, or note.
- [ ] **Step 6: Orchestrator sends blocking and should-fix findings to the
  implementer**, who fixes them with a test where one is possible and
  commits. Repeat from Step 1.
- [ ] **Step 7: Stop when a round has no blocking findings.** After three
  rounds with blocking findings remaining, stop and report to the owner.

### Task 9: Review and cutover

**Owner:** Orchestrator. **Gate:** owner approval before anything reaches
`main`.

**Files:**
- Create: `.github/workflows/deploy.yml` (the Astro GitHub Pages workflow:
  `withastro/action`, then `actions/deploy-pages`)
- Delete: `legacy/`, the three Hugo workflows, `netlify.toml`, `go.mod`,
  `go.sum`, `hugoblox.yaml`, `hugo_stats.json`
- Modify: `README.md`

- [ ] **Step 1: Run `/code-review medium` on `main...astro`** and resolve what
  it confirms.
- [ ] **Step 2: Add the deploy workflow, delete the Hugo files, rewrite the
  README** (how to add a publication, a project, a graph node; how to run
  the site and the tests).
- [ ] **Step 3: Run the full suite and `npm run build` once more.**
- [ ] **Step 4: Send the owner the final screenshots and the open content
  questions** from the brief (drafts, class list, videos).
- [ ] **Step 5: On the owner's approval, merge `astro` into `main` and
  push.** Then load the live site and run `tests/nav.spec.ts` against it.

## Ported and built

| Component | Source |
|---|---|
| Sphere layout and projection | ported from this repo's own prototype |
| Label collision rule, local graph, draft check | built: nothing off the shelf fits a 35-node SVG sphere |
| Publication fetch | OpenAlex REST API, used directly |
| Accessibility checks | `@axe-core/playwright`, used as a dev dependency |
| Deploy | `withastro/action`, used as published |

Rejected: D3 and Three.js (a 35-node sphere needs about 150 lines of trig, and
either library would be the largest thing on the page); Quartz (built for note
gardens, awkward for a designed homepage); a Google Scholar scraper (no API,
blocked, and against its terms).
