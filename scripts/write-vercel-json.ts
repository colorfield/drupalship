// Writes the redirects of src/redirects.ts in vercel.json, and leaves the rest of it as it is:
//   pnpm redirects
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { vercelRedirects } from '../src/redirects'

const FILE = join(import.meta.dirname, '..', 'vercel.json')

const lines = vercelRedirects().map((redirect) => `    ${JSON.stringify(redirect)}`)
const settings = Object.entries(JSON.parse(readFileSync(FILE, 'utf8')))
  .filter(([key]) => key !== 'redirects')
  .map(([key, value]) => `  ${JSON.stringify(key)}: ${JSON.stringify(value)}`)
writeFileSync(FILE, `{\n${[...settings, `  "redirects": [\n${lines.join(',\n')}\n  ]`].join(',\n')}\n}\n`)
console.log(`${lines.length} redirects`)
