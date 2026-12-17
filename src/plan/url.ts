import type { Role } from '../lib/guides'
import { EXAMPLE, NEEDS, ORIGINS, SIZES, STARTS, type Plan } from './rules'

const PARAMETERS = ['size', 'needs', 'start', 'from']

/** Reads the plan of a shared link. Unknown values are ignored. */
export function parsePlan(search: string): { plan: Plan; isExample: boolean } {
  const params = new URLSearchParams(search)
  if (!PARAMETERS.some((name) => params.has(name))) return { plan: EXAMPLE, isExample: true }

  const one = <T extends string>(name: string, known: readonly T[], fallback: T): T =>
    known.find((value) => value === params.get(name)) ?? fallback
  const needs = (params.get('needs') ?? '').split(',')

  return {
    plan: {
      size: one('size', SIZES, EXAMPLE.size),
      needs: NEEDS.filter((need) => needs.includes(need)),
      start: one('start', STARTS, EXAMPLE.start),
      from: one('from', ORIGINS, EXAMPLE.from),
    },
    isExample: false,
  }
}

export function serializePlan({ size, needs, start, from }: Plan, role: Role): string {
  const ordered = NEEDS.filter((need) => needs.includes(need))
  return `?size=${size}&needs=${ordered.join(',')}&start=${start}&from=${from}&role=${role}`
}
