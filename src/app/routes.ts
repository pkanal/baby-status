import { lazy, type ComponentType } from 'react'
import type { RouteName } from '@/lib/track'
import { Connected } from '@/screens/Connected'

// F45: guests never download the setup screen.
const Setup = lazy(() => import('@/screens/setup/Setup').then((m) => ({ default: m.Setup })))

type Route = {
  /** The link to this route. Strings that start with '#/' live only in this file (F41). */
  href: string
  /** The route name in telemetry. It never holds a secret. */
  event: RouteName
  screen: ComponentType
}

/** The one route table. The status page issue replaces the placeholder. */
export const routes = {
  home: { href: '#/', event: '/', screen: Connected },
  setup: { href: '#/setup', event: '/setup', screen: Setup },
} satisfies Record<string, Route>

/** The shared link for a join secret, on this page's own address. */
export function joinLink(secret: string): string {
  return `${window.location.origin}${window.location.pathname}#/join/${secret}`
}

/** The route for a hash path. An unknown path shows the home route. */
export function findRoute(path: string): Route {
  const name = path.split('/')[1] ?? ''
  if (name === 'setup') return routes.setup
  return name === '' ? routes.home : { ...routes.home, event: '/unknown' }
}
