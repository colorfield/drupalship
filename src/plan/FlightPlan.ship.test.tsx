import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Mock } from 'vitest'
import { GUIDE_IDS } from '../lib/guides'
import FlightPlan from './FlightPlan'

const guides = GUIDE_IDS.map((id) => ({ id, title: `Guide ${id}`, url: `/${id}` }))
const show = () => render(<FlightPlan locale="en" guides={guides} />)
const option = (name: string) => screen.getByLabelText(name)
const button = (name: string) => screen.getByRole('button', { name })

/** jsdom has no WebGL: this stands in for the scene and notes what the page asks of it. */
const world = vi.hoisted(() => ({ stage: undefined as unknown, failed: false }))
vi.mock('./use-stage', () => ({ useStage: () => world }))

const CALLS = [
  ...(['set', 'place', 'depart', 'open', 'close', 'shift', 'highlight', 'approach'] as const),
  ...(['grab', 'follow', 'release', 'turn', 'magnify'] as const),
]
function scene() {
  const at = { x: 0, y: 0 }
  return {
    ...(Object.fromEntries(CALLS.map((name) => [name, vi.fn()])) as Record<(typeof CALLS)[number], Mock>),
    watch: () => () => {},
    locate: () => at,
    foresee: (places: unknown[]) => places.map(() => at),
  }
}
let stage: ReturnType<typeof scene>

beforeEach(() => {
  stage = scene()
  Object.assign(world, { stage, failed: false })
  window.matchMedia = ((query: string) => ({ matches: false, media: query })) as never
  window.ResizeObserver = class {
    observe() {}
    disconnect() {}
  } as never
  // jsdom opens and closes a dialog, without its modal side.
  HTMLDialogElement.prototype.showModal ??= function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close ??= function () {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
  document.documentElement.dataset.role = 'decide'
  history.replaceState(null, '', '/')
})

test('each need adds its part to the ship, and to its description', async () => {
  show()
  const ship = screen.getByRole('img')
  expect(ship).toHaveAccessibleName(
    'A spaceship, with two dish antennas, a row of signal lights and a round robot at its side',
  )
  await userEvent.click(option('Online sales'))
  expect(ship).toHaveAccessibleName(/six cargo containers/)
  expect(stage.set).toHaveBeenLastCalledWith({
    size: 'editorial',
    needs: ['languages', 'review', 'ai', 'shop'],
    opinion: 'cms',
  })
})

test('"Lift off" sends the ship away, and the reading list does not wait for it', async () => {
  show()
  expect(stage.depart).not.toHaveBeenCalled()
  await userEvent.click(button('Lift off'))
  expect(stage.depart).toHaveBeenCalledOnce()
  expect(screen.getByRole('list', { name: 'Read next' })).toBeVisible()
})

test('"Look inside" names each part of the plan, in the words of the visitor', async () => {
  show()
  await userEvent.click(button('Look inside'))
  const parts = within(screen.getByRole('dialog', { name: 'What it would be made of' }))
  expect(parts.getAllByRole('listitem').map((item) => item.querySelector('strong')!.textContent)).toEqual([
    'Drupal core',
    'Drupal CMS',
    'Theme',
    'Several languages',
    'Review before publishing',
    'Help from AI',
  ])
  expect(parts.getByText('Draft, review, publish: each step has its own role')).toBeVisible()
})

test('picking a part flies to it, and there is a way back', async () => {
  show()
  await userEvent.click(button('Look inside'))
  const part = screen.getByRole('button', { name: /^Several languages/ })
  await userEvent.click(part)
  expect(part).toHaveAttribute('aria-pressed', 'true')
  expect(stage.approach).toHaveBeenLastCalledWith(expect.objectContaining({ part: 'antenna_dish_2' }))
  await userEvent.click(button('See the whole ship'))
  expect(stage.approach).toHaveBeenLastCalledWith(undefined)
  expect(part).toHaveFocus()
})

test('closing puts the ship back together and gives the focus back', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  show()
  await userEvent.click(button('Look inside'))
  await userEvent.click(button('Close'))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(stage.close).toHaveBeenCalledOnce()
  act(() => void vi.advanceTimersByTime(1000))
  expect(button('Look inside')).toHaveFocus()
  vi.useRealTimers()
})

test('where the ship cannot be drawn, a picture takes its place and the page works', async () => {
  Object.assign(world, { stage: undefined, failed: true })
  show()
  expect(screen.getByRole('img')).toHaveAttribute('src', '/ship/ship.webp')
  expect(screen.queryByRole('button', { name: 'Look inside' })).toBeNull()
  await userEvent.click(button('Lift off'))
  expect(screen.getByRole('list', { name: 'Read next' })).toBeVisible()
})
