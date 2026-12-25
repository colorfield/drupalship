import type { Role } from '../lib/guides'
import { opinionFor, type Need, type Opinion, type Plan } from '../plan/rules'
import * as en from './en'
import * as enPlan from './en.plan'
import * as fr from './fr'
import * as frPlan from './fr.plan'

export interface Note {
  id: 'engine' | 'cms' | 'look' | Need
  name: string
  text: string
}

/** What the flight plan says: the words of a language, and the rules that all of them share. */
function build(words: typeof enPlan, system: typeof en.system) {
  const { costs, others, gains, visualHeadless, parts, labels } = words
  const described = (id: en.SystemPart) => system.find((part) => part.id === id)!.text

  /** At least one honest cost or constraint. */
  function expectations(plan: Plan): string[] {
    const opinion = opinionFor(plan)
    const result = [...costs.byOpinion[opinion]]
    if (plan.size === 'platform' && opinion !== 'medusa') result.push(costs.platform)
    if (plan.from !== 'scratch') result.push(costs[plan.from])
    return result
  }

  /** Other open source options worth a look. */
  function also(plan: Plan): string[] {
    const opinion = opinionFor(plan)
    const result = opinion === 'wordpress' ? [] : [others[opinion]]
    if (opinion !== 'medusa' && plan.needs.includes('shop')) result.push(others.shop)
    return result
  }

  /** What each need brings, in the words of each role. Nothing when Drupal is not the answer. */
  function gainsFor(plan: Plan, role: Role): string[] {
    const opinion = opinionFor(plan)
    if (opinion === 'medusa' || opinion === 'wordpress') return []
    return plan.needs.map((n) =>
      opinion === 'headless' && n === 'visual' ? visualHeadless[role] : gains[n][role],
    )
  }

  /** What each part of the ship stands for, in the words of each role. */
  function notesFor(plan: Plan, role: Role): Note[] {
    const opinion = opinionFor(plan)
    const core = { name: parts.core, text: described('core') }
    const engines: Record<Opinion, Omit<Note, 'id'>> = {
      medusa: parts.medusa,
      wordpress: parts.wordpress,
      headless: core,
      cms: core,
      core,
    }
    const look = opinion === 'medusa' ? parts.storefront : { name: parts.theme, text: described('themes') }
    const gained = gainsFor(plan, role)
    return [
      { id: 'engine', ...engines[opinion] },
      ...(opinion === 'cms' ? [{ id: 'cms' as const, name: 'Drupal CMS', text: described('cms') }] : []),
      // A separate frontend draws the pages itself: there is no theme.
      ...(plan.needs.includes('headless') ? [] : [{ id: 'look' as const, ...look }]),
      ...plan.needs.map((need, i) => ({ id: need, name: labels.needNames[need], text: gained[i] ?? '' })),
    ]
  }

  const { opinions, why, inside, describeShip } = words
  return { labels, opinions, why, inside, describeShip, expectations, also, gainsFor, notesFor }
}

export const planTexts = { en: build(enPlan, en.system), fr: build(frPlan, fr.system) }
export type PlanTexts = ReturnType<typeof build>
