import { lazy, Suspense, useSyncExternalStore, type ComponentType, type ReactNode } from 'react'
import { onToastsWanted, toastsWanted } from './notify'

// About 11 kB gzip of toast code. Guests who only look at the status never load it.
// If the chunk fails to load, the message is lost but the page stays: a throw here would blank the app.
const ToastLayer = lazy<ComponentType>(() => import('./ToastLayer').catch(() => ({ default: NoToasts })))

function NoToasts(): ReactNode {
  return null
}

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
