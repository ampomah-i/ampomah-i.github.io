# Acceptance review, round 2

Date: 2026-12-14. Plan Task 8, round 2, on branch `astro` at `ea277cd`.
Judged against `design-spec.md`, `design-spec-addendum-1.md`, the round 1
instructions in `qa-round-1.md` and the mockups in `mockups/`. The round 1
amendments are now folded into `design-spec-addendum-2.md`. Screenshots, two
session videos, raw data and the scripts are in `qa/round-2/`.

## Verdict

Accepted. Nothing blocks. All three round 1 blocking findings and all sixteen
should-fix findings measure as fixed in headed Chrome. Two new should-fix
items and five new notes are open; none of them stops a reader from using the
site, and each has a one-line or small instruction below.

| Severity | Round 1 | Fixed | Open from round 1 | New in round 2 | Open now |
|---|---|---|---|---|---|
| Blocking | 3 | 3 | 0 | 0 | 0 |
| Should fix | 16 | 16 | 0 | 2 | 2 |
| Note | 11 | 2 | 9 (skips accepted) | 5 | 14 |

The two new should-fix items are S17 (a tablet layout fault that round 1
missed; it was already present at `26510ab`) and S18 (a small leftover of the
S1 fix).

## 1. How the review was run

| Step | Command or tool | Result |
|---|---|---|
| Build | `ASTRO_TELEMETRY_DISABLED=1 npm run build` | 13 pages, draft check passed (62 files, 3 terms) |
| Unit | `node --test src/lib/ scripts/` | 44 tests, 44 pass |
| Gate | `npx playwright test` | 242 passed, 43 skipped, 13.4 min |
| Old source | round 1 source (`git archive ebf2261`) with the `ea277cd` tests, in a scratch directory: `npx playwright test tests/qa-round-1.spec.ts tests/sphere-qa.spec.ts tests/sphere.spec.ts -g "<finding ids>"` | 55 failed, 0 passed, 17 skipped |
| Preview | `npx astro preview --host 127.0.0.1 --port 4333 --ignore-lock` | served `dist/` |
| Walk | `DISPLAY=:1 node qa-walk.mjs` | 13 pages at 6 viewports, links, redirects, keyboard, reduced motion, no script |
| Motion | `DISPLAY=:1 node qa-motion.mjs` | video and per-frame samples at 1440 by 900 and 1024 by 768 |
| Layout | `node qa-extra.mjs`, `node qa-new.mjs` | monitor widths, short panes, index grid, project pages, narrow phones, focus rings, Tab order |
| Pointer | `node qa-extra2.mjs`, `node qa-park.mjs`, `node qa-nudge.mjs` | selection, touch drag, parked pointer |

Browser: headed system Chrome 158 on `DISPLAY=:1`, driven by `playwright-core`
from a scratch directory. WebGL reports `ANGLE (NVIDIA Corporation, NVIDIA
GeForce RTX 5090/PCIe/SSE2, OpenGL 4.5.0)`. `xvfb-run` was not used. Nothing
was installed in the repository.

Walk viewports: 1440 by 900, 1366 by 768, 1024 by 768, 768 by 1024, 390 by
844 and 360 by 800.

Every finding below was re-measured on the built site. The diff and the new
tests were read only to judge the tests.

Limits of this review:

- Motion was judged from per-frame samples, timed screenshots and the
  recorded video. Nobody watched the live display.
- Touch was exercised through Chrome's touch emulation (CDP
  `Input.dispatchTouchEvent`), not on a physical touch screen.
- Safari and Firefox were not run. No screen reader session was run.
- Both URL forms (`/research/` and `/research`) return 200 on the local
  preview. The deployed GitHub Pages host was not exercised.
- The "old source" run shows that each new test fails on the round 1 code.
  It ran while the page walk was using the same machine, so the timing tests
  in it (S1, S2) ran under some load. Their failure messages match the round
  1 defects (a 283 ms label flash, seven labels shown during a turn), so the
  load is unlikely to be the cause, but that was not separated.

## 2. Blocking

None.

### Round 1 blocking findings, re-measured

| Id | Round 1 | Round 2 measurement | State |
|---|---|---|---|
| B1 | A drag selected the label text | After a 180 px drag and after a drag from the sphere up into the introduction, `getSelection().isCollapsed` is true with zero ranges; computed `user-select` is `none` on `.sphere` and `.s-label` (`data/extra2.json`, `b1-after-drag-1440.png`) | Fixed |
| B2 | A 160 px touch swipe from the disc gave 3.3 degrees | A 160 px swipe gives 51.8 to 51.9 degrees starting on `.s-ball` and on a linked node, at 768 by 1024 and 1024 by 768. Pitch stays at -0.28, the page does not navigate, nothing is selected. A vertical swipe scrolls the page 145 px and does not start a drag (`data/extra2.json`, `data/extra.json`) | Fixed |
| B3 | The monitor card clipped its verdict between 299 and 327 px | No clipped or overlapping text at any sampled width: every 2 px from 320 to 428 and from 760 to 868, every 20 px between and up to 1100, on Home, the index and the Specola page. The small step now holds for cards under 340 px; the smallest gap between formula and verdict is 17 px (235 px card at 1024 by 768) (`data/new.json` `monSweep`, `data/extra.json`, `b3-monitor-768.png`, `b3-monitor-340.png`) | Fixed |

