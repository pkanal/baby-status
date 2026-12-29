/// <reference lib="webworker" />
// The service worker: it precaches the app files of this build, so a repeat visit opens at once.
// It also shows each push as an alert. It has no other route, so a Supabase call never passes through a cache (F43).
import { cleanupOutdatedCaches, precacheAndRoute, type PrecacheEntry } from 'workbox-precaching'
import { routes } from '@/app/routes'
import { pushMessage } from '@/lib/pushMessage'

declare const self: ServiceWorkerGlobalScope & { precacheList: (PrecacheEntry | string)[] }

// The build puts the list of app files here (injectionPoint in vite.config.ts).
precacheAndRoute(self.precacheList)
cleanupOutdatedCaches()

// No skipWaiting(): a new build's worker waits until every page of the old build has closed, and takes
// over on the next open. Until then the old worker keeps the old build's files, so an open page never
// asks the network for a screen file that a later deploy has dropped.

self.addEventListener('push', (event) => {
  const { title, body } = pushMessage(event.data?.text())
  const icon = new URL('icons/icon-192.png', self.registration.scope).href
  // One tag for every alert, so a new alert replaces the old one.
  event.waitUntil(self.registration.showNotification(title, { body, icon, tag: 'status' }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(openStatusPage())
})

/** Shows the status page in a window that is already open, or in a new one. */
async function openStatusPage(): Promise<void> {
  const { scope } = self.registration
  const home = new URL(routes.home.href, scope).href
  // Other sites can share this origin on GitHub Pages, so only windows in scope count.
  const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
  const open = all.find((w) => w.url.startsWith(scope))
  // Always moves the window: `url` keeps the address of the first load, so it does not show the current screen.
  // The browser refuses to move a page that opened before the worker took over. Then a new window opens.
  const moved = open !== undefined && (await open.navigate(home).then(() => true, () => false))
  if (moved) await open.focus()
  else await self.clients.openWindow(home)
}
