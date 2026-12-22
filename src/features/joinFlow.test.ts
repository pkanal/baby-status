import { describe, expect, it } from 'vitest'
import { afterJoin, afterJoinError, openStep } from './joinFlow'

const joined = { role: 'guest', first: true, you: 'Sam Sample', pageName: 'Baby Bean' }

describe('afterJoinError', () => {
  it('asks for a name on name_needed', () => {
    expect(afterJoinError('name_needed')).toBe('name')
  })

  it('gives each join stop its own screen', () => {
    for (const code of ['removed', 'not_on_list', 'bad_link', 'not_ready', 'closed']) expect(afterJoinError(code)).toBe(code)
  })

  it('shows an error for any other code', () => {
    expect(afterJoinError('network')).toBe('error')
    expect(afterJoinError('no_access')).toBe('error')
  })
})

describe('afterJoin', () => {
  it('welcomes a guest on the first join', () => {
    expect(afterJoin(joined)).toBe('welcome')
  })

  it('welcomes an added parent on the first join', () => {
    expect(afterJoin({ ...joined, role: 'parent' })).toBe('welcome-parent')
  })

  it('sends a returning person home', () => {
    expect(afterJoin({ ...joined, first: false })).toBe('home')
    expect(afterJoin({ ...joined, role: 'parent', first: false })).toBe('home')
  })

  it('sends a helper home, because helpers get no parent screens in v1', () => {
    expect(afterJoin({ ...joined, role: 'helper' })).toBe('home')
  })
})

describe('openStep', () => {
  it('joins at once with a session', () => {
    expect(openStep(true, false)).toBe('join')
  })

  it('sends a visitor with no session to setup on a new copy, otherwise to sign-in', () => {
    expect(openStep(false, true)).toBe('setup')
    expect(openStep(false, false)).toBe('signin')
  })
})
