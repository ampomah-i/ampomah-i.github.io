# Design spec, addendum 2

Date: 2026-12-14. Amends `design-spec.md` and `design-spec-addendum-1.md`
after the two acceptance rounds (`qa-round-1.md`, `qa-round-2.md`). It records
what shipped on branch `astro` at `ea277cd`, so the spec and the build agree.
Where this addendum disagrees with the spec or addendum 1, this addendum
wins. Sections it does not name are unchanged.

Every number marked "measured" comes from headed Chrome 158 on the built
site; the command and raw data are in `qa/round-2/`.

## 1. What changed

1. The small monitor step covers cards under 340 px (section 2).
2. Turn-to-front is slower and shows one label (section 3).
3. Resting labels have a dwell rule (section 4).
4. A project page never shows its graph in the media slot (section 5).
5. The research index uses a 320 px tile column and a four-column card grid
   (section 5).
6. The pane stays pinned down to 560 px of window height (section 6).
7. Tile labels are cut at 24 characters (section 7).
8. Pointer, keyboard and phone details found in review (sections 8 to 10).
9. Two items are specified here and not yet built (section 11).

## 2. Monitor figure: small step under 340 px

Replaces the 300 px boundary in addendum 1, section 4.6.

The small step applies when the card is narrower than 340 px (`@container
(width < 340px)`): 11 px header, 10 px side margins, axis labels hidden, and
the footer reads "Fig. 1 · synthetic". From 340 px to 599 px the card uses
the 12 px step with axis labels and the full footer; from 600 px the 14 px
step.

Measured: no text clipped or overlapping at any card width from 235 px to
689 px. The tightest case is the 235 px card at 1024 by 768, with 17 px
between the formula and the verdict.

## 3. Turn-to-front

Amends spec 8.5.

- The turn eases at rate 5 per second (was 7): each frame moves the yaw and
  pitch by `1 - exp(-5 dt)` of the remaining error. Measured: 90 percent of
  the turn in 467 ms.
- While the yaw error is 0.05 rad or more, only the focused node's label is
  placed. The neighbours' labels appear when the error falls under 0.05 rad.
- Not yet built: the focused label shows once per turn. See section 11.

## 4. Resting labels: rank and dwell

Amends spec 8.7.

- The "already shown" rank term is 20 (was 2.5).
- Dwell. While the sphere idles, a label that has been shown for less than
  1.0 s is placed before every other candidate, and a label that has been
  hidden for less than 0.6 s is not a candidate.
- Admission. A label that is about to appear is first checked along the idle
  path (yaw rate 0.105 rad per second, pitch recovering at 1.5 per second) at
  0.25, 0.5, 0.75 and 1.0 s ahead. If it has no legal position at any of the
  four, it does not appear and waits the 0.6 s hidden interval.
- The dwell and admission rules apply only while idling. They do not apply
  while a node is focused, during a drag, or under reduced motion.
- Dwell times are counted on the animation frame timestamp.
- The collision rules, the caps of five secondary and eight total labels,
  and the 220 ms cross-fade are unchanged.

Measured over a 62 s rotation: shortest show 1001 ms; shortest gap 600 ms at
1440 by 900 and 601 ms at 1024 by 768; 72 and 86 show or hide events; zero
frames with two fully shown labels overlapping.

Known limit: the admission check samples four future instants. A label with
room for one second and no more can show for about 1 s, hide for about 1 s
and show again (`qa-round-2.md`, N12).

## 5. Project pages and the research index

Amends spec 5.2, 5.3 and 7.1.

### 5.1 Project page

- The media slot holds a cleared video, a figure or an image. With none of
  those it is omitted; the page graph never fills it.
- The page graph appears once, in the aside, on pages whose node has
  neighbours.
- With no media, the prose starts level with the top of the aside.
- The body is omitted when it repeats the claim, which the page head already
  shows as the lede. The drone racing page shows its summary as the body.
- The breadcrumb of an "other" project reads "Research / {context} · {year}"
  (for example "Research / Class project · 2024"). Research threads keep the
  topic kicker.
- A publication's chip for the page the reader is already on is plain text,
  not a link.

### 5.2 Research index

- A thread whose media is the graph tile uses a `320px minmax(0, 1fr)` row
  from 768 px up and keeps its description. Threads with a video, figure or
  the monitor stay lead rows.
- "Other projects" is four columns with a 24 px gap at 1100 px and up, two
  columns from 768 to 1099 px, and the phone card (thumbnail beside text)
  under 768 px. Cards align to the top of their row.