The expected yaw for B2 is 160 px less the 8 px that crosses the threshold,
times 0.006 rad per px, which is 52.3 degrees.

## 3. Should fix

### Round 1 should-fix findings, re-measured

| Id | Round 1 | Round 2 measurement | State |
|---|---|---|---|
| S1 | 46 label events in a 2.6 s turn | During the turn only the focused label is shown; the neighbours appear once the turn has settled (650 to 800 ms). Events over the 2.6 s window that includes leaving the row: 10 to 23. 90 percent of the turn takes 467 ms (was 334 ms), in line with rate 5 per second. See S18 for a leftover (`s1-turn-labels.png`, `data/motion.json` `rows`) | Fixed |
| S2 | 5 flashes at 1440 and 12 at 1024 per rotation | No show under 500 ms and no gap under 600 ms in a 62 s rotation at either size. Shortest show 1001 ms; shortest gap 600 ms at 1440 and 601 ms at 1024. Events 72 at 1440 and 86 at 1024 in this review's run (70 and 85 in the suite's). Zero frames with two fully shown labels overlapping. See N12 (`data/motion.json` `sweep`, `data/suite-labels-*.json`) | Fixed |
| S3 | A node arriving under a parked pointer froze the sphere | Pointer parked at four heights for 20 s each, at both sizes. Nodes passed under it for 174 to 241 frames (Specola, Python and others); zero stalled frames and no highlight. Moving the pointer onto a node still highlights it and holds the sphere; a 1 px nudge after a node arrives does the same (`data/park.json`) | Fixed |
| S4 | 3.44 degree jump when a drag started | Yaw change is 0 for the first 6 px, then 0.344 degrees per px. A 112 px drag gives 36.44 degrees against 36.44 expected. No frame step over 0.045 rad in the drag sample (`data/new.json` `pointer`) | Fixed |
| S5 | Ragged ring around a wrapped row link | The row or card carries one 2 px ring at 2 px offset; the link inside has none. Lead row, compact row and card checked; none is clipped by an ancestor (`s5-focus-rings.png`) | Fixed |
| S6 | Tab visited 14 nodes before the introduction links | Order is skip link, five navigation links, CV (PDF), Google Scholar, GitHub, Email, then the 14 nodes, then the content (`data/new.json` `tabOrder`) | Fixed |
| S7 | Project pages showed the graph twice | Zero graphs in the main column and one in the aside on all six pages that have a graph; the two pages without neighbours show none (`s7-rtamt4ros2-1440.png`) | Fixed |
| S8 | Index tile rows were 547 px slabs | Tile column is 320 by 180 at 768 px and up; both rows keep their description (`data/new.json` `index`) | Fixed |
| S9 | Orphan card and an 11 px offset | Four columns at 1100 px and up, two from 768 to 1099. All meta lines in a row share one top; all four cards are 357 px tall at 1440 (`s9-index-cards-1100.png`). See N13 | Fixed |
| S10 | Claim printed twice; crumb hid the context | No prose paragraph repeats the lede on any of the eight pages. Crumbs read "Class project · 2024", "Teaching · MIT BWSI · 2024 to present" and "Survey · 2023". The drone page shows its summary (`s10-drone-racing-1440.png`) | Fixed |
| S11 | Aside 32 px above the prose | Prose top and aside top are both 421 px on the measurement page; the same holds for rtamt4ros2 and soft origami (`s11-measurement-1440.png`) | Fixed |
| S12 | Pane unpinned under 700 px | Sticky at 699, 680, 650, 600 and 560 px of height: after a 500 px scroll the pane top stays at 0. Caption hidden from 560 to 699. Relative 700 px block at 559. The disc clears the introduction by 30 px and the pane bottom by 26 px at every height; no label sits on the introduction or outside the pane. Measured R is in addendum 2, section 6 (`s12-short-panes-560-600-650.png`, `data/new.json` `short`) | Fixed |
| S13 | Home marked "About" current | No `aria-current` on `/` or `/#about`; inner pages mark their own section | Fixed |
| S14 | Tile ellipsis clipped | Longest tile label ends 194 px into a 208 px tile ("Frontiers in Robotics an…") | Fixed |
| S15 | Sideways scroll under 376 px | No horizontal overflow on 13 pages at 360 and 320 px, with and without mobile emulation, and at 375, 390, 399 and 400. Layout width equals the device width in every case. At 360 the navigation fits one row at 13 px; at 320 it wraps to two rows (`s15-home-360.png`, `s15-home-320.png`) | Fixed |
| S16 | Standalone links 16 to 22 px tall | The link classes named in round 1 are all 24 px or taller at 390 by 844. See N14 for links the instruction did not name (`data/new.json` `narrow`) | Fixed |

