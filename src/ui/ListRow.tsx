import type { ReactNode } from 'react'

type ListRowProps = {
  label: ReactNode
  detail?: ReactNode
  tag?: ReactNode
  action?: ReactNode
}

/** One row of a `List`: a label, an optional tag and an optional action. */
export function ListRow({ label, detail, tag, action }: ListRowProps) {
  return (
    <li className="flex min-h-tap items-center justify-between gap-3 border-b-2 border-border px-4 py-2 last:border-b-0">
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-base font-heading">{label}</span>
          {tag}
        </div>
        {detail !== undefined && <span className="text-sm wrap-break-word">{detail}</span>}
      </div>
      {action !== undefined && <div className="shrink-0">{action}</div>}
    </li>
  )
}
