import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import { neighbours, publicGraph, validateGraph } from './graph.ts';
import type { GraphNode } from './graph.ts';
import { layoutOnSphere, orientToEquator, project, restingLabels } from './sphere.ts';

const graph: GraphNode[] = parse(readFileSync(new URL('../data/graph.yaml', import.meta.url), 'utf8'));
validateGraph(graph);

for (const [name, nodes] of [['complete', graph], ['public', publicGraph(graph)]] as const) {
  test(`layoutOnSphere puts every ${name} graph node on the unit sphere`, () => {
    const points = layoutOnSphere(nodes);
    assert.deepEqual([...points.keys()], nodes.map((node) => node.id));
    for (const [id, point] of points) {
      assert.ok(Math.abs(Math.hypot(...point) - 1) < 1e-9, id);
    }
  });

  test(`layoutOnSphere is deterministic and preserves the ${name} graph`, () => {
    const original = structuredClone(nodes);
    assert.deepEqual(layoutOnSphere(nodes), layoutOnSphere(nodes));
    assert.deepEqual(nodes, original);
  });

  test(`linked pairs are closer on average in the real ${name} graph`, () => {
    const points = layoutOnSphere(nodes);
    const linked: number[] = [];
    const unlinked: number[] = [];
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i];
        const b = nodes[j];
        const p = points.get(a.id)!;
        const q = points.get(b.id)!;
        const distances = a.links.includes(b.id) || b.links.includes(a.id) ? linked : unlinked;
        distances.push(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]));
      }
    }
    assert.ok(linked.length > 0 && unlinked.length > 0);
    const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
    assert.ok(mean(linked) < mean(unlinked), `linked ${mean(linked)}, unlinked ${mean(unlinked)}`);
  });
}

test('zero iterations retains a Fibonacci spiral in input order', () => {
  const points = [...layoutOnSphere(graph, 0).values()];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  points.forEach(([x, y, z], i) => {
    const height = 1 - 2 * (i + 0.5) / graph.length;
    const radius = Math.sqrt(1 - height * height);
    assert.ok(Math.abs(z - height) < 1e-12);
    assert.ok(Math.abs(x - radius * Math.cos(i * goldenAngle)) < 1e-12);
    assert.ok(Math.abs(y - radius * Math.sin(i * goldenAngle)) < 1e-12);
  });
});

test('layoutOnSphere handles empty and single-node graphs', () => {
  assert.deepEqual(layoutOnSphere([]), new Map());
  const points = layoutOnSphere([{ id: 'only', kind: 'topic', links: [] }]);
  assert.equal(points.size, 1);
  assert.ok(Math.abs(Math.hypot(...points.get('only')!) - 1) < 1e-9);
});

test('project maps the front pole to the view centre with its depth and perspective', () => {
  assert.deepEqual(project([0, 0, 1], 0, 0, { cx: 320, cy: 240, r: 100 }), {
    x: 320, y: 240, z: 1, k: 1.9 / (1.9 - 0.55),
  });
});

test('project applies yaw then pitch in radians and scales by the view radius', () => {
  const view = { cx: 320, cy: 240, r: 100 };
  const yaw = project([0, 0, 1], Math.PI / 2, 0, view);
  assert.ok(Math.abs(yaw.x - 420) < 1e-9);
  assert.equal(yaw.y, 240);
  assert.ok(Math.abs(yaw.z) < 1e-9);
  const pitch = project([0, 0, 1], 0, Math.PI / 2, view);
  assert.equal(pitch.x, 320);
  assert.ok(Math.abs(pitch.y - 140) < 1e-9);
  assert.ok(Math.abs(pitch.z) < 1e-9);
  const both = project([1, 0, 0], Math.PI / 2, Math.PI / 2, view);
  assert.ok(Math.abs(both.x - 320) < 1e-9);
  assert.ok(Math.abs(both.y - 340) < 1e-9);
  assert.ok(Math.abs(both.z) < 1e-9);
});

const featured = new Set(['specola', 'rtamt4ros2', 'soft-origami-robots', 'measurement-selection']);
const nodes = publicGraph(graph);

test('orientToEquator is deterministic, rigid, and brings research towards the equator', () => {
  const positions = layoutOnSphere(nodes);
  const original = structuredClone(positions);
  const weights = new Map(nodes.map(n => [n.id, neighbours(nodes, n.id).length + (featured.has(n.id) ? 10 : 0)]));
  const oriented = orientToEquator(positions, weights);
  assert.deepEqual(oriented, orientToEquator(positions, weights));
  assert.deepEqual(positions, original);
  assert.deepEqual([...oriented.keys()], [...positions.keys()]);
  const cost = (ps: typeof positions) => [...ps].reduce((sum, [id, p]) => sum + weights.get(id)! * p[1] ** 2, 0);
  assert.ok(cost(oriented) < cost(positions));
  for (const [id, p] of oriented) {
    assert.ok(Math.abs(Math.hypot(...p) - 1) < 1e-9);
    if (featured.has(id)) assert.ok(Math.abs(p[1]) < 0.5, `${id}: y=${p[1]}`);
    for (const [other, q] of oriented) {
      const a = positions.get(id)!; const b = positions.get(other)!;
      assert.ok(Math.abs(Math.hypot(...p.map((v, i) => v - q[i])) - Math.hypot(...a.map((v, i) => v - b[i]))) < 1e-9);
    }
  }
  assert.deepEqual(orientToEquator(new Map(), new Map()), new Map());
});

