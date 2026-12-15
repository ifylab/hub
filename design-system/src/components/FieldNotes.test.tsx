// SPDX-License-Identifier: Apache-2.0
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import { render, screen, cleanup, act, within } from '@testing-library/react'
import { FieldNotes } from './FieldNotes'
import type { FieldNotesProps, FieldNotesTalk } from './FieldNotes'

afterEach(cleanup)

// jsdom has no IntersectionObserver: a stub that lets a test say what crosses each line.
type Observer = { cb: IntersectionObserverCallback; targets: Element[]; options?: IntersectionObserverInit }
let observers: Observer[] = []
beforeEach(() => {
  observers = []
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      targets: Element[] = []
      constructor(cb: IntersectionObserverCallback, options?: IntersectionObserverInit) {
        observers.push({ cb, targets: this.targets, options })
      }
      observe(el: Element) {
        this.targets.push(el)
      }
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return []
      }
    },
  )
})
afterEach(() => {
  vi.unstubAllGlobals()
})

// Tell the observer watching the targets that they crossed its line, in one callback.
function cross(targets: Element | Element[], isIntersecting: boolean) {
  const list = Array.isArray(targets) ? targets : [targets]
  const o = observers.find((ob) => ob.targets.includes(list[0]))!
  const entries = list.map((target) => ({ target, isIntersecting }) as unknown as IntersectionObserverEntry)
  act(() => o.cb(entries, {} as IntersectionObserver))
}

const photo = (alt: string, credit?: string) => ({ src: `/${alt}.jpg`, width: 1200, height: 800, alt, credit })
const TALKS: FieldNotesTalk[] = [
  {
    id: 't1',
    title: 'Agent code',
    speaker: 'Ana Lee',
    company: 'Acme',
    steps: [
      { text: 'The opening line.', photo: photo('The first slide', 'Slide: Ana Lee, Acme') },
      { text: 'The limits.', photo: photo('The second slide', 'Slide: Ana Lee, Acme') },
      { text: 'A paragraph with no photo of its own.' },
      { text: 'The proposal.', photo: photo('The third slide', 'Slide: Ana Lee, Acme') },
    ],
  },
  { id: 't2', title: 'Craft', speaker: 'Bo Ray', steps: [{ text: 'Second talk.' }] },
]

const PROPS: FieldNotesProps = {
  title: 'Event 26: checking and context',
  dek: 'A report on two talks.',
  author: 'A Writer',
  dateline: '30 November 2026 · Pier 60',
  opening: [photo('The room before the first talk', 'The room'), { ...photo('Lunch', 'Lunch'), width: 800, height: 1200 }],
  intro: ['Most talks asked how agent work gets checked.', 'The sections follow the day.'],
  talks: TALKS,
  closing: { heading: 'Where the talks met', paragraphs: ['Both cited one paper.'] },
  sources: [{ title: 'A paper', href: 'https://example.org/paper', detail: 'A and B, 2026. Cited by Ana Lee.' }],
  endnotes: [
    { heading: 'About the figures', paragraphs: ['As on the slides.'] },
    { heading: 'Credits', paragraphs: ['Photos by A Writer.'] },
  ],
}

const renderNotes = (props: Partial<FieldNotesProps> = {}) => render(<FieldNotes {...PROPS} {...props} />)
const figureFor = (alt: string) => screen.getByRole('img', { name: alt }).closest('figure')!

