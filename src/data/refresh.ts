import { XMLParser } from 'fast-xml-parser'
import { parse } from 'node-html-parser'
import type { DrupalData, ProjectData, Release } from './drupal'

type Releases = Omit<ProjectData, 'usage'>

export interface Fresh {
  majors: DrupalData['majors'] | Error
  projects: Record<string, { releases: Releases | Error; usage: number | null | Error }>
}

const VERSION = /^(?:\d+\.x-)?(\d+(?:\.\d+){1,2})(?:-(alpha|beta|rc)(\d+))?$/

/** A version as numbers to compare: 1.5.0-rc1 comes before 1.5.0. */
function rank(version: string): number[] | null {
  const match = VERSION.exec(version)
  if (!match) return null
  const [, numbers, stage, count] = match
  const [major, minor, patch = 0] = numbers.split('.').map(Number)
  return [major, minor, patch, stage ? ['alpha', 'beta', 'rc'].indexOf(stage) : 3, Number(count ?? 0)]
}

function compare(a: string, b: string): number {
  const [x, y] = [rank(a) ?? [], rank(b) ?? []]
  const i = x.findIndex((value, index) => value !== y[index])
  return i < 0 ? 0 : x[i] - y[i]
}

const majorOf = (version: string) => Number(version.split('.')[0])

/** The major versions named in a constraint such as "^10.3 || ^11". */
const majorsIn = (constraint: string) =>
  [...constraint.matchAll(/(?:[\^~]|>=)\s*(\d+)/g)].map((match) => Number(match[1]))

export function parseReleases(xml: string): Releases {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@',
    parseTagValue: false,
    isArray: (name) => name === 'release',
  })
  const project = parser.parse(xml).project
  const entries = project?.releases?.release
  if (!entries) throw new Error('not a release feed')

  const releases = (entries as Record<string, never>[])
    .filter((r) => r.status === 'published' && rank(r.version))
    .map((r) => ({
      version: (r.version as string).replace(/^\d+\.x-/, ''),
      date: new Date(Number(r.date) * 1000).toISOString().slice(0, 10),
      core: majorsIn(String(r.core_compatibility ?? '')),
      covered: (r.security as Record<string, string> | undefined)?.['@covered'] === '1',
    }))
    .sort((a, b) => compare(b.version, a.version))

  const stable = releases.find((r) => !r.version.includes('-'))
  const preview = releases.find((r) => r.version.includes('-'))
  const newer = preview && (!stable || compare(preview.version, stable.version) > 0)
  const release = ({ version, date }: Release): Release => ({ version, date })

  return {
    stable: stable ? release(stable) : null,
    preview: newer ? release(preview) : null,
    covered: stable?.covered ?? false,
    core: (stable ?? preview)?.core ?? [],
    branches: String(project.supported_branches ?? '')
      .split(',')
      .filter(Boolean)
      .map((branch) => branch.replace(/^\d+\.x-/, '').replace(/\.$/, '')),
  }
}

export function parseUsage(json: string): number | null {
  const node = JSON.parse(json).list?.[0]
  if (!node) throw new Error('project not found')
  if (!node.project_usage) return null
  return Object.values<string | number>(node.project_usage).reduce<number>((sum, n) => sum + Number(n), 0)
}

/** Two significant digits: the site shows orders of magnitude, not counts. */
export const roundUsage = (usage: number) => Number(usage.toPrecision(2))

export function parseMajors(html: string): DrupalData['majors'] {
  const cells = (row: ReturnType<typeof parse>) =>
    row.querySelectorAll('th, td').map((cell) => cell.text.replace(/\s+/g, ' ').trim())
  const table = parse(html)
    .querySelectorAll('table')
    .map((t) => t.querySelectorAll('tr').map(cells))
    .find(([head]) => head?.[0] === 'Major version')
  const column = table?.[0].indexOf('End-of-life date') ?? -1
  if (!table || column < 0) throw new Error('no table of major versions')
  return table.slice(1).map((row) => ({ major: Number(/\d+/.exec(row[0])?.[0]), endOfLife: row[column] }))
}

const WATCHED = ['drupal', 'cms']
/** Below this many sites, losing half of them is ordinary. */
const ENOUGH_TO_COMPARE = 500

/** Takes what is new and plausible, keeps the last known value of the rest. */
export function merge(old: DrupalData, fresh: Fresh, today: string) {
  const problems: string[] = []
  const newMajors: string[] = []

  let majors = old.majors
  if (fresh.majors instanceof Error) problems.push(`schedule: ${fresh.majors.message}`)
  else if (fresh.majors.length < old.majors.length) problems.push('schedule: lists fewer major versions')
  else majors = fresh.majors

  const projects = { ...old.projects }
  for (const [name, { releases, usage }] of Object.entries(fresh.projects)) {
    const before: ProjectData | undefined = old.projects[name]
    let next = before

    if (releases instanceof Error) problems.push(`${name}: ${releases.message}`)
    else if (before?.stable && !releases.stable) problems.push(`${name}: the stable release disappeared`)
    else if (before?.stable && compare(releases.stable!.version, before.stable.version) < 0)
      problems.push(`${name}: went back from ${before.stable.version} to ${releases.stable!.version}`)
    else {
      next = { ...releases, usage: before?.usage ?? null }
      if (WATCHED.includes(name) && before?.stable) {
        const major = majorOf(releases.stable!.version)
        if (major > majorOf(before.stable.version)) newMajors.push(`${name} ${major}`)
      }
    }

    if (!next) continue
    if (usage instanceof Error) problems.push(`${name}, usage: ${usage.message}`)
    else if (before?.usage && before.usage >= ENOUGH_TO_COMPARE && (usage ?? 0) < before.usage / 2)
      problems.push(`${name}, usage: fell from ${before.usage} to ${usage}`)
    else next = { ...next, usage }

    projects[name] = next
  }

  const changed = JSON.stringify([majors, projects]) !== JSON.stringify([old.majors, old.projects])
  return { data: changed ? { updated: today, majors, projects } : old, changed, problems, newMajors }
}
