import { lazy, type ComponentType } from 'react'
import { Status } from '@/screens/Status'
import type { RouteKey } from './routes'

// F45: guests never download the setup screen or People. Join and SignIn load on their own
// too, so members on the status page never download the sign-in steps. This keeps the main
// chunk in its budget (F46).
const Join = lazy(() => import('@/screens/Join').then((m) => ({ default: m.Join })))
const SignIn = lazy(() => import('@/screens/SignIn').then((m) => ({ default: m.SignIn })))
const Setup = lazy(() => import('@/screens/setup/Setup').then((m) => ({ default: m.Setup })))
const People = lazy(() => import('@/screens/People').then((m) => ({ default: m.People })))

/** The screen for each route in routes.ts. A separate file, so routes.ts and the screens form no import loop. */
export const screens: Record<RouteKey, ComponentType> = {
  home: Status,
  setup: Setup,
  join: Join,
  signin: SignIn,
  people: People,
}
