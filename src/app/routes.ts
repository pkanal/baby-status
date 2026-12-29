import type { RouteName } from '@/lib/track'

export type Route = {
  /** The link to this route. Strings that start with '#/' live only in this file (F41). */
  href: string
  /** The route name in telemetry. It never holds a secret. */
  event: RouteName
}

/**
 * The one route table. Screens import it for their links, so it imports no screen.
 * `screens.ts` maps each route to its screen.
 */
export const routes = {
  home: { href: '#/', event: '/' },
  setup: { href: '#/setup', event: '/setup' },
  /** `#/join/<secret>`. After a join, the address keeps only this href, with no secret (F42). */
  join: { href: '#/join', event: '/join' },
  signin: { href: '#/signin', event: '/signin' },
  people: { href: '#/people', event: '/people' },
  install: { href: '#/install', event: '/install' },
  notes: { href: '#/notes', event: '/notes' },
  details: { href: '#/details', event: '/details' },
} satisfies Record<string, Route>

/** The admin menu on the parent view, People and Notes. */
export const adminMenu = [
  { label: 'Home', href: routes.home.href },
  { label: 'People', href: routes.people.href },
  { label: 'Notes', href: routes.notes.href },
]

export type RouteKey = keyof typeof routes

/** The shared link for a join secret, on this page's own address. */
export function joinLink(secret: string): string {
  return `${window.location.origin}${window.location.pathname}${routes.join.href}/${secret}`
}

/** The secret in a `#/join/<secret>` hash, or null when the hash has none. */
export function joinSecret(hash: string): string | null {
  const [, name, secret] = hash.replace(/^#/, '').split('/')
  return name === 'join' && secret !== undefined && secret !== '' ? secret : null
}

/** The route for a hash path. An unknown path shows the home route. */
export function findRoute(path: string): { key: RouteKey; event: RouteName } {
  const name = path.split('/')[1] ?? ''
  for (const key of ['setup', 'join', 'signin', 'people', 'install', 'notes', 'details'] as const) {
    if (name === key) return { key, ...routes[key] }
  }
  return name === '' ? { key: 'home', ...routes.home } : { key: 'home', event: '/unknown' }
}
