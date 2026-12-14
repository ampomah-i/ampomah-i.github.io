// Mockup sphere. Dependency-free. The site ports this behaviour onto src/lib/sphere.ts
// (layoutOnSphere, project) and src/lib/graph.ts (publicGraph); see design-spec.md section 8.
// The list is the public graph: drafts removed, then only the largest connected component kept.
// [id, title, kind, links, href?]
const RAW = [
  ["runtime-verification", "Runtime verification", "topic", []],
  ["signal-temporal-logic", "Signal Temporal Logic", "topic", ["runtime-verification"]],
  ["robot-learning-evaluation", "Robot learning evaluation", "topic", ["runtime-verification"]],
  ["failure-detection", "Failure detection", "topic", ["runtime-verification"]],
  ["human-robot-interaction", "Human-robot interaction", "topic", ["failure-detection"]],
  ["formal-methods-topic", "Formal methods", "topic", ["signal-temporal-logic"]],
  ["planning-and-control", "Planning and control", "topic", ["formal-methods-topic"]],
  ["optimization", "Optimization", "topic", ["planning-and-control"]],
  ["soft-robotics", "Soft robotics", "topic", []],
  ["proprioceptive-sensing", "Proprioceptive sensing", "topic", ["soft-robotics"]],
  ["rtamt4ros2", "rtamt4ros2", "project", ["runtime-verification", "signal-temporal-logic"], "project.html"],
  ["soft-origami-robots", "Soft origami robots", "project", ["soft-robotics", "proprioceptive-sensing", "planning-and-control"], "project.html"],
  ["formal-methods", "Formal methods game", "project", ["formal-methods-topic", "planning-and-control"], "#other"],
  ["drone-racing", "Autonomous drone racing", "project", ["planning-and-control"], "#other"],
  ["npj-robotics-2026", "npj Robotics 2026", "paper", ["soft-origami-robots"], "publications.html#npj-robotics-2026"],
  ["preprint", "Frontiers in Robotics and AI 2024", "paper", ["soft-origami-robots", "proprioceptive-sensing"], "publications.html#preprint"],
  ["robosoft-2025", "RoboSoft 2025", "paper", ["proprioceptive-sensing"], "publications.html#robosoft-2025"],
  ["transducers-2025", "Transducers 2025", "paper", ["proprioceptive-sensing"], "publications.html#transducers-2025"],
  ["sensors-2024", "IEEE SENSORS 2024", "paper", ["proprioceptive-sensing"], "publications.html#sensors-2024"],
  ["thri-vla-failures", "THRI", "paper", ["human-robot-interaction", "failure-detection"], "publications.html#thri-vla-failures"],
  ["hri2027-vla-interventions", "HRI 2027", "paper", ["human-robot-interaction", "failure-detection"], "publications.html#hri2027-vla-interventions"],
  ["python", "Python", "skill", ["rtamt4ros2"]],

  ["ros-2", "ROS 2", "skill", ["rtamt4ros2", "drone-racing"]],
  ["c-plus-plus", "C++", "skill", ["drone-racing"]],
  ["cs-6156-runtime-verification", "CS 6156 Runtime Verification", "class", ["runtime-verification"]],
  ["formal-methods-northeastern", "Formal methods (Northeastern)", "class", ["formal-methods", "formal-methods-topic"]],
  ["me-7374-safe-control-and-estimation", "ME 7374 Safe Control and Estimation", "class", ["planning-and-control", "soft-origami-robots"]],
];
const FEATURED = ["rtamt4ros2", "soft-origami-robots"]; // public research-tier projects
// Addendum 1 (home-4.html sets window.ADDENDUM_1): Specola is public and leads, measurement selection returns
// at CV level, and drone racing gains its teaching context.
if (window.ADDENDUM_1) {
  RAW.unshift(["specola", "Specola", "project", ["runtime-verification", "signal-temporal-logic", "robot-learning-evaluation"], "specola.html"]);
  RAW.push(["measurement-selection", "Measurement selection", "project", ["optimization"], "#research"],
    ["specola-2026", "Specola (arXiv 2026)", "paper", ["specola"], "publications.html"],
    ["mujoco", "MuJoCo", "skill", ["specola"]], ["isaac-lab", "Isaac Lab", "skill", ["specola"]],
    ["bwsi-air-vehicle-racing", "MIT BWSI Air Vehicle Racing", "class", ["drone-racing"]]);
  RAW.find(r => r[0] === "python")[3].push("specola");
  FEATURED.unshift("specola"); FEATURED.push("measurement-selection");
} // public research-tier projects
const DUST = 96, SILHOUETTE = 1.9 / Math.sqrt(1.9 * 1.9 - 0.55 * 0.55); // 1.0447: where the perspective puts the limb

