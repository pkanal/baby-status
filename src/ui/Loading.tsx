import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

type LoadingProps = {
  label?: string
  /** `rows` is a column of blocks. `status` has the shape of the status page. */
  variant?: 'rows' | 'status'
  /** The number of blocks for `rows`. */
  rows?: number
}

const short = [0, 1, 2, 3]

/** Placeholder blocks while data loads. */
export function Loading({ label = 'Loading', variant = 'rows', rows = 3 }: LoadingProps) {
  if (variant === 'status') {
    return (
      <output data-part="loading" aria-label={label} className="flex flex-col gap-5">
        <Card className="bg-secondary-background">
          <CardContent className="flex flex-col gap-4">
            <p className="text-lg">{label}…</p>
            <Skeleton className="h-14 w-4/5" />
            <Skeleton className="h-7 w-2/5" />
          </CardContent>
        </Card>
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
  return (
    <output data-part="loading" aria-label={label} className="flex flex-col gap-3">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-button w-full" />
      ))}
    </output>
  )
}
