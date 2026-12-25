import type * as en from './en'

export const sections: typeof en.sections = {
  decide: {
    name: 'Décider',
    intro: 'Si Drupal convient à votre projet, ce qu’il vous demande et pour combien de temps.',
  },
  understand: {
    name: 'Comprendre',
    intro: 'Comment les pièces s’assemblent, sans commencer par lire la documentation.',
  },
  ai: {
    name: 'IA',
    intro:
      'Ce que l’IA fait aujourd’hui dans Drupal, ce qui est seulement annoncé, et comment garder la main.',
  },
  try: { name: 'Essayer', intro: 'D’un premier coup d’œil en ligne à votre propre code.' },
}

export const roles: typeof en.roles = {
  decide: { choice: 'Je décide', reading: 'Si vous décidez' },
  build: { choice: 'Je construis', reading: 'Si vous construisez' },
}

export const ui: typeof en.ui = {
  skip: 'Aller au contenu',
  mainNav: 'Principale',
  sectionNav: (section) => `Guides de la section ${section}`,
  home: 'Drupalship, accueil',
  shareImage: 'Un vaisseau spatial blanc, bleu et orange en route vers une planète',
  anatomy: 'Un vaisseau spatial démonté, avec un numéro sur chaque pièce',
  roleSwitch: 'Votre rôle',
  darkMode: 'Mode sombre',
  otherLanguage: 'Read this page in English',
  sources: 'Sources',
  vendor: 'fournisseur',
  related: 'À lire ensuite',
  checked: 'Dernière vérification le',
  developersOnly: 'Pour les développeurs',
  updated: (date) => `Chiffres de drupal.org, mis à jour le ${date}`,
  maturity: { stable: 'Stable', testing: 'En test', announced: 'Annoncé' },
  modules: {
    name: 'Module',
    sites: 'Sites',
    runsOn: (major) => `Drupal ${major}`,
    ready: 'Prêt',
    notYet: 'Pas encore',
  },
  allGuides: 'Tous les guides',
  homeDescription:
    'Décrivez votre projet et recevez un avis honnête sur Drupal, avec de courts guides pour comprendre le reste.',
  withoutScripts: {
    before: 'Commencez par ',
    link: 'les signes pour et contre',
    after: ', ou choisissez un guide ci-dessous.',
  },
  footerNav: 'À propos de ce site',
  about: 'À propos',
  notFoundTitle: 'Rien à ces coordonnées',
  notFound:
    'Cette page n’existe pas, ou n’existe plus. L’un de ces guides contient peut-être ce que vous cherchiez.',
}

export const formatDate: typeof en.formatDate = (date) =>
  date
    .toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    .replace(/^1 /, '1er ')

/** With the space that our fonts have, rather than the narrow one. */
export const formatNumber: typeof en.formatNumber = (value) =>
  value.toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0')

export const list: typeof en.list = (items) =>
  items.length < 2 ? `${items[0] ?? ''}` : `${items.slice(0, -1).join(', ')} et ${items.at(-1)}`

const PARTS = { Early: 'début', Mid: 'mi-', Late: 'fin' }
const MONTHS = [
  ...['January', 'February', 'March', 'April', 'May', 'June'],
  ...['July', 'August', 'September', 'October', 'November', 'December'],
]

/** "Early December 2028" or "December 11, 2026", as drupal.org writes them. Anything else stops the build. */
export const roughDate: typeof en.roughDate = (text) => {
  const [, part, name, day, year] =
    /^(?:(Early|Mid|Late)[ -])?([A-Z][a-z]+)(?: (\d+),)? (\d{4})$/.exec(text) ?? []
  const index = MONTHS.indexOf(name)
  if (index < 0) throw new Error(`No French for the date "${text}": see src/i18n/fr.ts`)
  if (day) return formatDate(new Date(Date.UTC(Number(year), index, Number(day))))
  const month = new Date(Date.UTC(2000, index)).toLocaleDateString('fr-FR', {
    month: 'long',
    timeZone: 'UTC',
  })
  const before = part ? PARTS[part as keyof typeof PARTS] : ''
  return `${before}${before && !before.endsWith('-') ? ' ' : ''}${month} ${year}`
}

export const system: typeof en.system = [
  {
    id: 'core',
    name: 'Le cœur',
    text: 'Contenu, utilisateurs, permissions, langues et configuration. Tout le reste repose dessus.',
    guide: 'understand/content-modeling',
  },
  {
    id: 'cms',
    name: 'Drupal CMS',
    text: 'Le cœur, avec des fonctionnalités courantes déjà choisies et configurées.',
    guide: 'decide/drupal-cms-or-core',
  },
  {
    id: 'recipes',
    name: 'Les recettes',
    text: 'Une fonctionnalité ajoutée en une étape : des modules et leur configuration.',
    guide: 'understand/recipes-and-site-templates',
  },
  {
    id: 'modules',
    name: 'Les modules',
    text: 'Des fonctionnalités en plus, écrites et maintenues par la communauté ou par vous.',
    guide: 'understand/modules-and-project-browser',
  },
  { id: 'themes', name: 'Les thèmes', text: 'L’apparence du site : gabarits, styles et composants.' },
  {
    id: 'canvas',
    name: 'Canvas',
    text: 'L’éditeur où les auteurs composent des pages avec des composants.',
    guide: 'understand/canvas',
  },
  {
    id: 'ai',
    name: 'L’IA',
    text: 'Des modules facultatifs qui suggèrent, traduisent ou cherchent, avec le fournisseur que vous choisissez.',
    guide: 'ai/ai-in-drupal',
  },
]
