import { Skeleton } from '@/components/ui/skeleton'

type LoadingProps = {
  label?: string
  rows?: number
}

/** Placeholder blocks while data loads. */
export function Loading({ label = 'Loading', rows = 3 }: LoadingProps) {
  return (
    <output data-part="loading" aria-label={label} className="flex flex-col gap-3">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-button w-full" />
      ))}
    </output>
  )
}
