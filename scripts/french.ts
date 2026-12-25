// Puts the apostrophes and the no-break spaces of French where they belong:
//   pnpm french
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { frenchGuide, frenchStrings } from '../src/i18n/typography'

const ROOT = join(import.meta.dirname, '..', 'src')
const GUIDES = 'content/guides/fr'

export function frenchFiles() {
  const guides = readdirSync(join(ROOT, GUIDES), { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.mdx'))
    .map((file) => `${GUIDES}/${file}`)
  return [
    ...['i18n/fr.ts', 'i18n/fr.plan.ts'].map((file) => ({ file, fix: frenchStrings })),
    ...['i18n/about.fr.mdx', ...guides].map((file) => ({ file, fix: frenchGuide })),
  ].map(({ file, fix }) => ({ file, path: join(ROOT, file), fix }))
}

if (process.argv[1] === import.meta.filename)
  for (const { file, path, fix } of frenchFiles()) {
    const text = readFileSync(path, 'utf8')
    if (fix(text) === text) continue
    writeFileSync(path, fix(text))
    console.log(`corrected ${file}`)
  }
