// Reads versions, usage and end of life on drupal.org and writes
// src/data/drupal.json. Good values are written even when others failed; the
// exit code then says that something needs a look.
import { appendFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import type { DrupalData } from '../src/data/drupal'
import { merge, parseMajors, parseReleases, parseUsage, roundUsage, type Fresh } from '../src/data/refresh'

const ROOT = join(import.meta.dirname, '..')
const FILE = join(ROOT, 'src/data/drupal.json')
const GUIDES = join(ROOT, 'src/content/guides/en')
const SCHEDULE = 'https://classic.drupal.org/about/core/policies/core-release-cycles/schedule'
const ALWAYS = [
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
]

const guides = readdirSync(GUIDES, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.mdx'))
  .map((file) => {
    const front = parse(readFileSync(join(GUIDES, file), 'utf8').split('\n---')[0].replace(/^---/, ''))
    return { title: front.title as string, projects: (front.projects ?? []) as string[] }
  })

async function read<T>(url: string, convert: (text: string) => T): Promise<T | Error> {
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'drupalship-data' },
      signal: AbortSignal.timeout(30_000),
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return convert(await response.text())
  } catch (error) {
    return error instanceof Error ? error : new Error(String(error))
  }
}

const usageOf = (json: string) => {
  const usage = parseUsage(json)
  return usage === null ? null : roundUsage(usage)
}

const fresh: Fresh = { majors: await read(SCHEDULE, parseMajors), projects: {} }
// One request at a time, out of respect for drupal.org.
for (const name of new Set([...ALWAYS, ...guides.flatMap((guide) => guide.projects)])) {
  fresh.projects[name] = {
    releases: await read(`https://updates.drupal.org/release-history/${name}/current`, parseReleases),
    usage: await read(`https://www.drupal.org/api-d7/node.json?field_project_machine_name=${name}`, usageOf),
  }
}

const old = JSON.parse(readFileSync(FILE, 'utf8')) as DrupalData
const { data, changed, problems, newMajors } = merge(old, fresh, new Date().toISOString().slice(0, 10))

if (changed) writeFileSync(FILE, `${JSON.stringify(data, null, 2)}\n`)
console.log(changed ? 'drupal.json updated' : 'nothing new')

for (const major of newMajors) {
  const name = major.split(' ')[0]
  const titles = guides.filter((guide) => guide.projects.includes(name)).map((guide) => guide.title)
  console.log(`new major version: ${major}. Guides to reread: ${titles.join('; ')}`)
  if (process.env.GITHUB_OUTPUT) {
    const body = titles.map((title) => `- [ ] ${title}`).join('\n')
    appendFileSync(process.env.GITHUB_OUTPUT, `${name}_major=${major}\n${name}_guides<<END\n${body}\nEND\n`)
  }
}

if (problems.length) {
  console.error(`kept the last known values for:\n${problems.map((p) => `- ${p}`).join('\n')}`)
  process.exitCode = 1
}
