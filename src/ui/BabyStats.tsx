import { Emoji } from './Emoji'

type BabyStatsProps = {
  /** A row with no value is not shown. */
  rows: { emoji: string; label: string; value?: string | null }[]
}

/** The facts about the baby: a card with one row for each label and value. */
export function BabyStats({ rows }: BabyStatsProps) {
  const known = rows.filter(({ value }) => value !== undefined && value !== null && value !== '')
  if (known.length === 0) return null
  return (
    <dl className="rounded-base border-2 border-border bg-secondary-background shadow-shadow">
      {known.map(({ emoji, label, value }) => (
        <div key={label} className="flex items-center border-b-2 border-border px-4 py-3 last:border-b-0">
          <dt className="flex w-32 shrink-0 items-center gap-3 text-base">
            <span className="text-xl">
              <Emoji>{emoji}</Emoji>
            </span>
            {label}
          </dt>
          <dd className="min-w-0 text-lg font-heading wrap-break-word">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
