import { system } from '../i18n/en'
import places from './anatomy.json'

test('the picture of the ship taken apart has a number for each part of the system', () => {
  expect(places).toHaveLength(system.length)
  for (const at of places.flat()) {
    expect(at).toBeGreaterThan(0)
    expect(at).toBeLessThan(1)
  }
})
