import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest'
import { track, type WebEvents } from './track'

// H13: no event field is a plain string. This line fails `tsc` if one is.
type PlainStringFields = {
  [E in keyof WebEvents]: { [F in keyof WebEvents[E]]: string extends WebEvents[E][F] ? F : never }[keyof WebEvents[E]]
}[keyof WebEvents]
expectTypeOf<PlainStringFields>().toEqualTypeOf<never>()

describe('track', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('sends nothing while VITE_HONEYCOMB_WEB_KEY is empty', () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    track('page_load', { route: '/' })
    track('signin_failed', { reason: 'expired' })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('has the 4 web events', () => {
    expectTypeOf<keyof WebEvents>().toEqualTypeOf<
      'page_load' | 'signin_code_requested' | 'signin_failed' | 'rpc_error'
    >()
  })
})
