import { endOfLife, latestMajor, maturity, project, runsOn } from './drupal'

test('every project the guides rely on is known', () => {
  for (const name of [
    'drupal',
    'cms',
    'canvas',
    'project_browser',
    'ai',
    'ai_agents',
    'ai_context',
    'mcp_server',
    'commerce',
    'graphql',
  ])
    expect(project(name).branches).toBeInstanceOf(Array)
  expect(['stable', 'testing']).toContain(maturity('ai'))
})

test('an unknown project or major stops the build', () => {
  expect(() => project('nope')).toThrow(/nope/)
  expect(() => endOfLife(6)).toThrow(/6/)
})

test('end of life of a supported major', () => expect(endOfLife(11)).toMatch(/2028/))

test('the latest major version is the newest one of the schedule', () => expect(latestMajor()).toBe(12))

test('the versions a project runs on, as words', () => {
  expect(runsOn([11])).toBe('Drupal 11')
  expect(runsOn([10, 11])).toBe('Drupal 10 and 11')
  expect(runsOn([10, 11, 12])).toBe('Drupal 10, 11 and 12')
})
