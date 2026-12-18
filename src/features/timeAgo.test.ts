import { describe, expect, it } from 'vitest'
import { ago, timeAgo } from './timeAgo'

const at = '2030-01-01T10:00:00Z'
const later = (minutes: number) => Date.parse(at) + minutes * 60_000

describe('timeAgo', () => {
  it('says 1 min under 1 minute, and for a clock that runs behind', () => {
    expect(timeAgo(at, later(0))).toBe('updated 1 min ago')
    expect(timeAgo(at, later(0.5))).toBe('updated 1 min ago')
    expect(timeAgo(at, later(-3))).toBe('updated 1 min ago')
  })

  it('counts whole minutes under 1 hour', () => {
    expect(timeAgo(at, later(20))).toBe('updated 20 min ago')
    expect(timeAgo(at, later(59.9))).toBe('updated 59 min ago')
  })

  it('counts whole hours under 1 day, then days', () => {
    expect(timeAgo(at, later(60))).toBe('updated 1 hr ago')
    expect(timeAgo(at, later(23 * 60 + 59))).toBe('updated 23 hr ago')
    expect(timeAgo(at, later(24 * 60))).toBe('updated 1 day ago')
    expect(timeAgo(at, later(3 * 24 * 60))).toBe('updated 3 days ago')
  })

  it('says 1 min for a time it cannot read', () => {
    expect(timeAgo('not a time', later(5))).toBe('updated 1 min ago')
  })
})

describe('ago', () => {
  it('gives the time with no "updated" in front', () => {
    expect(ago(at, later(20))).toBe('20 min ago')
    expect(ago(at, later(120))).toBe('2 hr ago')
  })
})
