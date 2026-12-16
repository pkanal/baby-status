import type { ReactNode } from 'react'
import { Toaster as BaseToaster } from '@/components/ui/toast'

type ToasterProps = {
  children: ReactNode
}

/** Shows the messages that `notify()` sends. Put it once, around the app. */
export function Toaster({ children }: ToasterProps) {
  return <BaseToaster>{children}</BaseToaster>
}
