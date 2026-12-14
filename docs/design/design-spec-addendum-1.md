# Design spec, addendum 1

Date: 2026-12-13. Amends `design-spec.md` after four owner decisions. Where
this addendum and the spec disagree, the addendum wins. Sections the addendum
does not name are unchanged.

## 1. What changed

1. Specola is public (arXiv:2610.35730, code at
   `github.com/specola-eval/specola`) and is the lead research thread. Its
   copy is the entry already in `src/data/projects.yaml`.
2. The measurement selection project may appear at the level of detail in
   the CV and no further. It is a research thread again, under the rules in
   section 2.3.
3. Drone racing is teaching work, not a side project (section 2.4).
4. Home has four research threads (section 2).
5. A new component, the monitor figure, fills Specola's media slot on Home
   and leads the Specola project page (section 4).

This replaces spec section 1.4, first bullet (the project is no longer kept
off the site) and spec section 10, item 1.

## 2. Home with four threads

Mockups: `mockups/home-4.html`, `home-4-1440x900.png`, `home-4-1280x720.png`,
`home-4-1024x768.png`, `home-4-390x844.png`, `home-4-1440-full.png`,
`home-4-390-full.png`.

### 2.1 Order

1. Specola (lead row)
2. rtamt4ros2
3. Soft origami robots
4. Measurement selection

The first two carry the homepage statement, in order of weight. The third has
the one measured result. The fourth has no media and no result, so it closes
the list. Order comes from file order in `projects.yaml`; the file is in a
different order today (soft origami robots is third, measurement selection is
absent).

### 2.2 Layout changes

The four-thread layout in spec section 5.1 did not hold with real copy: the
row with a result line is taller than the spec assumed, and the section ended
at y = 944 on a 900 px screen. Three changes bring it back:

- **Compact row media column is 208 px**, not 240 px:
  `grid-template-columns: 208px minmax(0, 1fr)`.
- **In a compact row the `Result` label sits inline** before the result text
  (`display: inline; margin-right: 8px`), not on its own line. Lead rows keep
  the label on its own line.
- **Text-only compact row.** A thread with no video, no image and fewer than
  two graph neighbours has no media column: `grid-template-columns:
  minmax(0, 1fr)`, the body spanning the full row. Measurement selection is
  the only such thread today.

Also new in a row:

- **Status line.** A project may carry `status` (new optional field). It
  renders as a meta line (`--t-meta`, uppercase, letter-spacing 0.05em,
  `--ink-3`) after the claim, with no accent bar, so it cannot be mistaken
  for a result. Only measurement selection has one: "Manuscript in
  preparation".
- **Lead row description.** When the claim is longer than 110 characters the
  lead row omits the description, so the body stays about as tall as the
  media. Specola's claim is 148 characters.

Measured on the mockup (`mockups/src/tools/render-addendum-1.mjs`):

| Viewport | Row heights (px) | Research ends at y | In the first screen |
|---|---|---|---|
| 1440 by 900 | 246, 141, 182, 127 | 875 | all four threads |
| 1280 by 720 | 217, 141, 182, 127 | 846 | three threads; the third ends at about y = 714 (computed from the row heights), the fourth is below the fold |
| 1024 by 768 | 208, 141, 251, 127 | 906 | two threads whole, the third cut |

So the layout holds at 1440 by 900 and does not show all four at 1280 by
720. Fitting four in 720 px would need rows too small to read, so it is left
as it is: the lead thread and two more are in view, and the fourth is one
scroll step away.

The thread table in spec section 5.1 now reads: one thread, one lead row; two
threads, two lead rows; three or four threads, one lead row and then compact
rows; five or more, the first four.

### 2.3 What may be said about measurement selection

Wording is limited to the CV (`cv/main.tex`, lines 135 to 138). Use this copy
and add nothing to it:

| Field | Value |
|---|---|
| `id` | `measurement-selection` |
| `title` | Measurement selection by eigenvalue optimization |
| `tier` | `research` |
| Kicker (derived) | Optimization |
| `claim` | Eigenvalue optimization for measurement selection on problems with more than 100,000 variables. |
| `summary` | E-optimality criteria, budget constraints on size, weight and power, and convex relaxations with branch-and-cut. |
| `status` | Manuscript in preparation |
| `body` | Eigenvalue optimization and E-optimality criteria applied to large-scale measurement selection problems with more than 100,000 variables, where greedy algorithms scale poorly and are suboptimal. The framework takes additive budget constraints (size, weight, power) and heterogeneous sensing models through factor graphs. Convex relaxations with branch-and-cut give tight bounds, and solutions are extracted from the relaxed problems. A manuscript is in preparation. |
| `result`, `video`, `image`, `links` | none |

No result number, no figure of results, and no project codename, on any
page. Its project page shows the title, claim, body, status line and local
graph, and has no media slot. Its graph node is `measurement-selection`,
titled "Measurement selection", kind `project`, linked to `optimization`
only.

### 2.4 Drone racing as teaching work

Facts: `cv/main.tex`, lines 202 to 207.

- Card meta line: "Teaching · MIT BWSI · 2024 to present" (`context`:
  "Teaching · MIT BWSI"; the year text is "2024 to present").
- Summary: "The drone platform and course projects for Autonomous Air
  Vehicle Racing: ROS 2, PX4 and a Raspberry Pi companion computer."
- New graph node: `bwsi-air-vehicle-racing`, titled "MIT BWSI Air Vehicle
  Racing", kind `class`, linked to `drone-racing`.
- The "Other projects" sub-label becomes "Class and teaching projects".
- On the Teaching page, the Beaver Works entry links to the drone racing
  project page.

The CV spells the institute "Beaverworks"; the site has used "Beaver Works".
The owner has not said which is right.

### 2.5 The sphere on the new graph

The mockup graph has 33 nodes: the 27 of the spec plus `specola`,
`specola-2026`, `mujoco`, `isaac-lab`, `measurement-selection` and
`bwsi-air-vehicle-racing`. Four nodes are featured. Nothing in spec section 8
changes; the orientation and the starting yaw follow from the same rules, and
Specola, as the first featured node, starts facing the viewer.

Label sweep on this graph, 16 yaw angles per viewport: 0 overlapping pairs at
1440 by 900 (5 to 6 labels), 1280 by 720 (5 to 6) and 1024 by 768 (5). Same
limits as the spec's sweep: rest state and rest pitch only.

## 3. Local-graph tile

The media-slot fallback in spec section 7.1 (a thread with no video and no
image shows its local graph) is now rendered, in the rtamt4ros2 and soft
origami rows of `home-4-1440x900.png`. Its pinned form:

- Box: 16:9, `--ground`, radius 8 px, content centred.
- SVG: viewBox `0 0 240 135`, `width: 100%`, `max-width: 300px`.
- Own node: circle at (22, 67), radius 6, fill `--accent`.
- At most four neighbours, in the order of spec section 6.4. Neighbour i of n
  shown sits at x = 66 and y = 67 + 26 * (i - (n - 1) / 2), or with a "more"
  line at y = 20 + 24 * i. Radius `min(6, 2.2 + 0.75 * degree)`, fill
  `--node`.
- Labels: 12 px sans, fill `#e2e2e2`, starting at x = 80, baseline 4 px below
  the circle centre. A label longer than 28 characters is cut at 28 with an
  ellipsis. This is the one place a label may be cut; the full local graph on
  the project page never cuts.
- Edges: `M22 67 C44 67 44 y 66 y`, stroke `--edge`, width 0.9.
- When neighbours are left out: a last line "+ n more" at x = 80, y = 120,
  fill `--hero-ink-3`.
- The tile is not a link by itself; the row link covers it.

## 4. Monitor figure

Mockups: `mockups/monitor.html` (three sizes on one sheet),
`monitor-satisfied-1440.png`, `monitor-violated-1440.png`,
`monitor-satisfied-390.png`, `monitor-violated-390.png`; in context,
`home-4-1440x900.png`, `mockups/specola.html`, `specola-1440x900.png` and
`specola-390x844.png`. Reference code: `mockups/src/monitor.js`,
`monitor.css`, `p-monitor.html`.

