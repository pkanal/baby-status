import type { Page } from '@playwright/test'
import type { ScreenState } from '@e2e/harness'
import { authFixtures } from './auth'
import { updateFixtures } from './updates'

/** The phone that opens the page: alerts never asked, on or blocked, or Safari on iPhone. */
export type Phone = 'off' | 'on' | 'blocked' | 'iphone-safari'

/** The address of the fake phone. No push service takes part. */
export const phoneAddress = 'https://push.example.com/phone-1'

/**
 * Fakes the push parts of the browser, before openState(). The browser of the tests refuses alerts, so
 * without this every status page shows "Alerts are blocked". "Allow" is the answer to each request.
 */
export async function fakePhone(page: Page, phone: Phone) {
  await page.addInitScript(
    ([kind, endpoint]) => {
      if (kind === 'iphone-safari') {
        Object.defineProperty(navigator, 'standalone', { value: false })
        Reflect.deleteProperty(window, 'PushManager')
        Reflect.deleteProperty(window, 'Notification')
        return
      }
      let permission = kind === 'on' ? 'granted' : kind === 'blocked' ? 'denied' : 'default'
      const make = () => ({
        endpoint,
        toJSON: () => ({ endpoint, keys: { p256dh: 'B'.repeat(87), auth: 'A'.repeat(22) } }),
        unsubscribe: async () => {
          subscription = null
          return true
        },
      })
      let subscription = kind === 'on' ? make() : null
      const pushManager = { getSubscription: async () => subscription, subscribe: async () => (subscription = make()) }
      Object.defineProperty(Notification, 'permission', { get: () => permission })
      Notification.requestPermission = async () => {
        permission = 'granted'
        return 'granted'
      }
      Object.defineProperty(navigator.serviceWorker, 'getRegistration', { value: async () => ({ pushManager }) })
      Object.defineProperty(navigator.serviceWorker, 'ready', { value: Promise.resolve({ pushManager }) })
    },
    [phone, phoneAddress] as const,
  )
}

/** The phone of each state of the alerts panel. Every other state opens on a phone with alerts off. */
export const phones: Record<string, Phone> = {
  'alerts-off': 'off',
  'alerts-on': 'on',
  'alerts-blocked': 'blocked',
  'alerts-install-first': 'iphone-safari',
}

/** The states of the alerts panel, on the page of a guest (mockups 86 to 89). */
export function alertStates(now: Date) {
  const { done204, savedSession } = authFixtures(now)
  const rpc: ScreenState['rpc'] = { get_status: { body: [updateFixtures(now).after] } }
  return {
    'alerts-off': { rpc, storage: savedSession, shows: 'filled', ready: 'Phone alerts' },
    'alerts-on': { rpc: { ...rpc, save_push_subscription: done204 }, storage: savedSession, shows: 'filled', ready: 'Alerts are on' },
    'alerts-blocked': { rpc, storage: savedSession, shows: 'filled', ready: 'Alerts are blocked' },
    'alerts-install-first': { rpc, storage: savedSession, shows: 'filled', ready: 'Add to home screen first' },
  } satisfies Record<string, ScreenState>
}
