// @vitest-environment node
import { readFileSync } from 'node:fs'
import { frenchFiles } from '../../scripts/french'
import { french, frenchGuide, frenchStrings } from './typography'

const NB = '\u00a0'

test('apostrophes and spaces', () => {
  expect(french("l'API d'un site : « prêt » ? Oui ; non !")).toBe(
    `l’API d’un site${NB}: «${NB}prêt${NB}»${NB}? Oui${NB}; non${NB}!`,
  )
  expect(french('à 12:00, sur https://drupal.org, JSON:API')).toBe(
    'à 12:00, sur https://drupal.org, JSON:API',
  )
})

test('code, addresses and components stay as they are', () => {
  const guide = [
    "url: https://example.org/l'adresse",
    "l'`option = 'a' ? b : c` et l'<Version of=\"ai\" />",
    '```sh',
    "echo 'l'essai' : ok",
    '```',
  ].join('\n')
  expect(frenchGuide(guide)).toBe(guide.replace("l'`option", 'l’`option').replace("l'<Version", 'l’<Version'))
})

test('in TypeScript, only the words of the strings change', () => {
  const code = "const text = yes ? `Pour ${a ? 'x' : b} : l'${c}` : d"
  expect(frenchStrings(code)).toBe(code.replace("} : l'", `}${NB}: l’`))
})

// Run `pnpm french` when this fails.
test.each(frenchFiles())('$file follows the typography of French', ({ path, fix }) => {
  const text = readFileSync(path, 'utf8')
  expect(text).toBe(fix(text))
})
