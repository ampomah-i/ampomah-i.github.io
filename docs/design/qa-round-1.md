# Acceptance review, round 1

Date: 2026-12-14. Plan Task 8, round 1, on branch `astro` at `26510ab`.
Judged against `design-spec.md`, `design-spec-addendum-1.md` and the mockups
in `mockups/`. Screenshots, two session videos, raw data and the scripts are
in `qa/round-1/`.

## Verdict

Not accepted. Three findings block: dragging the sphere selects its labels,
a touch drag that starts on the sphere does not rotate it, and the monitor
card clips its verdict at 768 px and on 360 px phones. Round 2 is needed.

| Severity | Count |
|---|---|
| Blocking | 3 |
| Should fix | 16 |
| Note | 11 |

Six of the should-fix items are faults in the spec, not in the build. They
are marked "spec" and section 6 lists the amendments. The implementer built
what the documents said in those cases.

## 1. How the review was run

| Step | Command or tool | Result |
|---|---|---|
| Build | `ASTRO_TELEMETRY_DISABLED=1 npm run build` | 13 pages, draft check passed (61 files, 3 terms) |
| Gate | `npx playwright test` | 188 passed, 28 skipped, 7.2 min |
| Preview | `npx astro preview --host 127.0.0.1 --port 4333 --ignore-lock` | served `dist/` |
| Walk | `DISPLAY=:1 node qa-walk.mjs` | 13 pages at 5 viewports, links, redirects, keyboard, reduced motion, no script |
| Motion | `DISPLAY=:1 node qa-motion.mjs` | video and per-frame samples at 1440 by 900 and 1024 by 768 |
| Extra | `node qa-extra.mjs`, `node qa-extra2.mjs` | odd sizes, monitor widths, selection, touch |

Browser: headed system Chrome 158 on `DISPLAY=:1`, driven by `playwright-core`
from a scratch directory. WebGL reports `ANGLE (NVIDIA Corporation, NVIDIA
GeForce RTX 5090/PCIe/SSE2, OpenGL 4.5.0)`, so frames were composited on the
GPU. `xvfb-run` was not used. Playwright's own ffmpeg was installed into the
scratch directory for `recordVideo`; nothing was installed in the repository.

Limits of this review:

- Motion was judged from per-frame samples, timed screenshots and frames of
  the recorded video. Nobody watched the live display. The numbers are
  measured; "reads well" is a judgment from stills and video frames.
- Touch was exercised through Chrome's touch emulation (CDP
  `Input.dispatchTouchEvent`), not on a physical touch screen.
- Headed Chrome shows a 15 px scrollbar, so content widths are 15 px
  narrower than in the mockups, which were rendered headless.
- Safari and Firefox were not run.
- The preview server returns 404 for directory URLs without the trailing
  slash (`/research`). GitHub Pages redirects those; that was not verified.

## 2. Blocking

### B1. Dragging the sphere selects the label text

- Page and viewport: Home, 1440 by 900 and 1024 by 768 (any mouse drag).
- Expected: spec 8.5, a drag rotates the sphere and nothing else changes.
- Seen: a mouse drag starts a text selection across the SVG labels. Every
  label inside the selection gets the system highlight behind it (orange-red
  on this machine, blue on macOS), and the highlight stays after release
  until the reader clicks elsewhere. After a 180 px drag
  `getSelection().toString()` returned "Runtime verification | Signal
  Temporal Logic | Robo…" with `isCollapsed` false; computed `user-select` on
  `.sphere` and `.s-label` is `auto` (`qa/round-1/data/extra2.json`).
- Screenshots: `qa/round-1/b1-drag-selects-labels-1440.png`,
  `b1-drag-selects-labels-zoom.png`, `b1-selection-after-drag-1440.png`. It
  is also visible in `sphere-1440x900.mp4` from 0:73.
- Instruction: in `src/styles/sphere.css` add `user-select: none;
  -webkit-user-select: none;` to `.sphere`. Add a browser test: after a mouse
  drag of 100 px on the sphere, `getSelection().isCollapsed` is true.

### B2. A touch drag that starts on the sphere does not rotate it

- Page and viewport: Home, 768 by 1024 with touch (the same code runs at
  1024 by 768 with touch).
