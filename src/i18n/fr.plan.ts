import { NEEDS, opinionFor, type Need } from '../plan/rules'
import type * as en from './en.plan'
import { list } from './fr'

export const labels: typeof en.labels = {
  title: 'Drupal convient-il à votre projet ?',
  intro: 'Décrivez-le et recevez un avis honnête. Parfois, la réponse est un autre outil.',
  example: 'Exemple. Changez ce que vous voulez pour en faire le vôtre.',
  size: 'Quelle est sa taille ?',
  needs: 'Que doit-il faire ?',
  start: 'Quel point de départ vous convient ?',
  from: 'D’où partez-vous ?',
  sizes: { few: 'Quelques pages', editorial: 'Un site éditorial', platform: 'Une plateforme' },
  needNames: {
    languages: 'Plusieurs langues',
    review: 'Relecture avant publication',
    headless: 'Un front-end séparé ou une app',
    integrations: 'Échanges avec d’autres systèmes',
    ai: 'L’aide de l’IA',
    visual: 'Mise en page visuelle',
    shop: 'Vente en ligne',
  },
  starts: { ready: 'Prêt à l’emploi', custom: 'Sur mesure' },
  startHints: {
    ready:
      'Des fonctionnalités courantes déjà choisies et configurées, avec les modules contribués qui les accompagnent.',
    custom: 'Seulement ce dont le projet a besoin, choisi pièce par pièce.',
  },
  origins: { scratch: 'De zéro', existing: 'D’un site existant', drupal7: 'De Drupal 7' },
  expect: 'À quoi s’attendre',
  get: 'Ce que vous obtenez',
  liftOff: 'Décollage',
  readNext: 'À lire ensuite',
  seeOpinion: 'Voir pourquoi',
  inPlan: 'dans votre plan',
  inText: {
    size: { few: 'quelques pages', editorial: 'un site éditorial', platform: 'une plateforme' },
    needs: {
      languages: 'plusieurs langues',
      review: 'une relecture avant publication',
      headless: 'un front-end séparé',
      integrations: 'des échanges avec d’autres systèmes',
      ai: 'l’aide de l’IA',
      visual: 'une mise en page visuelle',
      shop: 'la vente en ligne',
    },
  },
}

export const opinions: typeof en.opinions = {
  medusa: 'Autre destination : Medusa',
  wordpress: 'Autre destination : WordPress',
  headless: 'Cap sur Drupal core, en headless',
  cms: 'Cap sur Drupal CMS',
  core: 'Cap sur Drupal core',
}

const inText = (needs: Need[]) =>
  list(NEEDS.filter((n) => needs.includes(n)).map((n) => labels.inText.needs[n]))

export const why: typeof en.why = ({ size, needs, start, from }) => {
  const site = labels.inText.size[size]
  const wanted = needs.length ? `, avec ${inText(needs)}` : ''
  switch (opinionFor({ size, needs, start, from })) {
    case 'medusa':
      return 'Vous ne demandez que la vente en ligne. Medusa est un moteur de commerce open source, et un chemin plus court qu’une plateforme de contenu.'
    case 'wordpress':
      return `Pour ${needs.length ? 'quelques pages composées visuellement' : site}, l’essentiel de ce qu’offre Drupal resterait inutilisé. WordPress est open source lui aussi, et plus rapide à mettre en place.`
    case 'headless': {
      // Canvas, not core, arranges pages: the list of gains says so.
      const others = needs.filter((n) => n !== 'headless' && n !== 'visual')
      const more = others.length ? `. Il couvre aussi ${inText(others)}` : ''
      return `Vous voulez un front-end séparé pour ${site}. Le cœur de Drupal garde votre contenu structuré et le fournit par une API${more}.`
    }
    case 'cms': {
      const ready = { few: 'prêtes', editorial: 'prêt', platform: 'prête' }[size]
      return `Vous voulez ${site} ${ready} à l’emploi${wanted}. Drupal CMS démarre avec des fonctionnalités courantes déjà choisies et configurées.`
    }
    case 'core':
      return `Vous voulez ${site} sur mesure${wanted}. Avec Drupal core, vous ajoutez ce dont le projet a besoin et rien d’autre.`
  }
}

