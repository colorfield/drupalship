import type { Role } from '../lib/guides'
import { system } from './en'
import {
  NEEDS,
  opinionFor,
  type Need,
  type Opinion,
  type Origin,
  type Plan,
  type Size,
  type Start,
} from '../plan/rules'

export const labels = {
  title: 'Is Drupal right for your project?',
  intro: 'Describe it, and get an honest opinion. Sometimes the answer is another tool.',
  example: 'Example. Change anything to make it yours.',
  size: 'How big is it?',
  needs: 'What must it do?',
  start: 'Which starting point suits you?',
  from: 'Where do you come from?',
  sizes: { few: 'A few pages', editorial: 'An editorial site', platform: 'A platform' } satisfies Record<
    Size,
    string
  >,
  needNames: {
    languages: 'Several languages',
    review: 'Review before publishing',
    headless: 'A separate frontend or an app',
    integrations: 'Exchange data with other systems',
    ai: 'Help from AI',
    visual: 'Pages composed visually',
    shop: 'Online sales',
  } satisfies Record<Need, string>,
  starts: { ready: 'Ready to use', custom: 'Made to measure' } satisfies Record<Start, string>,
  startHints: {
    ready: 'Common features already chosen and configured, with the contributed modules they bring.',
    custom: 'Only what the project needs, chosen piece by piece.',
  } satisfies Record<Start, string>,
  origins: {
    scratch: 'Nothing yet',
    existing: 'An existing site',
    drupal7: 'A Drupal 7 site',
  } satisfies Record<Origin, string>,
  expect: 'What to expect',
  get: 'What you get',
  liftOff: 'Lift off',
  readNext: 'Read next',
  seeOpinion: 'See why',
  inPlan: 'in your plan',
  inText: {
    size: { few: 'a few pages', editorial: 'an editorial site', platform: 'a platform' } satisfies Record<
      Size,
      string
    >,
    needs: {
      languages: 'several languages',
      review: 'review before publishing',
      headless: 'a separate frontend',
      integrations: 'exchanges with other systems',
      ai: 'help from AI',
      visual: 'pages composed visually',
      shop: 'online sales',
    } satisfies Record<Need, string>,
  },
}

export const opinions: Record<Opinion, string> = {
  medusa: 'Another destination: Medusa',
  wordpress: 'Another destination: WordPress',
  headless: 'Heading for Drupal core, headless',
  cms: 'Heading for Drupal CMS',
  core: 'Heading for Drupal core',
}

