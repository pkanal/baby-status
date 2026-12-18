import { describe, expect, it, vi } from 'vitest'
import { clearReloadFlag, reloadKey, reloadOnce } from './reloadOnce'

function fakeStore() {
  const items = new Map<string, string>()
  return {
    getItem: (k: string) => items.get(k) ?? null,
    setItem: (k: string, v: string) => void items.set(k, v),
    removeItem: (k: string) => void items.delete(k),
  }
}

describe('reloadOnce', () => {
  it('reloads the first time and sets the flag', () => {
    const store = fakeStore()
    const reload = vi.fn()
    expect(reloadOnce(store, reload)).toBe(true)
    expect(reload).toHaveBeenCalledOnce()
    expect(store.getItem(reloadKey)).toBe('1')
  })

  it('never reloads twice in one tab', () => {
    const store = fakeStore()
    const reload = vi.fn()
    reloadOnce(store, reload)
    expect(reloadOnce(store, reload)).toBe(false)
    expect(reload).toHaveBeenCalledOnce()
  })

  it('reloads again after a screen loaded and cleared the flag', () => {
    const store = fakeStore()
    const reload = vi.fn()
    reloadOnce(store, reload)
    clearReloadFlag(store)
    expect(reloadOnce(store, reload)).toBe(true)
    expect(reload).toHaveBeenCalledTimes(2)
  })
})
