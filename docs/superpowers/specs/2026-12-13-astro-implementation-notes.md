# Astro library and page implementation decisions

This record covers work A and Task 3 on `astro`. The design authority remains
[the design spec](../../design/design-spec.md). The live sphere remains Task 5.

## Choices beyond the pinned design

- The collection schemas live in `src/lib/schemas.ts` so Node tests can check
  their fields without loading Astro's content loader. `summary` is required;
  `context` and `image` are optional. Publications gain optional `details` and
  `equalContribution` fields for the volume and author markers in section 6.3.
- Missing orientation weights contribute zero. Equal candidate-axis costs
  keep the first candidate, and equal label ranks keep input order. The real
  graph supports the proposed featured-node bound of `|y| < 0.5`: the three
  y coordinates are approximately -0.042, 0.232 and 0.138 for Specola,
  rtamt4ros2 and soft origami respectively. No graph links were invented.
- The first topic for a project kicker follows that project's outgoing link
  order, then incoming neighbours in file order. This gives soft origami the
  “Soft robotics” kicker shown in the spec, rather than “Planning and control.”
  Projects without a topic use their context in the breadcrumb.
- The four selected homepage publications remain the four editorial selections
  in the mockup. Specola's preprint is linked from its lead thread and appears
  in the full publication list and its project page. Publication and project
  ordering use YAML file order explicitly, independent of collection-cache
  insertion order.
- Other-project claims and summaries use the mockup sentences. Their short
  bodies repeat those descriptions. Specola's summary uses the first sentence
  of its supplied body. The soft-robot result uses the owner's chosen line.
- The existing mockup JPEG thumbnails serve as the other-project stills.
  Media fallback captions describe the image or the displayed connections.
  The graphs inside media slots have no links, so they do not compete with
  the covering row link; the project aside graphs have working links. The
  70%-width media graph fits within the 16:9 box without clipping.
- Teaching uses the CV's August 2024 start date rather than the old page's
  June 2024 publication date. The five summer teaching assistants share one
  mentoring row; Julia Faubus has a separate row. The lede summarises those
  recorded roles. The empty Courses section stays unrendered.
- The public CV is a derivative of `../cv/main.tex`. It omits the two bullets
  about the remaining draft project, replaces TeX em dashes with commas, and
  removes “significantly” from the industry bullet. The authoritative file is
  unchanged. Run `node scripts/build-public-cv.mjs` to rebuild it with
  `latexmk` and `pdftotext`; the script stops if the expected omissions change.
- Legacy content redirects are derived at build time from `legacy/content`.
  The 27 redirects include project and publication bundles, section roots,
  `/projects/`, and `/teaching/python/`. Removed template posts and talks go
  to `/#about`. Author pages had `render: never` and get no redirects. The
  remaining draft gets no route. Specola gets a redirect despite its stale
  Hugo draft flag because its current data makes it public. Existing `/` and
  `/teaching/` URLs are already their destinations. Hugo's lowercase URLs
  retain underscores. Astro emits static HTML redirects for GitHub Pages.
- A small SVG favicon uses the site's dark ground and accent circle. A skip
  link and page descriptions supplement the specified navigation.
- Playwright uses `--ignore-lock` on `npm run preview` because Astro 7.5.1
  otherwise backgrounds the server when it detects an agent. Browser tests
  use installed Chrome through `channel: 'chrome'`; no browser was downloaded.

## Verification and boundaries

The unit tests were red before the graph, label and schema implementations.
Browser tests were red on the missing Research page before page work. A later
screenshot review found thumbnails retaining their HTML height; a failing
8:5 proportion check preceded the CSS correction.

Browser coverage includes navigation, the PDF response, 27 legacy redirects,
local page and fragment links, graph neighbours, current-page states, zero
third-party requests, console errors, no-script reading, narrow layouts,
publication metadata and teaching content. The test projects are 1440×900,
1024×768 with touch, and 390×844. The shared layout loads no client script.

The screenshots in `/tmp/astro-rebuild-logs/` cover Home, Research, soft origami,
Publications and Teaching at those three sizes. Comparison was visual, not a
pixel-diff gate: the newer Specola content and graph media fallbacks differ
from the mockups. The local graph fallback is implemented now because Task 3
requires it; the interactive sphere remains an empty sized stage.

Real-device interaction, sphere motion, real video playback and deployment
remain outside this work. External destination availability was not checked.
No change was made to `docs/design/`; concurrent changes there are excluded
from the implementation commits.

## Addendum 1 implementation

The owner authorizes the measurement selection copy in addendum 1 section 2.3
and an unchanged build of the authoritative CV. Those instructions supersede
the earlier draft exclusion and the derivative-CV decision above. The public
PDF now includes the source CV's wording and content. The draft guard still
checks built files for the remaining draft's id and its two site titles; it
does not rewrite or extract text from the owner's PDF.

The implementation reuses the mockup monitor styles and SVG geometry, with a
pure signal and robustness module shared by the static render and client.
The bounded change adds that module, its client, the monitor and graph-tile
components, data and schema fields, row and page changes, and tests. It adds
no dependencies. The existing sphere renderer task and video observer task
remain separate from this addendum; neither component exists in this checkout.

Choices beyond the pinned addendum:

- `year` is optional for projects because the approved measurement selection
  entry supplies no year. Its breadcrumb omits the year separator. The drone
  entry retains numeric `year: 2024` and adds optional `yearText` for the
  required `2024 to present` display. Both cards and project breadcrumbs use
  that display text when present.
- The measurement selection node links to its project page. The BWSI class
  node has no destination; its connection leads to the drone racing node.
  Neither introduces additional research relationships.
- The no-media rule also applies to lead rows on the Research index, so the
  measurement selection entry has no empty image column there. A figure
  counts as media for this rule. Empty secondary-link blocks are omitted.
