# Review of the robotics site

14 December 2026. I reviewed the production build in system Chrome 158 through Playwright at 1440×900, 1024×768 with touch and 390×844 with mobile emulation. The [before screenshots](qa/ai-tells/before/) cover the home page, both indexes, all eight projects, Teaching and 404. The extra home captures show the fold and the highlighted package row. I also checked the project, publication and graph data, page titles, descriptions, accessible names, media and the public CV. Redirects lead to the same pages.

These are judgments about what reads as generic, repetitive or misleading. They cannot establish who wrote a page. Locations refer to the original rendering.

## Copy

| Location | What a reader notices | Severity | Fix |
| --- | --- | --- | --- |
| Home, introduction and Research index opening | The definition beginning “writing what a robot should do” trails off into an ambiguous “it”. The index repeats it, then says Research again. | noticeable | Give the research area and a concrete question about the margin in separate sentences. Start the index with the work. |
| Home and Research, first two rows | Both say “Runtime verification”. Neither names its software. “Because success rate hides by what margin a robot succeeded” buries the purpose of the lead project. The ROS line is an inverted sentence fragment. | obvious | Link the names Specola and rtamt4ros2. Introduce Specola as a tool first. Say what each checks and where. |
| Specola and rtamt4ros2, project text | Specola introduces itself in the title, lede, caption and first sentence. “Interface” occurs three times in the next two sentences. The ROS page restates its title twice. | noticeable | Describe the scene check and per-entity monitor in Specola. Explain what RTAMT does with scalar messages and what happens when topics publish at different rates. |
| Project videos, especially drone racing, car racing and pickup and delivery | The drone caption repeats the next paragraph verbatim. Two others repeat the lede. Poster alt text describes a paper or software package instead of what is on screen. | obvious | Give each recording a visual description. Use it for the clip and its caption, keeping the project text for the method. |
| Soft origami project, body and paper links | The same two papers appear as prose links, a Links block, graph entries and citations. The body echoes the caption. | noticeable | Explain how the sensor closes the loop. Keep the citations and one route to each related paper. |
| Measurement selection, page head and paragraph | The problem size and manuscript status both occur twice. | noticeable | On the detail page show the approved paragraph once under the title. Keep the short claim and status for the listings. Leave the data intact. |
| Home, About | The paragraph and four labelled facts both recap Cornell, Northeastern and Motional. On the phone the portrait leaves a narrow column for most of the biography. | noticeable | Tell the history once with the adviser, dates and links. Let the text use the width below the portrait. |
| Teaching, opening and first entry | “Building, programming and testing robots” could introduce any course. A second Teaching heading and a résumé fragment delay the first actual student project. | obvious | Open with the drone course and what the students implemented. Keep the class size, duration, syllabus and mentoring credits. |
| Publications, introduction and right column | “Newest first”, “Elsewhere” and an explanation of the update job take the place of useful bibliography space. | noticeable | Put Scholar next to the heading and go straight to the citations. Keep the maintenance instructions in the README. |
| 404, message | The graph joke assumes the visitor came through Home. The rebuild explanation guesses why the link failed. | noticeable | Use “Page not found” and keep the direct recovery links. |
| Base layout, non-project search descriptions | Teaching, Publications and the error page inherit the same list of research topics. | subtle | Give each page its own description. |
| Research grid, drone and survey descriptions | A list of hardware hides the instructor’s role. The survey stacks modifiers before “strategy”. | subtle | Say who built the drone and describe the control method in a sentence. |
| Public CV, degree and mentoring lines and Motional entry | The PDF retains long dash separators and an unsupported intensifier after a useful time comparison. | noticeable | Change the separators and end the comparison at the recorded times. Check extracted text against the original public PDF. |

## Visual design and interaction

| Location | What a reader notices | Severity | Fix |
| --- | --- | --- | --- |
| Home, foot of the sphere | “Fig. 0” suggests a paper cross-reference that never comes. The paragraph says to open any dot, including topics with no destination. | obvious | Keep a short legend about size and rings and a drag cue when available. |
| Home and Research, rtamt4ros2 media slot | At 1440 the purple tree duplicates the four connections lit on the sphere on hover. At 390 it takes a video-sized space for a list of words. | obvious | Use a text row with a package link and source code. Never reserve a media slot without media. |
| Project asides, especially Measurement selection | A numbered black diagram and caption explain a single line to “Optimization”. Unlinked labels look just like links. | obvious | Render graph neighbours as ordinary text grouped by kind. Underline real destinations and omit the diagram and its boilerplate. |
| Specola, dashboard in both rows and the project page | At 1024 the camera takes about 75 pixels of a 242-pixel clip. Most of the lower right is empty, and the player has two sets of controls. | obvious | Reframe the same recording around the bowl task, live values and plot. Remove the recorded player chrome. Match the poster to the new framing. |
| Specola, second moving figure | The adjacent plots suggest that gripper distance was measured in the bowl run. The illustration is numbered twice and says “satisfied” while the window is still open. | obvious | Separate it as a closed, explicitly synthetic worked example. Only animate on request and distinguish a pending check from a completed one. |
| Headings, dates, row kickers and result styling throughout | The same tiny tracked capitals and coloured rule give the affiliation, a topic and a measurement the look of dashboard fields. | noticeable | Set headings, context and dates in mixed case. Remove duplicate labels. Let measured values sit next to the robot. |
| Publication rows | The repeated “Linked to” pills look like filters. Most do nothing, and on project pages some name the page already open. | noticeable | Use ordinary underlined project links where there is a destination. Drop inert and self links. |
| Continuum robot project, plot | Fitting a thumbnail into the video frame cuts off the base, horizontal axis and units. | noticeable | Show the full existing plot at its native aspect ratio. Keep the small preview in the grid. |
| Home, hovered row and media corners | The lavender rectangle and nested rounded tile make the highlighted row look like a separate card. There is no purple glow at rest. | subtle | Keep focus and linked highlighting. Square up the rows and use a small radius for recordings. |

