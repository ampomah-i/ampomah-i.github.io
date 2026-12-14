import type { GraphNode } from './graph.ts';

export type Vec3 = [number, number, number];

// Layout and projection ported from
// legacy/hugo-blox/blox/community/research-sphere.html.
// Callers supply a validated graph and handle draft filtering separately.
export function layoutOnSphere(nodes: GraphNode[], iterations = 400): Map<string, Vec3> {
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const positions: Vec3[] = nodes.map((_, i) => {
    const theta = Math.acos(1 - 2 * (i + 0.5) / nodes.length);
    const phi = i * goldenAngle;
    return [Math.sin(theta) * Math.cos(phi), Math.sin(theta) * Math.sin(phi), Math.cos(theta)];
  });
  const indices = new Map(nodes.map((node, i) => [node.id, i]));
  const links = nodes.flatMap((node, i) => node.links.map((id) => [i, indices.get(id)!] as const));

  for (let iteration = 0; iteration < iterations; iteration++) {
    const forces: Vec3[] = nodes.map(() => [0, 0, 0]);
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = positions[i];
        const b = positions[j];
        const delta: Vec3 = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
        const distanceSquared = delta[0] ** 2 + delta[1] ** 2 + delta[2] ** 2 + 1e-4;
        for (let c = 0; c < 3; c++) {
          const force = 0.012 * delta[c] / distanceSquared;
          forces[i][c] += force;
          forces[j][c] -= force;
        }
      }
    }
    for (const [i, j] of links) {
      for (let c = 0; c < 3; c++) {
        const force = 0.06 * (positions[j][c] - positions[i][c]);
        forces[i][c] += force;
        forces[j][c] -= force;
      }
    }
    for (let i = 0; i < nodes.length; i++) {
      const p = positions[i];
      const f = forces[i];
      const q: Vec3 = [p[0] + f[0], p[1] + f[1], p[2] + f[2]];
      const magnitude = Math.hypot(...q);
      positions[i] = [q[0] / magnitude, q[1] / magnitude, q[2] / magnitude];
    }
  }

  return new Map(nodes.map((node, i) => [node.id, positions[i]]));
}

/** Rotate by yaw, then pitch (radians), and apply the prototype's perspective. */
export function project(
  p: Vec3,
  ry: number,
  rx: number,
  view: { cx: number; cy: number; r: number },
): { x: number; y: number; z: number; k: number } {
  const [x, y, z] = p;
  const x1 = x * Math.cos(ry) + z * Math.sin(ry);
  const z1 = -x * Math.sin(ry) + z * Math.cos(ry);
  const y2 = y * Math.cos(rx) - z1 * Math.sin(rx);
  const z2 = y * Math.sin(rx) + z1 * Math.cos(rx);
  const k = 1.9 / (1.9 - z2 * 0.55);
  return { x: view.cx + x1 * view.r * k, y: view.cy + y2 * view.r * k, z: z2, k };
}

/** Rigid orientation from design spec 8.1; missing weights contribute zero. */
export function orientToEquator(positions: Map<string, Vec3>, weights: Map<string, number>): Map<string, Vec3> {
  const dot = (a: Vec3, b: Vec3) => a.reduce((sum, v, i) => sum + v * b[i], 0);
  const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let axis: Vec3 = [0, 1, 0];
  let best = Infinity;
  for (let i = 0; i < 500; i++) {
    const t = Math.acos(1 - 2 * (i + 0.5) / 500);
    const p = 2.39996 * i;
    const candidate: Vec3 = [Math.sin(t) * Math.cos(p), Math.sin(t) * Math.sin(p), Math.cos(t)];
    let cost = 0;
    for (const [id, position] of positions) cost += (weights.get(id) ?? 0) * dot(candidate, position) ** 2;
    if (cost < best) { best = cost; axis = candidate; }
  }
  const ref: Vec3 = Math.abs(axis[2]) >= 0.9 ? [1, 0, 0] : [0, 0, 1];
  const x = cross(axis, ref);
  const norm = Math.hypot(...x);
  const ex: Vec3 = [x[0] / norm, x[1] / norm, x[2] / norm];
  const ez = cross(ex, axis);
  return new Map([...positions].map(([id, p]) => [id, [dot(p, ex), dot(p, axis), dot(p, ez)]]));
}

export type Rect = { x0: number; y0: number; x1: number; y1: number };
export type LabelPoint = {
  id: string; x: number; y: number; z: number; r: number;
  degree: number; width: number; kind: GraphNode['kind']; featured: boolean;
};

/** Place measured label boxes using the ranking and bounds in design spec 8.7. */
export function restingLabels(points: LabelPoint[], opts: {
  view: { w: number; h: number };
  limb: { cx: number; cy: number; r: number };
  exclude: Rect[];
  shown: Set<string>;
  focus?: { id: string; lit: Set<string> };
  keep?: Set<string>;
  hidden?: Set<string>;
  max?: number;
}): Map<string, { x: number; y: number }> {
  const primary = (p: LabelPoint) => p.kind === 'topic' || p.kind === 'project';
  const rank = (p: LabelPoint) => (opts.focus?.id === p.id ? 1000 : 0) + (p.featured ? 100 : 0)
    + (primary(p) ? 50 : 0) + (opts.shown.has(p.id) ? 20 : 0) + p.degree + 3 * p.z;
  const candidates = points.filter(p => opts.focus ? opts.focus.lit.has(p.id) : !opts.hidden?.has(p.id) && p.z > (opts.shown.has(p.id) ? 0.1 : 0.25))
    .sort((a, b) => Number(opts.keep?.has(b.id) ?? false) - Number(opts.keep?.has(a.id) ?? false) || rank(b) - rank(a));
  const chosen = new Map<string, { x: number; y: number }>();
  const boxes: Rect[] = [];
  const overlaps = (a: Rect, b: Rect) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  for (const p of candidates) {
    if (!opts.focus && chosen.size >= (opts.max ?? 8)) break;
    if (!opts.focus && !primary(p) && chosen.size >= 5) continue;
    for (const y of [p.y + p.r + 15, p.y - p.r - 8]) {
      const box = { x0: p.x - p.width / 2 - 6, x1: p.x + p.width / 2 + 6, y0: y - 13, y1: y + 7 };
      if (Math.hypot(p.x - opts.limb.cx, y - 4 - opts.limb.cy) > opts.limb.r - 6) continue;
      if (box.x0 < 12 || box.y0 < 12 || box.x1 > opts.view.w - 12 || box.y1 > opts.view.h - 12) continue;
      if (boxes.some(b => overlaps(box, b)) || opts.exclude.some(b => overlaps(box, b))) continue;
      if (points.some(other => other.id !== p.id && other.z > 0 && (!opts.focus || opts.focus.lit.has(other.id))
        && other.x > box.x0 && other.x < box.x1 && other.y + other.r > box.y0 + 3 && other.y - other.r < box.y1 - 4)) continue;
      chosen.set(p.id, { x: p.x, y });
      boxes.push(box);
      break;
    }
  }
  return chosen;
}