### 4.1 What it shows

An online monitor on one specification, on a looping synthetic trace:

- the signal `dist`, the gripper-to-object distance in metres, drawn left to
  right over a fixed 4 s time axis with a playhead;
- the threshold 0.05 m as a dashed line, with the forbidden region above it
  tinted;
- the formula, `G[0,4] (dist < 0.05)`: always, over the next 4 s, the
  distance stays under 5 cm. A robot holding an object satisfies it; a slip
  violates it;
- the robustness ρ of that formula on the trace so far, plotted beneath, in
  the accent colour while positive and the warning colour once negative;
- a verdict label, "satisfied" or "violated", and a numeric readout of ρ.

It is an illustration. The card says so at every size, and the long caption
says "not a recorded run".

### 4.2 Scripted signal

Two episodes of 4 s each, sampled at 60 Hz: 241 samples, `t = i / 60` for
i = 0 to 240.

```
distA(t) = 0.024 + 0.006 sin(2π · 0.9 t) + 0.003 sin(2π · 2.3 t + 1)
distB(t) = distA(t) + 0.06 · smooth((t − 2.2) / 0.9)
smooth(u) = u² (3 − 2u), with u clamped to [0, 1]
```

Episode A is a steady hold. Episode B is the same hold with a slip that
starts at 2.2 s.

### 4.3 Robustness

The quantitative semantics of `G[0,4] (dist < c)` at time 0 is the minimum
over the window of `c − dist`. On the trace seen so far:

```
ρ[i] = min over j ≤ i of (0.05 − dist[j])
```

computed as a running minimum over the samples of section 4.2. The plotted
line is exactly this array, so it is the true robustness of the plotted
signal for the part of the window already seen, and at t = 4 it is the
robustness of the formula. It never rises.

Before t = 4 a positive ρ means "not violated so far", not a final verdict;
the label still reads "satisfied" by the owner's brief, and the project-page
caption carries the qualifier ("the smallest margin so far").

Values, from `node -e` on these formulas:

| Episode | Largest distance | Final ρ | First negative sample |
|---|---|---|---|
| A | 0.0328 m | +0.0172 | none |
| B | 0.0924 m | −0.0424 | i = 153, t = 2.55 s |

Put the two `dist` functions and the running minimum in one pure module,
`src/lib/monitor.ts`, imported by both the server render and the client
script, so there is one source for the numbers. Suggested unit tests: ρ is
non-increasing; `ρ[i]` equals the minimum of `0.05 − dist[0..i]`; episode A
never goes negative; episode B first goes negative at sample 153.

### 4.4 Loop

Playback is real time and linear: one second of trace per second.

| Loop time, seconds | Phase | `data-episode` | `data-state` |
|---|---|---|---|
| 0.0 to 4.0 | episode A draws | `a` | `running` |
| 4.0 to 5.2 | hold on A's last frame | `a` | `hold` |
| 5.2 to 9.2 | episode B draws; the verdict flips at loop time 7.75 | `b` | `running` |
| 9.2 to 11.0 | hold on B's last frame | `b` | `hold` |

Loop length 11.0 s. At the start of an episode the trace group fades in over
200 ms with `--ease`. The verdict text, its colour and the readout colour
change in the same frame as the first negative sample, with no transition.
The playhead is hidden during a hold. Advance by elapsed time and clamp one
step to 50 ms.

### 4.5 Structure

A `figure` with three rows, `grid-template-rows: auto minmax(0, 1fr) auto`:

1. **Head**: flex, space-between. Left, the formula in mono, `--hero-ink`.
   Right, the verdict: a 7 px round dot and the word, both in the current
   colour.
2. **Plot**: a box with 1 px `#3a3a3a` top and bottom borders, holding one
   SVG stretched to fill it (`viewBox="0 0 400 160"`,
   `preserveAspectRatio="none"`, every shape with
   `vector-effect: non-scaling-stroke`), and three HTML labels positioned
   over it so text never scales: "dist (m)" at top left, "0.05" at the right
   just above the threshold (`top: calc(31.25% − 15px)`, in `--warn`), and
   "robustness ρ" at bottom left.
