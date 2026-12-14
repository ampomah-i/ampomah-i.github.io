# Design spec

Date: 2026-12-13. Implements the brief in
`../superpowers/specs/2026-12-13-site-rebuild-brief.md` for Task 1 of
`../superpowers/plans/2026-12-13-astro-site-rebuild.md`.

This document is what you build from. The mockups in `mockups/` show the
result; where a mockup and this document disagree, this document wins. Every
value below is pinned. Where a value is a judgment that has not been tested on
real content or a real display, the text says so.

## 1. Decisions and their record

### 1.1 Chosen direction

The homepage is a split. A dark pane on the left holds the name, the
one-sentence statement and the sphere, and stays pinned while the page
scrolls. The work scrolls in a light column on the right. Pointing at a row
lights its node in the sphere, and pointing at a node tints its rows.

The rejected variant (a full-width dark hero above an editorial page) is kept
as `mockups/round-1/home-a-desktop-1440x900.png`, next to the first render of
the chosen one. The pinned map was chosen by the orchestrator because it is
the only variant that shows the statement and evidence of the work in one
1440 by 900 screen, which is the brief's test.

### 1.2 Astra image probe (plan step 2)

One attempt, `codex exec -m gpt-6-astra -s workspace-write`, with a generic
prompt that named nobody. A PNG came back (native 1586 by 992, resized to 1440
by 900). It is a mood image with a placeholder name and invented labels, so it
cannot carry real content. Mockups are rendered HTML.

### 1.3 Astra critique (plan step 4) and what was accepted

Astra judged the pinned map stronger for a ten-second skim. Its points and
their handling:

| Point | Handling |
|---|---|
| Replace placeholders with posters that show robot, task and outcome | Accepted as a content requirement (section 7.1). No real clip exists yet. |
| Give every thread a proof line; a status is not a result | Accepted. A row shows a `Result` line only when the project has a measured result. "Open source" and "in preparation" lines are gone. |
| Shrink the left pane | Accepted. 43% became `clamp(400px, 37vw, 540px)`. |
| Simplify the sphere, enlarge labels, make the featured threads obvious | Accepted. Labels are 13 px, featured nodes carry a ring and a bold label, and a legend sentence explains dot size. |
| Raise small-text contrast, shorten headlines, one primary link per row | Accepted. The whole row is one link to the project page; secondary links are grey. |
| The sphere reads as a generic network | Partly accepted. It now has a limb, shading and surface dust so it reads as a sphere, and it is tied to the page by the row highlighting. It is still an abstract graph by the owner's choice. |

### 1.4 Content decisions that bind the build

- One in-progress project is not cleared for disclosure and has no entry in the site data.
  It must not appear as a thread, a card, a claim, a node or a phrase. In
  `graph.yaml` it needs `draft: true` (it has none today; see section 10).
- The availability line is not approved copy. The slot exists and is off:

  ```html
  <!-- Availability slot: off until the owner approves the copy.
  <p class="avail">Open to ...</p>
  Place after .actions inside .intro. Style: var(--t-meta), no uppercase,
  color var(--hero-ink-2), preceded by a 7px round dot in var(--accent). -->
  ```

- The portrait is the existing illustrated avatar.
- A publication with status `to appear` shows the words "To appear" where a
  year would go, and no year.
- The homepage has two research threads today. Section 5.1 says how the list
  behaves with two, three and four.

## 2. Tokens

Copy this block into `src/styles/tokens.css` unchanged.

```css
:root {
  /* colour: dark surfaces */
  --ground: #1e1e1e;          /* pane, hero, local graph, 404 */
  --ground-raised: #262626;
  --node: #b3b3b3;
  --node-featured: #ededed;
  --edge: #6a6a6a;
  --limb: #4a4a4a;
  --dust: #9a9a9a;
  --accent: #a88bfa;          /* highlight on dark */
  --accent-edge: #8b6cef;     /* highlighted edge */
  --hero-ink: #f2f2f2;
  --hero-ink-2: #c2c2c2;
  --hero-ink-3: #a0a0a0;
  /* colour: light surfaces */
  --page: #f7f6f2;
  --card: #ffffff;
  --ink: #1b1a19;
  --ink-2: #45423d;
  --ink-3: #635f58;
  --rule: #dedbd3;
  --rule-strong: #1b1a19;
  --accent-ink: #5f43c9;      /* accent on light: result bar, hover, focus ring */
  --accent-wash: #ece8fb;     /* lit row, :target row */
  /* type families */
  --sans: Inter, system-ui, -apple-system, "Segoe UI", sans-serif;
  --serif: Newsreader, "Iowan Old Style", Georgia, serif;
  --mono: "IBM Plex Mono", ui-monospace, "SF Mono", Menlo, monospace;
  /* type scale (font shorthand: weight size/line-height family) */
  --t-display: 500 clamp(38px, 3.4vw, 50px)/1.02 var(--serif);
  --t-h1: 500 clamp(34px, 3.6vw, 52px)/1.05 var(--serif);
  --t-claim-lead: 400 clamp(22px, 1.8vw, 26px)/1.16 var(--serif);
  --t-claim: 400 21px/1.18 var(--serif);
  --t-lede: 400 clamp(17px, 1.25vw, 18px)/1.45 var(--sans);
  --t-body: 400 16px/1.55 var(--sans);
  --t-small: 400 14px/1.5 var(--sans);
  --t-title: 600 15px/1.35 var(--sans);
  --t-meta: 400 11.5px/1.45 var(--mono);
  /* spacing scale */
  --s1: 4px; --s2: 8px; --s3: 12px; --s4: 16px; --s5: 24px;
  --s6: 32px; --s7: 40px; --s8: 56px; --s9: 72px; --s10: 96px;
  /* layout */
  --gutter: 56px;             /* 40px below 1280, 32px below 1100, 20px below 768 */
  --radius: 8px;
  --pane: clamp(400px, 37vw, 540px);
  --ease: cubic-bezier(.2, .7, .2, 1);
}
```

