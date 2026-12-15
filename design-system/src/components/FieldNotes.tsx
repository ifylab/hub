// SPDX-License-Identifier: Apache-2.0
// Notes from an event: a header, opening photos and an intro; the sessions, with a contents
// list at their head and each talk plugged into a bus wire that runs down the left; then a
// closing, the sources and the endnotes. The wire is drawn per section from fixed geometry
// (the sockets alternate across the gutter), so it renders on the server and reads with
// JavaScript off. A talk is a run of steps: a paragraph each, most with the photo it is
// about. Side by side, on a wide screen with scripting, one photo stays in view beside the
// text and hands over to the next as the reader reaches its paragraph; stacked, on a narrow
// screen, in print or without JavaScript, each photo sits above its paragraph. Motion is
// CSS: the spine draws with scroll, sockets fill as it reaches them, talk sections fade in
// and photos hand over in sequence; the talk in view takes the accent. Under reduced motion,
// or without scroll-driven animations, everything rests: drawn, filled and visible, and
// photos swap without a fade.
import { Fragment, useEffect, useId, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Figure } from './Figure'
import type { FigureSource } from './Figure'
import { IndexedList } from './IndexedList'
import { Link } from './Link'
import styles from './FieldNotes.module.css'

export interface FieldNotesPhoto {
  src: string
  width: number
  height: number
  alt: string
  srcSet?: string
  sources?: FigureSource[]
  sizes?: string
  /** One line under the photo, such as whose slide it shows. */
  credit?: string
}

export interface FieldNotesStep {
  text: string
  photo?: FieldNotesPhoto
}

export interface FieldNotesTalk {
  id: string
  title: string
  speaker: string
  company?: string
  steps: FieldNotesStep[]
}

export interface FieldNotesSection {
  heading: string
  paragraphs: string[]
}

export interface FieldNotesSource {
  title: string
  href: string
  /** Authors, venue and year, and who cited it. */
  detail?: string
}

export interface FieldNotesLink {
  /** Words of the dek; the first place they appear becomes the link. */
  text: string
  href: string
}

export interface FieldNotesProps {
  /** "Event: subject". The part up to the first colon sits above the rest, smaller. */
  title: string
  dek?: string
  /** The event's own site, linked from words of the dek; opens in a new tab. */
  eventLink?: FieldNotesLink
  author: string
  dateline: string
  /** Photos above the intro, set in one row at a shared height; stacked on a phone. */
  opening?: FieldNotesPhoto[]
  intro?: string[]
  talks: FieldNotesTalk[]
  closing?: FieldNotesSection
  sources?: FieldNotesSource[]
  /** Short notes at the foot, such as how the figures were checked, and the credits. */
  endnotes?: FieldNotesSection[]
  sessionsHeading?: string
  sourcesHeading?: string
  className?: string
}

// The gutter is 88 units wide. Each talk's socket sits at XS[i]; its stub runs to PLUG_X,
// shaped by [first control dy, second control dy, end dy, control reach].
const XS = [22, 48, 25, 46, 20, 50, 24, 47, 21]
const STUBS: [number, number, number, number][] = [
  [10, -12, 3, 0.45],
  [-14, 8, -4, 0.55],
  [12, 14, 2, 0.4],
  [-8, -10, 5, 0.6],
  [15, -6, -3, 0.5],
  [-12, 12, 4, 0.35],
  [8, -14, -5, 0.5],
  [-15, 6, 3, 0.62],
  [11, 9, -2, 0.42],
]
const PLUG_X = 84
const SOCKET_Y = 18
const HEAD_X = 50

const socketX = (i: number) => XS[i % XS.length]
// The tail leaves the last socket toward the other side of the gutter.
const tailX = (count: number) => (socketX(Math.max(0, count - 1)) < 36 ? 48 : 24)
const at = (x: number, top?: number) => ({ '--x': x, top }) as CSSProperties
const num = (i: number) => String(i + 1).padStart(2, '0')
const byline = (t: FieldNotesTalk) => (t.company ? `${t.speaker}, ${t.company}` : t.speaker)

function splitTitle(title: string): [string | null, string] {
  const cut = title.indexOf(': ')
  return cut === -1 ? [null, title] : [title.slice(0, cut + 1), title.slice(cut + 2)]
}

function Dek({ text, link }: { text: string; link?: FieldNotesLink }) {
  const at = link?.text ? text.indexOf(link.text) : -1
  if (!link || at === -1) return <p className={styles.dek}>{text}</p>
  return (
    <p className={styles.dek}>
      {text.slice(0, at)}
      <Link href={link.href} external>
        {link.text}
      </Link>
      {text.slice(at + link.text.length)}
    </p>
  )
}

// One run of the spine: a dotted guide under the drawn wire, which scroll reveals.
function Bus({ d, viewBox }: { d: string; viewBox: string }) {
  return (
    <>
      <svg className={`${styles.bus} ${styles.busGuide}`} viewBox={viewBox} preserveAspectRatio="none" aria-hidden="true">
        <path d={d} />
      </svg>
      <svg className={`${styles.bus} ${styles.busLine}`} viewBox={viewBox} preserveAspectRatio="none" aria-hidden="true">
        <path d={d} />
      </svg>
    </>
  )
}

