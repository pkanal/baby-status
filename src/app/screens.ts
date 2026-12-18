import { lazy, type ComponentType } from 'react'
import { Connected } from '@/screens/Connected'
import type { RouteKey } from './routes'

// F45: guests never download the setup screen.
const Setup = lazy(() => import('@/screens/setup/Setup').then((m) => ({ default: m.Setup })))

/** The screen for each route in routes.ts. A separate file, so routes.ts and the screens form no import loop. */
export const screens: Record<RouteKey, ComponentType> = {
  home: Connected,
  setup: Setup,
}
