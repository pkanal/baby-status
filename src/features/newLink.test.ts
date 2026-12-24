import { describe, expect, it } from 'vitest'
import { newLinkStep, noNewLink, topSecret, type NewLink, type NewLinkEvent } from './newLink'

const run = (...events: NewLinkEvent[]): NewLink => events.reduce(newLinkStep, noNewLink)

describe('newLinkStep', () => {
  it('asks, then cancels with no change', () => {
    expect(run({ type: 'ask' }).step).toBe('confirm')
    expect(run({ type: 'ask' }, { type: 'cancel' })).toEqual(noNewLink)
  })

  it('makes a link, shows it in the dialog, and puts it on top after done', () => {
    const ready = run({ type: 'ask' }, { type: 'make' }, { type: 'made', secret: 'new' })
    expect(ready).toEqual({ step: 'ready', made: 'new', shown: '' })
    expect(newLinkStep(ready, { type: 'done' })).toEqual({ step: 'idle', made: '', shown: 'new' })
  })

  it('goes back to idle when making fails, and keeps the shown link', () => {
    const before: NewLink = { step: 'confirm', made: '', shown: 'old' }
    const making = newLinkStep(before, { type: 'make' })
    expect(making.step).toBe('making')
    expect(newLinkStep(making, { type: 'failed' })).toEqual({ step: 'idle', made: '', shown: 'old' })
  })

  it('ignores an event that does not fit the step', () => {
    expect(run({ type: 'make' })).toEqual(noNewLink)
    expect(run({ type: 'made', secret: 'x' })).toEqual(noNewLink)
    expect(run({ type: 'failed' })).toEqual(noNewLink)
    expect(run({ type: 'done' })).toEqual(noNewLink)
    expect(run({ type: 'cancel' })).toEqual(noNewLink)
    const confirm = run({ type: 'ask' })
    expect(newLinkStep(confirm, { type: 'ask' })).toBe(confirm)
  })
})

describe('topSecret', () => {
  it('keeps the loaded secret until a new one is shown', () => {
    expect(topSecret(noNewLink, 'loaded')).toBe('loaded')
    expect(topSecret({ step: 'idle', made: '', shown: 'new' }, 'loaded')).toBe('new')
  })
})
