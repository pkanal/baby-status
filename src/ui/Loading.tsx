import { Skeleton } from '@/components/ui/skeleton'
import { Panel } from './Panel'

type LoadingProps = {
  label?: string
  /** `rows` is a column of blocks. `status` has the shape of the status page. `fill` is one block that fills its box. */
  variant?: 'rows' | 'status' | 'fill'
  /** The number of blocks for `rows`. */
  rows?: number
}

const short = [0, 1, 2, 3]

/** Placeholder blocks while data loads. */
export function Loading({ label = 'Loading', variant = 'rows', rows = 3 }: LoadingProps) {
  if (variant === 'status') {
    return (
      <output data-part="loading" aria-label={label} className="flex flex-col gap-5">
        <Panel>
            {/* The status page has no title, so this line is its heading until the stage shows. */}
            <h1 className="text-lg font-heading">{label}…</h1>
            <Skeleton className="h-14 w-4/5" />
            <Skeleton className="h-7 w-2/5" />
        </Panel>
        <Skeleton className="h-4 w-full" />
        <div className="flex flex-col gap-3">
          {short.map((i) => (
            <Skeleton key={i} className="h-8 w-3/5" />
          ))}
        </div>
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </output>
    )
  }
  if (variant === 'fill') {
    return (
      <output data-part="loading" aria-label={label} className="block size-full">
        <Skeleton className="size-full" />
      </output>
    )
  }
  return (
    <output data-part="loading" aria-label={label} className="flex flex-col gap-3">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-button w-full" />
      ))}
    </output>
  )
}
