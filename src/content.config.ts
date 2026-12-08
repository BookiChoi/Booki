import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  // The file name is the slug: /projects/<slug> and data-project="<slug>".
  loader: glob({ base: './src/content/projects', pattern: '*.mdx' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      /** Detail hero title, if it differs from `title` or needs a line break ("The Yellow\nCap"). */
      heroTitle: z.string().optional(),
      /** Position in the list, and the index on the detail hero (1 -> "01"). */
      order: z.number().int().positive(),
      category: z.string(),
      /** Small line on the detail hero. Only what the analysis itself uses, not the validation alone. */
      tools: z.array(z.string()),
      /** Link preview of the detail page. Its image is public/og/<slug>.png. */
      share: z.object({ title: z.string(), description: z.string() }),
      card: image(),
    }),
});

export const collections = { projects };
