import { cva } from 'class-variance-authority'
import type { ReactNode } from 'react'

const row = cva('min-h-tap border-b-2 border-border px-4 last:border-b-0', {
  variants: { variant: { row: 'flex items-center justify-between gap-3 py-2', note: 'flex flex-col gap-1 py-3' } },
})

type ListRowProps = {
  label: ReactNode
  detail?: ReactNode
  tag?: ReactNode
  action?: ReactNode
  /** `note` puts the action next to the label, and the detail below both at full width, with its line breaks. */
  variant?: 'row' | 'note'
}

/** One row of a `List`: a label, an optional tag, detail and action. */
export function ListRow({ label, detail, tag, action, variant = 'row' }: ListRowProps) {
  const title = (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <span className="min-w-0 text-base font-heading wrap-break-word">{label}</span>
      {tag}
    </div>
  )
  if (variant === 'note') {
    return (
      <li className={row({ variant })}>
        <div className="flex items-center justify-between gap-3">
          {title}
          {action !== undefined && <div className="shrink-0">{action}</div>}
        </div>
        {detail !== undefined && <p className="text-base wrap-break-word whitespace-pre-line">{detail}</p>}
      </li>
    )
  }
  return (
    <li className={row({ variant })}>
      <div className="flex min-w-0 flex-col gap-1">
        {title}
        {detail !== undefined && <span className="text-sm wrap-break-word">{detail}</span>}
      </div>
      {action !== undefined && <div className="shrink-0">{action}</div>}
    </li>
  )
}
