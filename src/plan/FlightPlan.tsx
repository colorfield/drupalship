import { useEffect, useRef, useState, type ReactNode } from 'react'
import { also, expectations, gainsFor, labels, opinions, why } from '../i18n/en.plan'
import './flight-plan.css'
import { NEEDS, opinionFor, ORIGINS, readingList, SIZES, STARTS, type Plan } from './rules'
import Ship from './Ship'
import { parsePlan, serializePlan } from './url'
import { useRole, useSearch } from './use-page'

const FLIGHT = 1600 // milliseconds, as in flight-plan.css

interface Props {
  guides: { id: string; title: string; url: string }[]
}

const tell = (name: string, detail?: unknown) => window.dispatchEvent(new CustomEvent(name, { detail }))

export default function FlightPlan({ guides }: Props) {
  const [search, pushSearch] = useSearch()
  const { plan, isExample } = parsePlan(search)
  const role = useRole()
  const [lifted, setLifted] = useState(false)
  const [launching, setLaunching] = useState(false)
  const listTitle = useRef<HTMLHeadingElement>(null)

  const opinion = opinionFor(plan)
  const gained = gainsFor(plan, role)
  const reading = readingList(plan, role).flatMap((id) => guides.filter((guide) => guide.id === id))
  const readingIds = reading.map((guide) => guide.id).join()

  useEffect(() => {
    tell('planchange', readingIds.split(','))
  }, [readingIds])

  useEffect(() => {
    if (!launching) return
    const landed = setTimeout(() => setLaunching(false), FLIGHT)
    return () => clearTimeout(landed)
  }, [launching])

  useEffect(() => {
    if (lifted) listTitle.current?.focus({ preventScroll: true })
  }, [lifted])

  const change = (part: Partial<Plan>) => pushSearch(serializePlan({ ...plan, ...part }, role))

  const liftOff = () => {
    setLifted(true)
    setLaunching(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    tell('plancompleted')
  }

  const choices = <K extends 'size' | 'start' | 'from'>(
    name: K,
    values: readonly Plan[K][],
    names: Record<Plan[K], string>,
    hints?: Record<Plan[K], string>,
  ): ReactNode => (
    <fieldset>
      <legend>{labels[name]}</legend>
      <div className="plan-chips">
        {values.map((value) => (
          <label key={value}>
            <input
              type="radio"
              name={name}
              checked={plan[name] === value}
              aria-describedby={hints && `${name}-hint`}
              onChange={() => change({ [name]: value } as Partial<Plan>)}
            />
            <span>{names[value]}</span>
          </label>
        ))}
      </div>
      {hints && (
        <p className="plan-hint" id={`${name}-hint`}>
          {hints[plan[name]]}
        </p>
      )}
    </fieldset>
  )

  return (
    <div className="plan">
      <form className="plan-form" onSubmit={(event) => event.preventDefault()}>
        {choices('size', SIZES, labels.sizes)}
        <fieldset>
          <legend>{labels.needs}</legend>
          <div className="plan-chips">
            {NEEDS.map((need) => (
              <label key={need}>
                <input
                  type="checkbox"
                  checked={plan.needs.includes(need)}
                  onChange={(event) =>
                    change({
                      needs: NEEDS.filter((n) =>
                        n === need ? event.target.checked : plan.needs.includes(n),
                      ),
                    })
                  }
                />
                <span>{labels.needNames[need]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {choices('start', STARTS, labels.starts, labels.startHints)}
        {choices('from', ORIGINS, labels.origins)}
        {/* On a phone the opinion is below the questions: this keeps it in sight. */}
        <a className="plan-peek" href="#opinion">
          <strong>{opinions[opinion]}</strong> {labels.seeOpinion}
        </a>
      </form>

      <div className="plan-result">
        <Ship size={plan.size} needs={plan.needs} launching={launching} />
        <p className="visually-hidden" role="status">
          {opinions[opinion]}
        </p>
        <div className="plan-panel" id="opinion">
          {isExample && <p className="plan-example">{labels.example}</p>}
          <h2>{opinions[opinion]}</h2>
          <p>{why(plan)}</p>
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
          {gained.length > 0 && (
            <>
              <h3>{labels.get}</h3>
              <ul className="plan-gains">
                {gained.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            </>
          )}
          <h3>{labels.expect}</h3>
          <ul>
            {expectations(plan).map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
          {also(plan).map((text) => (
            <p key={text} className="plan-also">
              {text}
            </p>
          ))}
        </div>
      </div>
    </div>
  )
}
