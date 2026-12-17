import type { ReactNode } from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

type CalloutProps = {
  title: string
  /** The text. It can hold a `TextLink`. */
  children: ReactNode
}

/** An info box with a title and text, for a tip. It is not an error. */
export function Callout({ title, children }: CalloutProps) {
  return (
    <Alert role="note" className="flex flex-col gap-1 p-4">
      <AlertTitle className="line-clamp-none text-lg">{title}</AlertTitle>
      <AlertDescription className="text-base">{children}</AlertDescription>
    </Alert>
  )
}
