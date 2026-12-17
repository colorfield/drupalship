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
    purpose: 'What it is for',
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
