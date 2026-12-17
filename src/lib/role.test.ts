import { applyRole, readRole } from './role'

const stored = (value: string | null) => () => ({ getItem: () => value }) as unknown as Storage
const blocked = () => {
  throw new DOMException('denied', 'SecurityError')
}

beforeEach(() => {
  localStorage.clear()
  history.replaceState(null, '', '/')
  delete document.documentElement.dataset.role
})

test('the URL wins over the stored role', () => {
  expect(readRole('?role=build', stored('decide'))).toBe('build')
  expect(readRole('?role=decide', stored('build'))).toBe('decide')
})

test('falls back to the stored role, then to decide', () => {
  expect(readRole('', stored('build'))).toBe('build')
  expect(readRole('?role=boss', stored('build'))).toBe('build')
  expect(readRole('?role=boss', stored(null))).toBe('decide')
})

test('blocked storage falls back to decide', () => {
  expect(readRole('', blocked)).toBe('decide')
})

test('applyRole marks the page, remembers the role and tells the rest of the page', () => {
  const heard: unknown[] = []
  window.addEventListener('rolechange', (e) => heard.push((e as CustomEvent).detail), { once: true })
  applyRole('build', window)
  expect(document.documentElement.dataset.role).toBe('build')
  expect(readRole('', () => localStorage)).toBe('build')
  expect(heard).toEqual(['build'])
})

test('applyRole keeps the other parameters and the hash, without a new history entry', () => {
  history.replaceState(null, '', '/?size=few&needs=languages,ai&role=decide#x')
  const entries = history.length
  applyRole('build', window)
  expect(location.search + location.hash).toBe('?size=few&needs=languages,ai&role=build#x')
  expect(history.length).toBe(entries)
})

test('applyRole still works when storage is blocked', () => {
  vi.spyOn(window, 'localStorage', 'get').mockImplementation(blocked)
  expect(() => applyRole('build', window)).not.toThrow()
  expect(document.documentElement.dataset.role).toBe('build')
  vi.restoreAllMocks()
})
