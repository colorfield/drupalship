import { ALL_PLANS } from './all-plans'
import { EXAMPLE } from './rules'
import { parsePlan, serializePlan } from './url'

test('no plan in the URL gives the example', () => {
  expect(parsePlan('')).toEqual({ plan: EXAMPLE, isExample: true })
  expect(parsePlan('?role=build&utm_source=x')).toEqual({ plan: EXAMPLE, isExample: true })
})

test('unknown values are ignored and missing ones come from the example', () => {
  expect(parsePlan('?needs=ai,foo,ai&size=huge')).toEqual({
    plan: { ...EXAMPLE, needs: ['ai'] },
    isExample: false,
  })
})

test('a plan without needs has none, it does not borrow those of the example', () => {
  expect(parsePlan('?size=few').plan).toEqual({ ...EXAMPLE, size: 'few', needs: [] })
  expect(parsePlan('?size=few&needs=').plan.needs).toEqual([])
})

test('needs are written in the order of the questions', () => {
  expect(serializePlan({ ...EXAMPLE, needs: ['ai', 'languages'] }, 'decide')).toBe(
    '?size=editorial&needs=languages,ai&start=ready&from=scratch&role=decide',
  )
})

test('encoded commas are understood: some applications encode shared links', () => {
  expect(parsePlan('?needs=languages%2Cai').plan.needs).toEqual(['languages', 'ai'])
})

test('every plan survives a round trip', () => {
  for (const plan of ALL_PLANS)
    expect(parsePlan(serializePlan(plan, 'build'))).toEqual({ plan, isExample: false })
})
