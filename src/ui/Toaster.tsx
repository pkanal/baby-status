import { lazy, Suspense, useSyncExternalStore, type ReactNode } from 'react'
import { onToastsWanted, toastsWanted } from './notify'

// About 11 kB gzip of toast code. Guests who only look at the status never load it.
const ToastLayer = lazy(() => import('./ToastLayer'))

type ToasterProps = {
  children: ReactNode
}

/** Shows the messages that `notify()` sends. Put it once, around the app. */
export function Toaster({ children }: ToasterProps) {
  const wanted = useSyncExternalStore(onToastsWanted, toastsWanted, toastsWanted)
  return (
    <>
      {children}
      {wanted && (
        <Suspense fallback={null}>
          <ToastLayer />
        </Suspense>
      )}
    </>
  )
}
