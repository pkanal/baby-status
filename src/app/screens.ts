import { lazy, type ComponentType } from 'react'
import { Status } from '@/screens/Status'
import type { RouteKey } from './routes'

// F45: guests never load the setup screen, People or Install when the page opens. Join, SignIn and
// NotesLog load on their own too, so members on the status page never download the sign-in steps or
// the full notes log. BabyDetails is only for admins. This keeps the main chunk in its budget (F46).
const Join = lazy(() => import('@/screens/Join').then((m) => ({ default: m.Join })))
const SignIn = lazy(() => import('@/screens/SignIn').then((m) => ({ default: m.SignIn })))
const Setup = lazy(() => import('@/screens/setup/Setup').then((m) => ({ default: m.Setup })))
const People = lazy(() => import('@/screens/People').then((m) => ({ default: m.People })))
const Install = lazy(() => import('@/screens/Install').then((m) => ({ default: m.Install })))
const NotesLog = lazy(() => import('@/screens/NotesLog').then((m) => ({ default: m.NotesLog })))
const BabyDetails = lazy(() => import('@/screens/BabyDetails').then((m) => ({ default: m.BabyDetails })))

/** The screen for each route in routes.ts. A separate file, so routes.ts and the screens form no import loop. */
export const screens: Record<RouteKey, ComponentType> = {
  home: Status,
  setup: Setup,
  join: Join,
  signin: SignIn,
  people: People,
  install: Install,
  notes: NotesLog,
  details: BabyDetails,
}
