export type Role = 'decide' | 'build'

export const SECTIONS = ['decide', 'understand', 'ai', 'try'] as const
export type Section = (typeof SECTIONS)[number]

/** Every guide of the site, in reading order. */
export const GUIDE_IDS: readonly string[] = [
  'decide/is-drupal-right-for-me',
  'decide/drupal-cms-or-core',
  'decide/cost-and-team',
  'decide/versions-and-security',
  'decide/hosting',
  'understand/how-drupal-fits-together',
  'understand/content-modeling',
  'understand/canvas',
  'understand/recipes-and-site-templates',
  'understand/modules-and-project-browser',
  'understand/languages-and-review',
  'understand/headless-and-integrations',
  'ai/ai-in-drupal',
  'ai/staying-in-control',
  'ai/building-with-ai',
  'try/try-drupal',
  'try/developer-tools',
  'try/development-concepts',
  'try/going-further',
]

export type Locale = 'en'

export function guideUrl(id: string, locale: Locale = 'en'): string {
  return locale === 'en' ? `/${id}` : `/${locale}/${id}`
}
