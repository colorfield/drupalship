// @vitest-environment node
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { maturityOf, type DrupalData, type ProjectData } from './drupal'
import { merge, parseMajors, parseReleases, parseUsage, roundUsage, type Fresh } from './refresh'

const fixture = (name: string) => readFileSync(join(import.meta.dirname, 'fixtures', name), 'utf8')
const CHALLENGE = '<!doctype html><html><body>Checking your browser</body></html>'

const feed = (...versions: string[]) =>
  `<project><title>X</title><supported_branches>1.</supported_branches><releases>${versions
    .map(
      (v) =>
        `<release><version>${v}</version><status>published</status><date>1797253493</date><security covered="1">Covered</security></release>`,
    )
    .join('')}</releases></project>`

describe('releases', () => {
  test('drupal', () => {
    const { stable, branches, covered } = parseReleases(fixture('drupal.xml'))
    expect(stable).toEqual({ version: '12.0.1', date: '2026-12-16' })
    expect(branches).toEqual(['10.6', '11.4', '11.5', '12.0'])
    expect(covered).toBe(true)
  })

  test('ai: the stable release, although the feed lists a candidate first', () => {
    const ai = parseReleases(fixture('ai.xml'))
    expect(ai.stable?.version).toBe('1.5.4')
    expect(ai.preview?.version).toBe('1.6.0-rc1')
    expect(maturityOf({ ...ai, usage: null })).toBe('stable')
  })

  test('mcp_server: no stable release yet', () => {
    const mcp = parseReleases(fixture('mcp_server.xml'))
    expect(mcp.stable).toBeNull()
    expect(mcp.preview?.version).toBe('2.0.0-beta8')
    expect(maturityOf({ ...mcp, usage: null })).toBe('testing')
  })

  test('versions sort by number, and development releases are ignored', () => {
    expect(parseReleases(feed('1.9.0', '1.10.0', '2.x-dev')).stable?.version).toBe('1.10.0')
    expect(parseReleases(feed('1.0.0-beta2', '1.0.0-beta10', '1.0.0-alpha11')).preview?.version).toBe(
      '1.0.0-beta10',
    )
  })

  test('the prefix of older modules is left out', () => {
    expect(parseReleases(feed('8.x-1.23', '8.x-1.9')).stable?.version).toBe('1.23')
  })

  test('major versions of core a project runs on', () => {
    expect(parseReleases(fixture('ai.xml')).core).toEqual([10, 11])
    expect(parseReleases(fixture('drupal.xml')).core).toEqual([])
    const on = (range: string) =>
      parseReleases(
        feed('1.0.0').replace('<status>', `<core_compatibility>${range}</core_compatibility><status>`),
      ).core
    expect(on('^10.3 || ^11.0')).toEqual([10, 11])
    expect(on('^10 || ~11')).toEqual([10, 11])
    expect(on('^11.4.8 || ^12')).toEqual([11, 12])
  })

  test('a preview older than the stable release is of no interest', () => {
    expect(parseReleases(feed('1.5.0', '1.5.0-rc1')).preview).toBeNull()
  })

  test('a project with a single release', () => {
    expect(parseReleases(feed('1.0.0')).stable?.version).toBe('1.0.0')
  })

  test('anything but a project feed throws', () => {
    expect(() => parseReleases(CHALLENGE)).toThrow()
    expect(() => parseReleases('')).toThrow()
    expect(() => parseReleases('<error>No release history was found</error>')).toThrow()
  })
})

describe('usage', () => {
  test('sums numbers and strings', () => {
    expect(parseUsage('{"list":[{"project_usage":{"1.0.x":71,"1.x":"1"}}]}')).toBe(72)
    expect(parseUsage(fixture('webform.json'))).toBe(418304)
  })

  test('a project without usage has none, an unknown answer throws', () => {
    expect(parseUsage('{"list":[{"title":"New"}]}')).toBeNull()
    expect(() => parseUsage('{"list":[]}')).toThrow()
    expect(() => parseUsage(CHALLENGE)).toThrow()
  })

  test('is rounded to two significant digits', () => {
    expect([418304, 24189, 97, 3, 0].map(roundUsage)).toEqual([420000, 24000, 97, 3, 0])
  })
})

