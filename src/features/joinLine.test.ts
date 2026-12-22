import { describe, expect, it } from 'vitest'
import { joinLine } from './joinLine'

// Tue Dec 1 2026, 10:00 UTC.
const now = Date.parse('2026-12-01T10:00:00Z')
const before = (minutes: number) => new Date(now - minutes * 60_000).toISOString()
const guest = (joinedAt: string) => ({ joinedAt, addedBy: '', role: 'guest' })
const utc = 'UTC'

describe('joinLine', () => {
  it('counts minutes, then hours, under 1 day', () => {
    expect(joinLine(guest(before(20)), now, utc)).toBe('Joined 20 min ago')
    expect(joinLine(guest(before(60)), now, utc)).toBe('Joined 1 hour ago')
    expect(joinLine(guest(before(150)), now, utc)).toBe('Joined 2 hours ago')
    expect(joinLine(guest(before(24 * 60 - 1)), now, utc)).toBe('Joined 23 hours ago')
  })

  it('gives the day and time under 7 days, then the date', () => {
    expect(joinLine(guest('2026-11-30T09:15:00Z'), now, utc)).toBe('Joined Mon 9:15 AM')
    expect(joinLine(guest('2026-11-25T10:01:00Z'), now, utc)).toBe('Joined Wed 10:01 AM')
    expect(joinLine(guest('2026-11-24T10:00:00Z'), now, utc)).toBe('Joined Nov 24')
    expect(joinLine(guest('2026-11-08T12:00:00Z'), now, utc)).toBe('Joined Nov 8')
  })

  it('uses the time zone it gets', () => {
    expect(joinLine(guest('2026-11-29T23:30:00Z'), now, 'America/New_York')).toBe('Joined Sun 6:30 PM')
  })

  it('says who added a person who has not joined', () => {
    expect(joinLine({ joinedAt: '', addedBy: 'Jordan', role: 'parent' }, now, utc)).toBe('Added by Jordan')
    expect(joinLine({ joinedAt: '', addedBy: '', role: 'guest' }, now, utc)).toBe('Waiting to join')
  })

  it('says the first parent set up the page', () => {
    expect(joinLine({ joinedAt: '2026-11-29T15:30:00Z', addedBy: '', role: 'parent' }, now, utc)).toBe('Set up the page Sun 3:30 PM')
  })

  it('says an added parent joined', () => {
    expect(joinLine({ joinedAt: before(30), addedBy: 'Jordan', role: 'parent' }, now, utc)).toBe('Joined 30 min ago')
  })
})
