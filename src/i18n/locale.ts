export const LOCALES = ['en', 'fr'] as const
export type Locale = (typeof LOCALES)[number]

/** The path of a page as visitors see it, out of the name of its file. */
const clean = (pathname: string) =>
  pathname
    .replace(/\.html$/, '')
    .replace(/\/index$/, '')
    .replace(/(?<=.)\/$/, '') || '/'

export const localeOf = (pathname: string): Locale => (/^\/fr(\/|$)/.test(clean(pathname)) ? 'fr' : 'en')

/** The same path without its language: the one of the English page. */
export const pathOf = (pathname: string): string => clean(pathname).replace(/^\/fr(?=\/|$)/, '') || '/'

/** English is at the root, French under /fr, with the same names. */
export function localize(path: string, locale: Locale): string {
  if (locale === 'en') return path
  return path === '/' ? `/${locale}` : `/${locale}${path}`
}

/** For getStaticPaths of the pages under [...locale]. */
export const LOCALE_PARAMS = LOCALES.map((locale) => ({
  locale,
  param: locale === 'en' ? undefined : locale,
}))