describe('end of life', () => {
  test('keeps the words of the source', () => {
    expect(parseMajors(fixture('schedule.html'))).toEqual([
      { major: 10, endOfLife: 'December 11, 2026' },
      { major: 11, endOfLife: 'Early December 2028' },
      { major: 12, endOfLife: 'Early December 2030' },
    ])
  })

  test('a page without the table throws', () => {
    expect(() => parseMajors(CHALLENGE)).toThrow()
    expect(() => parseMajors('<table><tr><th>Other</th></tr></table>')).toThrow()
  })
})

describe('merge', () => {
  const project = (version: string, usage: number | null = 1000): ProjectData => ({
    stable: { version, date: '2026-12-01' },
    preview: null,
    covered: true,
    branches: ['1.0'],
    core: [11],
    usage,
  })
  const old: DrupalData = {
    updated: '2026-12-01',
    majors: [{ major: 11, endOfLife: 'Early December 2028' }],
    projects: { drupal: project('11.5.1', null), ai: project('1.5.4') },
  }
  const releases = ({ stable, preview, covered, branches, core }: ProjectData) => ({
    stable,
    preview,
    covered,
    branches,
    core,
  })
  const same: Fresh = {
    majors: old.majors,
    projects: {
      drupal: { releases: releases(old.projects.drupal), usage: null },
      ai: { releases: releases(old.projects.ai), usage: 1000 },
    },
  }
  const withAi = (ai: Partial<Fresh['projects'][string]>): Fresh => ({
    ...same,
    projects: { ...same.projects, ai: { ...same.projects.ai, ...ai } },
  })
  const run = (fresh: Fresh) => merge(old, fresh, '2026-12-21')

  test('the same values change nothing, not even the date', () => {
    expect(run(same)).toEqual({ data: old, changed: false, problems: [], newMajors: [] })
  })

  test('a new version is taken and dated', () => {
    const { data, changed } = run(withAi({ releases: releases(project('1.6.0')) }))
    expect(changed).toBe(true)
    expect(data.updated).toBe('2026-12-21')
    expect(data.projects.ai.stable?.version).toBe('1.6.0')
  })

  test.each<[string, Fresh]>([
    ['releases unavailable', withAi({ releases: new Error('503') })],
    ['usage unavailable', withAi({ usage: new Error('503') })],
    ['usage gone', withAi({ usage: null })],
    ['usage halved', withAi({ usage: 490 })],
    ['stable gone', withAi({ releases: { ...releases(project('1')), stable: null } })],
    ['stable going backwards', withAi({ releases: releases(project('1.5.3')) })],
    ['schedule unavailable', { ...same, majors: new Error('no table') }],
    ['a major gone from the schedule', { ...same, majors: [] }],
  ])('%s: the old value stays and the problem is reported', (_, fresh) => {
    const { data, changed, problems } = run(fresh)
    expect(data).toEqual(old)
    expect(changed).toBe(false)
    expect(problems).toHaveLength(1)
  })

  test('a small project may lose half its few sites without raising an alarm', () => {
    const small = { ...old, projects: { ...old.projects, ai: project('1.5.4', 3) } }
    expect(merge(small, withAi({ usage: 1 }), '2026-12-21').problems).toEqual([])
  })

  test('one problem does not hold back the other values', () => {
    const { data, problems } = run(withAi({ releases: new Error('503'), usage: 1200 }))
    expect(data.projects.ai).toEqual({ ...old.projects.ai, usage: 1200 })
    expect(problems).toHaveLength(1)
  })

  test('a project seen for the first time is added, or reported when it cannot be read', () => {
    const add = (entry: Fresh['projects'][string]) =>
      run({ ...same, projects: { ...same.projects, canvas: entry } })
    expect(add({ releases: releases(project('1.14.2')), usage: 5 }).data.projects.canvas.usage).toBe(5)
    const failed = add({ releases: new Error('404'), usage: 5 })
    expect(failed.data.projects.canvas).toBeUndefined()
    expect(failed.problems).toHaveLength(1)
  })

  test('a new major version of core or Drupal CMS is announced', () => {
    const fresh: Fresh = {
      ...same,
      projects: { ...same.projects, drupal: { releases: releases(project('12.0.0')), usage: null } },
    }
    expect(run(fresh).newMajors).toEqual(['drupal 12'])
    expect(run(withAi({ releases: releases(project('2.0.0')) })).newMajors).toEqual([])
  })
})