- The monitor precomputes coordinate strings from the shared sample arrays.
  Each animation frame draws only the samples reached so far. Sample lookup
  permits a sub-nanosecond rounding tolerance at decimal phase boundaries.
  The first animation frame establishes the clock origin; resume establishes
  a new origin without advancing through time spent off screen.
- A changed reduced-motion preference restores the static final frame at
  once. If motion is enabled again, playback restarts from episode A when
  visible. Visibility changes resume the paused loop, with one frame loop
  per card and the specified 25 percent intersection threshold.
- Cleared video takes precedence in the media slot, with native playback
  controls on project pages. No cleared video exists in the data. The monitor
  remains below a cleared Specola video on its project page. Automatic video
  playback remains the plan's separate video-observer task.
- The CV rebuild command runs in `../cv` with a temporary output directory:
  `latexmk -pdf -interaction=nonstopmode -outdir=<temp-dir> main.tex`.
  `public/cv.pdf` is a byte-for-byte copy of that build. The source hash before
  and after is `6f0bbc73be498b84d1c83b8a8cd16f05cc6835dc5890d6f92d53bbbae5964da6`.
  The removed `scripts/build-public-cv.mjs` must not be used again.

The monitor browser tests cover both Home and Specola with script disabled
and reduced motion separately, a 12-second playback sample, verdict/sign/text
agreement, episode A's sign, off-screen pause and resume, and text fitting at
390 px. Additional checks cover the 25 percent visibility boundary and live
reduced-motion changes. For the off-screen Specola check, the test shortens
its viewport after checking playback: the desktop page is too short to scroll
its monitor out of a 900 px viewport. No intersection events are mocked.

The existing graph unit checks now include four featured nodes on the
33-node public graph. Static screenshots are saved under
`/tmp/astro-addendum-logs/` at 1440, 1280, 1024 and 390 px. At 1440 by 900,
the measured Home row heights round to 246, 141, 182 and 127 px and the fourth
row ends at y = 875, matching the addendum. The sphere area is still the
pre-existing placeholder. Motion quality on a real display, actual tab
switching, real video playback and deployment are not verified here.

A local review covered the changed data, schemas, rendering, animation timing,
visibility handling and test assumptions before commit. `npx tsc --noEmit`
passes. The repository has no `verify-prose` Make target, so that check is
unavailable; the browser suite checks rendered site copy for the prohibited
punctuation and intensifiers. The plain CV is exempt from site-copy rewriting
under the owner's explicit instruction.

Final gate: `ASTRO_TELEMETRY_DISABLED=1` with
`node --test src/lib/ scripts/ && npm run build && npx playwright test`.
Results: 41 unit/script tests pass; 13 pages build; the draft check scans
60 files for 3 terms; 90 Playwright tests pass on system Chrome across the
three configured projects. Complete logs and screenshots are in
`/tmp/astro-addendum-logs/`. The CV build reports font substitutions; its
content is unchanged and its output matches the copied PDF byte for byte.

## Task 5 sphere implementation

The live Home sphere ports the mockup renderer onto the existing geometry
and label-box modules. The build supplies filtered nodes, degrees, featured
flags, oriented positions, index-pair links and starting yaw as inline JSON.
The small `sphere-view.ts` module shares projection-derived radii, depth and
surface dust between the server figure and the client. The client bundle
contains no layout solver or orientation search. No dependency was added.
The existing project local graphs and publication neighbour chips already
implement Task 5's static graph requirements and remain in use.

Choices beyond the pinned design:

- Keyboard traversal takes priority over depth order during a keyboard
  session. Before native Tab traversal, the renderer restores graph file
  order and keeps it until pointer interaction resumes. Reordering remains
  suspended during node focus and dragging. This reconciles section 8.2's
  depth sorting with section 9's file-order Tab requirement.
- A drag starts after 6 px of movement. Touch must move farther horizontally
  than vertically before capture; vertical movement stays with native page
  scrolling. Mouse drag can also change pitch. Pointer cancellation, capture
  loss and window blur release the gesture. Drag-generated pointer clicks
  are suppressed, but subsequent keyboard activation still works.
- Actual mouse movement transfers focus ownership from keyboard navigation.
  Geometry-generated pointer entry under a stationary mouse cannot interrupt
  a keyboard turn. Row keyboard focus uses the browser's `:focus-visible`
  state, so pointer focus from a touch tap does not trigger a
  turn. The 120 ms row-hover delay is cancelled on leaving or keyboard focus.
- Crossing below 768 px disposes the sphere listeners, observer and frame
  loop and clears row highlights. Crossing back mounts at the build's starting
  orientation. SVG hosts are matched by node id, independent of their last
  depth order. Phone loads the module but never mounts a renderer.
- Without script, desktop uses CSS grid to reserve the intro and caption's
  measured layout space around the 480 by 480 server figure. With script,
  the specified absolute stage and viewport-dependent sphere geometry take
  over. The static figure retains native SVG links and visible focus styling.
- Browser node counts use `publicGraph`, as required by design section 6.1.
  The data has 35 non-draft nodes, of which 33 belong to the largest connected
  component. The two disconnected nodes stay out of the sphere. The plan's
  earlier count of all non-draft nodes predates that filtering requirement.

The first browser test failed on the absent sphere. Further failing tests
preceded fixes for remounting after depth sorting, mouse hover after Tab,
keyboard activation after a drag, stationary-pointer interference with
keyboard turns, and the short no-script layout. The read-only code review independently reproduced the mixed-input failures.
The corrected sphere suite includes the normal-motion keyboard regression.
It covers the plan's interactions, eight-angle resting-label box sweeps,
research-row turns, touch scrolling and yaw, pitch recovery, dynamic reduced
motion, phone lifecycle, short-viewport unpinning, and no-script links.
Screenshots at 1440, 1280, 1024, 768 and 390 px and complete logs are under
`/tmp/astro-task5-logs/`. The live graph follows repository data order rather
than the mockup's embedded graph order, so node arrangements differ.