const options = { view: { w: 600, h: 600 }, limb: { cx: 300, cy: 300, r: 260 }, exclude: [], shown: new Set<string>() };
const box = (p: { x: number; y: number }, width: number) => ({ x0: p.x - width / 2 - 6, x1: p.x + width / 2 + 6, y0: p.y - 13, y1: p.y + 7 });
const intersects = (a: ReturnType<typeof box>, b: ReturnType<typeof box>) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
const point = (id: string, x = 300, y = 300) => ({ id, x, y, z: 0.9, r: 6, degree: 2, width: 100, kind: 'topic' as const, featured: false });

test('labels avoid boxes, exclusions, bounds and front dots across a real graph yaw sweep', () => {
  const positions = layoutOnSphere(nodes);
  const exclude = [{ x0: 0, y0: 0, x1: 600, y1: 130 }];
  let shown = new Set<string>();
  for (let step = 0; step < 16; step++) {
    const points = nodes.map(n => ({ ...point(n.id), ...project(positions.get(n.id)!, step * Math.PI / 8, -0.28, { cx: 300, cy: 300, r: 220 }), width: (n.title ?? n.id).length * 7.1, kind: n.kind, featured: featured.has(n.id), degree: neighbours(nodes, n.id).length }));
    const opts = { ...options, exclude, shown };
    const selected = restingLabels(points, opts);
    assert.deepEqual(selected, restingLabels(points, opts));
    assert.ok(selected.size > 0 && selected.size <= 8);
    const boxes = [...selected].map(([id, anchor]) => box(anchor, points.find(p => p.id === id)!.width));
    for (const [i, b] of boxes.entries()) {
      assert.ok(b.x0 >= 12 && b.y0 >= 12 && b.x1 <= 588 && b.y1 <= 588);
      assert.ok(!exclude.some(e => intersects(b, e)));
      assert.ok(!boxes.slice(i + 1).some(other => intersects(b, other)));
    }
    for (const [id, anchor] of selected) {
      assert.ok(Math.hypot(anchor.x - 300, anchor.y - 4 - 300) <= 254);
      const b = box(anchor, points.find(p => p.id === id)!.width);
      assert.ok(!points.some(p => p.id !== id && p.z > 0 && p.x > b.x0 && p.x < b.x1 && p.y + p.r > b.y0 + 3 && p.y - p.r < b.y1 - 4));
    }
    shown = new Set(selected.keys());
  }
});

test('labels try below then above, retain shown limb labels, and rank focus first', () => {
  const p = point('a');
  assert.deepEqual(restingLabels([p], options).get('a'), { x: 300, y: 321 });
  assert.deepEqual(restingLabels([p], { ...options, exclude: [box({ x: 300, y: 321 }, 100)] }).get('a'), { x: 300, y: 286 });
  assert.equal(restingLabels([{ ...p, z: 0.2 }], options).size, 0);
  assert.equal(restingLabels([{ ...p, z: 0.2 }], { ...options, shown: new Set(['a']) }).size, 1);
  const points = [{ ...p, z: -1 }, { ...point('b'), featured: true }];
  const original = structuredClone(points);
  const result = restingLabels(points, { ...options, max: 0, focus: { id: 'a', lit: new Set(['a']) } });
  assert.deepEqual([...result.keys()], ['a']);
  assert.deepEqual(points, original);
  assert.deepEqual(restingLabels([], options), new Map());
});

test('resting labels cap secondary kinds at five and all labels at eight', () => {
  const points = Array.from({ length: 12 }, (_, i) => ({ ...point(String(i), 170 + i % 3 * 120, 140 + Math.floor(i / 3) * 85), width: 50, kind: 'paper' as const }));
  assert.equal(restingLabels(points, options).size, 5);
  assert.equal(restingLabels(points.map(p => ({ ...p, kind: 'topic' as const })), options).size, 8);
  assert.equal(restingLabels(points, { ...options, focus: { id: '0', lit: new Set(points.map(p => p.id)) } }).size, 12);
});

test('S2 shown rank bonus beats a nineteen-point challenger', () => {
  const a = point('shown');
  const b = { ...point('challenger'), degree: a.degree + 19 };
  const result = restingLabels([a, b], { ...options, shown: new Set(['shown']), max: 1 });
  assert.deepEqual([...result.keys()], ['shown']);
});

test('S2 dwelling labels precede challengers and cooling labels stay hidden', () => {
  const a = point('young');
  const b = { ...point('featured'), featured: true };
  assert.deepEqual([...restingLabels([a, b], { ...options, shown: new Set(['young']), keep: new Set(['young']), max: 1 }).keys()], ['young']);
  assert.equal(restingLabels([a], { ...options, hidden: new Set(['young']) }).size, 0);
  assert.equal(restingLabels([{ ...a, z: 0.05 }], { ...options, shown: new Set(['young']), keep: new Set(['young']) }).size, 0);
});
