import { localeOf, localize, pathOf } from './locale'

test.each([
  ['/', 'en', '/'],
  ['/index.html', 'en', '/'],
  ['/about.html', 'en', '/about'],
  ['/decide/hosting', 'en', '/decide/hosting'],
  ['/fr', 'fr', '/'],
  ['/fr/', 'fr', '/'],
  ['/fr.html', 'fr', '/'],
  ['/fr/about.html', 'fr', '/about'],
  ['/fr/decide/hosting', 'fr', '/decide/hosting'],
  ['/french', 'en', '/french'],
])('%s is in %s, and its English page is %s', (pathname, locale, path) => {
  expect(localeOf(pathname)).toBe(locale)
  expect(pathOf(pathname)).toBe(path)
})

test('English has no prefix, French has one', () => {
  expect(localize('/', 'en')).toBe('/')
  expect(localize('/decide/hosting', 'en')).toBe('/decide/hosting')
  expect(localize('/', 'fr')).toBe('/fr')
  expect(localize('/decide/hosting', 'fr')).toBe('/fr/decide/hosting')
})
