export interface GraphNode {
  id: string;
  title?: string;
  kind: 'topic' | 'project' | 'paper' | 'skill' | 'class';
  links: string[];
  href?: string;
  draft?: boolean;
}

export function validateGraph(nodes: GraphNode[]): void {
  const ids = new Set<string>();
  for (const node of nodes) {
    if (ids.has(node.id)) {
      throw new Error(`graph.yaml: duplicate node "${node.id}"`);
    }
    ids.add(node.id);
  }
  for (const node of nodes) {
    for (const target of node.links) {
      if (!ids.has(target)) {
        throw new Error(`graph.yaml: "${node.id}" links to unknown node "${target}"`);
      }
    }
  }
}

export function publicGraph(nodes: GraphNode[]): GraphNode[] {
  const visible = nodes.filter((node) => !node.draft);
  const ids = new Set(visible.map((node) => node.id));
  const adjacency = new Map(visible.map(node => [node.id, new Set<string>()]));
  for (const node of visible) for (const id of node.links) {
    if (!ids.has(id)) continue;
    adjacency.get(node.id)!.add(id);
    adjacency.get(id)!.add(node.id);
  }
  const visited = new Set<string>();
  let largest = new Set<string>();
  for (const node of visible) {
    if (visited.has(node.id)) continue;
    const component = new Set<string>();
    const pending = [node.id];
    while (pending.length) {
      const id = pending.pop()!;
      if (visited.has(id)) continue;
      visited.add(id);
      component.add(id);
      pending.push(...adjacency.get(id)!);
    }
    // Strict comparison preserves the earliest component on a tie.
    if (component.size > largest.size) largest = component;
  }
  return visible.filter(node => largest.has(node.id)).map(node => ({
    ...node,
    links: node.links.filter(id => largest.has(id)),
  }));
}

export function neighbours(nodes: GraphNode[], id: string): GraphNode[] {
  const node = nodes.find((candidate) => candidate.id === id);
  if (!node) return [];
  return nodes.filter((candidate) => candidate.id !== id && (
    node.links.includes(candidate.id) || candidate.links.includes(id)
  ));
}
