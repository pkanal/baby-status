import { ago } from './timeAgo'

const hourMs = 3_600_000

/** The fields of a person that the join line needs. Empty strings stand for not joined and no adder. */
export type JoinFacts = { joinedAt: string; addedBy: string; role: string }

const hours = new Intl.NumberFormat('en', { style: 'unit', unit: 'hour', unitDisplay: 'long' })

/**
 * When it happened, seen at `now` (ms): "20 min ago" or "2 hours ago" under 1 day, "Mon 9:15 AM"
 * under 7 days, then "Dec 8". `timeZone` is for tests. The page uses the phone's own zone.
 */
function when(at: string, now: number, timeZone?: string): string {
  const passed = now - Date.parse(at)
  if (passed < hourMs) return ago(at, now)
  if (passed < 24 * hourMs) return `${hours.format(Math.floor(passed / hourMs))} ago`
  const date = new Date(at)
  if (passed < 7 * 24 * hourMs) {
    const day = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone }).format(date)
    const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone }).format(date)
    return `${day} ${time}`
  }
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone }).format(date)
}

/**
 * The join line on a person's card. Not joined yet: "Added by Jordan". The first parent, a parent
 * that no one added: "Set up the page Sun 3:30 PM". Everyone else: "Joined 2 hours ago".
 */
export function joinLine(person: JoinFacts, now: number, timeZone?: string): string {
  if (person.joinedAt === '') return person.addedBy === '' ? 'Waiting to join' : `Added by ${person.addedBy}`
  const at = when(person.joinedAt, now, timeZone)
  return person.role === 'parent' && person.addedBy === '' ? `Set up the page ${at}` : `Joined ${at}`
}
