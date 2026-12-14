import { readFileSync } from 'node:fs';
import { defineCollection } from 'astro:content';
import { file } from 'astro/loaders';
import { z } from 'astro/zod';
import { graphSchema, projectSchema, publicationSchema } from './lib/schemas.ts';
export type { Project, Publication } from './lib/schemas.ts';
import { parse } from 'yaml';
import { validateGraph } from './lib/graph.ts';

// Validate the full graph before filtering drafts or loading collections.
// Throw here so an invalid edge stops the build even without a graph page.
validateGraph(z.array(graphSchema).parse(parse(readFileSync(
  new URL('./data/graph.yaml', import.meta.url), 'utf8',
))));

export const collections = {
  graph: defineCollection({ loader: file('src/data/graph.yaml'), schema: graphSchema }),
  projects: defineCollection({ loader: file('src/data/projects.yaml'), schema: projectSchema }),
  publications: defineCollection({ loader: file('src/data/publications.yaml'), schema: publicationSchema }),
};
