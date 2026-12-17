import { getCollection, type CollectionEntry } from 'astro:content'
import { GUIDE_IDS, SECTIONS, type Section } from './guides'

export interface PublishedGuide {
  id: string
  section: Section
  entry: CollectionEntry<'guides'>
}

/** The guides written so far, in reading order. */
export async function publishedGuides(): Promise<PublishedGuide[]> {
  const entries = new Map(
    (await getCollection('guides')).map((entry) => [entry.id.replace(/^en\//, ''), entry]),
  )
  return GUIDE_IDS.flatMap((id) => {
    const entry = entries.get(id)
    const section = SECTIONS.find((s) => id.startsWith(`${s}/`))!
    return entry ? [{ id, section, entry }] : []
  })
}
