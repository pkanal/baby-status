import type { ReactNode } from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

type CalloutProps = {
  /** `info` is a tip. `danger` is an error, on the --danger tokens, with data-part="error-box" (F31). */
  variant?: 'info' | 'danger'
  title?: string
  /** The text. It can hold a `TextLink`. Leave it out for a box with only a title. */
  children?: ReactNode
  /** A full-width `Button` under the text, for example "Try again". */
  action?: ReactNode
}

/** A box with an optional title, text and an optional action. `ErrorBox` is the `danger` box. */
export function Callout({ variant = 'info', title, children, action }: CalloutProps) {
  const danger = variant === 'danger'
  return (
    <Alert
      variant={danger ? 'destructive' : 'default'}
      role={danger ? 'alert' : 'note'}
      data-part={danger ? 'error-box' : undefined}
      className="flex flex-col gap-1 p-4"
    >
      {title !== undefined && <AlertTitle className="line-clamp-none text-lg">{title}</AlertTitle>}
      {children !== undefined && <AlertDescription className="text-base">{children}</AlertDescription>}
      {action !== undefined && <div className="mt-2 flex w-full flex-col">{action}</div>}
    </Alert>
  )
}