## What works

- Keep the pinned split and sphere. Drag exposes more labels, keyboard focus turns to the chosen project and hovering connects the work to its neighbours. The pale highlight has a job. At 390 the list works without the sphere.
- Keep real footage in the rows, including the bench recording. The measured origami errors and contraction range are useful evidence. Preserve the distinction between one and two units.
- The paper titles, dates, venues, equal-credit marks, DOI links, course names and direct contact links are specific. Preserve them. The title of a paper is a citation, even when its phrasing differs from the site's voice.
- Keep the approved measurement selection wording and limits. The list of budget constraints has technical meaning. The class projects can stay short where the only further evidence is the linked code or report.
- Keep the existing typefaces, warm paper background, quiet navigation, portrait, phone layout and one-at-a-time clip playback. The layout already avoids a wall of interchangeable cards.

## Implementation and verification

All 22 findings were addressed, including the three subtle ones. Eight were obvious and eleven were noticeable. The [screenshot index](qa/ai-tells/README.md) pairs the full-page views and shows the optional example open. The 13 routes account for 39 views per pass. The 27 redirect addresses are covered separately by the navigation suite.

The project copy uses the existing project data, the public CV and the recordings. In particular, the bowl example describes the final frame of this run. It makes no benchmark claim. The graph labels for the pickup simulator and the two forthcoming citations now use the subject shown on their destination pages. The publication records and all graph edges between the same subjects remain in place. The measurement selection entry is unchanged in the YAML.

The public CV was typeset locally with the same omissions as the previous public copy. The text comparison, after normalizing whitespace, found only ten separator changes and the deletion of the unsupported conclusion after the Motional time comparison. The source CV was read only. Both built PDF URLs match the public file. The production draft checker has zero configured draft terms, so I also checked the rendered copy, built text files and extracted PDF text independently.

The [build](qa/ai-tells/logs/build-after.txt) produced 13 pages. All 65 [unit tests](qa/ai-tells/logs/unit.txt) passed. The [Chrome run](qa/ai-tells/logs/playwright.txt) finished with 229 passed and 47 skipped across desktop, tablet and phone. The skips use the existing project conditions. No performance or accessibility limit changed. The slowest frame during tablet rotation at 4× CPU throttling took 66.6 ms. The 95th percentile was 16.8 ms against the 34 ms budget.

### Tests changed

| File and test | Reason |
| --- | --- |
| `src/lib/content.test.ts`, approved content | Check the revised drone summary and the tool-first Specola copy. Keep the byte-for-byte assertions for the measurement selection fields. |
| `src/lib/monitor.test.ts`, loop boundaries | Check pending just before the window ends, satisfied at its end and violated at the crossing. |
| `tests/nav.spec.ts`, per-page reads | Extend the copy scan to titles, descriptions, alt text and accessible labels, and cover the additional banned word. |
| `tests/nav.spec.ts`, publication count and links | Check the nine rows, Scholar link and plain project link after removing the count sentence and pills. |
| `tests/nav.spec.ts`, recovery and thumbnail tests | Check the plain 404 heading and named project links in place of topic kickers. Retain the image ratios. |
| `tests/monitor.spec.ts`, no script, reduced motion, playback, 390 px and visibility tests | Open the native disclosure before measuring. Check pending and scroll to the top to put the example fully off screen. The intersection and pause assertions still run. |
| `tests/monitor.spec.ts`, four threads | Check both text-only rows, the two real clips, full phone width, the measurement paragraph, the recording caption and a keyboard-opened example. Keep the desktop fold limit. |
| `tests/qa-round-1.spec.ts`, B3 | Open the example at all three widths and check that all three verdicts fit. |
| `tests/qa-round-1.spec.ts`, S7, S8 and S14 | Verify grouped references, full-width text rows and untruncated labels after removing graph tiles. Keep the footage dimensions. |
| `tests/qa-round-1.spec.ts`, S10 and N4 | Check distinct video captions, the new drone paragraph, omission of self references and retention of the DOI. |
| `tests/qa-round-2.spec.ts`, N14 | Apply the same 24 px minimum to the replacement links, including project references. |
| `tests/perf.spec.ts`, monitor samples | Open the example before sampling. Keep the real two-episode animation, sample duration, CPU rates and all frame budgets. |
| `tests/fixtures/media.astro`, media fixture | Remove the unused graph argument from the two media calls. Playback and fallback assertions are unchanged. |
