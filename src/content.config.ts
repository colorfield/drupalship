import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

const guides = defineCollection({
  loader: glob({
    pattern: '*/*/*.mdx',
    base: 'src/content/guides',
    generateId: ({ entry }) => entry.replace(/\.mdx$/, ''),
  }),
  schema: z.object({
    title: z.string(),
    /** Label in lists and menus. */
    menu: z.string().max(30),
    /** The short answer, common to both roles. */
    short: z.string(),
    roles: z
      .array(z.enum(['decide', 'build']))
      .min(1)
      .default(['decide', 'build']),
    sources: z
      .array(z.object({ label: z.string(), url: z.url(), vendor: z.boolean().default(false) }))
      .min(1),
    related: z.array(z.string()).min(2).max(3),
    /** drupal.org projects whose new major version makes the guide worth rereading. */
    projects: z.array(z.string()),
    checked: z.coerce.date(),
  }),
})

export const collections = { guides }
