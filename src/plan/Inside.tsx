import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type WheelEvent } from 'react'
import type { Note, PlanTexts } from '../i18n/plan'
import type { Stage } from '../ship/stage'
import { PLACES, spread } from './places'
import { turning } from './turning'

const GAP = 28
const EDGE = 40
/** Room for the title, above the labels. */
const HEAD = 100
/** On a phone, how far a number stands from its part, when the ship stands and when it lies. */
const BESIDE = { x: 30, y: 13 }
const OVER = { x: 8, y: 26 }
/** The width that these two are for: the ship and its parts grow with the screen. */
const PHONE_WIDTH = 480
/** Pixels that an arrow key stands for. */
const STEP = 26

const TURNS: Record<string, [number, number]> = {
  ArrowLeft: [-STEP, 0],
  ArrowRight: [STEP, 0],
  ArrowUp: [0, -STEP],
  ArrowDown: [0, STEP],
}
const ZOOMS: Record<string, number> = { '+': 1.25, '=': 1.25, '-': 0.8 }

/** As in flight-plan.css: the labels become a list under the ship. */
const PHONE = '(max-width: 60rem)'

interface Props {
  words: PlanTexts['inside']
  stage: Stage
  notes: Note[]
  onClose: () => void
}

/** The ship taken apart, full screen, with what each part stands for. */
export default function Inside({ words, stage, notes, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const lines = useRef<SVGSVGElement>(null)
  const [narrow, setNarrow] = useState(false)
  /** What the mouse is on, and what the visitor went closer to. */
  const [hovered, setHovered] = useState<Note['id']>()
  const [near, setNear] = useState<Note['id']>()
  const lit = hovered ?? near

  useLayoutEffect(() => dialog.current!.showModal(), [])
  useEffect(() => stage.highlight(lit && PLACES[lit].lights), [stage, lit])
  useEffect(() => stage.approach(near && PLACES[near]), [stage, near])

  useEffect(() => {
    const box = dialog.current!
    const items = [...list.current!.children] as HTMLElement[]
    const places = notes.map(({ id }) => PLACES[id])
    /** Where the lines leave the labels. Nothing on a phone, where numbers stand by the parts. */
    let ends: { x: number; y: number }[] = []
    let aside = OVER

    const arrange = () => {
      const { innerWidth: width, innerHeight: height } = window
      const phone = matchMedia(PHONE).matches
      setNarrow(phone)
      items.forEach((item) => item.removeAttribute('style'))
      ends = []
      if (phone) {
        const height = list.current!.offsetTop - 84
        const { x, y } = stage.open({ x: 12, y: 64, width: width - 24, height }) ? BESIDE : OVER
        const scale = Math.max(1, width / PHONE_WIDTH)
        aside = { x: x * scale, y: y * scale }
        return
      }
      const rows = (['above', 'below'] as const).map((row) =>
        items.map((item, i) => ({ item, i })).filter(({ i }) => places[i].row === row),
      )
      const size = Math.min(270, (width - 2 * EDGE + GAP) / Math.max(...rows.map((row) => row.length)) - GAP)
      box.style.setProperty('--note', `${size}px`)
      const [above, below] = rows.map((row) => Math.max(0, ...row.map(({ item }) => item.offsetHeight)))
      const top = HEAD + above + 18
      const floor = height - 34 - below
      stage.open({ x: EDGE, y: top, width: width - 2 * EDGE, height: floor - 18 - top })
      const parts = stage.foresee(places)
      rows.forEach((row, r) => {
        const wanted = row.map(({ i }) => parts[i].x)
        spread(wanted, size, EDGE, width - EDGE, GAP).forEach((left, k) => {
          const { item, i } = row[k]
          const y = r ? floor : HEAD + above - item.offsetHeight
          item.style.transform = `translate(${Math.round(left)}px, ${Math.round(y)}px)`
          // The line leaves the label on the side of its part.
          const x = Math.min(Math.max(wanted[k], left + 14), left + size - 14)
          ends[i] = { x, y: r ? y - 8 : y + item.offsetHeight + 6 }
        })
      })
    }

    const follow = () =>
      places.forEach(({ part, offset, row }, i) => {
        const line = lines.current?.children[i]
        if (!line) return
        const [path, mark] = line.children
        const at = stage.locate(part, offset)
        const side = row === 'above' ? -1 : 1
        const from = ends[i] ?? { x: at.x + side * aside.x, y: at.y + side * aside.y }
        const spot = ends[i] ? at : from
        path.setAttribute(
          'd',
          `M${from.x.toFixed(1)} ${from.y.toFixed(1)}L${at.x.toFixed(1)} ${at.y.toFixed(1)}`,
        )
        mark.setAttribute('transform', `translate(${spot.x.toFixed(1)} ${spot.y.toFixed(1)})`)
      })

    arrange()
    const leave = stage.watch(follow)
    window.addEventListener('resize', arrange)
    return () => {
      leave()
      window.removeEventListener('resize', arrange)
    }
  }, [stage, notes])

  const press = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const turn = TURNS[event.key]
    const zoom = ZOOMS[event.key]
    if (!turn && !zoom) return
    event.preventDefault()
    if (zoom) return stage.magnify(zoom)
    stage.turn(...turn)
    stage.release()
  }

  const scroll = ({ target, deltaY, deltaMode, ctrlKey }: WheelEvent) => {
    if (ctrlKey || (narrow && list.current!.contains(target as Node))) return
    stage.magnify(Math.exp(deltaY * (deltaMode ? 16 : 1) * -0.002))
  }

  const back = () => {
    // The button that brings the visitor back goes away: the focus returns to the label.
    list.current!.querySelector<HTMLElement>('[aria-pressed=true]')?.focus()
    setNear(undefined)
  }

  return (
    <dialog
      ref={dialog}
      className="inside"
      aria-labelledby="inside-title"
      onClose={onClose}
      onKeyDown={press}
      onWheel={scroll}
      {...turning(stage)}
    >
      <div className="inside-title">
        <h2 id="inside-title">{words.title}</h2>
        {near ? (
          <button type="button" onClick={back}>
            {words.whole}
          </button>
        ) : (
          <p>{words.turn}</p>
        )}
      </div>
      <button type="button" className="inside-close" onClick={() => dialog.current!.close()}>
        {words.close}
      </button>
      <svg ref={lines} aria-hidden="true">
        {notes.map(({ id }, i) => (
          <g key={id} className={near && (narrow || near !== id) ? 'away' : undefined}>
            <path />
            <g>
              {narrow ? <rect x="-10" y="-10" width="20" height="20" rx="2" /> : <circle r="4" />}
              {narrow && <text>{i + 1}</text>}
            </g>
          </g>
        ))}
      </svg>
      <ul ref={list}>
        {notes.map(({ id, name, text }) => (
          <li key={id}>
            <button
              type="button"
              aria-pressed={near === id}
              className={lit === id ? 'lit' : undefined}
              onClick={() => setNear(near === id ? undefined : id)}
              onPointerEnter={({ pointerType }) => pointerType === 'mouse' && setHovered(id)}
              onPointerLeave={() => setHovered(undefined)}
            >
              <strong>{name}</strong>
              {text && <span>{text}</span>}
            </button>
          </li>
        ))}
      </ul>
    </dialog>
  )
}
