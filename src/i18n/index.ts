import * as en from './en'
import * as fr from './fr'
import { localeOf, localize } from './locale'

const TEXTS = { en, fr }

/** The interface in the language of a page: `const { ui, to } = texts(Astro.url)`. */
export function texts({ pathname }: URL) {
  const locale = localeOf(pathname)
  return {
    locale,
    ...TEXTS[locale],
    /** The address of a page of the site, in the same language. */
    to: (path: string) => localize(path, locale),
  }
}
