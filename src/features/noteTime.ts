import { ago } from './timeAgo'

const hourMs = 3_600_000
const dayMs = 24 * hourMs

const hours = new Intl.NumberFormat('en', { style: 'unit', unit: 'hour', unitDisplay: 'long' })

/** The calendar day of a time, as a count of days, so 2 days can be compared. */
function dayNumber(date: Date, timeZone?: string): number {
  const parts = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'numeric', day: 'numeric', timeZone }).formatToParts(date)
  const part = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  return Date.UTC(part('year'), part('month') - 1, part('day')) / dayMs
}

/**
 * When a note came, seen at `now` (ms): "20 min ago" under 1 hour, "2 hours ago" on the same day,
 * then "Yesterday 9:40 PM" and "2 days ago, 9:40 PM". `timeZone` is for tests. The page uses the
 * phone's own zone.
 */
export function noteTime(at: string, now: number, timeZone?: string): string {
  const date = new Date(at)
  const passed = now - date.getTime()
  // A time it cannot read, or one from a clock that runs ahead, gives "1 min ago".
  if (!(passed >= hourMs)) return ago(at, now)
  const days = dayNumber(new Date(now), timeZone) - dayNumber(date, timeZone)
  if (days === 0) return `${hours.format(Math.floor(passed / hourMs))} ago`
  const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone }).format(date)
  return days === 1 ? `Yesterday ${time}` : `${days} days ago, ${time}`
}

/** "120 notes", or "1 note". */
export function noteCountText(count: number): string {
  return count === 1 ? '1 note' : `${count} notes`
}
