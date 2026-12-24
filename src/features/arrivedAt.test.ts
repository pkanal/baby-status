import { describe, expect, it } from 'vitest'
import { arrivedLine } from './arrivedAt'

const at = '2030-06-03T04:12:00Z'

describe('arrivedLine', () => {
  it('gives the short month, the day and the time', () => {
    expect(arrivedLine('Baby Bean', at, { locale: 'en-US', timeZone: 'UTC' })).toBe('Baby Bean arrived on Jun 3 at 4:12 AM.')
  })

  it('uses the reader’s time zone', () => {
    expect(arrivedLine('Baby Bean', at, { locale: 'en-US', timeZone: 'America/Los_Angeles' })).toBe(
      'Baby Bean arrived on Jun 2 at 9:12 PM.',
    )
  })

  it('uses the reader’s locale', () => {
    expect(arrivedLine('Baby Bean', at, { locale: 'en-GB', timeZone: 'UTC' })).toBe('Baby Bean arrived on 3 Jun at 4:12.')
  })

  it('works with no place given', () => {
    expect(arrivedLine('Baby Bean', at)).toMatch(/^Baby Bean arrived on .+ at .+\.$/)
  })

  it('is empty before the last stage, and for a time that does not parse', () => {
    expect(arrivedLine('Baby Bean', '')).toBe('')
    expect(arrivedLine('Baby Bean', 'not a time')).toBe('')
  })
})
