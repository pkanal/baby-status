const minuteMs = 60_000

type TimeUnit = 'minute' | 'hour' | 'day'

const formats: Record<TimeUnit, Intl.NumberFormat> = {
  minute: new Intl.NumberFormat('en', { style: 'unit', unit: 'minute', unitDisplay: 'short' }),
  hour: new Intl.NumberFormat('en', { style: 'unit', unit: 'hour', unitDisplay: 'short' }),
  day: new Intl.NumberFormat('en', { style: 'unit', unit: 'day', unitDisplay: 'short' }),
}

/**
 * "5 min ago" for a change at `changedAt`, seen at `now` (ms). Under 1 minute it says
 * "1 min ago", because "just" is a banned word (H12). Then hours, then days.
 */
export function ago(changedAt: string, now: number): string {
  const passed = Math.floor((now - Date.parse(changedAt)) / minuteMs)
  const minutes = Number.isFinite(passed) ? Math.max(1, passed) : 1
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  if (minutes < 60) return `${formats.minute.format(minutes)} ago`
  if (hours < 24) return `${formats.hour.format(hours)} ago`
  return `${formats.day.format(days)} ago`
}

/** "updated 5 min ago", for the tag on the stage card. */
export function timeAgo(changedAt: string, now: number): string {
  return `updated ${ago(changedAt, now)}`
}
