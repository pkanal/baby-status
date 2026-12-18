import type { RouteName } from '@/lib/track'

export type Route = {
  /** The link to this route. Strings that start with '#/' live only in this file (F41). */
  href: string
  /** The route name in telemetry. It never holds a secret. */
  event: RouteName
}

/**
 * The one route table. Screens import it for their links, so it imports no screen.
 * `screens.ts` maps each route to its screen. The status page issue replaces the placeholder.
 */
export const routes = {
  home: { href: '#/', event: '/' },
  setup: { href: '#/setup', event: '/setup' },
} satisfies Record<string, Route>

export type RouteKey = keyof typeof routes

/** The shared link for a join secret, on this page's own address. */
export function joinLink(secret: string): string {
  return `${window.location.origin}${window.location.pathname}#/join/${secret}`
}

/** The route for a hash path. An unknown path shows the home route. */
export function findRoute(path: string): { key: RouteKey; event: RouteName } {
  const name = path.split('/')[1] ?? ''
  if (name === 'setup') return { key: 'setup', ...routes.setup }
  return name === '' ? { key: 'home', ...routes.home } : { key: 'home', event: '/unknown' }
}
