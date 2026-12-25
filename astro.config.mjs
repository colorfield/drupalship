import mdx from '@astrojs/mdx'
import react from '@astrojs/react'
import sitemap from '@astrojs/sitemap'
import { defineConfig } from 'astro/config'

/** Where scripts/pictures.ts takes the pictures of the ship, and scripts/film.ts its film. Not part of the site. */
const studio = {
  name: 'studio',
  hooks: {
    'astro:config:setup': ({ command, injectRoute }) => {
      if (command !== 'dev') return
      injectRoute({ pattern: '/studio', entrypoint: './src/ship/studio.astro' })
      injectRoute({ pattern: '/film', entrypoint: './src/ship/film/film.astro' })
    },
  },
}

export default defineConfig({
  site: 'https://www.drupalship.org',
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [mdx(), react(), sitemap({ filter: (page) => !page.endsWith('/404') }), studio],
  // The comments of the default theme are too pale on our panels.
  markdown: { shikiConfig: { theme: 'github-dark-default' } },
})