describe('FieldNotes', () => {
  it('opens with the title, the opening photos at one height, and the intro', () => {
    renderNotes()
    const h1 = screen.getByRole('heading', { level: 1 })
    expect(h1).toHaveTextContent('Event 26: checking and context')
    expect(within(h1).getByText('Event 26:')).toBeInTheDocument()
    expect(screen.getByText('A report on two talks.')).toBeInTheDocument()
    expect(screen.getByText('A Writer · 30 November 2026 · Pier 60')).toBeInTheDocument()
    const room = figureFor('The room before the first talk')
    expect(room.style.flexGrow).toBe('1.5')
    expect(figureFor('Lunch').style.flexGrow).toBe(String(800 / 1200))
    expect(within(room).getByRole('img')).toHaveAttribute('loading', 'eager')
    expect(within(room).getByText('The room')).toBeInTheDocument()
    expect(screen.getByText('Most talks asked how agent work gets checked.')).toBeInTheDocument()
    expect(screen.getByText('The sections follow the day.')).toBeInTheDocument()
  })

  it('links the event in the dek to its own site, in a new tab', () => {
    const dek = 'A report on two talks from the Event 26 conference.'
    renderNotes({ dek, eventLink: { text: 'the Event 26 conference', href: 'https://example.org/event' } })
    const link = screen.getByRole('link', { name: 'the Event 26 conference' })
    expect(link).toHaveAttribute('href', 'https://example.org/event')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link.closest('p')?.textContent).toBe(dek)
    cleanup()
    // words the dek does not have leave it plain
    renderNotes({ eventLink: { text: 'Elsewhere', href: 'https://example.org/event' } })
    expect(screen.getByText('A report on two talks.')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Elsewhere' })).toBeNull()
  })

  it('lists the talks at the head of the sessions, each linked to its section', () => {
    renderNotes()
    const contents = screen.getByRole('navigation', { name: 'Contents' })
    const link = within(contents).getByRole('link', { name: 'Agent code' })
    expect(link).toHaveAttribute('href', '#t1')
    expect(within(contents).getByText('Ana Lee, Acme')).toBeInTheDocument()
    expect(within(contents).getByText('01')).toBeInTheDocument()
    expect(within(contents).getByRole('link', { name: 'Craft' })).toHaveAttribute('href', '#t2')
  })

  it('renders one numbered section per talk, each photo above its paragraph, the first one shown', () => {
    renderNotes()
    const headings = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
    expect(headings).toEqual(['Agent code', 'Craft'])
    const first = screen.getByRole('region', { name: 'Agent code' })
    expect(first).toHaveAttribute('id', 't1')
    expect(within(first).getByText('01')).toBeInTheDocument()
    expect(within(first).getAllByText('Slide: Ana Lee, Acme')).toHaveLength(3)
    const order = [...first.querySelectorAll('figure img, p[data-step]')].map(
      (el) => el.getAttribute('alt') ?? el.textContent,
    )
    expect(order).toEqual([
      'The first slide',
      'The opening line.',
      'The second slide',
      'The limits.',
      'A paragraph with no photo of its own.',
      'The third slide',
      'The proposal.',
    ])
    expect(figureFor('The first slide')).toHaveAttribute('data-shown')
    expect(first.querySelectorAll('[data-shown]')).toHaveLength(1)
    const second = screen.getByRole('region', { name: 'Craft' })
    expect(within(second).getByText('Bo Ray')).toBeInTheDocument()
    expect(within(second).queryByRole('img')).toBeNull()
  })

  it('hands the photo over as the reader reaches each paragraph, and back', () => {
    renderNotes()
    const steps = [...screen.getByRole('region', { name: 'Agent code' }).querySelectorAll('[data-step]')]
    const stepObserver = observers.find((o) => o.targets.includes(steps[0]))!
    // the box runs from far above the page down to a line 45% down the viewport
    expect(stepObserver.options?.rootMargin).toBe('100000px 0px -55% 0px')
    expect(stepObserver.targets).toEqual(steps)
    const shown = () => document.querySelector('#t1 [data-shown] img')?.getAttribute('alt')

    cross(steps[0], true)
    cross(steps[1], true)
    expect(shown()).toBe('The second slide')
    // a paragraph with no photo keeps the last one
    cross(steps[2], true)
    expect(shown()).toBe('The second slide')
    cross(steps[3], true)
    expect(shown()).toBe('The third slide')
    // scrolling back up, each paragraph that drops below the line gives its photo back
    cross(steps[3], false)
    expect(shown()).toBe('The second slide')
    // a jump to the top drops the rest at once
    cross(steps.slice(0, 3), false)
    expect(shown()).toBe('The first slide')
    // and a jump down past the talk reaches them all at once
    cross(steps, true)
    expect(shown()).toBe('The third slide')
    expect(document.querySelectorAll('#t1 [data-shown]')).toHaveLength(1)
  })

  it('watches no steps in a talk with fewer than two photos', () => {
    renderNotes()
    const step = screen.getByRole('region', { name: 'Craft' }).querySelector('[data-step]')!
    expect(observers.some((o) => o.targets.includes(step))).toBe(false)
  })

  it('runs one wire: each section starts where the last one ended, and the tail leaves the last', () => {
    const { container } = renderNotes()
    const spines = [...container.querySelectorAll('[data-talk] svg[viewBox="0 0 88 1000"] path')].map((p) =>
      p.getAttribute('d'),
    )
    // a guide and a line per section, on the same path
    expect(spines).toHaveLength(4)
    expect(spines[0]).toBe(spines[1])
    expect(spines[0]).toMatch(/^M 22 0 .* 48 1000$/)
    expect(spines[2]).toMatch(/^M 48 0 .* 24 1000$/)
    const tail = container.querySelector('svg[viewBox="0 0 88 48"] path')
    expect(tail).toHaveAttribute('d', 'M 24 0 L 24 40')
  })

  it('gives the accent to the talk that crosses the reading line', () => {
    const { container } = renderNotes()
    const section = (id: string) => container.querySelector(`#${id}`)!
    const talkObserver = observers.find((o) => o.targets.includes(section('t1')))!
    expect(talkObserver.options?.rootMargin).toBe('-40% 0px -60% 0px')
    expect(section('t1')).not.toHaveAttribute('data-current')
    cross(section('t2'), true)
    expect(section('t2')).toHaveAttribute('data-current')
    expect(section('t1')).not.toHaveAttribute('data-current')
    cross(section('t1'), true)
    expect(section('t1')).toHaveAttribute('data-current')
    expect(section('t2')).not.toHaveAttribute('data-current')
    cross(section('t1'), false)
    cross(section('t2'), false)
    expect(container.querySelector('[data-current]')).toBeNull()
  })

  it('closes with the closing, the sources opening in a new tab, and the endnotes', () => {
    renderNotes()
    const h2s = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(h2s).toEqual(['Sessions', 'Where the talks met', 'Sources', 'About the figures', 'Credits'])
    expect(screen.getByText('Both cited one paper.')).toBeInTheDocument()
    const sources = screen.getByRole('region', { name: 'Sources' })
    const link = within(sources).getByRole('link', { name: 'A paper' })
    expect(link).toHaveAttribute('href', 'https://example.org/paper')
    expect(link).toHaveAttribute('target', '_blank')
    expect(within(sources).getByText('A and B, 2026. Cited by Ana Lee.')).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Credits' })).getByText('Photos by A Writer.')).toBeInTheDocument()
  })

  it('leaves out every part it has nothing for', () => {
    const { container } = render(<FieldNotes title="Plain title" author="A Writer" dateline="Today" talks={[]} />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Plain title')
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull()
    expect(container.querySelectorAll('figure, nav, footer, p')).toHaveLength(1)
  })
})
