import { GUIDE_IDS, SECTIONS, guideUrl } from './guides'

test('19 distinct guides in four sections', () => {
  expect(new Set(GUIDE_IDS).size).toBe(19)
  expect(SECTIONS.map((s) => GUIDE_IDS.filter((id) => id.startsWith(`${s}/`)).length)).toEqual([5, 7, 3, 4])
})

test('guideUrl has a prefix in French only', () => {
  expect(guideUrl('decide/hosting', 'en')).toBe('/decide/hosting')
  expect(guideUrl('decide/hosting', 'fr')).toBe('/fr/decide/hosting')
})
