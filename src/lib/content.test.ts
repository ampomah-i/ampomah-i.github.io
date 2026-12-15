import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import { projectSchema, publicationSchema } from './schemas.ts';
import type { Project, Publication } from './schemas.ts';
import { publicGraph, neighbours } from './graph.ts';

const projects: Project[] = parse(readFileSync(new URL('../data/projects.yaml', import.meta.url), 'utf8'));
const publications: Publication[] = parse(readFileSync(new URL('../data/publications.yaml', import.meta.url), 'utf8'));
test('project schemas preserve design fields and require a summary', () => {
  for (const p of projects) assert.deepEqual(projectSchema.parse(p), p);
  const sample = { ...projects[0], summary: 'Summary', context: 'Class project', image: { src: '/images/sample.jpg', alt: 'Robot' } };
  assert.deepEqual(projectSchema.parse(sample), sample);
  assert.equal(projectSchema.safeParse({ ...sample, summary: undefined }).success, false);
});
test('research order and soft robotics result reflect approved copy', () => {
  assert.deepEqual(projects.filter(p => !p.draft && p.tier === 'research').map(p => p.id), ['specola', 'rtamt4ros2', 'soft-origami-robots', 'measurement-selection']);
  assert.equal(projects.find(p => p.id === 'soft-origami-robots')!.result, 'Position error under 3 mm up to 10 mm contraction on one unit; 1.7 mm and 6.1° on the two-unit robot.');
});
test('the addendum publishes only the cleared measurement selection copy and graph', () => {
  const p = projects.find(p => p.id === 'measurement-selection')!;
  assert.ok(p);
  assert.equal(p.title, 'Measurement selection by eigenvalue optimization');
  assert.equal(p.claim, 'Eigenvalue optimization for measurement selection on problems with more than 100,000 variables.');
  assert.equal(p.summary, 'E-optimality criteria, budget constraints on size, weight and power, and convex relaxations with branch-and-cut.');
  assert.equal(p.status, 'Manuscript in preparation');
  assert.equal(p.body, 'Eigenvalue optimization and E-optimality criteria applied to large-scale measurement selection problems with more than 100,000 variables, where greedy algorithms scale poorly and are suboptimal. The framework takes additive budget constraints (size, weight, power) and heterogeneous sensing models through factor graphs. Convex relaxations with branch-and-cut give tight bounds, and solutions are extracted from the relaxed problems. A manuscript is in preparation.');
  assert.deepEqual(p.links, []);
  for (const field of ['result', 'video', 'image', 'figure', 'draft'] as const) assert.equal(p[field], undefined);
  const graph = publicGraph(parse(readFileSync(new URL('../data/graph.yaml', import.meta.url), 'utf8')));
  assert.equal(graph.length, 33);
  assert.deepEqual(neighbours(graph, p.id).map(n => n.id), ['optimization']);
  assert.deepEqual(graph.find(n => n.id === 'bwsi-air-vehicle-racing'), {
    id: 'bwsi-air-vehicle-racing', title: 'MIT BWSI Air Vehicle Racing', kind: 'class', links: ['drone-racing'],
  });
  const specola = projects.find(p => p.id === 'specola')!;
  assert.equal(specola.figure, 'monitor');
  assert.match(specola.claim, /^A tool /);
  assert.match(specola.summary, /^Specola is a tool /);
  const drone = projects.find(p => p.id === 'drone-racing')!;
  assert.equal(drone.context, 'Teaching · MIT BWSI');
  assert.equal(drone.yearText, '2024 to present');
  assert.equal(drone.summary, 'I built a drone with a Raspberry Pi and a PX4 flight controller for the Autonomous Air Vehicle Racing course.');
});
test('publication schemas retain volume and equal contribution metadata', () => {
  for (const p of publications) assert.deepEqual(publicationSchema.parse(p), p);
  const paper = publications.find(p => p.id === 'preprint')!;
  assert.deepEqual(paper.equalContribution, ['Nathaniel Hanson', 'Immanuel Mensah', 'Sonia Roberts']);
  assert.equal(paper.details, '11:1396082');
});

test('video requires a nonempty same-origin source and poster', () => {
  const video = { src: '/clips/example.mp4', poster: '/clips/example.jpg', cleared: true };
  assert.equal(projectSchema.safeParse({ ...projects[0], video }).success, true);
  for (const field of ['src', 'poster']) for (const value of ['', 'https://example.com/video.mp4', '//example.com/video.mp4', '/\n/example.com/video.mp4', '/\t/example.com/video.mp4', '/\r/example.com/video.mp4', '/\\example.com/video.mp4']) {
    assert.equal(projectSchema.safeParse({ ...projects[0], video: { ...video, [field]: value } }).success, false);
  }
});
