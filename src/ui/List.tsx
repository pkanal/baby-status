import type { ReactNode } from 'react'

type ListProps = {
  label: string
  children: ReactNode
}

/** A bordered list of `ListRow`s. */
export function List({ label, children }: ListProps) {
  return (
    <ul aria-label={label} className="rounded-base border-2 border-border bg-secondary-background shadow-shadow">
      {children}
    </ul>
  )
}