Contrast ratios, computed with the WCAG formula from the hex values:
`--ink-3` on `--page` 5.87, `--ink-2` on `--page` 9.25, `--accent-ink` on
`--page` 6.20, `--ink-3` on `--accent-wash` 5.29, `--hero-ink-3` on `--ground`
6.38, `--hero-ink-2` on `--ground` 9.36. These are calculated from the tokens
(script: `mockups/src/tools/measure.mjs`), not measured with axe
on the built pages; Task 7 measures.

### 2.1 Fonts

Three self-hosted files in `public/fonts/`, Latin subset, served from the
site's own origin. No third-party font or script request anywhere.

| Family | File to take | Weights used |
|---|---|---|
| Inter | `@fontsource-variable/inter`, `inter-latin-wght-normal.woff2` | 400, 500, 600 |
| Newsreader | `@fontsource-variable/newsreader`, `newsreader-latin-opsz-normal.woff2` | 400, 500, italic is synthesised only in venue names |
| IBM Plex Mono | `@fontsource/ibm-plex-mono`, `ibm-plex-mono-latin-400-normal.woff2` | 400 |

Copy the files into the repo; do not import the packages at runtime. All
three are under the SIL Open Font License; keep the licence text beside them.
Declare each with `font-display: swap`. Preload Inter and Newsreader on the
homepage only. The same three files are in `mockups/src/assets/`.

Venue names use `font: italic 400 15px var(--serif)`. The italic is
synthesised from the upright file. If that looks wrong on a real display, add
`newsreader-latin-opsz-italic.woff2`; this was not judged on a real display.

### 2.2 Text styles

| Role | Style | Colour |
|---|---|---|
| Name (home `h1`) | `--t-display`, letter-spacing -0.015em | `--hero-ink` |
| Page title (inner `h1`) | `--t-h1`, letter-spacing -0.015em | `--ink` |
| Statement | `--t-lede`; the bold phrase is weight 500 | `--hero-ink-2`, bold phrase `--hero-ink` |
| Claim, lead row | `--t-claim-lead`, letter-spacing -0.005em | `--ink` |
| Claim, compact row | `--t-claim` | `--ink` |
| Project page lede | `400 clamp(20px, 1.7vw, 24px)/1.3 var(--serif)` | `--ink-2` |
| Section heading (`h2`) | `500 13px/1.4 var(--sans)`, uppercase, letter-spacing 0.08em | `--ink` |
| Card and publication title | `--t-title` (publication titles 15.5 px) | `--ink` |
| Body | `--t-body` | `--ink` or `--ink-2` |
| Small | `--t-small` | `--ink-2` |
| Meta (kickers, years, `Result`, captions) | `--t-meta`, uppercase, letter-spacing 0.05em | `--ink-3` on light, `--hero-ink-3` on dark |
| Figure caption | `--t-meta`, not uppercase; the "Fig. n." lead is `--hero-ink` | `--hero-ink-3` |
| Sphere label | `400 13px var(--sans)`; featured `600` | `#e2e2e2`; featured and lit `#ffffff` |

Headings are sentence case in the source. The uppercase of `h2` and meta text
is a CSS transform.

## 3. Breakpoints

Design widths are 390, 768, 1024 and 1440. The media queries:

| Range | Name | Home layout | Sphere |
|---|---|---|---|
| under 768 | phone | one column; dark intro block, then the content | not rendered visibly (`display: none` on the stage and the caption) |
| 768 to 1023 | tablet | one column; dark intro block with the sphere in its right 48% | shown, own box |
| 1024 and up | desktop | split: pinned pane and content column | shown, pinned |

Further steps inside desktop: under 1280 the gutter is 40 px; under 1100 the
gutter is 32 px, the pane padding is 28 px, the name is 38 px, and "Other
projects" is one column.

Height steps, desktop only:

- Viewport height 800 px or less: intro gap 12 px, intro top padding 24 px,
  name 40 px, statement 16 px, and the caption drops its second sentence.
- Viewport height under 700 px: the pane stops being sticky and becomes a
  700 px tall block that scrolls with the page.

## 4. Shared components

### 4.1 Navigation

Items in order: About (`/#about`), Research (`/research/`), Publications
(`/publications/`), Teaching (`/teaching/`), CV (`/cv.pdf`). 14 px, gap
28 px, colour `--ink-2`, hover `--ink`. CV is a pill: 1 px border in the
current colour, radius 999 px, padding 4 px 14 px. The current page has
`aria-current="page"`, colour `--ink` and a 1.5 px underline drawn with
`box-shadow: 0 1.5px 0 var(--ink)`.

- Home, desktop: the bar is the first row of the content column, 72 px tall,
  links right-aligned, no name (the name is the `h1` beside it).
- Home, tablet and phone: the bar is the first thing on the page, 56 px tall,
  on `--ground`, links left-aligned in `--hero-ink-2`. On phone the gap is
  18 px and the size 13.5 px, which fits five items in 350 px without a menu
  button.
