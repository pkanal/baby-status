import { describe, expect, it } from 'vitest'
import { arrivalLine, factRows, kgLine, weightLine } from './babyFacts'

describe('weightLine', () => {
  it('gives pounds, ounces and kilograms', () => {
    expect(kgLine(116)).toBe('3.29 kg')
    expect(weightLine(116)).toBe('7 lb 4 oz (3.29 kg)')
    expect(weightLine(1)).toBe('0 lb 1 oz (0.03 kg)')
    expect(weightLine(320)).toBe('20 lb 0 oz (9.07 kg)')
    expect(weightLine(null)).toBeNull()
  })
})

describe('arrivalLine', () => {
  it('gives the date and the time as typed', () => {
    expect(arrivalLine('2030-06-03', '04:12')).toBe('Jun 3, 2030 at 4:12\u00a0AM')
    expect(arrivalLine('2030-06-03', '23:59')).toBe('Jun 3, 2030 at 11:59\u00a0PM')
  })

  it('shows midnight and noon as 12', () => {
    expect(arrivalLine('2030-06-03', '00:00')).toBe('Jun 3, 2030 at 12:00\u00a0AM')
    expect(arrivalLine('2030-06-03', '12:00')).toBe('Jun 3, 2030 at 12:00\u00a0PM')
  })

  it('gives the date only with no time, and nothing with no date', () => {
    expect(arrivalLine('2030-06-03', null)).toBe('Jun 3, 2030')
    expect(arrivalLine(null, null)).toBeNull()
    expect(arrivalLine('soon', null)).toBeNull()
  })
})

it('factRows has the name, the weight and the arrival', () => {
  const none = { name: null, weightOz: null, bornOn: null, bornAt: null, sun: null, moon: null, rising: null }
  expect(factRows({ ...none, name: 'Robin' }).map(({ label, value }) => [label, value])).toEqual([['Name', 'Robin'], ['Weight', null], ['Arrived', null]])
})
