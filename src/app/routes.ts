import type { ComponentType } from 'react'
import type { RouteName } from '@/lib/track'
import { Connected } from '@/screens/Connected'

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
} satisfies Record<string, Route>

/** The route for a hash path. An unknown path shows the home route. */
export function findRoute(path: string): Route {
  const name = path.split('/')[1] ?? ''
  return name === '' ? routes.home : { ...routes.home, event: '/unknown' }
}
