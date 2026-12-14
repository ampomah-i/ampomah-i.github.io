import { project, type Vec3 } from './sphere';
import type { GraphNode } from './graph';

export type SphereNode = Pick<GraphNode, 'id' | 'kind' | 'href'> & {
  title: string; degree: number; featured: boolean; position: Vec3;
};
export type SphereData = { nodes: SphereNode[]; links: [number, number][]; ry0: number };
export const silhouette = 1.9 / Math.sqrt(1.9 ** 2 - 0.55 ** 2);
export const restPitch = -0.28;
export const depth = (z: number) => Math.max(0, (z + 1) / 2) ** 1.6;
export const dust: Vec3[] = Array.from({ length: 96 }, (_, i) => {
  const t = Math.acos(1 - 2 * (i + 0.5) / 96), p = i * 2.39996;
  return [Math.sin(t) * Math.cos(p), Math.sin(t) * Math.sin(p), Math.cos(t)];
});
export function projectedNodes(nodes: SphereNode[], yaw: number, pitch: number, view: { cx: number; cy: number; r: number }) {
  return nodes.map(node => {
    const point = project(node.position, yaw, pitch, view);
    return { ...node, ...point, r: (2.6 + 0.85 * node.degree) * point.k * (0.6 + 0.4 * depth(point.z)) };
  });
}
