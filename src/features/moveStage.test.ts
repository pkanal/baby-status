import { describe, expect, it } from 'vitest'
import { isAdmin, lastUpdated, moveTarget } from './moveStage'

const stages = ['Waiting', 'Labor started', 'At the hospital', 'Baby is here!']

describe('isAdmin', () => {
  it('is true for parents and helpers only', () => {
    expect(isAdmin('parent')).toBe(true)
    expect(isAdmin('helper')).toBe(true)
    expect(isAdmin('guest')).toBe(false)
    expect(isAdmin('')).toBe(false)
  })
})

describe('moveTarget', () => {
  it('gives the next and the previous stage', () => {
    expect(moveTarget(stages, 1, 'next')).toBe('At the hospital')
    expect(moveTarget(stages, 1, 'back')).toBe('Waiting')
  })

  it('gives no next stage at the last stage, and no previous stage at the first', () => {
    expect(moveTarget(stages, 3, 'next')).toBeUndefined()
    expect(moveTarget(stages, 0, 'back')).toBeUndefined()
  })
})

describe('lastUpdated', () => {
  it('names who moved the stage, and when', () => {
    expect(lastUpdated('Robin Example', '20 min ago')).toBe('Last updated by Robin Example, 20 min ago.')
  })

  it('leaves out an empty name', () => {
    expect(lastUpdated('', '20 min ago')).toBe('Last updated 20 min ago.')
  })
})
