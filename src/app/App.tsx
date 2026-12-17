import { useEffect } from 'react'
import { track } from '@/lib/track'
import { Toaster } from '@/ui'
import { findRoute } from './routes'
import { useHashRoute } from './useHashRoute'

export function App() {
  const path = useHashRoute()
  const route = findRoute(path)
  const Screen = route.screen

  useEffect(() => {
    track('page_load', { route: route.event })
  }, [route.event])

  return (
    <Toaster>
      <Screen />
    </Toaster>
  )
}
