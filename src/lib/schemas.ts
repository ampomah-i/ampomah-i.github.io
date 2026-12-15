import { z } from 'astro/zod';

const id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const graphSchema = z.object({
  id,
  title: z.string().optional(),
  kind: z.enum(['topic', 'project', 'paper', 'skill', 'class']),
  links: z.array(id),
  href: z.string().optional(),
  draft: z.boolean().optional(),
});

export const projectSchema = z.object({
  id,
  title: z.string(),
  tier: z.enum(['research', 'other']),
  year: z.number().int().optional(),
  yearText: z.string().optional(),
  claim: z.string().min(1),
  summary: z.string().min(1),
  context: z.string().optional(),
  status: z.string().optional(),
  figure: z.literal('monitor').optional(),
  image: z.object({ src: z.string(), alt: z.string().min(1) }).optional(),
  result: z.string().optional(),
  body: z.string(),
  video: z.object({
    src: z.string().regex(/^\/(?!\/)[^\\\x00-\x20]+$/),
    poster: z.string().regex(/^\/(?!\/)[^\\\x00-\x20]+$/),
    description: z.string().min(1).optional(),
    full: z.string().optional(),
    cleared: z.boolean(),
  }).optional(),
  links: z.array(z.object({ label: z.string(), href: z.string() })),
  draft: z.boolean().optional(),
});

export const publicationSchema = z.object({
  id,
  title: z.string(),
  authors: z.array(z.string()),
  venue: z.string(),
  year: z.number().int(),
  status: z.enum(['published', 'to appear', 'preprint']),
  details: z.string().optional(),
  equalContribution: z.array(z.string()).optional(),
  doi: z.string().optional(),
  source: z.enum(['manual', 'openalex']),
  draft: z.boolean().optional(),
});

export type Project = z.infer<typeof projectSchema>;
export type Publication = z.infer<typeof publicationSchema>;

