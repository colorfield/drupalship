import { getCollection, type CollectionEntry } from 'astro:content'
import type { Locale } from '../i18n/locale'
import { GUIDE_IDS, SECTIONS, type Section } from './guides'

export interface PublishedGuide {
  id: string
  section: Section
  entry: CollectionEntry<'guides'>
}

/** The guides of a language written so far, in reading order. */
export async function publishedGuides(locale: Locale): Promise<PublishedGuide[]> {
  const entries = new Map(
    (await getCollection('guides', ({ id }) => id.startsWith(`${locale}/`))).map((entry) => [
      entry.id.slice(locale.length + 1),
      entry,
    ]),
  )
  return GUIDE_IDS.flatMap((id) => {
    const entry = entries.get(id)
    const section = SECTIONS.find((s) => id.startsWith(`${s}/`))!
    return entry ? [{ id, section, entry }] : []
  })
}