// opts: { center: (w,h) => [cx, cy, R], maxLabels, keepOut: () => DOMRect[] }
function mountSphere(svg, opts) {
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
  const nodes = RAW.map(([id, title, kind, , href]) => ({ id, title, kind, href, featured: FEATURED.includes(id) }));
  const byId = new Map(nodes.map(n => [n.id, n]));
  const links = RAW.flatMap(([id, , , ns]) => ns.map(t => ({ a: byId.get(id), b: byId.get(t) })));
  nodes.forEach(n => n.adj = new Set());
  links.forEach(l => { l.a.adj.add(l.b); l.b.adj.add(l.a); });
  nodes.forEach(n => n.degree = n.adj.size);
  const fib = (i, n) => { const t = Math.acos(1 - 2 * (i + .5) / n), p = i * 2.39996; return [Math.sin(t) * Math.cos(p), Math.sin(t) * Math.sin(p), Math.cos(t)]; };

  // Same layout as layoutOnSphere(nodes, 400).
  nodes.forEach((n, i) => n.p = fib(i, nodes.length));
  for (let it = 0; it < 400; it++) {
    const f = nodes.map(() => [0, 0, 0]);
    for (let i = 0; i < nodes.length; i++) for (let k = i + 1; k < nodes.length; k++) {
      const d = nodes[i].p.map((v, c) => v - nodes[k].p[c]), r2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] + 1e-4;
      d.forEach((v, c) => { f[i][c] += 0.012 * v / r2; f[k][c] -= 0.012 * v / r2; });
    }
    links.forEach(l => { const i = nodes.indexOf(l.a), k = nodes.indexOf(l.b); l.a.p.forEach((v, c) => { const d = l.b.p[c] - v; f[i][c] += 0.06 * d; f[k][c] -= 0.06 * d; }); });
    nodes.forEach((n, i) => { const q = n.p.map((v, c) => v + f[i][c]), m = Math.hypot(...q); n.p = q.map(v => v / m); });
  }
  // Orientation: the yaw spin only ever brings the equator to the front, so turn the layout until the nodes
  // that matter (weight = degree, plus 10 if featured) lie as close to the equator as they can.
  { const w = n => n.degree + (n.featured ? 10 : 0), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    let axis, best = Infinity;
    for (let i = 0; i < 500; i++) { const a = fib(i, 500), v = nodes.reduce((t, n) => t + w(n) * dot(a, n.p) ** 2, 0); if (v < best) { best = v; axis = a; } }
    const ref = Math.abs(axis[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    let ex = [axis[1] * ref[2] - axis[2] * ref[1], axis[2] * ref[0] - axis[0] * ref[2], axis[0] * ref[1] - axis[1] * ref[0]]; const m = Math.hypot(...ex); ex = ex.map(v => v / m);
    const ez = [ex[1] * axis[2] - ex[2] * axis[1], ex[2] * axis[0] - ex[0] * axis[2], ex[0] * axis[1] - ex[1] * axis[0]];
    nodes.forEach(n => n.p = [dot(n.p, ex), dot(n.p, axis), dot(n.p, ez)]); }
  // Surface dust: evenly spaced, decorative points that make the sphere read as a sphere.
  const dust = Array.from({ length: DUST }, (_, i) => ({ p: fib(i, DUST) }));

  el("defs", {}, svg).innerHTML =
    '<radialGradient id="ball" cx="36%" cy="30%" r="78%"><stop offset="0" stop-color="#383838"/><stop offset=".55" stop-color="#262626"/><stop offset="1" stop-color="#191919"/></radialGradient>';
  const ball = el("circle", { fill: "url(#ball)", stroke: "#4a4a4a", "stroke-width": 1, class: "s-ball" }, svg);
  const gDust = el("g", { "aria-hidden": "true" }, svg), gLinks = el("g", {}, svg), gNodes = el("g", {}, svg), gLabels = el("g", {}, svg);
  dust.forEach(d => d.el = el("circle", { class: "s-dust" }, gDust));
  links.forEach(l => l.el = el("line", { class: "s-link" }, gLinks));
  nodes.forEach(n => {
    const host = n.href ? el("a", { href: n.href, "aria-label": n.title }, gNodes) : gNodes;
    n.g = el("g", { class: "s-node" }, host);
    if (n.featured) n.ring = el("circle", { class: "s-ring" }, n.g);
    n.c = el("circle", { class: "s-dot" }, n.g);
    el("circle", { r: 14, fill: "transparent" }, n.g); // larger pointer target
    n.t = el("text", { class: "s-label" + (n.featured ? " featured" : "") }, gLabels); n.t.textContent = n.title;
    n.g.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") focus(n); });
    n.g.addEventListener("pointerleave", () => focus(null));
    if (n.href) { host.addEventListener("focus", () => focus(n, true)); host.addEventListener("blur", () => focus(null)); }
  });

  let ry = 0, rx = -0.28, W, H, cx, cy, R, focused = null, dragging = false, target = null;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function size() { const b = svg.getBoundingClientRect(); W = b.width; H = b.height; [cx, cy, R] = opts.center(W, H); ball.setAttribute("cx", cx); ball.setAttribute("cy", cy); ball.setAttribute("r", R * SILHOUETTE); nodes.forEach(n => n.w = n.t.getComputedTextLength()); }
  function proj(p) { // identical to project() in src/lib/sphere.ts
    const [x, y, z] = p, x1 = x * Math.cos(ry) + z * Math.sin(ry), z1 = -x * Math.sin(ry) + z * Math.cos(ry);
    const y2 = y * Math.cos(rx) - z1 * Math.sin(rx), z2 = y * Math.sin(rx) + z1 * Math.cos(rx), k = 1.9 / (1.9 - z2 * 0.55);
    return { x: cx + x1 * R * k, y: cy + y2 * R * k, z: z2, k };
  }
  // Starting yaw: the first featured node (the first research thread) faces the viewer, 20 degrees off centre.
  { const n = nodes.find(n => n.featured) ?? [...nodes].sort((a, b) => b.degree - a.degree)[0]; ry = Math.atan2(-n.p[0], n.p[2]) - 0.35; }

  const depth = z => Math.pow((z + 1) / 2, 1.6);     // 0 at the back pole, 1 at the front
  const hit = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
  function paint() {
    nodes.forEach(n => { const q = proj(n.p); n.sx = q.x; n.sy = q.y; n.z = q.z; n.r = (2.6 + 0.85 * n.degree) * q.k * (0.6 + 0.4 * depth(q.z)); });
    const lit = n => focused && (n === focused || focused.adj.has(n));
    dust.forEach(d => { const q = proj(d.p); d.el.setAttribute("cx", q.x); d.el.setAttribute("cy", q.y); d.el.setAttribute("r", 0.55 + 0.75 * depth(q.z)); d.el.setAttribute("opacity", (focused ? 0.5 : 1) * (0.1 + 0.5 * depth(q.z))); });
    links.forEach(l => { const on = focused && (l.a === focused || l.b === focused);
      l.el.setAttribute("x1", l.a.sx); l.el.setAttribute("y1", l.a.sy); l.el.setAttribute("x2", l.b.sx); l.el.setAttribute("y2", l.b.sy);
      l.el.setAttribute("class", "s-link" + (on ? " on" : ""));
      l.el.setAttribute("opacity", focused ? (on ? 1 : 0.08) : 0.1 + 0.9 * depth((l.a.z + l.b.z) / 2)); });
    nodes.forEach(n => { n.g.setAttribute("transform", `translate(${n.sx},${n.sy})`); n.c.setAttribute("r", n.r); if (n.ring) n.ring.setAttribute("r", n.r + 3.5);
      n.g.setAttribute("class", "s-node" + (lit(n) ? " on" : "") + (n.featured ? " featured" : ""));
      n.g.setAttribute("opacity", focused ? (lit(n) ? 1 : 0.12) : 0.16 + 0.84 * depth(n.z)); });
    if (!focused && !dragging) [...nodes].sort((a, b) => a.z - b.z).forEach(n => { const h = n.g.parentNode === gNodes ? n.g : n.g.parentNode; gNodes.appendChild(h); });

    // Resting-label rule (spec section 8.6). Labels never overlap: ranked candidates are
    // accepted only if their box clears accepted boxes, exclusion zones, the view and other front nodes.
    const sb = svg.getBoundingClientRect();
    const taken = (opts.keepOut ? opts.keepOut() : []).map(r => ({ x0: r.left - sb.left - 8, x1: r.right - sb.left + 8, y0: r.top - sb.top - 8, y1: r.bottom - sb.top + 8 }));
    const front = n => n.z > (n.shown ? 0.1 : 0.25); // hysteresis: a shown label stays until its node nears the limb
    const main = n => n.kind === "topic" || n.kind === "project";
    const score = n => (n === focused ? 1e3 : 0) + (n.featured ? 100 : 0) + (main(n) ? 50 : 0) + (n.shown ? 2.5 : 0) + n.degree + 3 * n.z;
    // At rest: topics and projects first; papers, tools and classes only fill in when fewer than five of those are placed.
    const cand = nodes.filter(n => focused ? lit(n) : front(n)).sort((a, b) => score(b) - score(a));
    const show = new Set(); let count = 0;
    for (const n of cand) {
      if (!focused && (count >= (opts.maxLabels ?? 8) || (!main(n) && count >= 5))) break;
      let y, box, ok = false;
      for (y of [n.sy + n.r + 15, n.sy - n.r - 8]) { // below the node first; above it when below is blocked
        box = { x0: n.sx - n.w / 2 - 6, x1: n.sx + n.w / 2 + 6, y0: y - 13, y1: y + 7 };
        ok = Math.hypot(n.sx - cx, y - 4 - cy) < R * SILHOUETTE - 6 && !(box.x0 < 12 || box.x1 > W - 12 || box.y0 < 4 || box.y1 > H - 4 || taken.some(t => hit(t, box))
          || nodes.some(m => m !== n && m.z > 0 && (!focused || lit(m)) && m.sx > box.x0 && m.sx < box.x1 && m.sy + m.r > box.y0 + 3 && m.sy - m.r < box.y1 - 4));
        if (ok) break;
      }
      if (!ok) continue;
      taken.push(box); show.add(n); count++;
      n.t.setAttribute("x", n.sx); n.t.setAttribute("y", y);
    }
    nodes.forEach(n => { n.shown = show.has(n); n.t.setAttribute("class", "s-label" + (n.featured ? " featured" : "") + (n.shown ? " show" : "") + (n.shown && lit(n) ? " on" : "")); });
  }
  function focus(n, turn) {
    focused = n; svg.dispatchEvent(new CustomEvent("spherefocus", { detail: n ? n.id : null }));
    if (n && turn) { const [x, y, z] = n.p; target = { ry: Math.atan2(-x, z), rx: Math.max(-0.6, Math.min(0.6, Math.atan2(y, Math.hypot(x, z)) * 0.7)) }; }
    paint();
  }

  // Horizontal drag rotates. touch-action: pan-y in CSS leaves vertical touch drags to the page. No wheel handler. No inertia.
  let px, py;
  svg.addEventListener("pointerdown", e => { dragging = true; target = null; px = e.clientX; py = e.clientY; svg.classList.add("dragging"); });
  addEventListener("pointermove", e => { if (!dragging) return; ry += (e.clientX - px) * 0.006; if (e.pointerType === "mouse") rx = Math.max(-1, Math.min(1, rx - (e.clientY - py) * 0.006)); px = e.clientX; py = e.clientY; paint(); });
  addEventListener("pointerup", () => { dragging = false; svg.classList.remove("dragging"); });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(50, now - last) / 1000; last = now;
    if (target) { let d = target.ry - ry; d = Math.atan2(Math.sin(d), Math.cos(d)); const a = 1 - Math.exp(-dt * 7); ry += d * a; rx += (target.rx - rx) * a; if (Math.abs(d) < 0.002) target = null; paint(); }
    else if (!still && !dragging && !focused) { ry += dt * 0.105; paint(); } // 6 degrees per second
    requestAnimationFrame(frame);
  }
  addEventListener("resize", () => { size(); paint(); });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { size(); paint(); requestAnimationFrame(frame); });
  return { focus: (id, turn) => focus(id ? byId.get(id) : null, turn), set: (y, x) => { ry = y; rx = x ?? rx; target = null; paint(); }, get: () => ry, nodes };
}
