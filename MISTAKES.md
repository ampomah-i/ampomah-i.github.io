# Implementation checks

- Establish animation timing from the first `requestAnimationFrame` timestamp.
  Do not subtract a preceding `performance.now()` value from that timestamp:
  the browser can deliver a frame timestamp from earlier in the same frame.
  Clamp elapsed steps at both zero and the specified maximum.
- An off-screen pause test must first prove that its target left the observer's
  visibility threshold. Scrolling to the bottom of a short page does not imply
  that a large figure is off screen. Use a supported shorter viewport when the
  page cannot scroll far enough, and retain a real intersection assertion.
- Inspect active CSS transitions when profiling continuous SVG motion.
  Per-frame opacity updates can restart transitions without a focus change.
  Keep discrete focus fades separate from geometry-driven depth opacity.
- Check the degree distribution of generated graph fixtures, not just their
  node and edge counts. A modulo expression with the current index as both
  factor and divisor can concentrate each new edge on the same node.
- Start touch-drag tests on the elements readers touch, including captured
  children. Assert angular displacement after subtracting possible idle
  rotation; changed coordinates alone do not prove that dragging works.
- Label dwell needs legal space over time, not just rank priority at the
  current frame. Check complete show/hide intervals and collision geometry
  together before treating a priority bonus as a flicker fix.
