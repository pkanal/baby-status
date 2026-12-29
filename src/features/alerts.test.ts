import { describe, expect, test } from 'vitest'
import { alertsView, phoneKeys } from './alerts'

const android = { iphoneBrowser: false, canPush: true, permission: 'default', subscribed: false } as const

describe('alertsView', () => {
  test('is off before a person answers, and after "Allow" with no subscription', () => {
    expect(alertsView(android)).toBe('off')
    expect(alertsView({ ...android, permission: 'granted' })).toBe('off')
  })

  test('is on with permission and a subscription', () => {
    expect(alertsView({ ...android, permission: 'granted', subscribed: true })).toBe('on')
  })

  test('is off when the person took the permission back', () => {
    expect(alertsView({ ...android, subscribed: true })).toBe('off')
  })

  test('is blocked after "Block", even with an old subscription', () => {
    expect(alertsView({ ...android, permission: 'denied', subscribed: true })).toBe('blocked')
  })

  test('asks for the home screen app in iPhone Safari and in a browser with no push', () => {
    expect(alertsView({ ...android, iphoneBrowser: true })).toBe('install-first')
    expect(alertsView({ ...android, canPush: false, permission: 'denied' })).toBe('install-first')
  })
})

test('phoneKeys gives the 3 values, or null when one is missing', () => {
  const endpoint = 'https://push.example.com/phone'
  expect(phoneKeys({ endpoint, expirationTime: null, keys: { p256dh: 'key', auth: 'secret' } })).toEqual({ endpoint, p256dh: 'key', auth: 'secret' })
  expect(phoneKeys({ endpoint, keys: { p256dh: 'key' } })).toBeNull()
  expect(phoneKeys({ endpoint })).toBeNull()
  expect(phoneKeys({ keys: { p256dh: 'key', auth: 'secret' } })).toBeNull()
})
