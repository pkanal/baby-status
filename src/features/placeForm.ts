import type { Place } from '@/data/api'
import { errorText } from '@/data/errors'

/** The birth place as a person types it. An empty `timeZone` is the one of the phone. */
export type PlaceText = { name: string; lat: string; lng: string; timeZone: string }

export type PlaceErrors = { lat?: string; lng?: string }

/** The errors that stay after a change: all but that of a changed coordinate. */
export function keepPlaceErrors({ lat, lng }: PlaceErrors, before: PlaceText, after: PlaceText): PlaceErrors {
  return { lat: before.lat === after.lat ? lat : undefined, lng: before.lng === after.lng ? lng : undefined }
}

/** The typed text of a saved place, or 4 empty values. */
export function placeText(place: Place | null): PlaceText {
  const text = (value: string | number | null | undefined) => String(value ?? '')
  return { name: text(place?.name), lat: text(place?.lat), lng: text(place?.lng), timeZone: text(place?.timeZone) }
}

/** The typed number, or NaN for no number. Many sites write a coordinate with a real minus sign, not a hyphen. */
function toNumber(text: string): number {
  const typed = text.trim().replace('\u2212', '-')
  return typed === '' ? Number.NaN : Number(typed)
}

/**
 * The place to save, with an error for each coordinate that is not real. With no name and no
 * coordinates there is no place, because the time zone alone always has a value.
 */
export async function readPlace(text: PlaceText): Promise<{ place: Place | null; errors: PlaceErrors }> {
  if ([text.name, text.lat, text.lng].every((typed) => typed.trim() === '')) return { place: null, errors: {} }
  const { checkPlace } = await import('@/lib/signs')
  const [lat, lng] = [toNumber(text.lat), toNumber(text.lng)]
  const errors: PlaceErrors = {
    ...(checkPlace({ lat, lng: 0 }) === null ? {} : { lat: errorText('bad_lat') }),
    ...(checkPlace({ lat: 0, lng }) === null ? {} : { lng: errorText('bad_lng') }),
  }
  if (Object.keys(errors).length > 0) return { place: null, errors }
  const timeZone = text.timeZone === '' ? new Intl.DateTimeFormat().resolvedOptions().timeZone : text.timeZone
  const name = text.name.trim()
  return { place: { name: name === '' ? null : name, lat, lng, timeZone }, errors }
}
