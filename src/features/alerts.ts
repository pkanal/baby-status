/** What the alerts panel shows. `install-first` is for a browser that gets no push, such as iPhone Safari. */
export type AlertsView = 'off' | 'on' | 'blocked' | 'install-first'

type Phone = {
  /** True in Safari and the other iPhone browsers, false in the iPhone home screen app and on other phones. */
  iphoneBrowser: boolean
  /** True when the browser has all it needs to get a push. */
  canPush: boolean
  permission: NotificationPermission
  /** True when the browser holds a push subscription for this page. */
  subscribed: boolean
}

/** Picks what the alerts panel shows on this phone. */
export function alertsView({ iphoneBrowser, canPush, permission, subscribed }: Phone): AlertsView {
  if (iphoneBrowser || !canPush) return 'install-first'
  if (permission === 'denied') return 'blocked'
  return permission === 'granted' && subscribed ? 'on' : 'off'
}

/** The 3 values that the server saves for a phone, or null when the browser left one out. */
export function phoneKeys({ endpoint, keys }: PushSubscriptionJSON): { endpoint: string; p256dh: string; auth: string } | null {
  const { p256dh, auth } = keys ?? {}
  if (endpoint === undefined || p256dh === undefined || auth === undefined) return null
  return { endpoint, p256dh, auth }
}
