// SPDX-License-Identifier: Apache-2.0
// Notes from events, one page each at /notes/<slug>. Each note's module in ./notes/ is
// written by the event-capture export from the event's content file, public fields only;
// edit the content file and export again rather than editing a module by hand. `published`
// is the day a note goes live: it sets the page's article date and is kept here, by hand.

export interface FieldNoteStep {
  text: string
  /** Photo id: a key of `photos`, and the file name of the page master in src/assets/notes/<slug>/. */
  photo?: string
}

export interface FieldNoteTalk {
  id: string
  title: string
  speaker: string
  company?: string
  steps: FieldNoteStep[]
}

export interface FieldNotePhoto {
  alt: string
  /** Shown under the photo in place of the speaker credit, for a photo that is not a slide. */
  caption?: string
}

export interface FieldNoteSection {
  heading: string
  paragraphs: string[]
}

export interface FieldNoteSource {
  title: string
  /** Always https; the export refuses anything else. */
  href: string
  detail?: string
}

export interface FieldNoteLink {
  /** Words of the dek, which has them exactly once; the export checks. */
  text: string
  /** Always https; the export refuses anything else. */
  href: string
}

export interface FieldNote {
  slug: string
  event: string
  /** The event day (ISO). */
  date: string
  title: string
  dek: string
  /** The event's own site, linked from words of the dek. */
  event_link?: FieldNoteLink
  dateline: string
  intro: string[]
  /** Photo ids shown above the intro. */
  opening?: string[]
  talks: FieldNoteTalk[]
  closing?: FieldNoteSection
  sources?: FieldNoteSource[]
  endnotes?: FieldNoteSection[]
  photos: Record<string, FieldNotePhoto>
}

const modules = import.meta.glob<{ default: FieldNote }>('./notes/*.ts', { eager: true })

const published: Record<string, string> = {
  'ai-dev-nyc-2026': '2026-12-15',
}

export const notes = Object.values(modules)
  .map((m) => ({ ...m.default, published: published[m.default.slug] ?? m.default.date }))
  .sort((a, b) => b.published.localeCompare(a.published))

export type PublishedNote = (typeof notes)[number]
