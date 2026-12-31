import { describe, expect, it } from 'vitest'
import { pageLine, parentsLine, placeLine, stagesLine } from './setupSummary'

describe('pageLine', () => {
  it('adds the due date with the short month and the day', () => {
    expect(pageLine('Baby Bean', '2030-06-01')).toBe('Baby Bean, due Jun 1')
    expect(pageLine('Baby Bean', '2030-12-31')).toBe('Baby Bean, due Dec 31')
  })

  it('shows the name alone with no due date or a bad one', () => {
    expect(pageLine('Baby Bean', '')).toBe('Baby Bean')
    expect(pageLine('Baby Bean', 'soon')).toBe('Baby Bean')
  })
})

describe('placeLine', () => {
  const toronto = { name: 'Toronto', lat: '43.65', lng: '-79.38', timeZone: 'America/Toronto' }

  it('lists the name, the coordinates and the time zone', () => {
    expect(placeLine(toronto)).toBe('Toronto, 43.65, -79.38, America/Toronto')
    expect(placeLine({ ...toronto, name: ' ' })).toBe('43.65, -79.38, America/Toronto')
  })

  it('is empty for no place, also when a time zone was picked', () => {
    expect(placeLine({ ...toronto, name: '', lat: '', lng: '' })).toBe('')
  })
})

describe('stagesLine', () => {
  it('counts the stages and names the first', () => {
    expect(stagesLine(['Waiting', 'Labor started', 'At the hospital', 'Baby is here!'])).toBe('4, starting at "Waiting"')
  })

  it('shows 0 for no stages', () => {
    expect(stagesLine([])).toBe('0')
  })
})

describe('parentsLine', () => {
  it('lists the first parent, then each added email', () => {
    expect(parentsLine('Robin Example', ['riley@example.com', 'casey@example.com'])).toBe('Robin Example, riley@example.com, casey@example.com')
  })

  it('shows the first parent alone when no one was added', () => {
    expect(parentsLine('Robin Example', [])).toBe('Robin Example')
  })
})