Real-device touch, screen-reader output, animation smoothness on a physical
display, the Task 7 frame-time budgets and external destination availability
remain unverified. Actual background-tab suspension has not been exercised;
the renderer cancels its frame loop on `visibilitychange`. The repository
still has no `verify-prose` Make target. Rendered copy checks remain part of
the browser suite. Nothing under `docs/design/` was changed.

Final review found no remaining blocker after checking stationary-pointer
keyboard traversal through all 14 linked nodes and mouse takeover. Final
validation uses `ASTRO_TELEMETRY_DISABLED=1` and the requested chain:
`node --test src/lib/ scripts/ && npm run build && npx playwright test`.
It passes with 41 unit/script tests, 13 pages built, the draft check scanning
61 files for 3 terms, and 126 browser checks passed with 18 viewport-specific
skips. The sphere contributes 36 passes and 18 skips. TypeScript checking
also passes. Final output is `/tmp/astro-task5-logs/final-gate-r2.log`;
prior failing and passing logs remain alongside it.

## Task 7 scope and measurement setup

The bounded implementation adds one clip component and browser module, wires
it into the existing media slot, and adds media, axe and frame-time tests.
It retains the real pages' existing fallbacks. No production video exists.
The clip uses native video and IntersectionObserver because the specified
behaviour needs no runtime library; axe is a development dependency.

Tests build separate routes and assets into `tests/fixtures/dist`, served on
port 4322. The production build and pages remain on port 4321. The 80-node
fixture reuses Home with an optional sphere graph input, so the surrounding
layout, monitor and sphere component are the production implementations.
The fixture extends the 33-node public graph with 47 connected synthetic
nodes. Its node labels are explicitly synthetic, not research claims.

Frame sampling uses an uncontended browser (one Playwright worker), system
Chrome, five seconds of requestAnimationFrame timestamps after one second
of warmup, and CDP CPU rates 1 and 4. It covers both visible sphere sizes;
the phone covers the monitor because the design hides its sphere. The drag
driver sends mouse input throughout the sampling window. Traces are off
while measuring, and raw samples go to `test-results/frames-*.json`.
The remaining changes are limited to demonstrated accessibility or frame
budget failures. Deployment, real clips and real-display acceptance remain
outside Task 7.

The five-second monitor window includes the specified hold phase. On tablet
the scripted drag uses mouse events in a touch-capable context; the existing
sphere tests separately cover touch gestures, without frame-time claims.
The 80-node measurements describe this fixture's edge and label density,
not every possible 80-node graph.

The graph SVGs use labelled `group` roles when they contain links. Axe found
serious `nested-interactive` violations with the spec's image role because
an image hides its focusable descendants from the accessibility model.
Noninteractive graph figures retain their image role. The monitor's pinned
figure/image role remains; axe reports that as a minor allowed-role issue,
which is below Task 7's serious/critical gate.

Clip captions and poster alternative text use the project's required summary.
The poster image sits beneath native video, retaining an image alternative
and an intrinsic 16:9 box. Native project-page controls remain enabled without script.
The observer's play affordance uses a button for manual playback and plays
once under reduced motion. A rejected autoplay promise keeps it available.
Video source and poster must be nonempty root-relative URLs, so a content
entry cannot introduce third-party media requests. The full-video link may
point elsewhere because it only opens on navigation.

The harness review found that a window starting one second after load misses
the negative trace in episode B. Dedicated monitor cases now wait for B
before their warmup, so their five seconds include its negative trace and
verdict transition. Rotation and drag cases keep the ordinary startup phase.
The source validation regression also covers URL control characters, which
browsers remove before resolving a URL.

## Task 7 performance diagnosis

The first expanded-graph run failed at 4x CPU: desktop rotation and monitor
had p95 50.1 ms; tablet rotation and monitor had p95 50.1 ms, and tablet drag
had p95 66.7 ms. Unthrottled cases passed. The original synthetic-link
formula concentrated additions on one node; the final fixture distributes
them across the original 33 anchors, with 138 directed links in total.

A five-second diagnostic profile on that final topology recorded 25,280
node child-list mutations and 1,414.037 ms of `UpdateLayoutTree` events.
Changing depth sorting to move only crossed hosts reduced those mutations
to 952 in a second diagnostic window, but the budget still failed. These
instrumented profiles include tracing and a MutationObserver; their event
durations overlap and are diagnostic, not the acceptance measurements.

A browser animation inspection then found 215 simultaneous opacity
transitions on 138 edges and 77 nodes during idle rotation. Geometry updates
were restarting the focus fade each frame. Idle opacity now follows depth
directly; the 180 ms transition is enabled only for focus changes, with a
200 ms class lifetime to allow a frame for the transition to start. Fill,
stroke and label transitions retain their pinned durations. Label collision
selection still runs every paint; no dust, shading, label rule or graph detail
was removed. A browser regression checks that idle has no depth-opacity
transitions and focus still starts its fade.

Profile commands and outputs are in `/tmp/astro-task7-logs/`: the diagnostic
script `/tmp/astro-task7-profile.mjs` writes `profile-before.cpuprofile` and
`profile-before.trace.json`; its order-only variant writes the corresponding
`profile-order-only` files. Acceptance remains the unchanged assertions in
`tests/perf.spec.ts`, with uninstrumented raw intervals in `test-results`.

A screenshot check found native controls duplicating the custom play circle
on a paused card. With script, project controls appear during playback and
the paused card shows the specified 32 px affordance. Without script the
server's native controls remain available. A failing browser assertion
preceded the change; the reduced-motion test checks both control states.

