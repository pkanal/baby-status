import type { Details } from '@/data/api'

export type { Details }

const dayFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
const timeFormat = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' })

/** "3.29 kg" */
export const kgLine = (oz: number): string => `${(oz * 0.0283495).toFixed(2)} kg`

/** "7 lb 4 oz (3.29 kg)", or null for no weight. */
export function weightLine(oz: number | null): string | null {
  return oz === null ? null : `${Math.floor(oz / 16)} lb ${oz % 16} oz (${kgLine(oz)})`
}

/**
 * "Jun 3, 2030 at 4:12 AM", "Jun 3, 2030" with no time, or null with no date. It shows what the
 * parent typed, so it never moves to the time zone of the reader. UTC stands in for no time zone.
 */
export function arrivalLine(bornOn: string | null, bornAt: string | null): string | null {
  if (bornOn === null) return null
  const when = new Date(`${bornOn}T${bornAt ?? '00:00'}Z`)
  if (Number.isNaN(when.getTime())) return null
  const day = dayFormat.format(when)
  // Browsers put different spaces before "AM". This one never breaks, so "4:12 AM" stays on one line.
  return bornAt === null ? day : `${day} at ${timeFormat.format(when)}`.replace(/\s(?=[AP]M$)/, '\u00a0')
}

/** The rows of the facts card. The card leaves out a row with no value. */
export function factRows({ name, weightOz, bornOn, bornAt }: Details) {
  return [
    { emoji: '🏷️', label: 'Name', value: name },
    { emoji: '⚖️', label: 'Weight', value: weightLine(weightOz) },
    { emoji: '🕓', label: 'Arrived', value: arrivalLine(bornOn, bornAt) },
  ]
}