function Node({ kind, x, top, hollow = true }: { kind: string; x: number; top?: number; hollow?: boolean }) {
  return (
    <span className={`${styles.node} ${kind}`} style={at(x, top)} aria-hidden="true">
      {hollow ? <span className={styles.hollow} /> : null}
    </span>
  )
}

// The photo beside the text belongs to the last paragraph whose top has passed a line 45%
// down the viewport; before any has, it is the talk's first photo. The observed box runs
// from far above the page down to that line, so a paragraph has been reached exactly while
// it intersects, even after a jump that carries it past the viewport in one frame.
function useShownStep(steps: FieldNotesStep[]) {
  const ref = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(() => steps.findIndex((s) => s.photo))
  useEffect(() => {
    const root = ref.current
    const withPhoto = steps.flatMap((s, i) => (s.photo ? [i] : []))
    if (!root || withPhoto.length < 2 || typeof IntersectionObserver === 'undefined') return
    const paras = Array.from(root.querySelectorAll<HTMLElement>('[data-step]'))
    const reached = new Set<Element>()
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) reached.add(e.target)
          else reached.delete(e.target)
        }
        const last = paras.reduce((found, p, i) => (reached.has(p) ? i : found), -1)
        const upTo = withPhoto.filter((i) => i <= last)
        setShown(upTo.length > 0 ? upTo[upTo.length - 1] : withPhoto[0])
      },
      { rootMargin: '100000px 0px -55% 0px' },
    )
    paras.forEach((p) => io.observe(p))
    return () => io.disconnect()
  }, [steps])
  return [ref, shown] as const
}

function StepFigure({ photo: { credit, ...img }, shown }: { photo: FieldNotesPhoto; shown: boolean }) {
  return <Figure {...img} caption={credit} className={styles.figure} data-shown={shown ? '' : undefined} />
}

interface TalkProps {
  talk: FieldNotesTalk
  index: number
  count: number
  current: boolean
}

function Talk({ talk, index, count, current }: TalkProps) {
  const [stepsRef, shown] = useShownStep(talk.steps)
  const sx = socketX(index)
  const nx = index + 1 < count ? socketX(index + 1) : tailX(count)
  const [d1, d2, de, reach] = STUBS[index % STUBS.length]
  const k = (PLUG_X - sx) * reach
  const endY = SOCKET_Y + de
  const busD = `M ${sx} 0 L ${sx} 60 C ${sx} 450, ${nx} 620, ${nx} 1000`
  const stubD = `M ${sx} ${SOCKET_Y} C ${sx + k} ${SOCKET_Y + d1}, ${PLUG_X - k} ${endY + d2}, ${PLUG_X} ${endY}`
  const headingId = `${talk.id}-h`
  return (
    <section
      id={talk.id}
      className={styles.talk}
      aria-labelledby={headingId}
      data-talk=""
      data-current={current ? '' : undefined}
    >
      <Bus d={busD} viewBox="0 0 88 1000" />
      <svg className={`${styles.stub} ${styles.stubGuide}`} viewBox="0 0 88 40" preserveAspectRatio="none" aria-hidden="true">
        <path d={stubD} />
      </svg>
      <svg className={`${styles.stub} ${styles.stubLine}`} viewBox="0 0 88 40" preserveAspectRatio="none" aria-hidden="true">
        <path d={stubD} />
      </svg>
      <Node kind={styles.socket} x={sx} />
      <Node kind={styles.plugEnd} x={PLUG_X} top={endY} />
      <div className={styles.content}>
        <div className={styles.titleRow}>
          <h3 id={headingId} className={styles.talkTitle}>
            {talk.title}
          </h3>
          <span className={styles.rule} aria-hidden="true" />
          <span className={styles.num}>{num(index)}</span>
        </div>
        <p className={styles.speaker}>{byline(talk)}</p>
        <div ref={stepsRef} className={styles.steps} style={{ '--steps': talk.steps.length } as CSSProperties}>
          {talk.steps.map((s, i) => (
            <Fragment key={i}>
              {s.photo ? <StepFigure photo={s.photo} shown={shown === i} /> : null}
              <p className={styles.para} data-step={i} style={{ '--row': i + 1 } as CSSProperties}>
                {s.text}
              </p>
            </Fragment>
          ))}
        </div>
      </div>
    </section>
  )
}