## Task 7 review and verification limits

The read-only review checked the measurement harness against the production
callers, the fixture topology, the URL constraint and the depth-order update.
It found the control-character URL bypass, which now has failing-then-passing
schema tests. The final review found no remaining blocker in those changes.
The screenshot checks cover Home and the generated clip at 1440, 1024 and
390 px; files are under `/tmp/astro-task7-logs/`.

The generated clip verifies decoding and playback of this short silent H.264
fixture. Real clips, representative robot posters, audible media, screen-reader
output, actual background-tab switching, physical touch performance and motion
on a real display remain unverified. Frame results apply to this headless
Chrome configuration and fixture topology. External destinations and deployment
remain unverified. `make verify-prose` is unavailable in this repository
(`No rule to make target 'verify-prose'`); rendered copy checks remain in the
browser suite. No file under `docs/design/` was changed.

## Task 7 final measurements

Command: `ASTRO_TELEMETRY_DISABLED=1` with
`node --test src/lib/ scripts/ && npm run build && npx playwright test`.
Full output: `/tmp/astro-task7-logs/final-gate.log`. The gate passes with
42 unit/script tests, 13 built pages, a draft scan of 61 files for 3 terms,
and 188 browser checks passed with 28 viewport-specific skips. The skips
include the hidden phone sphere and touch-only or phone-only checks run on
other viewports. TypeScript checking also passes. There are no `test.fixme`
exceptions and no changed frame budgets.

System Chrome 158.0.8127.36; desktop 1440 by 900, touch tablet 1024 by
768, phone 390 by 844. Each cell reports median, nearest-rank 95th percentile
and maximum in milliseconds, rounded to one decimal for display. Assertions
use unrounded samples. The 4x budget constrains p95 only; the tablet real-graph
rotation maximum of 66.6 ms is retained in the table and raw data.

| Viewport | Graph | Activity | 1x median / p95 / max (ms) | 4x median / p95 / max (ms) |
|---|---|---|---|---|
| desktop | 33 nodes | rotation | 16.7 / 16.8 / 16.8 | 16.7 / 16.8 / 16.8 |
| desktop | 33 nodes | drag | 16.7 / 16.8 / 16.8 | 16.7 / 16.7 / 16.8 |
| desktop | 33 nodes | monitor | 16.7 / 16.7 / 16.8 | 16.7 / 16.8 / 33.3 |
| desktop | 80 nodes | rotation | 16.7 / 16.8 / 16.8 | 16.7 / 16.8 / 33.4 |
| desktop | 80 nodes | drag | 16.7 / 16.7 / 16.8 | 16.7 / 16.7 / 33.4 |
| desktop | 80 nodes | monitor | 16.7 / 16.8 / 16.8 | 16.7 / 16.8 / 16.8 |
| tablet | 33 nodes | rotation | 16.7 / 16.7 / 16.8 | 16.7 / 16.7 / 66.6 |
| tablet | 33 nodes | drag | 16.7 / 16.7 / 16.8 | 16.7 / 16.8 / 16.8 |
| tablet | 33 nodes | monitor | 16.7 / 16.7 / 16.8 | 16.7 / 16.7 / 16.8 |
| tablet | 80 nodes | rotation | 16.7 / 16.7 / 16.8 | 16.7 / 16.8 / 33.4 |
| tablet | 80 nodes | drag | 16.7 / 16.8 / 16.8 | 16.7 / 16.8 / 33.4 |
| tablet | 80 nodes | monitor | 16.7 / 16.7 / 16.8 | 16.7 / 16.8 / 16.8 |
| phone | 33 nodes | monitor | 16.7 / 16.7 / 16.8 | 16.7 / 16.8 / 16.8 |
| phone | 80 nodes | monitor | 16.7 / 16.7 / 16.8 | 16.7 / 16.8 / 16.8 |

All 28 measured cases meet their budgets. The 80-node resting-label sweep
passes at 16 yaw angles on desktop and tablet. Twelve axe page/viewport scans
report zero serious or critical violations. Raw intervals and configuration
metadata remain in `test-results/frames-*.json`; the table above is generated
from those files after the final gate. The fixture video and routes are absent
from the production build, and the real pages retain their media fallbacks.

## Acceptance round 1 scope

The round 1 report's B1 to B3 and S1 to S16 instructions supersede the older
values above. This pass changes the existing sphere, page templates and CSS;
it adds no dependency, new page or data relationship. The test surface grows
to cover the reported pointer, label-timing and responsive-layout failures.
Keep the existing frame budgets and collision assertions. Defer new research
copy, graph relationships and design changes beyond the review to the owner.

