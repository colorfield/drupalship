/** What is not prose in a guide: code, components, addresses, and some lines of the front matter. */
const IN_GUIDES =
  /^```[\s\S]*?^```$|`[^`\n]*`|<\/?[A-Za-z][^>]*>|\]\([^)\s]*\)|^\s*(?:- )?(?:url|related|projects|checked|roles|vendor):.*$|^import .*$/gm
/** What is not prose in a string of TypeScript. */
const IN_STRINGS = /\$\{(?:[^{}]|\{[^{}]*\})*\}/g

/** Stands for what is not prose while the rest changes. */
const KEPT = '\ue000'

/**
 * The typography of French: curly apostrophes, and spaces that do not break before ; : ! ? and inside « ».
 * They are ordinary no-break spaces, since our fonts do not have the narrow ones.
 * `pnpm french` applies it to the French texts, and a test checks that nothing is left to do.
 */
export function french(text: string, notProse: RegExp = IN_STRINGS): string {
  const kept = text.match(notProse) ?? []
  return text
    .replace(notProse, KEPT)
    .replace(/(?<=\p{L})'(?=[\p{L}\p{N}*[«\ue000])/gu, '’')
    .replace(/(?<=[^\s:|])[ \u202f](?=[;:!?»](?:[\s)*"'’,.<\ue000]|$))/gmu, '\u00a0')
    .replace(/«[ \u202f]?(?=[^\s\u00a0])/gu, '«\u00a0')
    .replaceAll(KEPT, () => kept.shift()!)
}

export const frenchGuide = (source: string) => french(source, IN_GUIDES)

/** Only the strings of a TypeScript file are in French. */
export const frenchStrings = (source: string) =>
  source.replace(
    /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/g,
    (string) => string[0] + french(string.slice(1, -1)) + string[0],
  )