const and = (items: string[]) =>
  items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`

const inText = (needs: Need[]) =>
  and(NEEDS.filter((n) => needs.includes(n)).map((n) => labels.inText.needs[n]))

export function why({ size, needs, start, from }: Plan): string {
  const site = labels.inText.size[size]
  const wanted = needs.length ? `, with ${inText(needs)}` : ''
  switch (opinionFor({ size, needs, start, from })) {
    case 'medusa':
      return 'Online sales are all you asked for. Medusa is an open source commerce engine, and a shorter way there than a content platform.'
    case 'wordpress':
      return `For ${needs.length ? 'a few pages composed visually' : site}, most of what Drupal offers would stay unused. WordPress is open source too, and quicker to set up.`
    case 'headless': {
      // Canvas, not core, arranges pages: the list of gains says so.
      const others = needs.filter((n) => n !== 'headless' && n !== 'visual')
      return `You want a separate frontend for ${site}. Core keeps your content structured and delivers it through an API${others.length ? `, and it also covers ${inText(others)}` : ''}.`
    }
    case 'cms':
      return `You want ${site} ${size === 'few' ? 'that are' : 'that is'} ready to use${wanted}. Drupal CMS starts with common features already chosen and configured.`
    case 'core':
      return `You want ${site} made to measure${wanted}. Core lets you add what the project needs and nothing else.`
  }
}

/** At least one honest cost or constraint. */
export function expectations(plan: Plan): string[] {
  const opinion = opinionFor(plan)
  const list: Record<Opinion, string[]> = {
    medusa: [
      'A development project: Medusa is an engine, and the storefront is yours to build or adapt.',
      'Its Enterprise Edition parts are under a commercial license. The rest is open source.',
    ],
    wordpress: ['Plugins and updates to look after, as with any CMS.'],
    headless: [
      'Two applications to build, host and keep up to date.',
      'Previews to connect between the two, since Drupal no longer draws the pages.',
    ],
    cms: ['Many contributed modules come along, and someone has to keep them up to date.'],
    core: ['More choices to make at the start: modules, theme, configuration.'],
  }
  const result = [...list[opinion]]
  if (plan.size === 'platform' && opinion !== 'medusa')
    result.push('Time to design the content model before building anything.')
  if (plan.from === 'existing') result.push('An inventory of the content to keep, then its migration.')
  if (plan.from === 'drupal7')
    result.push('A migration to a new site, not an update: Drupal 7 is no longer supported.')
  return result
}

/** Other open source options worth a look. */
export function also(plan: Plan): string[] {
  const opinion = opinionFor(plan)
  if (opinion === 'medusa')
    return ['Drupal Commerce, still maintained, is the one to look at when content and shop belong together.']
  const result: string[] = []
  if (opinion === 'headless')
    result.push('Payload, open source too, suits a team that works entirely in TypeScript.')
  if (opinion === 'cms')
    result.push('If that is more modules than you want to maintain, start from Drupal core instead.')
  if (opinion === 'core') result.push('To see quickly what Drupal can do, try Drupal CMS first.')
  if (plan.needs.includes('shop'))
    result.push(
      'For the shop, Drupal Commerce keeps everything in one place, and Medusa can run beside Drupal.',
    )
  return result
}

const gains: Record<Need, Record<Role, string>> = {
  languages: {
    decide: 'Content and interface in as many languages as you need',
    build: 'Content, configuration and interface translation, all in core',
  },
  review: {
    decide: 'Draft, review, publish: each step has its own role',
    build: 'Workflows and Content Moderation, in core',
  },
  headless: {
    decide: 'The same content feeds a website, an app or a screen',
    build: 'JSON:API, in core, or GraphQL, a contributed module',
  },
  integrations: {
    decide: 'Content moves to and from your other tools',
    build: 'JSON:API to expose and update content, Migrate to import it, both in core',
  },
  ai: {
    decide: 'AI suggests, a person decides',
    build: 'The AI module, with the provider you choose, local models included',
  },
  visual: {
    decide: 'Authors assemble pages from ready-made components',
    build: 'Canvas, with the components of your theme',
  },
  shop: {
    decide: 'Products, cart and orders next to your content',
    build: 'Drupal Commerce, a contributed project',
  },
}

/** Canvas can show the components of a separate frontend in its editor. */
const visualHeadless: Record<Role, string> = {
  decide: 'Authors arrange the components of your frontend, once it is connected',
  build: 'Canvas Headless, which shows the components of your frontend in its editor',
}

/** What each need brings, in the words of each role. Nothing when Drupal is not the answer. */
export function gainsFor(plan: Plan, role: Role): string[] {
  const opinion = opinionFor(plan)
  if (opinion === 'medusa' || opinion === 'wordpress') return []
  return plan.needs.map((n) =>
    opinion === 'headless' && n === 'visual' ? visualHeadless[role] : gains[n][role],
  )
}

/** The view that takes the ship apart. */
export const inside = {
  open: 'Look inside',
  close: 'Close',
  title: 'What it would be made of',
  turn: 'Turn it, or pick a part.',
  whole: 'See the whole ship',
}

export interface Note {
  id: 'engine' | 'cms' | 'look' | Need
  name: string
  text: string
}

/** What each part of the ship stands for, in the words of each role. */
export function notesFor(plan: Plan, role: Role): Note[] {
  const opinion = opinionFor(plan)
  const described = (name: string) => system.find((part) => part.name === name)!.text
  const engines: Record<Opinion, Omit<Note, 'id'>> = {
    medusa: { name: 'Medusa', text: 'An open source commerce engine: products, cart and orders.' },
    wordpress: { name: 'WordPress', text: 'An open source CMS, quick to set up.' },
    headless: { name: 'Drupal core', text: described('Core') },
    cms: { name: 'Drupal core', text: described('Core') },
    core: { name: 'Drupal core', text: described('Core') },
  }
  const look: Omit<Note, 'id'> =
    opinion === 'medusa'
      ? { name: 'Storefront', text: 'Yours to build or adapt.' }
      : { name: 'Theme', text: described('Themes') }
  const gained = gainsFor(plan, role)
  return [
    { id: 'engine', ...engines[opinion] },
    ...(opinion === 'cms' ? [{ id: 'cms' as const, name: 'Drupal CMS', text: described('Drupal CMS') }] : []),
    // A separate frontend draws the pages itself: there is no theme.
    ...(plan.needs.includes('headless') ? [] : [{ id: 'look' as const, ...look }]),
    ...plan.needs.map((need, i) => ({ id: need, name: labels.needNames[need], text: gained[i] ?? '' })),
  ]
}

const PART_NAMES: Record<Need, string> = {
  languages: 'two dish antennas',
  review: 'a row of signal lights',
  headless: 'a bow that flies on its own',
  integrations: 'two arms holding satellites',
  ai: 'a round robot at its side',
  visual: 'a painted hull',
  shop: 'six cargo containers',
}

export function describeShip(size: Size, needs: Need[]): string {
  const ship = {
    few: 'A small spaceship',
    editorial: 'A spaceship',
    platform: 'A large spaceship with side engines',
  }[size]
  return needs.length ? `${ship}, with ${and(needs.map((need) => PART_NAMES[need]))}` : ship
}
