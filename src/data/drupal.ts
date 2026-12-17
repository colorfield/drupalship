import raw from './drupal.json'

export interface Release {
  version: string
  /** Day of the release, UTC. */
  date: string
}

export interface ProjectData {
  stable: Release | null
  /** A newer alpha, beta or release candidate. */
  preview: Release | null
  /** Whether the stable release is covered by the Drupal security policy. */
  covered: boolean
  branches: string[]
  /** Major versions of core that release declares; empty for core itself. */
  core: number[]
  /** Sites using it, rounded. */
  usage: number | null
}

/** Written by scripts/refresh-data.ts, never by hand. */
export interface DrupalData {
  updated: string
  /** End of life in the words of the release schedule. */
  majors: { major: number; endOfLife: string }[]
  projects: Record<string, ProjectData>
}

export type Level = 'stable' | 'testing' | 'announced'

export const drupalData: DrupalData = raw

export function project(name: string): ProjectData {
  const found = drupalData.projects[name]
  if (!found)
    throw new Error(`No data for the project "${name}": add it to a guide and run pnpm data:refresh`)
  return found
}

export function maturityOf({ stable, preview, covered }: ProjectData): Level {
  if (stable && covered) return 'stable'
  return stable || preview ? 'testing' : 'announced'
}

export const maturity = (name: string): Level => maturityOf(project(name))

export function endOfLife(major: number): string {
  const found = drupalData.majors.find((m) => m.major === major)
  if (!found) throw new Error(`No end of life for Drupal ${major}`)
  return found.endOfLife
}

export const latestMajor = () => Math.max(...drupalData.majors.map(({ major }) => major))

/** "Drupal 10, 11 and 12" */
export const runsOn = (majors: number[]) =>
  `Drupal ${majors.length < 2 ? (majors[0] ?? '') : `${majors.slice(0, -1).join(', ')} and ${majors.at(-1)}`}`
