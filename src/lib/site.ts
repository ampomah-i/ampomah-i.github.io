import projectYaml from '../data/projects.yaml?raw';
import publicationYaml from '../data/publications.yaml?raw';
import graphYaml from '../data/graph.yaml?raw';
import { getCollection } from 'astro:content';
import { parse } from 'yaml';
import { neighbours, publicGraph } from './graph.ts';
import type { GraphNode } from './graph.ts';

// Collection storage can retain insertion order across builds. Use YAML file
// order explicitly for editorial order and publication sorting ties.
function order(name: string) {
  const source = { projects: projectYaml, publications: publicationYaml, graph: graphYaml }[name]!;
  return new Map((parse(source) as { id: string }[]).map((p, i) => [p.id, i]));
}
export async function siteData() {
  const projectOrder = order('projects'); const publicationOrder = order('publications'); const graphOrder = order('graph');
  const projects = (await getCollection('projects', ({ data }) => !data.draft)).map(e => e.data)
    .sort((a, b) => projectOrder.get(a.id)! - projectOrder.get(b.id)!);
  const publications = (await getCollection('publications', ({ data }) => !data.draft)).map(e => e.data)
    .sort((a, b) => Number(b.status === 'to appear') - Number(a.status === 'to appear') || b.year - a.year || publicationOrder.get(a.id)! - publicationOrder.get(b.id)!);
  const graph = publicGraph((await getCollection('graph')).map(e => e.data)
    .sort((a, b) => graphOrder.get(a.id)! - graphOrder.get(b.id)!));
  return { projects, publications, graph };
}
export const scholar = 'https://scholar.google.com/citations?user=CM2JWYIAAAAJ&hl=en';
export const statement = 'I work on runtime verification for learned robot policies: writing what a robot should do as temporal-logic specifications, and monitoring them while it runs.';
export const countWord = (n: number) => ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] ?? String(n);
export function kicker(graph: GraphNode[], id: string) {
  const node = graph.find(n => n.id === id);
  // The project's outgoing link order declares its primary topic. Incoming
  // topics follow in file order when it has no outgoing topic link.
  const ordered = [...(node?.links ?? []).map(id => graph.find(n => n.id === id)), ...neighbours(graph, id)];
  return ordered.find(n => n?.kind === 'topic')?.title;
}
export const nodeId = (graph: GraphNode[], id: string) => graph.some(n => n.id === id) ? id : undefined;
export function authorName(name: string) {
  if (['Immanuel Ampomah Mensah', 'Immanuel Mensah'].includes(name)) return { text: 'I. Ampomah Mensah', owner: true };
  // Keep this recorded compound family name intact.
  const parts = name.endsWith('Priebe Rocha') ? [name.slice(0, -13).trim(), 'Priebe Rocha'] : name.split(' ');
  const surname = parts.pop();
  return { text: `${parts.map(p => `${p[0]}.`).join(' ')} ${surname}`, owner: false };
}