### S17. The page graph fills the column on tablet, with labels near 28 px

- Page and viewport: every project page that has a graph, 768 by 1024 (any
  width from 768 to 1023).
- Expected: spec 7.1, a 340 px graph in the aside with 13 px labels.
- Seen: under 1024 px the aside drops below the main column and the graph
  stretches to the column width: 689 px wide on the Specola and soft origami
  pages, 704 px on rtamt4ros2. The SVG scales with it, so the 13 px labels
  draw at about 28 px (13 px times 665 over 308, computed from the measured
  widths, not read from the page) and the graph is taller than the prose.
  This was present in round 1 (`qa/round-1/data/walk.json` has the same 689
  px aside); round 1 missed it.
- Screenshot: `qa/round-2/s17-local-graph-768.png`,
  `walk-768x1024-pages.png`.
- Instruction: `.cols aside .local { max-width: 340px; }`. Add a browser
  check at 768 by 1024 that the graph is at most 340 px wide.

### S18. The focused label blinks once as a turn starts

- Page and viewport: Home, 1440 by 900 and 1024 by 768, pointing at a row
  whose node is on the far side.
- Expected: round 1 S1, only the focused label during the turn, shown once.
- Seen: the focused label appears on the first frame, disappears, and comes
  back: Specola shown 134 ms, hidden 50 ms; soft origami shown 50 ms, hidden
  167 ms (at 1024: shown 17 ms, hidden 267 ms). The measurement selection
  label is absent for the first 200 to 267 ms. With the 180 ms fade the
  shorter cases barely reach the eye; the 134 ms case does
  (`data/motion.json`, `rows[].shownSeries` and `flicker`).
- Instruction: during a turn, do not place the focused label until the yaw
  error is under 0.6 rad; from then on keep it placed until the turn ends.
  Extend the S1 test: the focused label has at most one show event between
  focus and the end of the turn.

## 4. Notes

### Round 1 notes

| Id | Subject | Implementer | Judgment |
|---|---|---|---|
| N1 | Lead-row monitor is 235 px wide at 1024 by 768 | Skipped | Skip accepted. The size follows addendum 1; all text fits with a 17 px gap. |
| N2 | Labels overlap while cross-fading | Skipped | Skip accepted. Overlap is confined to the 220 ms fade (18 of 3,718 frames at 1440, 58 at 1024); zero frames with both labels fully shown. |
| N3 | Blank band right of the content on wide screens | Skipped | Skip accepted. It needs a wide-screen design decision from the owner, not a fix. Still open as a question. |
| N4 | Specola chip linked to its own page | Fixed | Verified: the chip for the current project is a `span`; zero self-links on all project pages. |
| N5 | No-trailing-slash URLs gave 404 on preview | Fixed locally | Verified: 22 of 22 URL forms return 200; the slashless Specola page loads its styles and images. The deployed host is unverified. |
| N6 | Drone meta line wraps | Skipped | Skip accepted. It no longer wraps at 1440; it wraps to two lines at 360 and in a 253 px card, which reads fine. |
| N7 | Two projects have no graph links | Skipped | Skip accepted. Owner input needed. |
| N8 | "Failure detection" topic label | Skipped | Skip accepted. Owner to confirm the topic name may be public. The draft project's id and title are absent from `dist/` (`grep -rlE` over `dist/` returned nothing; the build's draft check passed). |
| N9 | "satisfied" shows before the window closes | Skipped | Skip accepted. It is the owner's brief. |
| N10 | Thin rtamt4ros2 body | Skipped | Skip accepted. With the duplicate graph gone the page is one sentence beside the aside (`s7-rtamt4ros2-1440.png`); it needs owner copy. |
| N11 | CV PDF not opened | Skipped | Skip accepted. The suite checks the PDF response; the PDF's content is still unread by this review. |

### New notes

- N12. A label can blink slowly. The dwell rule removes flashes, but a label
  with no stable room can show for about 1.0 s, hide for about 1.1 s and show
  again: "HRI 2027" did this three times in 7 s at 1440 by 900 and "Python"
  twice at 1024 by 768 in the suite's 62 s runs
  (`data/suite-labels-desktop.json`, `data/suite-labels-tablet.json`). It is
  far calmer than round 1. If the owner notices it, raise the hidden dwell
  from 0.6 s to 2 s.
