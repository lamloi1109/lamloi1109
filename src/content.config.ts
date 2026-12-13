import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const localized = z.object({ vi: z.string(), en: z.string(), zh: z.string() });
const localizedList = z.object({ vi: z.array(z.string()), en: z.array(z.string()), zh: z.array(z.string()) });

const projects = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/projects' }),
  schema: z.object({
    order: z.number(),
    code: z.string(),
    year: z.string(),
    role: z.enum(['solo', 'lead', 'team']),
    mockup: z.enum(['kpi', 'spc', 'app', 'flow', 'web', 'chat', 'solar', 'erp']),
    stack: z.array(z.string()),
    tags: z.array(z.string()),
    title: localized,
    summary: localized,
    roleDetail: localized,
    context: localized,
    problem: localizedList,
    solution: localizedList,
    results: localizedList,
    highlights: z.array(z.object({ value: z.string(), label: localized })).default([]),
    architecture: z.array(z.object({ layer: localized, nodes: z.array(z.string()) })),
  }),
});

export const collections = { projects };
