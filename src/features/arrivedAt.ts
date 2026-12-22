/** Where the reader is. Tests pass a fixed one. Undefined fields mean the reader's own. */
export type Place = { locale?: string; timeZone?: string }

/**
 * "Baby Bean arrived on Jun 3 at 4:12 AM.", with the short month, the day and the time, in the
 * reader's locale and time zone. Empty when there is no arrival time, before the last stage.
 */
export function arrivedLine(pageName: string, arrivedAt: string, place: Place = {}): string {
  const when = new Date(arrivedAt)
  if (arrivedAt === '' || Number.isNaN(when.getTime())) return ''
  const zone = place.timeZone === undefined ? {} : { timeZone: place.timeZone }
  const date = new Intl.DateTimeFormat(place.locale, { month: 'short', day: 'numeric', ...zone }).format(when)
  const time = new Intl.DateTimeFormat(place.locale, { hour: 'numeric', minute: '2-digit', ...zone }).format(when)
  // Some locales put a narrow space before "AM". A plain space keeps the line the same everywhere.
  return `${pageName} arrived on ${date} at ${time}.`.replace(/\u202f/g, ' ')
}