- N13. At 1024 to 1099 px the index shows "Other projects" as two columns
  with 461 to 498 px thumbnails, larger than the 413 px monitor of the lead
  research row (`n13-index-1024-two-columns.png`). This follows the round 1
  instruction, which is at fault. Four columns from 1024 px would give 218 px
  cards; not rendered, so not pinned here.
- N14. Standalone links outside the S16 list are still under 24 px tall on
  phone: the site name in the bar (19 px), "All research" in the footer (20
  px), "Google Scholar profile" (17 px), the two Teaching links (17 px), the
  Home teaching-row title (19 px) and the publication chips (23.5 px). Each
  has clear space around it, so the WCAG 2.2 spacing exception may apply;
  that was not checked target by target.
- N15. At 320 px the navigation wraps and the CV pill sits on a second row
  close above the kicker (`s15-home-320.png`). 320 px is under the smallest
  design width (360), and nothing overflows.
- N16. While dragging, labels change without the dwell rule (shows as short
  as 33 ms in the drag sample). That is by design: the scene moves under the
  hand, and no frame had two fully shown labels overlapping.

### Notes on the new tests

- All 55 selected tests fail on the round 1 source and none passes
  (`data/new-tests-on-round-1-source.txt`), so each would have caught its
  finding.
- The S3 test fires a synthetic `pointerenter`. It fails on the old code for
  the right reason, but it does not prove that a real node passing under a
  real pointer is ignored. `qa-park.mjs` measured that directly.
- The S5 test asserts computed outline values, not that the ring is
  unclipped. The screenshots cover that.
- The S2 test's event ceiling (71 and 99) is the round 1 count, so it guards
  against regression only. The dwell assertions are the ones that matter.

## 5. What passed

| Area | Result |
|---|---|
| Console | no errors or warnings on any page at six viewports other than the expected 404 response on the not-found page |
| Network | no request leaves the site origin |
| Horizontal overflow | none on 13 pages at six viewports, plus 320, 375, 399 and 400 px |
| Navigation | 210 navigation checks pass; CV returns a PDF |
| Rows and cards | 96 of 96 row and card links land on the expected page |
| Sphere nodes | every linked node opens its page or publication anchor; anchors land lit and in view |
| Redirects | 27 of 27 legacy URLs redirect; six slashless forms return 200 |
| History | back restores scroll position and a spinning sphere; forward works |
| Keyboard | every link reachable; focused elements in view once smooth scrolling settles |
| Reduced motion | no spin, no turn, monitor static on the violated frame, row hover still lights its node, drag still rotates |
| No script | still sphere with six labels and working node links at four widths; monitor on the violated frame |
| Idle motion | 0.105 rad per second, 16.7 ms median frame, 16.8 ms p95 at both sizes |
| Drag release | pitch recovers at 1.50 per second; idle rate resumes at 0.105 |
| Node hover | far nodes fade to 0.12 in 133 ms; the sphere holds still; the matching row lights |
| Row hover | row tint in 183 ms; turn reaches 90 percent in 467 ms |
| Monitor loop | A runs 4.0 s and holds 1.2 s; B runs 4.0 s, flips to violated at 2.54 s and holds 1.8 s; text fades back in over about 130 ms |
| Layout shift | CLS 0.00013 at 1440 by 900 and 0.00022 at 1024 by 768 |
| Sphere size | R 208 at 1440 by 900, 186 at 1366 by 768, 165 at 1024 by 768, 151 at 768 by 1024 |
| Frame budgets | the suite's 28 traces pass their unchanged budgets |
| Draft project | absent from `dist/` |

## 6. Spec amendments

The seven amendments from round 1, and the other behaviour that shipped in
`ea277cd`, are now in `design-spec-addendum-2.md`. Two more follow from this
round and are included there as open items: the 340 px cap on the page graph
(S17) and the single show of the focused label during a turn (S18).

## 7. Files

- `qa/round-2/*.png`: screenshots named in the findings, the two page sheets
  (`walk-360x800-pages.png`, `walk-768x1024-pages.png`) and Home at five
  sizes.
- `qa/round-2/sphere-1440x900.mp4`, `sphere-1024x768.mp4`: the motion
  sessions, re-encoded from Playwright's WebM. Marks, in seconds from the
  start: rest 2, full rotation 10, drag 72, release 76, pitch sweeps 81, row
  hover 97, node hover 114, monitor loop 129, scroll 153.
- `qa/round-2/data/`: `walk.json`, `motion.json`, `extra.json`,
  `extra2.json`, `new.json`, `park.json`, the suite's label event logs,
  `suite-summary.txt` and `new-tests-on-round-1-source.txt`.
- `qa/round-2/tools/`: the seven scripts. They expect `playwright-core`
  resolvable and Chrome at `/usr/bin/google-chrome`.