export const costs: typeof en.costs = {
  byOpinion: {
    medusa: [
      'Un projet de développement : Medusa est un moteur, et la boutique visible reste à construire ou à adapter.',
      'Les parties « Enterprise Edition » sont sous licence commerciale. Le reste est open source.',
    ],
    wordpress: ['Des extensions et des mises à jour à suivre, comme avec tout CMS.'],
    headless: [
      'Deux applications à construire, à héberger et à tenir à jour.',
      'Des aperçus à relier entre les deux, puisque Drupal n’affiche plus les pages.',
    ],
    cms: ['De nombreux modules contribués sont du voyage, et quelqu’un doit les tenir à jour.'],
    core: ['Plus de choix à faire au départ : modules, thème, configuration.'],
  },
  platform: 'Du temps pour concevoir le modèle de contenu avant de construire quoi que ce soit.',
  existing: 'Un inventaire du contenu à garder, puis sa migration.',
  drupal7: 'Une migration vers un nouveau site, pas une mise à jour : Drupal 7 n’est plus pris en charge.',
}

export const others: typeof en.others = {
  medusa:
    'Drupal Commerce, toujours maintenu, est à regarder de près quand le contenu et la boutique vont ensemble.',
  headless: 'Payload, open source lui aussi, convient à une équipe qui travaille entièrement en TypeScript.',
  cms: 'Si cela fait plus de modules que vous ne voulez en maintenir, partez plutôt de Drupal core.',
  core: 'Pour voir vite ce que Drupal sait faire, essayez d’abord Drupal CMS.',
  shop: 'Pour la boutique, Drupal Commerce garde tout au même endroit, et Medusa peut tourner à côté de Drupal.',
}

export const gains: typeof en.gains = {
  languages: {
    decide: 'Le contenu et l’interface dans autant de langues qu’il vous en faut',
    build: 'La traduction du contenu, de la configuration et de l’interface, le tout dans le cœur',
  },
  review: {
    decide: 'Brouillon, relecture, publication : chaque étape a son rôle',
    build: 'Workflows et Content Moderation, dans le cœur',
  },
  headless: {
    decide: 'Le même contenu alimente un site, une app ou un écran',
    build: 'JSON:API, dans le cœur, ou GraphQL, un module contribué',
  },
  integrations: {
    decide: 'Le contenu circule entre Drupal et vos autres outils',
    build: 'JSON:API pour exposer et modifier le contenu, Migrate pour l’importer, tous deux dans le cœur',
  },
  ai: {
    decide: 'L’IA suggère, une personne décide',
    build: 'Le module AI, avec le fournisseur de votre choix, modèles locaux compris',
  },
  visual: {
    decide: 'Les auteurs assemblent des pages avec des composants tout prêts',
    build: 'Canvas, avec les composants de votre thème',
  },
  shop: {
    decide: 'Produits, panier et commandes à côté de votre contenu',
    build: 'Drupal Commerce, un projet contribué',
  },
}

export const visualHeadless: typeof en.visualHeadless = {
  decide: 'Les auteurs disposent les composants de votre front-end, une fois qu’il est relié',
  build: 'Canvas Headless, qui montre les composants de votre front-end dans son éditeur',
}

export const inside: typeof en.inside = {
  open: 'Voir l’intérieur',
  close: 'Fermer',
  title: 'De quoi il serait fait',
  turn: 'Faites-le tourner, ou choisissez une pièce.',
  whole: 'Revoir le vaisseau entier',
}

export const parts: typeof en.parts = {
  core: 'Drupal core',
  medusa: { name: 'Medusa', text: 'Un moteur de commerce open source : produits, panier et commandes.' },
  wordpress: { name: 'WordPress', text: 'Un CMS open source, rapide à mettre en place.' },
  storefront: { name: 'Boutique visible', text: 'À vous de la construire ou de l’adapter.' },
  theme: 'Thème',
}

const PART_NAMES: Record<Need, string> = {
  languages: 'deux antennes paraboliques',
  review: 'une rangée de feux de signalisation',
  headless: 'une proue qui vole toute seule',
  integrations: 'deux bras qui portent des satellites',
  ai: 'un robot rond à ses côtés',
  visual: 'une coque peinte',
  shop: 'six conteneurs de fret',
}

export const describeShip: typeof en.describeShip = (size, needs) => {
  const ship = {
    few: 'Un petit vaisseau spatial',
    editorial: 'Un vaisseau spatial',
    platform: 'Un grand vaisseau spatial aux moteurs latéraux',
  }[size]
  return needs.length ? `${ship}, avec ${list(needs.map((need) => PART_NAMES[need]))}` : ship
}
