/// <reference lib="webworker" />
// The service worker: it precaches the app files of this build, so a repeat visit opens at once.
// Push handlers go here later. It has no other route, so a Supabase call never passes through a cache (F43).
import { cleanupOutdatedCaches, precacheAndRoute, type PrecacheEntry } from 'workbox-precaching'

declare const self: ServiceWorkerGlobalScope & { precacheList: (PrecacheEntry | string)[] }

// The build puts the list of app files here (injectionPoint in vite.config.ts).
precacheAndRoute(self.precacheList)
cleanupOutdatedCaches()

// A new build takes over at once. An open page that asks for a screen file of the build before
// gets it from the network: the deploy keeps the files of the deploy before (#29).
self.addEventListener('install', () => void self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))
