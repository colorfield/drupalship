import mdx from '@astrojs/mdx'
import react from '@astrojs/react'
import sitemap from '@astrojs/sitemap'
import { defineConfig } from 'astro/config'

/** Where scripts/pictures.ts takes the pictures of the ship. Not part of the site. */
const studio = {
  name: 'studio',
  hooks: {
    'astro:config:setup': ({ command, injectRoute }) => {
      if (command === 'dev') injectRoute({ pattern: '/studio', entrypoint: './src/ship/studio.astro' })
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