For static hosting, use `trailingSlash: 'ignore'` and explicit
`build.format: 'directory'`. Astro's
[trailingSlash reference](https://docs.astro.build/en/reference/configuration-reference/#trailingslash)
distinguishes route matching from host handling of prerendered pages. Its
[build.format reference](https://docs.astro.build/en/reference/configuration-reference/#buildformat)
specifies a nested `index.html` for each directory route. The installed Astro
7.5.1 preview middleware rejects slashless requests with `always`, before
serving the existing index file. `ignore` accepts both forms locally while
`directory` preserves the files needed by GitHub Pages. Internal links retain
their trailing slash. The test enumerates the public project data and shared
pages, checks both forms, and checks their built index files. Actual deployed
routing cannot be verified without a deployment, which this run prohibits.

Round 1 choices beyond the review's pinned instructions:

- With the short-pane caption hidden, the sphere's lower sizing boundary is
  16 px above the stage bottom. Exclude only the visible introduction from
  label placement. At 1280 px width, `S12 short sticky pane uses the caption
  room and fits the sphere` measures R = 144.73164249513155 at 650 px height
  and R = 120.80132757218716 at 600 px height. Both satisfy the fit and sticky
  checks; these are browser measurements, not estimates.
- The publication chip for the current project remains visible as a span.
  This preserves its graph information while removing the redundant link.
- Phone hit-area padding applies to text action links. The existing CV button
  retains its padding and margins because its target already exceeds 24 px.
- Drag helpers cross the 6 px threshold separately before measuring the
  specified displacement. The touch regression starts on the disc and a
  linked node at both 768 and 1024 px, subtracts the maximum possible idle
  rotation during the gesture, and requires at least 30 degrees of yaw.
  It also checks that pitch stays at rest and that dragging does not navigate.
- The label timing regression records a 62-second idle run at each visible
  sphere viewport. It checks at least one full turn, no completed show span
  below 500 ms (including the first 20 seconds), no hidden span below 600 ms,
  and event counts no higher than the review's 71 desktop and 99 tablet.
  A separate turn test bounds label events at 20 and verifies the amended
  turn rate and focused-label-only interval. Raw events go to
  `test-results/labels-<project>.json`.

Round 1 finding coverage (test titles begin with the finding id unless noted):

| Finding | Disposition | Coverage |
|---|---|---|
| B1 | Fixed | `sphere-qa.spec.ts`: mouse drag leaves no selected text |
| B2 | Fixed | `sphere.spec.ts`: vertical tablet touch scrolls; horizontal touch rotates yaw only |
| B3 | Fixed | `qa-round-1.spec.ts`: full monitor verdict and readout at 360, 768 and 800 px |
| S1 | Fixed | `sphere-qa.spec.ts`: focused label during a turn, rate and event count |
| S2 | Fixed | `sphere-qa.spec.ts`: idle dwell and full-rotation event count; `sphere.test.ts`: rank and dwell priority; existing collision sweeps retained |
| S3 | Fixed | `sphere-qa.spec.ts`: resting pointer leaves idle spin running |
| S4 | Fixed | `sphere-qa.spec.ts`: no threshold jump, then exact yaw and pitch delta |
| S5 | Fixed | `qa-round-1.spec.ts`: one focus ring around each row and card |
| S6 | Fixed | `qa-round-1.spec.ts`: introduction actions before sphere nodes in Tab order |
| S7 | Fixed | `qa-round-1.spec.ts`: one project graph, in the aside |
| S8 | Fixed | `qa-round-1.spec.ts`: 320 px index tiles with descriptions |
| S9 | Fixed | `qa-round-1.spec.ts`: four/two columns and aligned card metadata |
| S10 | Fixed | `qa-round-1.spec.ts`: no duplicate claims, context breadcrumb and drone summary |
| S11 | Fixed | `qa-round-1.spec.ts`: prose and aside top alignment |
| S12 | Fixed | `sphere-qa.spec.ts`: 680, 650, 600 and 560 px sticky geometry, 559 px unpin; existing lifecycle test updated to the amended boundary |
| S13 | Fixed | `qa-round-1.spec.ts` and `nav.spec.ts`: no current Home navigation item |
| S14 | Fixed | `qa-round-1.spec.ts`: tile label length and right-edge containment |
| S15 | Fixed | `qa-round-1.spec.ts`: 13 routes at 320/360 px, with and without script |
| S16 | Fixed | `qa-round-1.spec.ts`: phone standalone links at least 24 px tall |
| N1 | Skipped | The measured lead-card size follows the approved addendum; no change requested |
| N2 | Skipped as a separate change | S2 reduces churn; the specified 220 ms crossfade still permits transient overlap |
| N3 | Skipped | Changing the pinned content maximum needs a new wide-screen design |
| N4 | Fixed | `qa-round-1.spec.ts`: current-project publication chip is text, not a link |
| N5 | Fixed locally | `qa-round-1.spec.ts`: both URL forms and built directory indexes; deployed host unverified |
| N6 | Skipped | Wrapping preserves the required teaching context and date; no alternate layout is pinned |
| N7 | Skipped | Missing graph relationships require owner input |
| N8 | Skipped | Topic naming requires owner confirmation; existing draft-leak check retained |
| N9 | Skipped | Early "satisfied" verdict is the owner's unchanged brief; existing monitor tests retained |
| N10 | Skipped | Additional rtamt4ros2 prose requires owner content |
| N11 | Skipped | Informational copy/PDF note; existing rendered-copy tests and PDF response check retained |

The first label-dwell candidate exposed a conflict between dwell and collision
placement. Priority alone kept labels ahead of rank challengers, but could not
keep a label when a moving front dot or the limb removed both legal positions.
The browser run recorded 72 events at desktop (limit 71); the tablet run still
contained short flashes. The corrected admission rule checks each new idle
label at 0.25, 0.5, 0.75 and 1 second along the known idle trajectory, including
pitch recovery. If any sampled placement fails, defer that label for the same
600 ms hidden interval. Already shown labels under one second get placement
priority. Focus, dragging and reduced motion bypass this idle admission rule.
This adds four placement checks only when a new label is proposed, without
changing the collision rules or frame budgets. It samples future geometry;
it is not a mathematical guarantee for every possible graph or dragged pitch.
The browser timing and overlap gates remain the acceptance evidence.

The first full gate with admission produced 70 desktop events and no visible
span under one second, but caught a 599.9 ms hidden interval. Use the animation
frame timestamp for idle dwell bookkeeping, as for rotation, rather than a
later `performance.now()` call whose offset varies within each frame. Keep the
600 ms browser assertion unchanged. Event-driven paints use their event-time
clock; the ongoing idle sequence uses one timestamp per animation frame.

Test-first evidence lives in `/tmp/astro-qa1-logs/`: `red-unit.log`,
`red-dwell-unit.log`, `red-browser.log`, `red-touch.log` and `red-phone.log`.
The original child-start touch regression measured only 2.48 degrees after
subtracting idle rotation. The first repaired browser pass then exposed the
remaining dwell failures (`green-1.log`); `final-gate-failed-1.log` records the
sub-millisecond hidden-interval failure before the clock correction.

The local review covers the source diff, new regression tests, test-driver
changes and the acceptance instructions. It finds no additional defect to
fix before the final gate. The installed `/code-review` command requires a
pull request, so this is an implementer review, not an independent PR review.
Screenshots in `/tmp/astro-qa1-logs/screenshots/` cover desktop and narrow Home,
short sticky panes, the Research index, rtamt4ros2, Specola at 360 px and drone
racing. The visual review checks graph placement, card proportions and the
monitor text against the acceptance report. Designer round 2 remains open.

Verification limits: touch uses Chrome CDP emulation, not a physical tablet.
Safari, Firefox, a screen-reader session and the deployed GitHub Pages routes
are not exercised. Screenshots and timing samples do not replace a designer's
live motion review. The optional workspace `make verify-prose` command has no
target in this repository (`prose.log`); do not treat it as a passing prose
lint. The site's existing rendered-copy and network checks remain in the
browser suite.

Final label measurements from the 62-second full-rotation tests:

| Viewport | Events / limit | Rotation | Minimum completed show | Minimum hidden |
|---|---|---|---|---|
| Desktop, 1440 by 900 | 70 / 71 | 6.50798 rad | 999.9 ms | 600 ms |
| Tablet, 1024 by 768 | 85 / 99 | 6.50973 rad | 1016.6 ms | 600 ms |

Both runs cover more than one turn and pass the unchanged 500 ms show-span
and 600 ms hidden-span assertions. Event counts stay below the review limits.

Final gate, with `ASTRO_TELEMETRY_DISABLED=1`:

```sh
node --test src/lib/ scripts/ && npm run build && npx playwright test
```

Result: 44 unit tests pass; 13 pages build; the draft scan passes over 62 files
and 3 draft terms; Playwright passes 242 tests with 43 viewport-applicability
skips in 13.4 minutes. `npx tsc --noEmit` and `git diff --check` also pass.
The combined command output is `/tmp/astro-qa1-logs/final-gate.log`, with the
TypeScript output in `types-final.log`. The browser projects still use system
Chrome at 1440 by 900, 1024 by 768 with touch, and 390 by 844. No budget or
assertion is loosened; Home's prior About-current assertion changes only to
match S13. No runtime dependency, design-source edit, push or deployment is
part of this pass.

All 28 performance traces pass their original budgets. Worst per-trace
statistics are median 16.7 ms, p95 16.8 ms and maximum 16.8 ms across the
14 normal-speed traces (4,214 intervals). Across the 14 traces at 4x CPU
throttling (4,196 intervals), worst median is 16.7 ms, p95 is 16.8 ms and
maximum is 66.8 ms. The throttled budget constrains p95 to 34 ms; the maximum
is reported without treating it as a budget failure or hiding it. Raw frame
intervals remain in `test-results/frames-*.json`.

## Acceptance round 2 follow-up

The owner requests S17, S18 and N12 to N14 after designer acceptance. The
bounded change uses the existing sphere renderer and page CSS, with browser
regressions before implementation. No dependency, content relationship or
design-source edit is needed. The hidden dwell becomes 2 seconds and the
index card width boundary becomes 1024 px under the owner's instruction, which
supersedes the older values in addendum 2.

Phone link targets use the existing vertical-padding and negative-margin
pattern. Publication chips use a 24 px minimum height because their existing
bordered pill is already within one pixel of that size. These choices retain
the surrounding text layout and the card-wide primary link targets.

The first browser pass measured a 1999.9 ms hidden interval on tablet at the
2-second boundary. Admission waits 2001 ms to leave a 1 ms clock-precision
margin; the regression still requires at least 2000 ms. The turn's existing
shorter-arc easing retains the 0.6 rad admission threshold without adding
turn state. Label collision rules and the 0.05 rad neighbour threshold remain
in force. The regression checks one show and no subsequent hide through the
settled turn.

Each requested finding first failed in the browser. Evidence is in
`/tmp/astro-cutover-logs/part1-red.log`. The initial repair passes eight
applicable checks and exposes the clock-boundary failure; after the margin
fix the four timing checks pass, with two phone skips because the sphere is
hidden. The other checks have six viewport-applicability skips. The Part 1
unit run passes 44 tests and the build passes its draft scan. TypeScript and
diff whitespace checks pass. Full-suite verification follows cutover cleanup.

The local review covers the CSS scope, focus admission, timing assertions and
phone selectors. The installed code-review command requires a pull request;
this run has no pull request, so this is an implementer diff review. The
workspace Vale command runs with its configuration under
`research-standards/vale/`; the first pass reports 48 advisory warnings in the
accumulated notes. The added spelling warning is reworded; historical warnings
are left in place. No design authority is edited.

## Task 9 cutover preparation

The owner authorizes preparation on `astro`, with no branch switch, merge,
push or deployment. The changes remove the retired source, prepare CI, and
document the content-editing tasks. No runtime dependency is added.

Choices beyond the pinned plan:

- Freeze the 27 existing redirects in `src/data/redirects.json` before
  deleting the old source. Astro imports that file and the browser tests
  exercise every mapping. Delete the generator instead of retaining a reader
  for a source tree that no longer exists. Existing migrated assets already
  live in `public/`; the site has no file reads from the deleted directory.
- Follow the current [official Astro Pages guide](https://docs.astro.build/en/guides/deploy/github/),
  checked on 2026-12-14: `actions/checkout@v7`, `withastro/action@v6`, and
  `actions/deploy-pages@v5`. Use `actions/setup-node@v7` in the test job,
  matching the [Astro action implementation](https://github.com/withastro/action/blob/main/action.yml).
  Pin Node 24 and disable Astro telemetry. The test job runs the unit suite
  and the production build, including the draft guard; the official action
  builds and uploads its own artifact. Deployment depends on both jobs.
- Use explicit `main` references throughout publication sync: checkout,
  branch update, comparison, report base and pull request base. The existing
  author and release allow lists remain in force.
- Remove unreleased content from data, tests and historical planning prose.
  Give `checkDrafts` an optional data-directory argument so tests supply
  synthetic entries in temporary YAML files for all three collections. Its
  default and CLI still read the real site data. The fixture checks both id
  and title leaks, nested output, case-insensitive matching, public content
  and an empty draft set. The production source now has no draft entries;
  the graph's existing synthetic draft-filter tests remain in place.
- The public-source removal instruction supersedes the earlier unchanged-CV
  decision. Rebuild `public/cv.pdf` from a temporary copy of the authoritative
  TeX with the two unreleased-work bullets omitted. No other source line is
  changed. The source CV SHA-256 before and after is
  `3ab78460c2100df99e85e44bd7e6ae29ee715ec839c8e1d519189353d1a94e05`.
  Text extraction checks the output, and build evidence stays outside this
  public repository under `/tmp/astro-cutover-logs/`. Do not restore the old
  PDF from the source CV without checking its release scope.
- Remove the Hugo sponsor configuration and template preview image along
  with its workflows and tree. Keep the MIT license notice for provenance.
  The existing ignore rules already cover `node_modules`, `dist`, `.astro`,
  `test-results` and `playwright-report`; a unit check confirms all five.

The first cutover tests fail on the absent deploy workflow and redirect map,
the sync base, and the real draft entries. The fixture draft test also fails
before the data-directory argument is implemented. The repaired unit suite
passes 49 tests. The cutover build emits 13 pages and scans 62 output files
with zero draft terms. The full gate still runs the fixture leak test even
though production no longer contains a real draft. The full gate log is
`/tmp/astro-cutover-logs/final-gate.log`.

The screenshot pass checks the index at 1024 px, the soft-origami page at
768 px, and Publications and Teaching at 390 px. It measures four 222 px grid
tracks on the index and a 340 px page graph, with no horizontal overflow in
these four captures. Images and measurements are in
`/tmp/astro-cutover-logs/screenshots/` and `screenshots.log`.

Git history is outside this cleanup. The release check concerns the working
tree and built files; no existing commit or branch is rewritten. Hosted
GitHub Actions, the Pages settings, live redirects and the scheduled pull
request cannot be exercised without the prohibited push or deployment.

The first full gate passes units, build, desktop and tablet, then finds an
existing phone media assertion race. `video.paused` changes before the queued
`play` event enables native controls. Replace the immediate controls assertion
with Playwright's waiting property assertion; the required value remains
`true`. Production playback code is unchanged. The first gate is stopped
after that failure, and its trace is preserved outside the repository in
`/tmp/astro-cutover-logs/phone-media-failure/`. The follow-up runs the affected
phone case ten times before repeating the complete gate.

Final verification passes: the focused phone case passes 10/10 repetitions,
then the required unit/build/Playwright chain exits zero. It reports 49 unit
passes, 13 built pages, a 62-file draft scan, and 244 browser passes with 47
viewport-applicability skips in 13.5 minutes. The 28 frame cases have a
16.7 ms median and at most 16.8 ms p95; maxima are 33.4 ms desktop, 33.3 ms
tablet and 16.8 ms phone. The rotation traces contain 70 desktop events and
81 tablet events. Minimum hidden dwell is 2016.6 ms and 2016.5 ms respectively.
Minimum shown dwell is 1000 ms desktop and 999.9 ms tablet, within the existing
shown-dwell clock tolerance.

The final content grep scans all 463 working-tree files, including hidden,
ignored and binary files, excluding only `node_modules` and `.git`. It finds
zero matches for the removed id (including underscore spelling) or either
title. Decoded text from both public and built CV PDFs has no unreleased-work
descriptions. The normalized CV text comparison removes only the two bullets
and accounts for page-number placement. Public graph and project data compare
equal to their pre-cleanup filtered values: 33 nodes and eight projects.

TypeScript and diff whitespace checks pass. The final local diff review finds
no further issue. Vale reports zero errors and 96 advisory warnings across
README and the accumulated planning notes; proper names and historical prose
are retained. `docs/design/` is unchanged. The browser results cover system
Chrome emulation; real devices, other browser engines and manual assistive
technology checks are not performed in this run.

## Code-review fixes, 2026-12-14

The owner requests five bounded repairs on `astro`, in one commit, without a
branch switch, push or change under `docs/design/`. The implementation changes
the publication workflow, two existing scripts, their regressions, the CV
alias and README. It adds one workflow test file; no page template or client
module changes. Scope excludes new publication approvals and content changes.

Choices beyond the pinned specifications:

- Recreate the proposal from `origin/main` each run. The checkout's full fetch
  supplies the remote-tracking branch used by `--force-with-lease`. Retain the
  existing no-change exit and open-PR lookup. A still-approved work rejected
  by closing its PR can be proposed again, but the refreshed body lists it
  against `main` and the report calls it an addition. There is no separate
  rejection database. The workflow regression runs the actual shell with
  Git and GitHub CLI stubs, covering an existing open PR and a closed-unmerged
  PR with a stale proposal branch. It performs no actual branch or remote
  mutation.
- Read `OPENALEX_API_KEY` at fetch time. The current
  [OpenAlex authentication documentation](https://help.openalex.org/api/authentication/),
  checked on 2026-12-14, specifies the `api_key` query parameter and permits
  basic anonymous requests. Preserve page-based pagination and omit the
  parameter when the key is absent. Replace transport and JSON parser error
  details with fixed messages because those errors can include a secret address
  or response content. HTTP failures report the status code only.
- Convert one work at a time, report the work id and reason when conversion
  fails, and count skipped records in the report. A conversion failure does
  not discard valid additions in the same fetch. Keep fetch failures fatal
  and preserve the existing authorship and release allow rules. Invalid local
  configuration and filesystem failures still surface as errors.
- Use `ultrahtml` 1.7.0 and `entities` 4.5.0 as direct development dependencies
  for the build check. Both versions were already installed through Astro;
  the lockfile gains no new package version. Reuse their parser and complete
  HTML entity decoder instead of maintaining an entity table or stripping
  tags with a regular expression. Neither is imported by a page or client.
  Visible-copy matching ignores comments, script, style and template content,
  preserves inline text joins, inserts spaces at block boundaries, and
  normalizes case and whitespace. Id checks use exact id/data-id attributes,
  research route segments, fragments and decoded JSON string values, excluding
  object keys. The check does not evaluate CSS visibility or decompress PDF files.
- Keep `public/uploads/resume.pdf` as a relative symlink to `../cv.pdf`.
  The production build copies its target into a PDF at the legacy address.
  This keeps one approved source PDF; changing that file updates both build
  paths. The regression reads both files from `dist`, compares their bytes
  with `public/cv.pdf`, and checks the legacy address through the preview server.

Legacy asset audit uses `git ls-tree -r main --name-only static`,
`git ls-tree -rl main content assets static`, `git grep` over `main`'s content
and config, and `git show main:<path>` for the linked source pages. The static
tree contains exactly one file, `static/uploads/resume.pdf`. The homepage
(`content/_index.md`) and menu (`config/_default/menus.yaml`) link to it.
No other root-relative downloadable static file link appears in those content
and config sources.

| Old file address or family | Disposition and reason |
|---|---|
| `/uploads/resume.pdf` | Keep the address using the current approved public CV. Do not restore the historical PDF contents. |
| `/post/teach-courses/ambient-piano.mp3`, `/teaching/python/ambient-piano.mp3` | Leave retired. These are embedded Hugo template examples, not research or course materials used by a current page. |
| `/post/data-visualization/line-chart.json`, `/post/data-visualization/results.csv` | Leave retired. The template post embeds these demonstration inputs; its page redirects to About. |
| Old project/publication `featured.gif`, `featured.jpg` and `featured.png` bundle assets | Leave old file addresses retired. Current project pages use the migrated stills under `/images/`; publication pages use text. No current page links the old media; do not add the 95,868,371-byte drone GIF or other unused animations. |
| Author avatar, template post/event images and `assets/media/` decoration | Keep the migrated avatar at its current path. Leave old template and decoration paths retired because current pages do not use them. |
| `my_video.mp4` | No file to preserve. It appears only in escaped examples, not in the enumerated Git tree. |

The audit concerns paths in the local `main` tree. It cannot establish which
external sites have bookmarked a bundle asset or Hugo-generated asset address.
Historical page URLs retain the existing redirect map.

Test-first evidence is under `/tmp/astro-review-fixes/`: `red-unit.log`
records ten initial failures; `red-cv.log` records the missing built PDF;
`red-context.log` catches a draft id mistaken for an unrelated class attribute;
`red-workflow.log` runs the new workflow regression against the pre-fix YAML
and fails because stale entries are not reported as new. The repaired focused
unit suite passes 36 tests. Full-gate results follow below.

The local review covers the workflow shell, the stubs' branch and PR behavior,
record conversion and fetch failures, secret handling, draft matching contexts,
and CV output. It catches an environment-dependent test: the anonymous-fetch
test inherited the workflow's configured key. `red-key-environment.log`
reproduces the failure with a synthetic key; explicitly selecting anonymous mode
in that test lets the 36 script tests pass with a key configured. The installed
`/code-review` command requires a pull request, so this is an implementer diff
review rather than an independent PR review.

The live anonymous dry run succeeds with seven fetched works, zero additions,
seven metadata conflicts, zero incomplete records and no writes. Output is
`/tmp/astro-review-fixes/live-dry-run.log`. Real authenticated requests, hosted
GitHub Actions, remote force-with-lease behavior, hosted PR creation/editing,
GitHub Pages routing, physical devices and other browser engines remain
unverified. The workflow shell tests use stubs and do not prove hosted behavior.
`make verify-prose` remains unavailable because the repository has no such
target; its error is preserved in `prose.log`.

Final gate with `ASTRO_TELEMETRY_DISABLED=1`:

```sh
node --test src/lib/ scripts/ && npm run build && npx playwright test
```

The chain exits zero: 65 unit tests pass, 13 pages build, the draft scan checks
63 files, and Playwright reports 247 passes and 47 viewport-applicability skips
in 13.5 minutes. Complete output is `final-gate.log` in the evidence directory
above. The final test-only anonymous-key change was made during the browser
run; `final-unit-rerun.log` verifies that revision with 65 passes. Production
code and browser tests stayed unchanged during the gate. System Chrome uses
the required desktop, touch tablet and phone projects.

TypeScript and diff whitespace checks pass. Both built CV files are regular
files and have SHA-256
`2f369786eee544767490ef4b7c2e5daa9881d8b59cb451c401641a795a90077c`.
The two-file Vale pass reports zero errors and 68 advisory warnings, retaining
proper names, technical vocabulary and historical prose. No design source,
site data, approved CV contents or browser budget changed. `main` remains at
`14d5006be39ad4636884b239359564dc8015217d`; no push or deployment was performed.
