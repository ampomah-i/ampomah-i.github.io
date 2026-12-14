import assert from 'node:assert/strict';
import { test } from 'node:test';
import { neighbours, publicGraph, validateGraph } from './graph.ts';
import type { GraphNode } from './graph.ts';

test('validateGraph identifies the source and unknown target', () => {
  assert.throws(
    () => validateGraph([{ id: 'a', kind: 'topic', links: ['missing'] }]),
    new Error('graph.yaml: "a" links to unknown node "missing"'),
  );
});

test('validateGraph rejects duplicate ids before a loader can overwrite a node', () => {
  assert.throws(
    () => validateGraph([
      { id: 'formal-methods', kind: 'topic', links: [] },
      { id: 'formal-methods', kind: 'project', links: [] },
    ]),
    new Error('graph.yaml: duplicate node "formal-methods"'),
  );
});

test('publicGraph removes draft nodes and links without changing its input', () => {
  const nodes: GraphNode[] = [
    { id: 'a', kind: 'topic', links: ['b', 'private'] },
    { id: 'b', kind: 'paper', links: [] },
    { id: 'private', kind: 'project', links: ['a'], draft: true },
  ];
  const original = structuredClone(nodes);
  assert.deepEqual(publicGraph(nodes), [
    { id: 'a', kind: 'topic', links: ['b'] },
    { id: 'b', kind: 'paper', links: [] },
  ]);
  assert.deepEqual(nodes, original);
});

test('neighbours includes incoming and outgoing links once', () => {
  const nodes: GraphNode[] = [
    { id: 'a', kind: 'topic', links: ['b'] },
    { id: 'b', kind: 'project', links: ['c'] },
    { id: 'c', kind: 'skill', links: ['b'] },
    { id: 'unrelated', kind: 'topic', links: [] },
  ];
  assert.deepEqual(neighbours(nodes, 'a'), [nodes[1]]);
  assert.deepEqual(neighbours(nodes, 'b'), [nodes[0], nodes[2]]);
  assert.deepEqual(neighbours(nodes, 'missing'), []);
});

test('publicGraph keeps the largest undirected component after removing drafts', () => {
  const nodes: GraphNode[] = [
    { id: 'island', kind: 'topic', links: [] },
    { id: 'a', kind: 'topic', links: [] },
    { id: 'b', kind: 'project', links: ['a', 'hidden'] },
    { id: 'hidden', kind: 'project', links: ['island'], draft: true },
  ];
  assert.deepEqual(publicGraph(nodes).map(n => n.id), ['a', 'b']);
  assert.deepEqual(publicGraph(nodes)[1].links, ['a']);
});

test('publicGraph resolves equal components by earliest file entry and handles empty graphs', () => {
  const nodes: GraphNode[] = [
    { id: 'first', kind: 'topic', links: ['last'] },
    { id: 'second', kind: 'topic', links: ['third'] },
    { id: 'third', kind: 'topic', links: [] },
    { id: 'last', kind: 'topic', links: [] },
  ];
  assert.deepEqual(publicGraph(nodes).map(n => n.id), ['first', 'last']);
  assert.deepEqual(publicGraph([]), []);
});
