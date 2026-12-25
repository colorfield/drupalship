import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Note, PlanTexts } from '../i18n/plan'
import type { Area } from '../ship/stage'
import Inside from './Inside'
import type { Need, Opinion, Size } from './rules'
import { turning } from './turning'
import { useStage } from './use-stage'

const CLOSING = 750 // milliseconds, as in flight-plan.css

/** What public/ship/ship.webp shows, for the browsers that cannot draw the ship. */
const PICTURE = { size: 'editorial', needs: ['languages', 'review', 'ai'] } satisfies {
  size: Size
  needs: Need[]
}

interface Props {
  texts: PlanTexts
  size: Size
  needs: Need[]
  opinion: Opinion
  /** Whether the visitor pressed "Lift off". */
  departed: boolean
  notes: Note[]
}

/** On a phone the picture is a strip across the page. */
const isStrip = (slot: HTMLElement) => slot.offsetWidth > window.innerWidth - 40

/** The part of the canvas left to the ship: what is under the header in a strip, under the title elsewhere. */
function room(slot: HTMLElement, canvas: HTMLElement): Area {
  const box = canvas.getBoundingClientRect()
  const { left, top, width, height, bottom } = slot.getBoundingClientRect()
  const x = left - box.left
  if (isStrip(slot)) {
    const header = parseFloat(getComputedStyle(slot).paddingTop)
    return { x: x + 12, y: top - box.top + header + 4, width: width - 24, height: height - header - 32 }
  }
  const title = document.querySelector('.hello')?.getBoundingClientRect().bottom ?? top
  return { x, y: title - box.top + 8, width, height: bottom - title - 24 }
}

export default function Ship({ texts, size, needs, opinion, departed, notes }: Props) {
  const { describeShip, inside } = texts
  const slot = useRef<HTMLDivElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const before = useRef<DOMRect>(null)
  const { stage, failed } = useStage(canvas)
  const [view, setView] = useState<'page' | 'inside' | 'closing'>('page')
  const wanted = needs.join()

  useEffect(() => {
    stage?.set({ size, needs: wanted.split(',').filter(Boolean) as Need[], opinion })
  }, [stage, size, wanted, opinion])

  useEffect(() => {
    if (departed) stage?.depart()
  }, [stage, departed])

  useEffect(() => {
    if (!stage || view !== 'page') return
    const place = () => stage.place(room(slot.current!, canvas.current!), isStrip(slot.current!))
    place()
    const watcher = new ResizeObserver(place)
    watcher.observe(slot.current!)
    watcher.observe(host.current!)
    return () => watcher.disconnect()
  }, [stage, view])

  // The canvas fills the window and leaves it again: the ship itself must not jump.
  useLayoutEffect(() => {
    const from = before.current
    if (!stage || !from) return
    const to = canvas.current!.getBoundingClientRect()
    stage.shift(from.left - to.left, from.top - to.top)
    before.current = null
  }, [stage, view])

  useEffect(() => {
    if (view !== 'closing' || !stage) return
    stage.close(room(slot.current!, canvas.current!))
    const wait = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : CLOSING
    const end = setTimeout(() => {
      before.current = canvas.current!.getBoundingClientRect()
      setView('page')
      // The button was hidden when the dialog closed: the browser could not give it the focus back.
      if (document.activeElement === document.body) opener.current?.focus({ preventScroll: true })
    }, wait)
    return () => clearTimeout(end)
  }, [stage, view])

  if (failed)
    return (
      <div className="plan-stage">
        <img
          src="/ship/ship.webp"
          alt={describeShip(PICTURE.size, PICTURE.needs)}
          width="1200"
          height="585"
        />
      </div>
    )

  return (
    <div className="plan-stage" ref={slot} {...turning(stage)}>
      <div
        className={['ship', stage && 'ready', view !== 'page' && 'full', view === 'closing' && 'closing']
          .filter(Boolean)
          .join(' ')}
        ref={host}
        role="img"
        aria-label={describeShip(size, needs)}
      >
        <canvas ref={canvas} />
      </div>
      {stage && (
        <button
          type="button"
          className="plan-open"
          ref={opener}
          onClick={() => {
            before.current = canvas.current!.getBoundingClientRect()
            const { top, bottom } = slot.current!.getBoundingClientRect()
            host.current!.style.setProperty('--above', `${Math.max(0, top)}px`)
            host.current!.style.setProperty('--beyond', `${Math.max(0, window.innerHeight - bottom)}px`)
            setView('inside')
          }}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path
              d="M9.5 9.5h5v5h-5zM12 6.500V2M9.500 4 12 2l2.500 2M12 17.500V22M9.500 20l2.500 2 2.500-2M6.500 12H2M4 9.500 2 12l2 2.500M17.500 12H22M20 9.500l2 2.500-2 2.500"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.800"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {inside.open}
        </button>
      )}
      {stage && view === 'inside' && (
        <Inside words={inside} stage={stage} notes={notes} onClose={() => setView('closing')} />
      )}
    </div>
  )
}