/** The notes page for an event: header, opening, the talks on one wire, closing and sources. */
export function FieldNotes({
  title,
  dek,
  eventLink,
  author,
  dateline,
  opening = [],
  intro = [],
  talks,
  closing,
  sources = [],
  endnotes = [],
  sessionsHeading = 'Sessions',
  sourcesHeading = 'Sources',
  className,
}: FieldNotesProps) {
  const rootRef = useRef<HTMLElement>(null)
  const [current, setCurrent] = useState<string | null>(null)
  const sessionsId = useId()
  const closingId = useId()
  const sourcesId = useId()
  const endnotesId = useId()
  const [kicker, main] = splitTitle(title)
  const outX = tailX(talks.length)

  // The talk in view is the one that crosses a line 40% down the viewport, just above where
  // the spine is drawn to, so its socket is always already filled.
  useEffect(() => {
    const root = rootRef.current
    if (!root || typeof IntersectionObserver === 'undefined') return
    const sections = Array.from(root.querySelectorAll<HTMLElement>('[data-talk]'))
    const crossing = new Set<Element>()
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) crossing.add(e.target)
          else crossing.delete(e.target)
        }
        setCurrent(sections.find((s) => crossing.has(s))?.id ?? null)
      },
      { rootMargin: '-40% 0px -60% 0px' },
    )
    sections.forEach((s) => io.observe(s))
    return () => io.disconnect()
  }, [talks])

  return (
    <article ref={rootRef} className={[styles.article, className].filter(Boolean).join(' ')}>
      <header className={styles.header}>
        <h1 className={styles.title}>
          {kicker ? (
            <>
              <span className={styles.kicker}>{kicker}</span>{' '}
            </>
          ) : null}
          <span className={styles.main}>{main}</span>
        </h1>
        {dek ? <Dek text={dek} link={eventLink} /> : null}
        <p className={styles.meta}>
          {author} · {dateline}
        </p>
      </header>

      {opening.length > 0 ? (
        <div className={styles.opening}>
          {opening.map(({ credit, ...photo }, i) => (
            <Figure
              key={i}
              {...photo}
              caption={credit}
              loading="eager"
              className={styles.openingFigure}
              style={{ flexGrow: photo.width / photo.height }}
            />
          ))}
        </div>
      ) : null}

      {intro.length > 0 ? (
        <div className={styles.intro}>
          {intro.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      ) : null}

      {talks.length > 0 ? (
        <section className={styles.sessions} aria-labelledby={sessionsId}>
          <div className={styles.head}>
            <Bus d={`M ${HEAD_X} 0 L ${HEAD_X} 86 C ${HEAD_X} 94, ${socketX(0)} 95, ${socketX(0)} 100`} viewBox="0 0 88 100" />
            <svg className={styles.headStub} viewBox="0 0 88 52" preserveAspectRatio="none" aria-hidden="true">
              <path d={`M ${HEAD_X} 26 C 61 37, 70 14, ${PLUG_X} 28`} />
            </svg>
            <Node kind={styles.headStart} x={HEAD_X} hollow={false} />
            <Node kind={styles.headSocket} x={HEAD_X} hollow={false} />
            <Node kind={styles.headEnd} x={PLUG_X} hollow={false} />
            <div className={styles.headRow}>
              <h2 id={sessionsId} className={styles.sectionTitle}>
                {sessionsHeading}
              </h2>
              <span className={styles.rule} aria-hidden="true" />
            </div>
            <nav className={styles.contents} aria-label="Contents">
              <IndexedList
                items={talks.map((t, i) => ({ title: t.title, meta: [byline(t)], index: num(i), href: `#${t.id}` }))}
              />
            </nav>
          </div>

          {talks.map((t, i) => (
            <Talk key={t.id} talk={t} index={i} count={talks.length} current={current === t.id} />
          ))}

          <div className={styles.tail} aria-hidden="true">
            <Bus d={`M ${outX} 0 L ${outX} 40`} viewBox="0 0 88 48" />
            <Node kind={styles.tailEnd} x={outX} />
          </div>
        </section>
      ) : null}

      {closing ? (
        <section className={styles.closing} aria-labelledby={closingId}>
          <div className={styles.headRow}>
            <h2 id={closingId} className={styles.sectionTitle}>
              {closing.heading}
            </h2>
            <span className={styles.rule} aria-hidden="true" />
          </div>
          {closing.paragraphs.map((p, i) => (
            <p key={i} className={styles.closingText}>
              {p}
            </p>
          ))}
        </section>
      ) : null}

      {sources.length > 0 ? (
        <section className={styles.sources} aria-labelledby={sourcesId}>
          <div className={styles.headRow}>
            <h2 id={sourcesId} className={styles.sectionTitle}>
              {sourcesHeading}
            </h2>
            <span className={styles.rule} aria-hidden="true" />
          </div>
          <IndexedList
            className={styles.sourceList}
            items={sources.map((s) => ({
              title: s.title,
              href: s.href,
              external: true,
              meta: s.detail ? [s.detail] : undefined,
            }))}
          />
        </section>
      ) : null}

      {endnotes.length > 0 ? (
        <footer className={styles.endnotes}>
          {endnotes.map((n, i) => (
            <section key={i} className={styles.endnote} aria-labelledby={`${endnotesId}-${i}`}>
              <h2 id={`${endnotesId}-${i}`} className={styles.endnoteTitle}>
                {n.heading}
              </h2>
              {n.paragraphs.map((p, j) => (
                <p key={j} className={styles.endnoteText}>
                  {p}
                </p>
              ))}
            </section>
          ))}
        </footer>
      ) : null}
    </article>
  )
}
