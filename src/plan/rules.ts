import type { Role } from '../lib/guides'

export const SIZES = ['few', 'editorial', 'platform'] as const
export const NEEDS = ['languages', 'review', 'headless', 'integrations', 'ai', 'visual', 'shop'] as const
export const STARTS = ['ready', 'custom'] as const
export const ORIGINS = ['scratch', 'existing', 'drupal7'] as const

export type Size = (typeof SIZES)[number]
export type Need = (typeof NEEDS)[number]
export type Start = (typeof STARTS)[number]
export type Origin = (typeof ORIGINS)[number]

export interface Plan {
  size: Size
  needs: Need[]
  start: Start
  from: Origin
}

export type Opinion = 'medusa' | 'wordpress' | 'headless' | 'cms' | 'core'

/** What the home page opens on. */
export const EXAMPLE: Plan = {
  size: 'editorial',
  needs: ['languages', 'review', 'ai'],
  start: 'ready',
  from: 'scratch',
}

/** The first matching rule wins. The reasons are in the design document. */
export function opinionFor({ size, needs, start }: Plan): Opinion {
  if (needs.length === 1 && needs[0] === 'shop') return 'medusa'
  if (size === 'few' && needs.every((need) => need === 'visual')) return 'wordpress'
  if (needs.includes('headless')) return 'headless'
  return start === 'ready' ? 'cms' : 'core'
}

const BY_OPINION: Record<Opinion, string[]> = {
  medusa: ['decide/is-drupal-right-for-me', 'understand/headless-and-integrations'],
  wordpress: ['decide/is-drupal-right-for-me', 'decide/drupal-cms-or-core'],
  headless: ['understand/headless-and-integrations', 'understand/content-modeling'],
  cms: ['decide/drupal-cms-or-core', 'try/try-drupal'],
  core: ['decide/drupal-cms-or-core', 'understand/modules-and-project-browser'],
}

const BY_ORIGIN: Record<Origin, string[]> = {
  scratch: [],
  existing: ['understand/content-modeling'],
  drupal7: ['decide/versions-and-security', 'understand/content-modeling'],
}

const BY_NEED: Record<Need, string> = {
  languages: 'understand/languages-and-review',
  review: 'understand/languages-and-review',
  headless: 'understand/headless-and-integrations',
  integrations: 'understand/headless-and-integrations',
  ai: 'ai/ai-in-drupal',
  visual: 'understand/canvas',
  shop: 'understand/modules-and-project-browser',
}

const FILLER: Record<Role, string[]> = {
  build: ['try/developer-tools', 'decide/versions-and-security', 'try/try-drupal'],
  decide: ['decide/cost-and-team', 'decide/versions-and-security', 'try/try-drupal'],
}

/** Three to five guides to read next, in order. */
export function readingList(plan: Plan, role: Role): string[] {
  const list = new Set([
    ...BY_OPINION[opinionFor(plan)],
    ...BY_ORIGIN[plan.from],
    ...NEEDS.filter((need) => plan.needs.includes(need)).map((need) => BY_NEED[need]),
  ])
  for (const id of FILLER[role]) if (list.size < 3) list.add(id)
  return [...list].slice(0, 5)
}
