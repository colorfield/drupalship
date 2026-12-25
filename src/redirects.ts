import { localize, type Locale } from './i18n/locale'

/** The pages of the site of 2023, in English and in French. */
const PAGES_2023: Record<string, string> = {
  '/build/ai': '/ai/ai-in-drupal',
  '/build/concepts': '/understand/how-drupal-fits-together',
  '/build/installation': '/try/try-drupal',
  '/build/modules-themes-distributions': '/understand/modules-and-project-browser',
  '/build/site-building': '/understand/how-drupal-fits-together',
  '/build/site-building/configuration': '/understand/how-drupal-fits-together',
  '/build/site-building/content-model': '/understand/content-modeling',
  '/build/site-building/normalize-naming': '/understand/content-modeling',
  '/build/site-building/security-updates': '/decide/versions-and-security',
  '/build/update': '/decide/versions-and-security',
  '/build/when-to-use-drupal': '/decide/is-drupal-right-for-me',
  '/contribute/contribute-to-drupal': '/try/going-further',
  '/credits': '/about',
  '/deploy/continuous-integration-and-delivery': '/decide/hosting',
  '/deploy/drupal-hosting-for-evaluation-and-production': '/decide/hosting',
  '/deploy/production-checklist': '/decide/hosting',
  '/develop/create-a-drupal-module': '/try/development-concepts',
  '/develop/create-a-drupal-theme': '/try/development-concepts',
  '/develop/drupal-development-concepts': '/try/development-concepts',
  '/develop/patch-a-drupal-project': '/try/developer-tools',
  '/develop/toolkit-for-drupal-developers': '/try/developer-tools',
  '/drupal-core-updates': '/decide/versions-and-security',
  '/learn/drupal': '/try/going-further',
  '/learn/php': '/try/going-further',
  '/meet/events': '/try/going-further',
  '/roadmap': '/about',
  '/work/work-with-drupal': '/try/going-further',
  // Their address does not change, but they had others: see `spellings`.
  '/about': '/about',
  '/index': '/',
}

/**
 * Older addresses: those that the site of 2023 redirected itself, its sections, and the site of 2017,
 * which was a directory of links made with Drupal 8. They still receive visits.
 */
const OLDER: Record<string, string> = {
  '/build': '/understand',
  '/build/common-site-building-tasks': '/understand/how-drupal-fits-together',
  '/build/content-model': '/understand/content-modeling',
  '/build/content-modelling-hints': '/understand/content-modeling',
  '/build/drupal-concepts': '/understand/how-drupal-fits-together',
  '/build/drupal-right-solution-my-project': '/decide/is-drupal-right-for-me',
  '/build/installation-drupal-8-core-and-contributed-projects': '/try/try-drupal',
  '/build/normalize-naming': '/understand/content-modeling',
  '/build/normalize-your-naming-conventions': '/understand/content-modeling',
  '/build/production-checklist': '/decide/hosting',
  '/build/security-updates': '/decide/versions-and-security',
  '/contribute': '/try/going-further',
  '/deploy': '/decide/hosting',
  '/develop': '/try',
  '/develop/common-development-tasks': '/try/development-concepts',
  '/develop/development-best-practices': '/try/development-concepts',
  '/develop/drupal-8-release-cycle': '/decide/versions-and-security',
  '/develop/drupal-api': '/try/development-concepts',
  '/develop/drupal-architecture': '/understand/how-drupal-fits-together',
  '/develop/drupal-tools-developers': '/try/developer-tools',
  '/develop/migrate-content-another-website': '/understand/content-modeling',
  '/develop/snippets': '/try/development-concepts',
  '/develop/snippet/:name': '/try/development-concepts',
  '/host': '/decide/hosting',
  '/host/drupal-hosting-for-evaluation-and-production': '/decide/hosting',
  '/host/hosting-development-evaluation-and-production': '/decide/hosting',
  '/learn': '/try/going-further',
  '/learn/learning-resources': '/try/going-further',
  '/meet': '/try/going-further',
  '/work': '/try/going-further',
  '/being-human/:name': '/try/going-further',
  '/changelog': '/about',
  '/contact': '/about',
  '/drupal-ship-project-roadmap': '/about',
  '/projects': '/understand/modules-and-project-browser',
  '/project/distribution/:name': '/understand/recipes-and-site-templates',
  '/project/:name*': '/understand/modules-and-project-browser',
  '/project-type/distribution': '/understand/recipes-and-site-templates',
  '/project-type/:name': '/understand/modules-and-project-browser',
  '/core-version/:name': '/decide/versions-and-security',
  '/articles': '/try/going-further',
  '/article/:name': '/try/going-further',
  '/feedback/:name': '/try/going-further',
  '/organization/:name': '/try/going-further',
  '/source/:name': '/try/going-further',
  '/tags/:name': '/try/going-further',
  '/task/:name': '/try',
  '/topic/:name': '/try/going-further',
}

/** Every way to write the address of a page of 2023: Next.js also answered with the language as a suffix. */
const spellings: Record<Locale, (path: string) => string[]> = {
  en: (path) => [path, `${path}.en`, `/en${path}`, `/en${path}.en`],
  fr: (path) => [`/fr${path}`, `/fr${path}.fr`],
}

export interface Redirect {
  source: string
  destination: string
  permanent: true
}

/** In the order in which Vercel tries them: the first one that matches wins. */
export function vercelRedirects(): Redirect[] {
  const to = (source: string, path: string, locale: Locale): Redirect => ({
    source,
    destination: localize(path, locale),
    permanent: true,
  })
  return [
    ...Object.entries(PAGES_2023).flatMap(([from, path]) =>
      (['en', 'fr'] as const).flatMap((locale) =>
        spellings[locale](from)
          .filter((source) => source !== localize(path, locale))
          .map((source) => to(source, path, locale)),
      ),
    ),
    ...Object.entries(OLDER).flatMap(([from, path]) => [
      to(from, path, 'en'),
      to(`/en${from}`, path, 'en'),
      to(`/fr${from}`, path, 'fr'),
    ]),
    // English was under /en as well.
    to('/en', '/', 'en'),
    { source: '/en/:path*', destination: '/:path*', permanent: true },
  ]
}
