import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { GUIDE_IDS } from '../lib/guides'
import { applyRole } from '../lib/role'
import FlightPlan from './FlightPlan'

const guides = GUIDE_IDS.map((id) => ({ id, title: `Guide ${id}`, url: `/${id}` }))
const show = () => render(<FlightPlan guides={guides} />)
const option = (name: string | RegExp) => screen.getByLabelText(name)
const opinion = () => screen.getByRole('heading', { level: 2 })
const list = () => screen.queryByRole('list', { name: 'Read next' })

let reducedMotion = false
beforeEach(() => {
  reducedMotion = false
  window.matchMedia = ((query: string) => ({ matches: reducedMotion, media: query })) as never
  document.documentElement.dataset.role = 'decide'
  history.replaceState(null, '', '/')
})

test('opens on the example, and says so', () => {
  show()
  expect(screen.getByText(/^Example/)).toBeVisible()
  expect(opinion()).toHaveTextContent('Heading for Drupal CMS')
  expect(option('Several languages')).toBeChecked()
})

test('a few pages without needs leads to WordPress, and the URL follows', async () => {
  show()
  await userEvent.click(option('A few pages'))
  for (const need of ['Several languages', 'Review before publishing', 'Help from AI'])
    await userEvent.click(option(need))
  expect(opinion()).toHaveTextContent('Another destination: WordPress')
  expect(location.search).toBe('?size=few&needs=&start=ready&from=scratch&role=decide')
  expect(screen.queryByText(/^Example/)).toBeNull()
})

test('reads the plan of a shared link', () => {
  history.replaceState(null, '', '/?size=platform&needs=headless&start=custom&from=drupal7')
  show()
  expect(opinion()).toHaveTextContent('Heading for Drupal core, headless')
  expect(option('A platform')).toBeChecked()
  expect(option('A Drupal 7 site')).toBeChecked()
})

test('the opinion never waits for "Lift off", the reading list does', async () => {
  show()
  expect(opinion()).toBeVisible()
  expect(list()).toBeNull()
  await userEvent.click(screen.getByRole('button', { name: 'Lift off' }))
  expect(within(list()!).getAllByRole('link')[0]).toHaveAttribute('href', '/decide/drupal-cms-or-core')
})

test('a change after "Lift off" keeps the list open and updates it', async () => {
  show()
  await userEvent.click(screen.getByRole('button', { name: 'Lift off' }))
  await userEvent.click(option('A separate frontend or an app'))
  expect(within(list()!).getAllByRole('link')[0]).toHaveAttribute(
    'href',
    '/understand/headless-and-integrations',
  )
})

test('going back restores the previous plan', async () => {
  show()
  await userEvent.click(option('A platform'))
  await userEvent.click(option('Made to measure'))
  expect(opinion()).toHaveTextContent(/^Heading for Drupal core$/)
  act(() => {
    history.replaceState(null, '', '/?size=platform&needs=languages,review,ai&start=ready&from=scratch')
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
  expect(opinion()).toHaveTextContent('Heading for Drupal CMS')
  expect(option('Ready to use')).toBeChecked()
})

test('the role changes what each need brings', () => {
  show()
  expect(screen.queryByText(/Content Moderation/)).toBeNull()
  act(() => applyRole('build', window))
  expect(screen.getByText(/Content Moderation/)).toBeVisible()
})

test('the live region only holds the title of the opinion', async () => {
  show()
  const live = screen.getByRole('status')
  expect(live).toHaveTextContent(/^Heading for Drupal CMS$/)
  await userEvent.click(option('Online sales'))
  expect(live).toHaveTextContent(/^Heading for Drupal CMS$/)
  await userEvent.click(option('Made to measure'))
  expect(live).toHaveTextContent(/^Heading for Drupal core$/)
})

test('with reduced motion the ship stays on the ground and the list still shows', async () => {
  reducedMotion = true
  const { container } = show()
  await userEvent.click(screen.getByRole('button', { name: 'Lift off' }))
  expect(list()).toBeVisible()
  expect(container.querySelector('.ship-launching')).toBeNull()
})

test('each need adds its part to the ship', async () => {
  const { container } = show()
  const shown = () =>
    [...container.querySelectorAll('[data-part].on')].map((e) => e.getAttribute('data-part'))
  expect(shown().sort()).toEqual(['ai', 'languages', 'review'])
  await userEvent.click(option('Online sales'))
  expect(shown()).toContain('shop')
})

test('tells the page what happens', async () => {
  const heard: string[] = []
  const note = (e: Event) => heard.push(`${e.type}:${(e as CustomEvent).detail ?? ''}`)
  for (const name of ['plancompleted', 'planguide']) window.addEventListener(name, note)
  show()
  await userEvent.click(screen.getByRole('button', { name: 'Lift off' }))
  const link = within(list()!).getAllByRole('link')[0]
  link.addEventListener('click', (e) => e.preventDefault())
  await userEvent.click(link)
  expect(heard).toEqual(['plancompleted:', 'planguide:decide/drupal-cms-or-core'])
  for (const name of ['plancompleted', 'planguide']) window.removeEventListener(name, note)
})