- Expected: spec 8.5, "a horizontal drag rotates yaw".
- Seen: a 160 px horizontal swipe starting on the limb disc turned the
  sphere 3.3 degrees, and one starting on a node 3.4 degrees; 0.006 rad per
  pixel gives 55 degrees. The event log shows why. A touch pointer is
  captured by the element it lands on (`.s-ball` or a node). On the first
  move `svg.setPointerCapture()` takes the capture away, `lostpointercapture`
  fires on the child and bubbles to the listener on the SVG, and that
  listener calls `release()`, which ends the drag after one step:

  ```
  pointerdown:touch 612 tgt=s-ball
  gotpointercapture:touch 604 tgt=s-ball
  pointermove:touch 604 tgt=s-ball
  lostpointercapture:touch 596 tgt=s-ball
  gotpointercapture:touch 596 tgt=sphere
  ```

  The existing test passes because it starts the swipe at x = 30, at the edge
  of the figure, and only asserts that positions changed, which idle rotation
  satisfies.
- Screenshot: none; data in `qa/round-1/data/extra2.json` (`touch`,
  `touchEvents`).
- Instruction: in `src/components/sphere.client.ts`, make the
  `lostpointercapture` listener return unless `e.target === svg`. Change the
  touch test to start the swipe at the centre of `.s-ball`, move 120 px, and
  assert a yaw change of at least 30 degrees. Measured with emulated touch;
  confirm on a tablet or phone-sized touch device if one is at hand.

### B3. The monitor card clips its verdict and readout between 299 and 327 px

- Page and viewport: Home and Research index at 768 by 1024 (card 299 px
  wide); Home, Research index and the Specola page on a 360 px phone (card
  320 px wide). Also 780 and 800 px wide windows.
- Expected: addendum 4.6 and assertion 6 in 4.9, the card's text does not
  overflow the card.
- Seen: at the middle type step the head and foot rows need 328 px
  (`scrollWidth` 328 against `clientWidth` 299 to 320). The card hides the
  overflow, so the verdict reads "satisfi", the threshold label "0." and the
  readout "ρ = +0.0". The small type step only starts under 300 px, and the
  299.1 px card at 768 does not get it.
- Screenshots: `qa/round-1/b3-monitor-clipped-768.png`, `home-768x1024.png`,
  `research-768x1024-full.png`, `b3-home-360x740.png`,
  `b3-monitor-clipped-360.png`.
- Instruction (spec): in `src/styles/monitor.css` raise the small-step
  container query from "under 300 px" to "under 340 px". Extend the overflow
  test to assert `scrollWidth <= clientWidth` on the figure at viewport
  widths 360, 768 and 800. This amends addendum 4.6, whose 300 px boundary
  was set without measuring the middle step's minimum width.

## 3. Should fix

### S1. Labels churn while the sphere turns a node to the front

- Page and viewport: Home, 1440 by 900 and 1024 by 768, row hover and
  keyboard focus.
