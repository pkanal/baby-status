import { beforeEach, expect, test, vi } from 'vitest'

type NotifyModule = typeof import('./notify')

// Each test gets a fresh module, because the queue and the loaded flag live at module level.
let mod: NotifyModule
beforeEach(async () => {
  vi.resetModules()
  mod = await import('./notify')
})

test('notify sends a title and a kind, as before', () => {
  const show = vi.fn()
  mod.showToastsWith(show)
  mod.notify('Saved')
  expect(show).toHaveBeenCalledWith({ title: 'Saved', description: undefined, type: 'success' })
})

test('notify sends a second line under the title', () => {
  const show = vi.fn()
  mod.showToastsWith(show)
  mod.notify('Stage moved', 'info', 'Everyone sees it now.')
  expect(show).toHaveBeenCalledWith({ title: 'Stage moved', description: 'Everyone sees it now.', type: 'info' })
})

test('a message sent before the toast code loads still shows, in order', () => {
  mod.notify('First')
  mod.notify('Second', 'error')
  const show = vi.fn()
  mod.showToastsWith(show)
  expect(show.mock.calls.map(([message]) => message.title)).toEqual(['First', 'Second'])
})

test('the first message asks Toaster to load the toast code, once', () => {
  const listener = vi.fn()
  mod.onToastsWanted(listener)
  expect(mod.toastsWanted()).toBe(false)
  mod.notify('One')
  mod.notify('Two')
  expect(mod.toastsWanted()).toBe(true)
  expect(listener).toHaveBeenCalledTimes(1)
})

test('after the toast code unmounts, messages wait again', () => {
  const show = vi.fn()
  const stop = mod.showToastsWith(show)
  stop()
  mod.notify('Later')
  expect(show).not.toHaveBeenCalled()
  const next = vi.fn()
  mod.showToastsWith(next)
  expect(next).toHaveBeenCalledTimes(1)
})