3. **Foot**: a `figcaption`, flex, space-between. Left, "**Fig. 1** ·
   illustration, synthetic data". Right, the readout "ρ = +0.017".

SVG coordinates:

| Element | Geometry | Style |
|---|---|---|
| Time axis | `x = 100 t`, t from 0 to 4 | |
| Signal scale | `y = 96 − 920 · dist` (0.10 m at y = 4, 0 at y = 96) | |
| Forbidden region | rect x 0, y 4, width 400, height 46 | fill `--warn`, opacity 0.08 |
| Threshold | line at y = 50 | stroke `--warn`, 1 px, dash 4 3, opacity 0.75 |
| Panel separator | line at y = 102 | stroke `#3a3a3a`, 1 px |
| Robustness scale | `y = 104 + 675 · (0.03 − ρ)` (+0.03 at y = 104, −0.05 at y = 158) | |
| Zero line | line at y = 124.25 | stroke `--edge`, 1 px |
| Signal | polyline through samples 0 to i | stroke `#e2e2e2`, 1.6 px, round joins |
| ρ while positive | polyline through samples 0 to min(i, 153) in B, 0 to i in A | stroke `--accent`, 1.8 px |
| ρ once negative | polyline through samples 152 to i | stroke `--warn`, 1.8 px |
| Playhead | vertical line at the current x, y 0 to 160 | stroke `#8a8a8a`, 1 px |

The readout shows three decimals with an explicit sign and the minus sign
U+2212: "ρ = +0.017", "ρ = −0.042".

### 4.6 Sizes

The card is `aspect-ratio: 16 / 9` with `min-height: 150px`, radius 8 px,
background `--ground`, base type `400 12px/1.3 var(--mono)`,
`container-type: inline-size`. It fills its slot. Measured slot sizes:

| Where | Viewport | Card (px) |
|---|---|---|
| Home lead row | 1440 by 900 | 395 by 222 |
| Home lead row | 1280 by 720 | 343 by 193 |
| Home lead row | 1024 by 768 | 242 by 150 |
| Home, phone | 390 by 844 | 350 by 197 |
| Project page | 1440 by 900 | 724 by 407 |
| Project page | 1024 by 768 | 548 by 308 |
| Project page, phone | 390 by 844 | 350 by 197 |

Three type steps by container width:

| Container | Head | Plot side margin | Overlay labels | Foot |
|---|---|---|---|---|
| under 300 px | 11 px, padding `7px 10px 5px` | 10 px | hidden | 10.5 px, padding `5px 10px 6px`, text "Fig. 1 · synthetic" |
| 300 to 599 px | 12 px, padding `9px 12px 7px` | 12 px | 10.5 px | 10.5 px, padding `6px 12px 8px`, text "Fig. 1 · illustration, synthetic data" |
| 600 px and up | 14 px, padding `14px 18px 10px` | 18 px | 12 px | 12 px, padding `9px 18px 12px`, same text |

The word "synthetic" is on the card at every size.

### 4.7 Colour

One new token, added to the dark-surface group:

```css
--warn: #ff8a65;   /* violated verdict, negative robustness, threshold */
```

Contrast, computed with the WCAG formula: `--warn` on `--ground` 7.20, on
`--ground-raised` 6.54; `--accent` on `--ground` 6.14. `--warn` against
`--accent` is 1.17, so the two differ in hue and hardly in lightness. That is
acceptable only because the state is also carried by the verdict word, the
sign in the readout and the line dropping below the zero line; do not remove
any of those three.

The warning colour is used on dark surfaces only.

### 4.8 Behaviour

- **Server render and no script.** The page ships the final frame of episode
  B: full signal, ρ ending at −0.042, verdict "violated", `data-state="static"`.
  It is the frame that shows the point of the work.
- **Script.** On mount it draws that same frame, then starts the loop from
  loop time 0 when the card first comes into view.
