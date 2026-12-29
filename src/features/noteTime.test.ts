import { describe, expect, it } from 'vitest'
import { noteCountText, noteTime } from './noteTime'

const now = Date.parse('2030-01-10T15:00:00Z')
const seen = (at: string, timeZone = 'UTC') => noteTime(at, now, timeZone)

describe('noteTime', () => {
  it('counts minutes under 1 hour, from 1', () => {
    expect(seen('2030-01-10T15:00:00Z')).toBe('1 min ago')
    expect(seen('2030-01-10T14:01:00Z')).toBe('59 min ago')
  })

  it('says 1 min for a clock that runs behind, and for a time it cannot read', () => {
    expect(seen('2030-01-10T15:03:00Z')).toBe('1 min ago')
    expect(seen('not a time')).toBe('1 min ago')
  })

  it('counts hours on the same day', () => {
    expect(seen('2030-01-10T14:00:00Z')).toBe('1 hour ago')
    expect(seen('2030-01-10T00:00:00Z')).toBe('15 hours ago')
  })

  it('gives the day and the time before today', () => {
    expect(seen('2030-01-09T21:40:00Z')).toBe('Yesterday 9:40 PM')
    expect(seen('2030-01-08T08:20:00Z')).toBe('2 days ago, 8:20 AM')
    expect(seen('2029-12-31T18:15:00Z')).toBe('10 days ago, 6:15 PM')
  })

  it('uses the day of the reader, not of UTC', () => {
    expect(seen('2030-01-10T04:00:00Z', 'America/New_York')).toBe('Yesterday 11:00 PM')
    expect(seen('2030-01-09T23:00:00Z', 'Asia/Tokyo')).toBe('Yesterday 8:00 AM')
  })
})

it('counts the notes in words', () => {
  expect(noteCountText(1)).toBe('1 note')
  expect(noteCountText(120)).toBe('120 notes')
})