- Inner pages: the bar is 72 px tall with a 1 px `--rule` bottom border, the
  name on the left (`600 15px`, links to `/`) and the links on the right. On
  phone it wraps to two lines: name, then links.

There is no menu button and no script in the navigation.

### 4.2 Section head

A flex row, baseline-aligned, gap 14 px: 1 px `--rule-strong` top border,
12 px top padding, 24 px bottom margin. Contains the `h2`, an optional
13 px `--ink-3` sub-label, and an optional link pushed right (13 px,
`--ink-2`, underlined).

### 4.3 Links

Links inside prose are underlined in the text colour (1 px, offset 3 px).
Hover colour is `--accent-ink`. Purple is never the resting colour of a link.
Focus ring everywhere: `outline: 2px solid var(--accent-ink)`, offset 3 px, on
dark surfaces `var(--accent)`.

### 4.4 Footer

One row, space-between, 1 px `--rule` top border, padding 16 px top and 40 px
bottom, 13 px, `--ink-3`: "© 2026 Immanuel Ampomah Mensah" and "Ithaca, New
York". On phone the two stack.

## 5. Pages

### 5.1 Home

Mockups: `mockups/home.html`, `home-1440x900.png`, `home-1280x720.png`,
`home-1024x768.png`, `home-768x1024.png`, `home-390x844.png`,
`home-1440-full.png`, `home-390-full.png`, and the interaction state
`home-1440x900-row-hover.png`.

**Grid, desktop.** `grid-template-columns: var(--pane) minmax(0, 1fr)`,
`grid-template-rows: 72px auto`. DOM order is bar, pane, main, so the bar
comes first on small screens; on desktop the bar is placed at column 2 row 1,
the pane at column 1 rows 1 to 2, main at column 2 row 2. Bar and main have
`padding: 0 var(--gutter)` and `max-width: 972px`.

**Pane.** `position: sticky; top: 0; height: 100vh; overflow: hidden`,
background `--ground`. It holds three layers:

1. The stage: `position: absolute; inset: 0`, containing the sphere SVG at
   100% by 100%.
2. The intro: padding `28px 40px 0`, a grid with 16 px gap. In order: kicker
   ("Ph.D. student in Robotics · Cornell University", meta style), `h1` name
   on two lines broken after "Immanuel", statement, actions. The intro has
   `pointer-events: none` and its children `auto`, so a drag that starts
   beside the text still reaches the sphere.
3. The caption: `position: absolute; left: 40px; right: 40px; bottom: 22px`.
   Text: "**Fig. 0.** How the work links together. Dot size is the number of
   links. Drag to rotate, select a dot to open it, or point at a row to find
   it here." The part from "Drag" on is wrapped in a span that the short
   viewport rule hides.

Statement copy: "I work on **runtime verification for learned robot
policies**: writing what a robot should do as temporal-logic specifications,
and monitoring them while it runs."

Actions: a flex row, gap `10px 22px`, 14 px. "CV (PDF)" is a button
(background `--hero-ink`, text `--ground`, weight 600, padding 9 px 16 px,
radius 6 px). Then text links "Google Scholar", "GitHub", "Email", underlined
with underline colour `#777`.

**Content column sections**, each with 56 px bottom padding, in order:

1. Research (`id="research"`). Head link: "All research" to `/research/`.
2. Other projects (`id="other"`). Sub-label: "Class and side projects".
3. Selected publications (`id="publications"`). Head link: "Google Scholar ↗".
   Four rows (section 6.3), then a link "All eight publications" (the count
   comes from the data) to `/publications/`.
4. About (`id="about"`). Grid `96px minmax(0, 1fr)`, gap 24 px: the portrait
   (96 px square, radius 8 px), then the bio paragraph in `--ink-2` with the
   contact links under it. Below, spanning both columns, a facts list: rows of
   `96px 1fr`, gap 12 px, 8 px vertical padding, 1 px `--rule` top border, the
   label in meta style. Rows: Now, Before, Industry, Teaching.
5. Footer.

**Research threads: two, three and four.** A thread is a public project with
`tier: research`, in `projects.yaml` file order. Rows sit in a grid with
12 px gap.

| Public threads | Rows | Approximate Research height at 1440 wide |
|---|---|---|
| 1 | one lead row | 246 px (measured) |
| 2 | two lead rows | 504 px (measured) |
| 3 | one lead row, then two compact rows | about 588 px (computed) |
| 4 | one lead row, then three compact rows | about 759 px (computed) |
| 5 or more | the first four as above; the rest are reached through "All research" | about 759 px (computed) |

With two threads both rows are lead rows, so the section fills the first
screen and "Other projects" starts at y = 704 of 900 (measured). With four, the
last compact row ends at about y = 910, so it is cut by a 900 px fold and
whole at 920 px and taller. The heights for three and four are computed from
the row sizes below; only the two-thread case is rendered.

Row sizes:

- **Lead row.** `grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr)`,
  gap 24 px, items centred vertically. Under 1100 px wide:
  `minmax(0, .8fr) minmax(0, 1fr)`, gap 16 px. Body shows kicker, claim
  (`--t-claim-lead`), description (`--t-small`, `--ink-2`), result if any,
  secondary links.
- **Compact row.** `grid-template-columns: 240px minmax(0, 1fr)`, gap 24 px.
  Body shows kicker, claim (`--t-claim`), result if any, secondary links. No
  description.
- Both: padding 12 px, horizontal margin -12 px, radius 12 px, background
  transition 180 ms `--ease`. Body is a grid with 10 px gap.
