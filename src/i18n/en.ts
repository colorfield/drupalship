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
  /** In the other language, for those who read it. */
  otherLanguage: 'Lire cette page en français',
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
  homeDescription:
    'Describe your project and get an honest opinion on Drupal, with short guides to understand the rest.',
  withoutScripts: {
    before: 'Start with ',
    link: 'the signs for and against',
    after: ', or pick a guide below.',
  },
  footerNav: 'About this site',
  about: 'About',
  notFoundTitle: 'Nothing at these coordinates',
  notFound: 'This page does not exist, or no longer does. One of these guides may have what you came for.',
}

export const formatDate = (date: Date) =>
  date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

export const formatNumber = (value: number) => value.toLocaleString('en-GB')

/** "a, b and c" */
export const list = (items: (string | number)[]) =>
  items.length < 2 ? `${items[0] ?? ''}` : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`

/** A date in the words of drupal.org: "Early December 2028" loses its capital inside a sentence. */
export const roughDate = (text: string) => text.replace(/^(Early|Mid|Late)\b/, (word) => word.toLowerCase())

export type SystemPart = 'core' | 'cms' | 'recipes' | 'modules' | 'themes' | 'canvas' | 'ai'

/** The numbered parts of the illustration "How does Drupal fit together?". */
export const system: { id: SystemPart; name: string; text: string; guide?: string }[] = [
  {
    id: 'core',
    name: 'Core',
    text: 'Content, users, permissions, languages and configuration. Everything else builds on it.',
    guide: 'understand/content-modeling',
  },
  {
    id: 'cms',
    name: 'Drupal CMS',
    text: 'Core with common features already chosen and configured.',
    guide: 'decide/drupal-cms-or-core',
  },
  {
    id: 'recipes',
    name: 'Recipes',
    text: 'A feature added in one step: modules and their configuration.',
    guide: 'understand/recipes-and-site-templates',
  },
  {
    id: 'modules',
    name: 'Modules',
    text: 'Extra features, written and maintained by the community or by you.',
    guide: 'understand/modules-and-project-browser',
  },
  { id: 'themes', name: 'Themes', text: 'The look of the site: templates, styles and components.' },
  {
    id: 'canvas',
    name: 'Canvas',
    text: 'The editor where authors arrange pages from components.',
    guide: 'understand/canvas',
  },
  {
    id: 'ai',
    name: 'AI',
    text: 'Optional modules that suggest, translate or search, with the provider you choose.',
    guide: 'ai/ai-in-drupal',
  },
]
