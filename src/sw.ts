/// <reference lib="webworker" />
// The service worker: it precaches the app files of this build, so a repeat visit opens at once.
// It also shows each push as an alert. It has no other route, so a Supabase call never passes through a cache (F43).
import { cleanupOutdatedCaches, precacheAndRoute, type PrecacheEntry } from 'workbox-precaching'
import { routes } from '@/app/routes'
import { openStatus } from '@/lib/openStatus'
import { pushMessage } from '@/lib/pushMessage'

declare const self: ServiceWorkerGlobalScope & { precacheList: (PrecacheEntry | string)[] }

// The build puts the list of app files here (injectionPoint in vite.config.ts).
precacheAndRoute(self.precacheList)
cleanupOutdatedCaches()

// No skipWaiting(): a new build's worker waits until every page of the old build has closed, and takes
// over on the next open. Until then the old worker keeps the old build's files, so an open page never
// asks the network for a screen file that a later deploy has dropped.

self.addEventListener('push', (event) => {
  const { title, body, tag } = pushMessage(event.data?.text())
  const icon = new URL('icons/icon-192.png', self.registration.scope).href
  // A new alert replaces the old one with the same tag. So a join alert never replaces news about the baby.
  // renotify: without it, Android shows a new alert with the same tag with no sound.
  const options: NotificationOptions & { renotify: boolean } = { body, icon, tag, renotify: true }
  event.waitUntil(self.registration.showNotification(title, options))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(openStatusPage())
})

/** Asks an open page to go to the status page itself, so it keeps its text. False when it does not answer. */
function askPage(page: WindowClient): Promise<boolean> {
  return new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel()
    port1.addEventListener('message', () => resolve(true))
    port1.start()
    setTimeout(() => resolve(false), 1000)
    page.postMessage(openStatus, [port2])
  })
}

/** Shows the status page in a window that is already open, or in a new one. */
async function openStatusPage(): Promise<void> {
  const { scope } = self.registration
  const home = new URL(routes.home.href, scope).href
  // Other sites can share this origin on GitHub Pages, so only windows in scope count.
  const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
  const open = all.find((w) => w.url.startsWith(scope))
  // A page of an older build, or a page that the phone has paused, does not answer. Then the browser loads the
  // status page in its window. It refuses that for a page the worker does not run, so then a new window opens.
  const moved = open !== undefined && ((await askPage(open)) || (await open.navigate(home).then(() => true, () => false)))
  if (moved) await open.focus()
  else await self.clients.openWindow(home)
}
