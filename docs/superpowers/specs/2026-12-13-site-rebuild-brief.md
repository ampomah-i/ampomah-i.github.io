# Site rebuild brief

Date: 2026-12-13. Owner: Immanuel Ampomah Mensah. This brief records what
the owner decided in conversation. The plan in
`../plans/2026-12-13-astro-site-rebuild.md` implements it.

## Purpose

The site is the page a founder, recruiter or researcher opens after an
email or a paper. Within one screen it must say what the owner works on and
show that it works. The first audience is robotics startups evaluating a
Summer 2027 intern.

## Decisions already made

1. Leave Hugo Blox. Rebuild as a hand-written Astro site with no theme.
2. Navigation is About, Research, Publications, Teaching, CV. There is no
   "Videos" page and no "Map" section.
3. The homepage hero is the owner's name, a one-sentence statement of the
   work, and a rotating sphere of linked nodes (topics, projects, papers,
   skills, classes) in the visual style of Obsidian's graph view: dark
   ground, small grey dots sized by link count, hairline edges, labels only
   where they help, purple highlight on hover. Drag rotates it. Selecting a
   node opens that page.
4. Video belongs with the work. Research threads are led by a clip and one
   claim. Class and side projects sit in a second tier titled Other projects.
5. Each project and publication page shows its neighbours from the same
   graph, the way Obsidian shows a local graph.
6. One YAML file each for the graph, the projects and the publications.
7. The publication list keeps itself current. Google Scholar has no public
   API and blocks scrapers, so the site links to the Scholar profile and
   pulls new publications from OpenAlex on a schedule. A new or changed
   entry arrives as a pull request for the owner to accept, never as a
   direct publish, because author matching on a name with two forms can
   attach someone else's paper. Hand-written entries (accepted papers that
   no index lists yet) always win over fetched ones.

## Borrowed ideas and their sources

- One sentence of what you work on above everything, and a live figure tied
  to the field with a "Fig. 0" caption: narekharutyu.github.io.
- Clips with a single claim each: chenyu.dev.
- An honest result line per project: thejerrycheng.github.io.
- "The map is navigation, not decoration" and "labels must never hide":
  akshaybajpai.com/work/neural-map-personal-site.
- Keep a real HTML list on the page, drop the canvas for reduced motion, no
  wheel zoom so the page scrolls: github.com/reckziegelwilliam/lili-in-bio.
- A local graph on every content page: harrychang.me.

## Content state

Source of truth for facts is the CV at `../../../../cv/main.tex` and the
current Hugo content on `main`. Eight publications are listed there.

Follow the current release approvals in
[design addendum 1](../../design/design-spec-addendum-1.md).
Keep unreleased work outside this public repository. Use synthetic fixtures
when checking draft behavior.

Unknown and owed by the owner: the full class list, corrections to the
graph links, the location of the formal methods game video, and whether
YouTube hosting is acceptable.

## Working prototypes

- Sphere, standalone: built during the 2026-12-13 session; the same code is
  in `hugo-blox/blox/community/research-sphere.html` on `main`.
- Graph data: `data/graph.yaml` on `main`.

## Out of scope

A blog, a CMS, analytics, dark and light theme switching, search, comments,
a 3D WebGL renderer, and importing an Obsidian vault.