- **Off screen.** An `IntersectionObserver` with threshold 0.25 stops the
  animation frame loop when the card leaves view or the tab is hidden, and
  resumes from where it stopped.
- **Reduced motion.** The loop never starts. The static frame stays.
- **Budget.** The mockup script is 38 lines, including the signal and the
  robustness. No dependency, no canvas.
- **Accessibility.** The figure has `role="img"` and an `aria-label` that
  describes it in one sentence; the SVG is `aria-hidden`. Do not make the
  verdict a live region: it would announce every 5 s.

### 4.9 Test hooks

On the `figure` element:

| Attribute | Values |
|---|---|
| `data-monitor` | present; the selector |
| `data-verdict` | `satisfied` or `violated` |
| `data-rho-sign` | `pos` or `neg` |
| `data-rho` | ρ to three decimals with an ASCII minus, for example `0.017`, `-0.042` |
| `data-episode` | `a` or `b` |
| `data-state` | `static`, `running` or `hold` |

Text hooks: `.m-verdict` holds the verdict word, `.m-rho` the readout,
`.m-formula` the formula.

Assertions a browser test can make:

1. With JavaScript off, and separately under reduced motion: `data-state` is
   `static`, `data-verdict` is `violated`, `data-rho-sign` is `neg`,
   `data-rho` is `-0.042`, and `.m-verdict` reads "violated". One second
   later nothing has changed.
2. With motion on, polling for 12 s: `data-verdict` is seen as `satisfied`
   and later as `violated`.
3. At every poll: `data-verdict` is `violated` exactly when `data-rho-sign`
   is `neg`, and `.m-verdict` text equals `data-verdict`.
4. While `data-episode` is `a`, `data-rho-sign` is never `neg`.
5. Scrolled out of view, `data-rho` is identical one second apart.
6. At 390 px wide the card's text does not overflow the card.

### 4.10 Captions and figure numbers

- On Home the card's own foot line is the whole caption.
- On the Specola page a caption sits 8 px below the card, in the clip
  caption style: "Fig. 1. An online monitor on one specification: the
  gripper-to-object distance must stay under 5 cm for 4 s. Robustness is the
  smallest margin so far. Illustration with synthetic data, not a recorded
  run."
- On a page that has the monitor figure, the local graph is "Fig. 2". On
  every other project page it stays "Fig. 1".

### 4.11 Where it goes

`Project` gains an optional `figure: 'monitor'`. The media slot order of
spec section 7.1 becomes: cleared video, then `figure`, then image, then the
local-graph tile. Only Specola sets it. When a cleared Specola clip exists
the clip takes the slot on Home, and the monitor figure stays on the project
page below the clip.

## 5. What the implementer must change or add

1. `projects.yaml`: reorder the research entries to the order in section
   2.1; add the measurement selection entry (section 2.3); update the drone
   racing entry (section 2.4); set `figure: monitor` on Specola. The schema
   needs the optional fields `status` and `figure`.
2. `graph.yaml`: add `measurement-selection` and `bwsi-air-vehicle-racing`.
3. `tokens.css`: add `--warn`.
4. `src/lib/monitor.ts` with its tests, the `Monitor` component and its
   client script (section 4).
5. The compact-row changes, the status line and the text-only row
   (section 2.2), and the local-graph tile (section 3).
6. The draft check must stop treating the measurement selection title as a
   draft title, and keep guarding the other draft.

## 6. What is not settled

- The monitor figure has been judged from four still frames. Whether the
  loop reads well in motion (speed, the length of the holds, the fade) is
  for Task 8.
- The specification in the figure is a plain example chosen to read at a
  glance. It is not taken from the Specola paper, and the owner has not
  confirmed that it is the example he wants shown under Specola's name.
- The verdict reads "satisfied" before the window closes. A reader who knows
  STL may object that the formula is not yet decided. The caption qualifies
  it on the project page; the Home card does not.
- Four threads do not all fit at 1280 by 720 (section 2.2).
- "Beaver Works" or "Beaverworks" (section 2.4).
- The measurement selection copy in section 2.3 is this document's wording of the
  four CV lines. The owner has not read it.
