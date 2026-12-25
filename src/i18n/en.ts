import type { Role, Section } from '../lib/guides'

export const sections: Record<Section, { name: string; intro: string }> = {
  decide: {
    name: 'Decide',
    intro: 'Whether Drupal suits your project, what it asks of you and for how long.',
  },
  understand: {
    name: 'Understand',
    intro: 'How the pieces work together, without reading the documentation first.',
  },
  ai: {
    name: 'AI',
    intro: 'What AI does in Drupal today, what is only announced, and how to stay in control.',
  },
  try: { name: 'Try', intro: 'From a first look online to your own code.' },
}

export const roles: Record<Role, { choice: string; reading: string }> = {
  decide: { choice: 'I decide', reading: 'If you decide' },
  build: { choice: 'I build', reading: 'If you build' },
}

export const ui = {
  skip: 'Skip to content',
  mainNav: 'Main',
  sectionNav: (section: string) => `Guides in ${section}`,
  home: 'Drupalship, home',
  shareImage: 'A white, blue and orange spaceship on its way to a planet',
  anatomy: 'A spaceship taken apart, with a number on each part',
  roleSwitch: 'Your role',
  darkMode: 'Dark mode',
  sources: 'Sources',
  vendor: 'vendor',
  related: 'Read next',
  checked: 'Last checked on',
  developersOnly: 'Written for developers',
  updated: (date: string) => `Figures from drupal.org, updated on ${date}`,
  maturity: { stable: 'Stable', testing: 'In testing', announced: 'Announced' },
  modules: {
    name: 'Module',
    sites: 'Sites',
    runsOn: (major: number) => `Drupal ${major}`,
    ready: 'Ready',
    notYet: 'Not yet',
  },
  allGuides: 'All guides',
  footerNav: 'About this site',
  about: 'About',
  notFoundTitle: 'Nothing at these coordinates',
  notFound: 'This page does not exist, or no longer does. One of these guides may have what you came for.',
}

export const formatDate = (date: Date) =>
  date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** The numbered parts of the illustration "How does Drupal fit together?". */
export const system: { name: string; text: string; guide?: string }[] = [
  {
    name: 'Core',
    text: 'Content, users, permissions, languages and configuration. Everything else builds on it.',
    guide: 'understand/content-modeling',
  },
  {
    name: 'Drupal CMS',
    text: 'Core with common features already chosen and configured.',
    guide: 'decide/drupal-cms-or-core',
  },
  {
    name: 'Recipes',
    text: 'A feature added in one step: modules and their configuration.',
    guide: 'understand/recipes-and-site-templates',
  },
  {
    name: 'Modules',
    text: 'Extra features, written and maintained by the community or by you.',
    guide: 'understand/modules-and-project-browser',
  },
  { name: 'Themes', text: 'The look of the site: templates, styles and components.' },
  {
    name: 'Canvas',
    text: 'The editor where authors arrange pages from components.',
    guide: 'understand/canvas',
  },
  {
    name: 'AI',
    text: 'Optional modules that suggest, translate or search, with the provider you choose.',
    guide: 'ai/ai-in-drupal',
  },
]