- Expected: spec 8.5 and 8.7, labels fade over 220 ms and do not pop.
- Seen: during the 330 ms turn the lit labels are placed again on every
  frame at moving positions while the resting labels fade out. The Specola
  row at 1440 gave 46 label show or hide events in 2.6 s, several lasting 33
  to 100 ms ("Specola (arXiv 2026): shown only 33 ms", "Python: hidden 33 ms
  then back"). At 180 ms into the turn old and new labels sit on top of each
  other. The turn itself matches the spec: 90% done in 334 ms at all four
  rows. For the largest turn (154 degrees) the first frame moves 19 degrees,
  which reads as a jump in the frames.
- Screenshots: `qa/round-1/s1-turn-labels-1440.png` (60, 180, 320 and 520 ms
  after the pointer entered the row), `s1-turn-labels-1024.png` (first panel).
- Instruction: while `target` is set, pass an empty candidate set to
  `restingLabels` except the focused node, so only its label shows during the
  turn; place the rest of the lit set once the remaining yaw is under 0.05
  rad. Change the turn rate from 7 to 5 per second (90% in about 460 ms);
  this amends spec 8.5 and is to be judged again in round 2.

### S2. Resting labels flicker during idle rotation

- Page and viewport: Home, 1440 by 900 and 1024 by 768.
- Expected: spec 8.7, "the gap stops flicker at the limb".
- Seen: over one full rotation (62 s, 3,718 frames) there were 71 label
  events at 1440 and 99 at 1024. Five at 1440 and twelve at 1024 were short
  flashes, for example "HRI 2027: shown only 267 ms", "MuJoCo: hidden 400 ms
  then back", and at 1024 "Specola: shown only 50 ms" and "npj Robotics 2026:
  hidden 17 ms then back". The depth hysteresis works; the flashes come from
  rank swaps between neighbours, where the 2.5 bonus for a shown label is too
  small.
- Screenshot: none (timing data in `qa/round-1/data/motion.json`, `sweep`).
- Instruction (spec): raise the "already shown" rank term from 2.5 to 20,
  and add a dwell rule in the client: a label that has been shown for less
  than 1.0 s is kept unless its node drops below z = 0.1, and a label hidden
  for less than 0.6 s is not shown again. Extend the 16-angle sweep test to
  assert no label is shown for under 500 ms during a 20 s idle run.

### S3. A resting pointer freezes the sphere

- Page and viewport: Home, 1440 by 900 and 1024 by 768.
- Expected: spec 8.6, focus comes from pointing at a node.
- Seen: with the mouse parked on the sphere and not moving, the first node
  that rotates under it takes focus, the highlight appears and the rotation
  stops until the mouse moves. At 1024 the sphere froze 8 s after the pointer
  stopped; at 1440 it froze at once and stayed frozen for the 12 s sampled.
- Screenshot: `qa/round-1/s3-stationary-pointer-1440.png`.
- Instruction: in the node `pointerenter` handler, ignore the event unless
  the mouse moved in the last 100 ms (compare with the time of the last real
  `pointermove`). The document `pointermove` handler already transfers focus
  on real movement.

### S4. The sphere snaps when a drag starts

- Page and viewport: Home, 1440 by 900 and 1024 by 768.
- Expected: no jump on drag start.
- Seen: the first dragged frame turns the sphere 3.44 degrees and pitches it
  0.036 rad, because the 6 px dead zone is applied in one step. Release is
  clean: rotation resumes at 0.105 rad/s on the next frame with no inertia,
  and pitch recovers at a fitted rate of 1.50 per second.
- Screenshots: `qa/round-1/motion-drag-1440.png`,
  `motion-release-pitch-1440.png`.
- Instruction: when `dragging` becomes true, set `pointer.x` and `pointer.y`
  to the current position and return without applying that delta.

### S5. The focus ring on a row link is a ragged outline around five lines

- Page and viewport: Home, all desktop widths, keyboard focus on a thread
  row or project card.
- Expected: spec 4.3 and 9, a clear focus ring; the row is one target.
- Seen: the outline follows the inline claim text line by line.
- Screenshot: `qa/round-1/s5-row-focus-ring-1440.png`.
- Instruction: `.thread .claim a:focus-visible, .proj h3 a:focus-visible {
  outline: none; }` and `.thread:has(.claim a:focus-visible),
  .proj:has(h3 a:focus-visible) { outline: 2px solid var(--accent-ink);
  outline-offset: 2px; }`.

### S6. Tab order puts 14 sphere nodes before the introduction links

- Page and viewport: Home, 1440 by 900 and 1024 by 768.
- Expected: spec 9, "navigation, introduction, then content".
- Seen: after the navigation, Tab visits the 14 linked nodes, then "CV
  (PDF)", "Google Scholar", "GitHub", "Email", then the content. The skip
  link works and lands on "All research".
- Screenshot: `qa/round-1/kbd-node-focus-1440.png`.
- Instruction: in `src/pages/index.astro` move `.stage` after `.figcap`
  inside `.pane`, and give `.intro` and `.figcap` `z-index: 1` so they stay
  above the stage.

### S7. Project pages show the same small graph twice (spec)

- Page and viewport: `/research/rtamt4ros2/` and
  `/research/soft-origami-robots/`, all widths.
- Expected: spec 5.3 and 7.1 ask for the local graph in the media slot when
  there is no video or image, and again in the aside.
- Seen: a 724 by 407 dark box holding a four-line graph, with the same graph
  beside it in the aside. The box is the largest thing on the page and
  carries no information the aside lacks.
- Screenshot: `qa/round-1/p-rtamt4ros2-1440x900-full.png`.
- Instruction: on a project page, when the media fallback would be the local
  graph, render no media slot (as the measurement selection page already
  does). The fallback stays on Home rows.

### S8. Research index rows show the graph tile as a 547 px dark slab (spec)

- Page and viewport: `/research/`, 1440 by 900 and 1024 by 768.
- Expected: spec 5.2, every thread as a lead row.
- Seen: the rtamt4ros2 and soft origami rows each hold a 547 by 308 dark box
  with a graph capped at 300 px inside it.
- Screenshot: `qa/round-1/research-1440x900-full.png`.
- Instruction: on the index, a thread whose media is the graph tile uses
  `grid-template-columns: 320px minmax(0, 1fr)` and keeps its description.
  Rows with a video, figure or image stay lead rows.

### S9. Research index "Other projects" leaves an orphan card, and one card is 11 px off (spec, and a bug)

- Page and viewport: `/research/`, 1440 by 900.
- Expected: spec 5.2, three columns.
- Seen: four cards in three columns leave one alone on a second row. The
  third card's meta line sits 11 px lower than its neighbours: the cards
  stretch to equal height and the spare height is spread over the card's own
  grid rows (`grid-template-rows` 230.5 px against 220.4 px).
- Screenshot: `qa/round-1/research-1440x900-full.png`.
- Instruction: `.project-grid { grid-template-columns: repeat(4, minmax(0,
  1fr)); gap: 24px; }` at 1100 px and up, two columns from 768 to 1099, and
  add `align-content: start` to `.project-grid .proj`.

### S10. "Other" project pages print one sentence twice and hide the teaching context

- Page and viewport: `/research/formal-methods/`, `/research/drone-racing/`,
  `/research/inverse-kinematics-origami-trunk/`,
  `/research/autonomous-car-racing/`, all widths.
- Expected: spec 5.3; addendum 2.4 makes drone racing teaching work.
- Seen: `body` equals `claim` for all four, so the lede and the only body
  paragraph are the same sentence. The drone racing breadcrumb reads
  "Research / Planning and control · 2024 to present" and the page never
  says it is a course.
- Screenshot: `qa/round-1/p-drone-racing-1440x900-full.png`.
- Instruction: do not render the body when it equals the claim. For
  `tier: other`, build the breadcrumb from `context` ("Research / Teaching ·
  MIT BWSI · 2024 to present", "Research / Class project · 2024"). On the
  drone racing page show `summary` as the body paragraph. Real body text for
  these four pages is owed by the owner.

### S11. Measurement selection page: the aside starts 32 px above the text

- Page and viewport: `/research/measurement-selection/`, 1024 px and up.
- Expected: spec 5.3, two columns aligned to the top.
- Seen: aside top at y = 421, prose top at y = 453; the prose keeps the
  32 px margin meant to separate it from a media slot that is absent here.
- Screenshot: `qa/round-1/p-measurement-selection-1440x900.png`.
- Instruction: `.prose:first-child { margin-top: 0; }`.

### S12. Short windows leave an empty column beside the whole page (spec)

- Page and viewport: Home, 1280 by 680 (and any desktop window under 700 px
  tall, which includes a 1366 by 768 laptop with browser chrome).
- Expected: spec 3, the pane stops being sticky and becomes a 700 px block.
- Seen: once the pane scrolls away the left 474 px of the window is blank
  for the rest of the page.
- Screenshots: `qa/round-1/s12-home-1280x680.png`,
  `s12-unpinned-1280x680.png`.
- Instruction: keep the pane sticky down to 560 px of height. Between 560
  and 699 px hide `.figcap` (the SVG keeps its `aria-label`) so the sphere
  takes that room. Unpin only under 560 px. ESTIMATE, not measured: with the
  caption gone R is about 144 px at 650 px of height and about 120 px at
  600 px; measure both after the change. This amends spec 3 and the 140 px
  floor in 8.4.

### S13. Home marks "About" as the current page

- Page and viewport: Home, all widths.
- Expected: spec 4.1, the underline marks the current page; the home mockups
  show no item marked.
- Seen: "About" carries `aria-current="page"` and the underline while the
  reader is at the top of the home page, far from the About section.
- Screenshot: `qa/round-1/home-1440x900.png`.
- Instruction: on Home no navigation item gets `aria-current`.

### S14. The cut label in the graph tile loses its ellipsis (spec)

- Page and viewport: Home, soft origami row, 1024 px and up (tile 208 px).
- Expected: addendum 3, a label over 28 characters is cut with an ellipsis.
- Seen: "Frontiers in Robotics and AI…" ends at x = 213 in a 208 px tile, so
  the ellipsis is clipped and the label reads as running off the edge.
- Screenshot: `qa/round-1/s14-tile-ellipsis-2x.png`.
- Instruction: cut at 24 characters, not 28.

### S15. Pages scroll sideways under 376 px

- Page and viewport: every page, 360 by 740 and 320 by 640.
- Expected: spec 4.1 says five navigation items fit in 350 px.
- Seen: the navigation needs 375 px. At 360 px a mobile browser widens the
  layout to 376 px and scales the page down; at 320 px `scrollWidth` is 375.
- Screenshots: `qa/round-1/b3-home-360x740.png`, `s15-home-320x640.png`.
- Instruction: under 400 px set `.nav { gap: 12px; font-size: 13px; }` and
  `.nav .cv { padding: 3px 10px; }`, and add `flex-wrap: wrap` as the
  fallback. Assert `scrollWidth <= innerWidth` at 360 and 320.

### S16. Standalone links on phone are 16 to 22 px tall

- Page and viewport: Home, Publications and project pages at 390 by 844.
- Expected: spec 9 sets a minimum target for nodes only; WCAG 2.2 asks 24 px
  for targets that are not inline in a sentence.
- Seen: DOI links and "All nine publications" 16 px, secondary row links
  20 px, hero text links 22 px, breadcrumb "Research" 15 px.
- Screenshot: `qa/round-1/home-390x844-full.png`.
- Instruction: under 768 px give `.links a`, `.more`, `.actions a`, `.pub .v
  a` and `.page-head .meta a` `padding-block: 4px` (6 px for the DOI and
  breadcrumb links) with a matching negative margin so the layout does not
  move.

## 4. Notes

- N1. Lead row at 1024 by 768: the monitor card is 235 by 150 beside a
  six-line claim, hardly larger than the 208 px tiles below. It matches
  addendum 4.6. Screenshot `qa/round-1/home-1024x768.png`.
- N2. While one label fades out and its replacement fades in, the two boxes
  can overlap for up to 220 ms: 18 of 3,718 frames at 1440 and 47 at 1024.
  S2 should remove most of these.
- N3. At 1920 px and wider the content column stops at x = 1512 and the rest
  of the window is empty; at 2560 px that is about 1,030 px. Screenshot
  `qa/round-1/n3-home-1920x1080.png`.
- N4. On the Specola page the publication row's "Linked to" chip links to
  the page the reader is on.
- N5. `/research` without a trailing slash returns 404 on the preview
  server. Not checked on GitHub Pages.
- N6. The drone racing meta line wraps to two lines on Home at 1440.
- N7. Two "other" projects (continuum origami robot, racing survey) have no
  graph node, so their pages have no local graph and their cards do not
  light a node. Graph corrections are owed by the owner.
- N8. The topic "Failure detection" appears as a node and as a chip on the
  two human-robot interaction papers. It names the published papers' topic,
  not the draft project. No draft id, title or claim text is in `dist/`
  (the build's check passed, and a separate scan of the rendered text of 13
  pages found nothing). The owner may want to confirm the topic name.
- N9. The verdict reads "satisfied" before the 4 s window closes (addendum
  6, unchanged).
- N10. The rtamt4ros2 page body is one sentence. Content, not layout.
- N11. Copy scan of rendered text, alt text and labels on 13 pages: no em or
  en dashes, none of the intensifiers the writing rules ban, no placeholder
  text. The public CV was not opened; only its response (200,
  `application/pdf`) was checked.

## 5. What passed

Measured on the built site unless stated.

| Check | Result |
|---|---|
| Idle rotation | 0.105 rad/s on every one of 480 sampled frames; frame interval median 16.7 ms, maximum 16.8 ms |
| Release | no inertia; idle rate back on the next frame |
| Pitch recovery | fitted rate 1.50 per second, back to -0.28 within 0.0005 rad after 5 s |
| Layout shift | cumulative 0.00013 at 1440 and 0.00022 at 1024 over 155 s, all from the verdict word changing width |
| Resting-label overlap | 0 frames with two shown labels intersecting over a full rotation at rest pitch, and over a full turn held at pitch +0.44 and -0.98, at both viewports; 0 labels on the intro or caption; 0 clipped by the view |
| Node fade | settles to 0.12 in 133 to 180 ms; row tint 184 ms |
| Turn to front | 90% in 334 ms for all four rows |
| Monitor loop | A 4.0 s, hold 1.2 s, B 4.0 s with the flip 2.54 s in, hold 1.8 s; verdict word, colour and readout change on the same frame; trace fades in over about 200 ms |
| Sphere geometry | 33 nodes, 96 dust points; R = 208 at 1440 by 900, 152 at 1280 by 720, 165 at 1024 by 768, 144 at 1024 by 700 |
| Home layout | pane 533 px at 1440 (37vw); thread rows 242, 141, 182, 127 px, Research ends at y = 871 (addendum: 875) |
| Type and tokens | computed fonts match section 2.2; three self-hosted font files load; no third-party request on any page |
| Navigation | every item from six page types at five viewports lands on the right URL; CV returns a PDF |
| Rows and cards | 16 of 16 row and card clicks on Home and Research index land on the project page |
| Sphere nodes | 14 of 14 linked nodes open the right page; publication targets get the wash; click at desktop and tap at tablet work |
| Redirects | 27 of 27 old URLs land on a page that exists, with hash targets present |
| History | back restores scroll position and a spinning sphere; forward works |
| Keyboard | every link reachable; rings visible in the right colour per surface; focused elements in view once smooth scrolling settles |
| Reduced motion | no spin, no turn, monitor static on the violated frame, row hover still lights a far-side node at full opacity, drag still rotates |
| No script | still sphere with six labels and working node links at four widths; monitor on the violated frame |
| Publications | nine entries, Specola preprint present, two "To appear" rows with no year |
| Teaching | Beaver Works entry links to the drone racing page |
| 404 | matches spec 5.6 |
| Reads as a sphere | yes: limb, fixed light, dust and depth fade all present (`qa/round-1/pane-1440-2x.png`) |
| Ten-second test | at 1440 by 900 the name, the statement, the monitor figure and all four claims are on the first screen |

## 6. Spec amendments made by this review

These change the design documents; the instructions above are the binding
text until a second addendum folds them in.

1. Addendum 4.6: the small monitor step starts under 340 px, not 300 (B3).
2. Spec 8.5: turn-to-front rate 5 per second, and only the focused label
   shows during a turn (S1).
3. Spec 8.7: "already shown" rank term 20, plus the dwell rule (S2).
4. Spec 7.1 and 5.3: no graph fallback in the media slot of a project page
   (S7).
5. Spec 5.2: tile rows use a 320 px media column on the index; "Other
   projects" is four columns at 1100 px and up (S8, S9).
6. Spec 3 and 8.4: the pane stays sticky down to 560 px of height, with the
   caption hidden between 560 and 699 px (S12).
7. Addendum 3: tile labels are cut at 24 characters (S14).

## 7. Files

- `qa/round-1/*.png`: screenshots named in the findings, plus page captures
  at 1440 and phone width.
- `qa/round-1/sphere-1440x900.mp4`, `sphere-1024x768.mp4`: the motion
  sessions (rest, full rotation, drag and release, pitch sweeps, row hover,
  node hover, monitor loop, scroll), re-encoded from Playwright's WebM.
- `qa/round-1/data/`: `walk.json`, `motion.json`, `extra.json`,
  `extra2.json`.
- `qa/round-1/tools/`: the four scripts. They expect `playwright-core`
  resolvable and Chrome at `/usr/bin/google-chrome`.