Measured at 1440 by 900: tile 320 by 180; four cards of 282 by 357 with
262 by 164 thumbnails and meta lines on one baseline.

## 6. Pane on short windows

Amends spec 3 and spec 8.4. Removes the 140 px floor on R.

| Window height (at 1024 px wide or more) | Pane | Caption |
|---|---|---|
| 700 px and up | sticky, full height | shown; long form above 800 px |
| 560 to 699 px | sticky, full height | hidden; the SVG keeps its `aria-label` |
| under 560 px | not sticky, a 700 px block that scrolls away | shown |

With the caption hidden the sphere's lower bound is 16 px above the pane's
bottom edge, and only the introduction is excluded from label placement. R
is whatever fits between the introduction and that bound.

Measured R:

| Window | R (px) | Labels at rest |
|---|---|---|
| 1280 by 720 | 151.7 | 6 |
| 1280 by 700 | 142.2 | 6 |
| 1280 by 699 | 168.2 | 6 |
| 1280 by 680 | 159.1 | 6 |
| 1366 by 650 | 155.8 | 6 |
| 1280 by 600 | 120.8 | 6 |
| 1024 by 600 | 122.8 | 5 |
| 1440 by 560 | 112.8 | 5 |
| 1280 by 560 | 101.7 | 5 |
| 1024 by 560 | 103.6 | 5 |

At every height in the table the disc clears the introduction by 30 px and
the pane's bottom edge by 26 px. R grows by 26 px between 700 and 699 px of
height because the caption's room is released there.

## 7. Graph tile labels

Amends addendum 1, section 3.

A neighbour label longer than 24 characters is cut to its first 24
characters plus an ellipsis. Measured: the longest label ends 194 px into
the 208 px tile.

## 8. Sphere pointer rules

Adds to spec 8.5 and 8.6.

- The sphere's text cannot be selected (`user-select: none` on the SVG).
- A drag starts once the pointer has moved 6 px. The movement that crosses
  the threshold is not applied: rotation starts from the crossing point at
  0.006 rad per px. Measured: a 112 px drag turns the sphere 36.44 degrees.
- A touch drag may start on the disc or on a node. A mostly horizontal swipe
  rotates yaw only; a mostly vertical swipe scrolls the page. Measured: a 160
  px swipe turns the sphere 51.9 degrees from either start.
- Hover needs pointer movement. A node that rotates under a pointer at rest
  is not focused and does not stop the idle spin; the next pointer movement
  over it focuses it.

## 9. Keyboard and navigation

Adds to spec 9.

- Tab order on Home: skip link, navigation, the four introduction links, the
  sphere's linked nodes, then the content. The introduction and the caption
  sit above the sphere in the stacking order.
- A focused row or card link draws one ring around the whole row or card (2
  px, `--accent-ink`, 2 px offset). The link itself draws none.
- Home marks no navigation item as current. Inner pages mark their section.
- Every page answers with and without the trailing slash
  (`trailingSlash: 'ignore'`, `build.format: 'directory'`). Internal links
  keep the trailing slash. Verified on the local preview only.

## 10. Phones

Adds to spec 3 and spec 9.

- Under 400 px the navigation uses a 12 px gap and 13 px type and may wrap.
  Measured: one row at 360 px, two rows at 320 px, no sideways scroll on any
  page at either width.
- Under 768 px the standalone text links (row links, "more" links,
  introduction links, DOI links, breadcrumb) carry vertical padding with an
  equal negative margin, so the target is at least 24 px tall and the layout
  does not move.

## 11. Specified here, not yet built

These come from round 2 and are open at `ea277cd`.

1. Page graph width (S17). In the project page aside the graph is at most
   340 px wide at every viewport (`.cols aside .local { max-width: 340px;
   }`). Today it stretches to the column from 768 to 1023 px.
2. Focused label during a turn (S18). The focused label is not placed until
   the yaw error is under 0.6 rad, and from then on stays placed until the
   turn ends. Today it can show, hide and show again in the first 300 ms.

## 12. Open questions for the owner

Carried from the review notes; none blocks.

1. What fills the blank band right of the content on screens wider than
   about 1500 px (N3).
2. Graph links for the two projects that have none (N7).
3. Whether the topic label "Failure detection" may be public (N8).
4. More body copy for rtamt4ros2 (N10).
5. Whether "Other projects" on the index should be four columns from 1024
   px, not 1100 (N13).
