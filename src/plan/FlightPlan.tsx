import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Locale } from '../i18n/locale'
import { planTexts } from '../i18n/plan'
import './flight-plan.css'
import {
  NEEDS,
  opinionFor,
  ORIGINS,
  readingList,
  SIZES,
  STARTS,
  type Need,
  type Plan,
  type Size,
} from './rules'
import Ship from './Ship'
import { parsePlan, serializePlan } from './url'
import { useRole, useSearch } from './use-page'

interface Props {
  locale: Locale
  guides: { id: string; title: string; url: string }[]
}

const tell = (name: string, detail?: unknown) => window.dispatchEvent(new CustomEvent(name, { detail }))

/** Taken by scripts/pictures.ts. */
const picture = (name: string, width: number, height: number) => (
  <img src={`/ship/${name}.webp`} alt="" width={width} height={height} draggable={false} />
)
const pictureOfSize = (size: Size) => picture(`size-${size}`, 480, 200)
const pictureOfNeed = (need: Need) => picture(`need-${need}`, 288, 192)

export default function FlightPlan({ locale, guides }: Props) {
  const texts = planTexts[locale]
  const { also, expectations, gainsFor, labels, notesFor, opinions, why } = texts
  const [search, pushSearch] = useSearch()
  const { plan, isExample } = useMemo(() => parsePlan(search), [search])
  const role = useRole()
  const [lifted, setLifted] = useState(false)
  const listTitle = useRef<HTMLHeadingElement>(null)

  const opinion = opinionFor(plan)
  const gained = gainsFor(plan, role)
  const notes = useMemo(() => notesFor(plan, role), [notesFor, plan, role])
  const reading = readingList(plan, role).flatMap((id) => guides.filter((guide) => guide.id === id))
  const readingIds = reading.map((guide) => guide.id).join()

  useEffect(() => {
    tell('planchange', readingIds.split(','))
  }, [readingIds])

  useEffect(() => {
    if (lifted) listTitle.current?.focus({ preventScroll: true })
  }, [lifted])

  const change = (part: Partial<Plan>) => pushSearch(serializePlan({ ...plan, ...part }, role))

  const toggle = (need: Need, wanted: boolean) =>
    change({ needs: NEEDS.filter((n) => (n === need ? wanted : plan.needs.includes(n))) })

  const liftOff = () => {
    setLifted(true)
    tell('plancompleted')
  }

  const choices = <K extends 'size' | 'start' | 'from'>(
    name: K,
    values: readonly Plan[K][],
    names: Record<Plan[K], string>,
    extra: { picture?: (value: Plan[K]) => ReactNode; hints?: Record<Plan[K], string> } = {},
  ): ReactNode => (
    <fieldset>
      <legend>{labels[name]}</legend>
      <div className={extra.picture ? 'plan-sizes' : 'segments'}>
        {values.map((value) => (
          <label key={value} className={extra.picture && 'plan-tile'}>
            <input
              type="radio"
              name={name}
              checked={plan[name] === value}
              aria-describedby={extra.hints && `${name}-hint`}
              onChange={() => change({ [name]: value } as Partial<Plan>)}
            />
            <span className={extra.picture ? undefined : 'segment'}>
              {extra.picture?.(value)}
              {names[value]}
            </span>
          </label>
        ))}
      </div>
      {extra.hints && (
        <p className="plan-hint" id={`${name}-hint`}>
          {extra.hints[plan[name]]}
        </p>
      )}
    </fieldset>
  )

  return (
    <div className="plan">
      <form className="plan-form plate" onSubmit={(event) => event.preventDefault()}>
        {isExample && <p className="plan-example">{labels.example}</p>}
        {choices('size', SIZES, labels.sizes, { picture: pictureOfSize })}
        <fieldset>
          <legend>{labels.needs}</legend>
          <div className="plan-needs">
            {NEEDS.map((need) => (
              <label key={need} className="plan-tile">
                <input
                  type="checkbox"
                  checked={plan.needs.includes(need)}
                  onChange={(event) => toggle(need, event.target.checked)}
                />
                <span>
                  {pictureOfNeed(need)}
                  {labels.needNames[need]}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {choices('start', STARTS, labels.starts, { hints: labels.startHints })}
        {choices('from', ORIGINS, labels.origins)}
        {/* On a phone the opinion is below the questions: this keeps it in sight. */}
        <a className="plan-peek" href="#opinion">
          <strong>{opinions[opinion]}</strong> <span className="arrow">{labels.seeOpinion}</span>
        </a>
      </form>

      <div className="plan-view">
        <div className="plan-side">
          <Ship
            texts={texts}
            size={plan.size}
            needs={plan.needs}
            opinion={opinion}
            departed={lifted}
            notes={notes}
          />
          <p className="visually-hidden" role="status">
            {opinions[opinion]}
          </p>
          <div className="plan-panel plate" id="opinion">
            <div className="plan-why">
              <h2>{opinions[opinion]}</h2>
              <p>{why(plan)}</p>
            </div>
            {lifted ? (
              <div className="plan-next">
                <h3 id="plan-next" ref={listTitle} tabIndex={-1}>
                  {labels.readNext}
                </h3>
                <ol aria-labelledby="plan-next">
                  {reading.map(({ id, title, url }) => (
                    <li key={id}>
                      <a href={url} onClick={() => tell('planguide', id)}>
                        {title}
                      </a>
                    </li>
                  ))}
                </ol>
              </div>
            ) : (
              <button type="button" className="plan-lift" onClick={liftOff}>
                {labels.liftOff}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="plan-more">
        {gained.length > 0 && (
          <section>
            <h3>{labels.get}</h3>
            <ul className="plan-gains">
              {gained.map((text, i) => (
                <li key={text}>
                  {pictureOfNeed(plan.needs[i])}
                  {text}
                </li>
              ))}
            </ul>
          </section>
        )}
        <section>
          <h3>{labels.expect}</h3>
          <ul>
            {expectations(plan).map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
          {also(plan).map((text) => (
            <p key={text}>{text}</p>
          ))}
        </section>
      </div>
    </div>
  )
}
