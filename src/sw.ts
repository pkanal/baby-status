/// <reference lib="webworker" />
// The service worker: it precaches the app files of this build, so a repeat visit opens at once.
// Push handlers go here later. It has no other route, so a Supabase call never passes through a cache (F43).
import { cleanupOutdatedCaches, precacheAndRoute, type PrecacheEntry } from 'workbox-precaching'

declare const self: ServiceWorkerGlobalScope & { precacheList: (PrecacheEntry | string)[] }

// The build puts the list of app files here (injectionPoint in vite.config.ts).
precacheAndRoute(self.precacheList)
cleanupOutdatedCaches()

// No skipWaiting(): a new build's worker waits until every page of the old build has closed, and takes
// over on the next open. Until then the old worker keeps the old build's files, so an open page never
// asks the network for a screen file that a later deploy has dropped.
