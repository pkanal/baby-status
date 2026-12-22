import { describe, expect, it } from 'vitest'
import { pageLine, parentsLine, stagesLine } from './setupSummary'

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