- Phone: one column, clip above body, gap 14 px, no padding, 24 px bottom
  margin.

Row content:

- Media: the clip card (section 7.1).
- Kicker: the title of the project's first `topic` neighbour in the graph.
- Claim: the project's `claim`, wrapped in a link to the project page. The
  link has no underline at rest. Its `::after` covers the whole row
  (`position: absolute; inset: 0` against the row's `position: relative`), so
  the row is one target. On row hover the claim is underlined in
  `--accent-ink`.
- Result: only when `result` exists. `--t-small`, `--ink`, a 2 px
  `--accent-ink` left border, 12 px left padding, with the meta label
  "Result" on its own line above.
- Secondary links: 13 px, `--ink-3`, underlined, gap `4px 16px`,
  `position: relative; z-index: 1` so they sit above the row link.

Copy for the two public threads (the data files need these; see section 10):

| | rtamt4ros2 | Soft origami robots |
|---|---|---|
| Kicker | Runtime verification | Soft robotics |
| Claim | Temporal-logic specifications, checked online against live ROS 2 topics. | A soft origami robot that senses its own folds and holds position without a camera. |
| Description | rtamt4ros2 is an open-source ROS 2 package for online Signal Temporal Logic monitoring over scalar topics, built on RTAMT. | Origami-inspired actuators and arms with capacitive sensors patterned onto their folds. |
| Result | none | Position error under 3 mm up to 10 mm contraction on one unit; 1.7 mm and 6.1° on the two-unit robot. |
| Secondary links | Code ↗ | npj Robotics 2026, Frontiers in Robotics and AI 2024 |

The result numbers are from the abstract of the Frontiers in Robotics and AI
article (doi:10.3389/frobt.2024.1396082), which is on `main`. The current
`projects.yaml` carries a different, also sourced, line from the CV ("sub-4 mm
control accuracy"). The owner has not chosen between them.

**Other projects.** Grid `1fr 1fr`, gap `6px 28px`; one column under 1100.
Each card: `grid-template-columns: 104px minmax(0, 1fr)`, gap 14 px, padding
10 px, horizontal margin -10 px, radius 10 px. Thumbnail 104 px wide, aspect
8:5, `object-fit: cover`, radius 6 px, 1 px `--rule` border. Text: meta line
(context and year, for example "Class project · 2024"), title (`--t-title`,
the link, covering the card the same way as a thread row), one sentence
(`--t-small`, `--ink-2`).

**Tablet.** The pane becomes a block, `min-height: 400px`, 36 px bottom
padding. The stage occupies the right 48% (`left: 52%`). The intro has
`max-width: 52%` and padding `20px 0 0 32px`. The caption is static, under the
intro, `margin: 20px 0 0 32px`. The content column has 32 px top padding and
no max-width.

**Phone.** The stage and caption are not displayed. Intro padding
`12px 20px 0`, pane bottom padding 32 px. The dark block (bar and intro) is
380 px tall at 390 wide (measured), so the Research head and the top of the
first clip are on the first screen.

### 5.2 Research index (`/research/`)

No mockup; built from the home and project patterns.

Inner-page frame: `.page` is `max-width: 1232px; margin: 0 auto;
padding: 0 var(--gutter)`. Bar, then the page head: padding `56px 0 40px`, a
grid with 16 px gap, `max-width: 820px`, holding the `h1` "Research" and a
lede (project lede style) that repeats the homepage statement.

Then a section "Research" (section head) listing every public thread as a
lead row, 40 px apart, with the lead-row grid at full container width (the
clip is about 560 px wide at 1440). Then a section "Other projects" with a
three-column grid, gap 32 px: each card is the thumbnail on top (aspect 8:5,
full card width), then meta line, title, sentence, 12 px apart. Two columns
under 1024, and the homepage card (thumbnail beside text) under 768.

### 5.3 Project page (`/research/<id>/`)

Mockups: `mockups/project.html`, `project-1440x900.png`,
`project-1440-full.png`, `project-390-full.png`.

- Page head: a meta breadcrumb ("Research / Soft robotics · 2026", where
  "Research" links to `/research/`, the second part is the kicker and the
  third is `year`), the `h1` title, and the claim as the lede.
- Two columns: `grid-template-columns: minmax(0, 1fr) 340px`, gap 56 px,
  aligned to the top, 72 px bottom padding. One column under 1024, with the
  aside after the main column.
- Main column: the clip card at full column width with its caption; the body
  as prose (`max-width: 680px`, 17 px, line-height 1.6, `--ink-2`, 32 px top
  margin, 16 px between paragraphs); then, when the project has paper
  neighbours, a section "Publications from this work" with those rows
  (section 6.3), 56 px above it.
- Aside: `position: sticky; top: 24px` on desktop, a grid with 24 px gap. In
  order: the result block (same style as in a row), a "Links" block (meta
  label, then links stacked, 14 px, `--ink-2`), and the local graph
  (section 6.4).
- Footer: copyright on the left, "All research" on the right.

A project in the `other` tier uses the same page. Without a video it shows
its image in the media slot (section 7.1).

### 5.4 Publications (`/publications/`)

Mockups: `mockups/publications.html`, `publications-1440x900.png`,
`publications-1440-full.png`, `publications-390-full.png`.

- Page head: `h1` "Publications" and the lede "Eight publications, newest
  first." with the count from the data, spelled out up to ten.
- Two columns on desktop: `minmax(0, 820px) 280px`, `justify-content:
  space-between`. One column under 1024, aside after the list.
- Main: one ordered list of every public publication. Sort: `to appear`
  first, then by year descending, then file order.
- Aside: two note blocks, each with a 1 px `--rule-strong` top border, 12 px
  top padding, a meta label and 14 px text in `--ink-2`. "Elsewhere": a link
  "Google Scholar profile ↗". "How this list stays current": "New entries are
  proposed from OpenAlex each week and reviewed before they appear here."
- Each row has `id` equal to the publication id and `scroll-margin-top:
  24px`. A row that is the URL target gets the `--accent-wash` background, so
  a sphere node that opens `/publications/#<id>` lands on a marked row.

### 5.5 Teaching (`/teaching/`)

No mockup. Inner-page frame. Page head: `h1` "Teaching" and a one-sentence
lede. Then a section "Teaching" and a section "Mentoring", each a list that
reuses the publication row grid with a wider first column
(`grid-template-columns: 132px minmax(0, 1fr)`): the dates in meta style on
the left; on the right the role and organisation as the title, then one to
three sentences in the small style. Content comes from the CV's Teaching
Experience and Mentoring sections. A third section, "Courses", is built but
not rendered until the owner supplies the class list. Single column,
`max-width: 820px`.

### 5.6 Not found (404)

One screen on `--ground`, `min-height: 100vh`, no sphere and no script. The
standard inner bar in dark colours (name `--hero-ink`, links `--hero-ink-2`,
no border). Content block: left-aligned in the `.page` frame, 96 px from the
bar, `max-width: 560px`, a grid with 16 px gap: the meta line "404"; an `h1`
in the display style reading "This page is not in the graph."; one line in
the lede style, `--hero-ink-2`: "It may have moved when the site was
rebuilt."; then the homepage action row with "Home" as the button and
"Research" and "Publications" as text links.

## 6. Graph-derived components

### 6.1 The public graph rule

`publicGraph(nodes)` must return the graph a visitor may see:

1. Remove every node with `draft: true` and every link to one.
2. Of what is left, keep only the largest connected component (links are
   undirected). Drop every other node. On a tie, keep the component that
   contains the earliest node in file order.

The current `publicGraph` does step 1 only; step 2 is new. Node counts in this
spec predate Specola becoming public (2026-12-13); recount from the data.

Every component in this section takes its nodes from `publicGraph`, never from
the raw file.

### 6.2 Featured nodes

A node is featured when its id is the id of a public project with
`tier: research`. Today: `rtamt4ros2` and `soft-origami-robots`.

### 6.3 Publication row

Grid `72px minmax(0, 1fr)`, gap `2px 16px`, padding `14px 10px`, horizontal
margin -10 px, 1 px `--rule` top border; the last row of a standalone list
also has a bottom border. One column on phone.

- Left cell, meta style: the year, or "To appear".
- Title: `--t-title` at 15.5 px. Not a link.
- Authors: 13.5 px, `--ink-2`, given names as initials. The owner's name is
  weight 600 in `--ink`; match both "Immanuel Ampomah Mensah" and "Immanuel
  Mensah" and print "I. Ampomah Mensah". Equal contribution is marked with
  an asterisk and the note "(* equal contribution)" where the data records it.
- Venue: the venue name in serif italic 15 px, then volume or article number
  in the small style, then "·" and the DOI as a grey underlined link
  ("doi:10.1038/…", linking to `https://doi.org/…`).
- Linked to: the row's graph neighbours as chips, preceded by the words
  "Linked to" (13 px, `--ink-3`). A chip is 13 px, `--ink-2` on `--card`,
  1 px `--rule` border, radius 999 px, padding 1 px 9 px, and links to the
  neighbour's `href` when it has one. Hover: border and text `--accent-ink`.
  This chip line is the local graph of a publication. A publication with no
  node or no neighbours has no chip line.

### 6.4 Local graph (project pages)

A static SVG on a `--ground` card (radius 8 px, padding `14px 12px 12px`), no
script. It lists exactly `neighbours(publicGraph, id)`.

- viewBox `0 0 308 H`, where `H = 30 * n + 16` for n neighbours. Width 100%.
- The page's own node: a circle at (16, H / 2), radius 6.5, fill `--accent`.
- Neighbour i (from 0): a circle at (62, 23 + 30i), fill `--node`, radius
  `min(7, 2.2 + 0.75 * degree)` with degree taken in the public graph. Its
  label starts at x = 76, baseline 4.5 px below the circle centre, 13 px
  sans, fill `#e2e2e2`.
- Edge to neighbour i: `M16 Y C40 Y 40 y 62 y`, with Y = H / 2 and
  y = 23 + 30i; stroke `--edge`, width 0.9, no fill.
- Order: topics, then projects, then papers, tools, classes; inside a kind,
  by degree descending, then title.
- A neighbour with `href` is wrapped in a link; on hover and focus its label
  turns white and underlined and its circle `--accent`.
- Caption below, 10 px gap: "**Fig. 1.** What this page links to. Dot size is
  the number of links."

The longest current title ("ME 7374 Safe Control and Estimation") fits the
232 px label room. A title that does not fit is a content problem to fix in
`graph.yaml`; do not truncate.

## 7. Media

### 7.1 Clip card

One component for every media slot.

- Box: `aspect-ratio: 16 / 9`, radius 8 px, `overflow: hidden`, background
  `linear-gradient(135deg, #2b2b2b, #1a1a1a)` behind the poster.
- Poster: fills the box, `object-fit: cover`, with alt text. Required for
  every video. A poster must show the robot, the task and the outcome in one
  frame; a title card or a logo is not a poster.
- Video: `muted loop playsinline preload="none"`, same box. It plays while at
  least half of it is in view and pauses when it is not.
- Play affordance: a 32 px circle at 12 px from the right and bottom edges,
  background `rgba(20, 20, 20, .72)`, 1 px `rgba(255, 255, 255, .3)` border,
  with a white triangle (9 px wide, 12 px tall). It shows while the video is
  not playing and fades out over 180 ms when it plays. Under reduced motion
  the video never starts by itself and the affordance is a button that plays
  it once.
- Caption: project pages only. A `figcaption` 8 px below, 13 px, `--ink-3`,
  one sentence, followed by "Watch the full video ↗" when `video.full`
  exists. Home and index rows have no caption; the claim is the caption.
- Links: on home and index rows the card is covered by the row link. On the
  project page the card itself is not a link.

Fallbacks, in order: `video` present and `cleared: true` gives poster and
video. `video` present and `cleared: false` gives no video element and no
poster from that video. Then, if the project has an `image`, the image fills
the box. Then, with neither, the box shows the project's local graph
(section 6.4) centred on the dark ground at 70% of the box width. Neither
public thread has a video or an image today, so the last case is what ships
first. The mockups show labelled placeholders instead; the local-graph
fallback is specified here and has not been rendered.

## 8. Sphere

Reference implementation: `mockups/src/sphere.js`. It is mockup code; port
its behaviour onto `src/lib/sphere.ts` and `src/lib/graph.ts`.

### 8.1 Build-time pipeline

1. `nodes = publicGraph(all)`.
2. `positions = layoutOnSphere(nodes, 400)`.
3. `positions = orientToEquator(positions, weights)`. This function is new
   (section 10). The idle spin turns about the vertical axis only, so a node
   near a pole never comes to the front. The function turns the whole layout
   so the nodes that matter sit near the equator:
   - weight of a node = its degree, plus 10 when it is featured;
   - try 500 candidate axes, the Fibonacci points
     `[sin t cos p, sin t sin p, cos t]` with `t = acos(1 - 2(i + 0.5) / 500)`
     and `p = 2.39996 i`;
   - pick the axis `a` that minimises the sum of `weight * (a · p)^2`;
   - new coordinates are `[p · ex, p · a, p · ez]`, with
     `ex = normalize(a × ref)`, `ref = [0, 0, 1]` unless `|a.z| >= 0.9`, in
     which case `[1, 0, 0]`, and `ez = ex × a`.
4. Starting yaw: `ry0 = atan2(-x, z) - 0.35`, taken from the oriented position
   of the first featured node, or of the highest-degree node when none is
   featured. The first research thread starts facing the viewer, 20 degrees
   off centre.
5. Inline as JSON: nodes (id, title, kind, href, degree, featured, position),
   links as index pairs, and `ry0`.

### 8.2 Markup

One SVG, `class="sphere"`, `role="img"`, with an `aria-label` that says what
it is. Children in paint order:

1. Limb disc: a circle of radius `R * 1.0447` (the silhouette of the
   perspective in `project()`: `1.9 / sqrt(1.9^2 - 0.55^2)`), stroke `--limb`
   1 px, filled with a radial gradient: centre at 36% 30%, radius 78%, stops
   `#383838` at 0, `#262626` at 0.55, `#191919` at 1. The gradient does not
   rotate; it is the light.
2. Dust: 96 decorative circles on the Fibonacci points for n = 96, in a group
   with `aria-hidden="true"`, class `s-dust`, fill `--dust`. They rotate with
   the sphere. They are not nodes and must not carry the node class, so the
   node-count test stays true.
3. Edges: lines, class `s-link`, stroke `--edge`, width 0.9.
4. Nodes: one group per node, class `s-node`, holding the dot, a ring when
   featured (radius = dot radius + 3.5, stroke `#8a8a8a` 1 px, no fill) and a
   transparent 14 px hit circle. A node with `href` is wrapped in an SVG link
   with an `aria-label`. Draw order follows depth, back to front, recomputed
   only while idle (never while a node is focused or a drag is in progress,
   because reordering fires pointer events).
5. Labels: text elements in a top layer so no node or edge covers a label.
   `text-anchor: middle`, `paint-order: stroke`, stroke `--ground` 4 px,
   round joins, `pointer-events: none`.

Server render: output this SVG at the starting orientation for a 480 by 480
box with R = 200, with resting labels placed using a width estimate of
7.1 px per character, so the figure is present with JavaScript off. The
client then measures real text widths (`getComputedTextLength`, after
`document.fonts.ready`) and takes over. The 7.1 figure is an estimate for
Inter at 13 px and was not measured.

### 8.3 Geometry and depth

- Projection: `project()` as built, unchanged.
- Rest pitch: `rx = -0.28` rad (16 degrees, seen from slightly above).
- Depth factor: `d(z) = ((z + 1) / 2) ^ 1.6`, 0 at the back pole and 1 at the
  front.
- Dot radius: `(2.6 + 0.85 * degree) * k * (0.6 + 0.4 * d(z))` px, with `k`
  from `project()`.
- Node opacity at rest: `0.16 + 0.84 * d(z)`.
- Edge opacity at rest: `0.1 + 0.9 * d(zm)`, where `zm` is the mean depth of
  its two ends.
- Dust radius: `0.55 + 0.75 * d(z)` px; dust opacity `0.1 + 0.5 * d(z)`,
  halved while a node is focused.
- Fills: dot `--node`; featured dot `--node-featured`.

Limb, shading, dust and the depth factor together are what make the figure
read as a sphere. Do not drop one to save paint time without a new render to
judge.

### 8.4 Size and position

`cx`, `cy` and `R` are recomputed on load and on resize.

- Desktop: the sphere takes the room between the intro and the caption.
  `top = intro bottom + 20`, `bottom = caption top - 16`, both in stage
  coordinates. `cx = pane width / 2`, `cy = (top + bottom) / 2`,
  `R = min((bottom - top) / 2 / 1.0447 - 10, (pane width - 56) / 2 / 1.0447)`.
- Tablet: the stage is its own box. `cx = w / 2`, `cy = h / 2`,
  `R = min(w, h) / 2 / 1.0447 - 22`.
- Minimum: R stays at or above 140 px on desktop. The height steps in
  section 3 hold that down to a 700 px tall viewport; below it the pane stops
  being sticky and is 700 px tall. Measured in the mockup (`mockups/src/tools/measure.mjs`,
  reading the limb radius): R = 208 at 1440 by 900, 152 at 1280 by 720, 165
  at 1024 by 768, 144 at 1024 by 700, 142 at 1280 by 700, and 154 on tablet at 768 by 1024.

### 8.5 Motion

| Quantity | Value |
|---|---|
| Idle rotation | 6 degrees per second (0.105 rad/s) about the vertical axis, driven by elapsed time, not by frame count; clamp one step to 50 ms |
| Idle rotation pauses | while a node is focused, while a drag is in progress, while the tab is hidden |
| Drag sensitivity | 0.006 rad per pixel (0.34 degrees per pixel), yaw from horizontal movement |
| Pitch by drag | mouse only, same sensitivity, clamped to ±1.0 rad |
| Touch | `touch-action: pan-y` on the SVG; a horizontal drag rotates yaw, a vertical drag scrolls the page, pitch never changes by touch |
| Inertia | none; rotation stops when the pointer lifts, and the idle rotation resumes at once |
| Wheel | no handler; the wheel scrolls the page |
| Pitch recovery | when idle (no drag, no focus) pitch eases back to -0.28: `rx += (-0.28 - rx) * (1 - exp(-1.5 * dt))` |
| Turn to front | on focus from a row or from the keyboard, ease to `ry = atan2(-x, z)`, `rx = clamp(0.7 * atan2(y, hypot(x, z)), ±0.6)` with `a = 1 - exp(-7 * dt)` per frame along the shorter arc; about 90% done in 330 ms |
| Node and edge fade | opacity and fill, 180 ms, `--ease` |
| Label fade | opacity, 220 ms, `--ease` |
| Row tint | background, 180 ms, `--ease` |
| Cursor | `grab` over the sphere, `grabbing` during a drag, `pointer` over a linked node |

The pitch recovery row is specified and is not in the mockup script, which
leaves pitch where a drag or a turn put it. Judge it in Task 8.

### 8.6 Focus and highlight

Focusing node F (pointer hover with a mouse, or keyboard focus on a linked
node):

- F and its neighbours are lit: dot fill `--accent`, opacity 1, featured ring
  stroke `--accent`.
- Every other node goes to opacity 0.12. Edges that touch F: stroke
  `--accent-edge`, width 1.3, opacity 1. Other edges: opacity 0.08.
- Labels: only lit nodes are label candidates (section 8.7), F first.
- Hover does not turn the sphere. Keyboard focus and row focus do.
- Leaving clears the focus at once.
- A keyboard-focused node shows a 2 px white stroke on its dot; the default
  outline on the SVG link is removed.

Selecting a linked node follows its `href`. On touch there is no hover: a tap
on a linked node navigates.

### 8.7 Resting labels

The rule that keeps labels from overlapping, run on every paint.

**Candidates.** At rest: nodes with `z > 0.25`, or `z > 0.1` when their label
is already shown (the gap stops flicker at the limb). While a node is
focused: the lit set, at any depth.

**Rank**, highest first, by the sum of: 1000 for the focused node; 100 for a
featured node; 50 for a topic or project; 2.5 when its label is already
shown; its degree; `3 * z`.

**Accept** each candidate in rank order if a position works. Try below the
node first (baseline `y = node y + r + 15`), then above (`y = node y - r -
8`). The label box is `[x - w/2 - 6, x + w/2 + 6]` by `[y - 13, y + 7]`, with
w the measured text width. A position works when all of these hold:

1. The point `(x, y - 4)` is within `R * 1.0447 - 6` of the sphere centre, so
   labels stay on the sphere.
2. The box is at least 12 px inside every edge of the SVG.
3. The box intersects no accepted label box.
4. The box intersects no exclusion zone. On desktop the zones are the intro
   block and the caption block, each grown by 8 px. On tablet there are none.
5. The box does not sit on another front-facing node: no other node with
   `z > 0` (and, while focused, lit) has its centre x strictly inside the box
   and its dot overlapping the band `[box top + 3, box bottom - 4]`.

**Caps at rest.** Stop at 8 labels. Papers, tools and classes are accepted
only while fewer than 5 labels are placed, so they fill in when few topics
and projects face the viewer. No cap while focused.

A featured node is therefore labelled whenever it faces the viewer and a
position is free; it is not labelled on the far side.

**Check.** The screenshot script stepped the yaw through 16 angles, 22.5
degrees apart, at each of four viewports, letting labels settle between
steps, and tested every pair of shown label boxes for intersection:

| Viewport | Overlapping pairs over 16 angles | Labels shown |
|---|---|---|
| 1440 by 900 | 0 | 5 to 7 |
| 1280 by 720 | 0 | 5 to 6 |
| 1024 by 768 | 0 | 4 to 5 |
| 768 by 1024 | 0 | 3 to 5 |

Command: `node docs/design/mockups/src/tools/render.mjs` (Playwright driving
Chrome on `mockups/home.html`; it needs `playwright-core` resolvable and
Chrome at `/usr/bin/google-chrome`); the rows above are its output. The sweep
covers the rest state at rest pitch. It does not cover dragged pitches, the
focused state, or a graph of 80 nodes, which Task 7 tests.

**Signature.** The built `restingLabels(points, minGap)` chooses by distance
between node centres. That cannot express text boxes of different widths,
the two positions, the exclusion zones or the sticky rank. Replace it:

```ts
type Rect = { x0: number; y0: number; x1: number; y1: number };
type LabelPoint = {
  id: string; x: number; y: number; z: number; r: number;
  degree: number; width: number;
  kind: GraphNode['kind']; featured: boolean;
};
function restingLabels(
  points: LabelPoint[],
  opts: {
    view: { w: number; h: number };
    limb: { cx: number; cy: number; r: number };   // r = R * 1.0447
    exclude: Rect[];
    shown: Set<string>;                             // ids labelled on the previous paint
    focus?: { id: string; lit: Set<string> };
    max?: number;                                   // default 8
  },
): Map<string, { x: number; y: number }>;           // id -> text anchor and baseline
```

The plan's unit test for the old signature ("never returns two points closer
than `minGap`") becomes "no two returned boxes intersect, and none intersects
an exclusion zone". The browser test in the plan ("no two resting labels'
boxes intersect") stands as written.

### 8.8 Row to node and node to row

Rows that correspond to a node carry `data-node="<id>"`: research rows and
"Other projects" cards (the project's node id), and publication rows (the
paper's node id). A row whose entry has no public node carries none.

- **Row to node.** `pointerenter` from a mouse on a row starts a 120 ms
  timer; when it fires, the sphere focuses that node and turns it to the
  front. `pointerleave` cancels the timer and clears the focus. Keyboard
  focus inside a row does the same without the delay. Touch does nothing.
- **Node to row.** When the sphere's focus changes it dispatches a
  `spherefocus` event with the node id or null. Every row whose node is the
  focused node or one of its neighbours gets the class `is-lit`
  (background `--accent-wash`); every other row loses it.

Both directions run only where the sphere is displayed.

### 8.9 Reduced motion, phone, no script

- `prefers-reduced-motion: reduce`: no idle rotation, no turn to front, no
  pitch recovery animation, and the three fades are 0 ms. Highlighting still
  works at the current orientation, and a lit node on the far side is shown
  at full opacity. Dragging still rotates, because the user causes it.
- Phone (under 768): the stage and caption are `display: none` and the
  script does not mount. The research list is the first thing after the
  intro.
- No script: the server-rendered SVG stays as a still figure with working
  node links. Everything else on the page is plain HTML.

## 9. Accessibility notes

- Reading order follows DOM order: navigation, introduction, then content.
- Every linked node is reachable by Tab, in file order, and has a visible
  focus state. Unlinked nodes are not focusable.
- The row link covers the row, so its accessible name is the claim. The
  secondary links stay separate tab stops.
- Minimum pointer target for a node is the 14 px radius hit circle.
- Colour is never the only signal: the lit state also brightens labels and
  thickens edges, and the current page in the navigation is underlined.

## 10. What the implementer must change or add

1. (Done by the orchestrator: the uncleared project has no entry in the data.)
2. `publicGraph`: add the largest-component step (section 6.1) and a test.
3. `src/lib/sphere.ts`: add `orientToEquator(positions: Map<string, Vec3>,
   weights: Map<string, number>): Map<string, Vec3>` (section 8.1). Suggested
   test: on the real public graph both featured nodes end with `|y| < 0.5`.
   That bound is a guess; set it from the real output.
4. `restingLabels`: new signature and tests (section 8.7).
5. `projects.yaml` and its schema need fields the design uses and the data
   lacks: `summary` (the one-sentence description under a claim and on
   cards), `context` (the meta line of an "other" project, for example "Class
   project"), and `image: { src, alt }` (still image and card thumbnail). The
   kicker is derived from the graph and needs no field. The claims in the
   file today are the old page descriptions; the claim and summary text for
   the two threads is in section 5.1 and for the four other projects in
   `mockups/src/p-other.html`.
6. Card thumbnails: the mockups use first frames of the GIFs on `main`
   (`mockups/src/assets/*.jpg`, 480 by 300). They are stand-ins. The drone
   frame shows bystanders' legs and no faces; the owner has not reviewed it.
7. Fonts: copy the three files and their licence (section 2.1).

## 11. What is not settled

- No real clip or poster exists. The first screen leans on two placeholders
  until the owner supplies media; until then the media slot falls back to the
  local graph (section 7.1), which has not been rendered.
- The hero statement is about runtime verification for learned policies, and
  the only public evidence for it is rtamt4ros2, which has no measured
  result. The one result on the page is from the soft robotics thread.
- Which soft-robot result line to publish (section 5.1).
- The class list, corrections to the graph links, and the teaching page copy
  are owed by the owner.
- Smoothness, the synthesised italic and the pitch recovery have been judged
  from still renders only. Task 8 judges them on a real display.
