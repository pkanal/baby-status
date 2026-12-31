import type { Details, Place } from '@/data/api'
import { errorText } from '@/data/errors'
import { keepPlaceErrors, placeText, readPlace, type PlaceErrors, type PlaceText } from './placeForm'

/** The details form as a person types it. An empty value is not known. */
export type DetailsText = { name: string; lb: string; oz: string; date: string; time: string; place: PlaceText }

/** What the form saves. */
export type ReadDetails = { details: Details; place: Place | null }

export type DetailsErrors = PlaceErrors & { photo?: string; alt?: string; lb?: string; oz?: string; date?: string; save?: string }

export type Signs = Pick<Details, 'sun' | 'moon' | 'rising'>

// Only this form finds these errors, so their text loads with it and not with the first page (F46).
const texts = {
  pounds: 'Type a whole number from 0 to 20.',
  ounces: 'Type a whole number from 0 to 15.',
  empty: 'Please add a photo or a detail first.',
  photoFailed: 'Everyone now sees the details, but the photo did not save. Please try again.',
}

const noSigns: Signs = { sun: null, moon: null, rising: null }
export const noDetails: Details = { name: null, weightOz: null, bornOn: null, bornAt: null, ...noSigns }

/** The saved details and place as text. The time of the stage change never fills in the birth date or time. */
export function detailsText(details: Details | null, place: Place | null): DetailsText {
  const { name, weightOz, bornOn, bornAt } = details ?? noDetails
  const [lb, oz] = weightOz === null ? ['', ''] : [String(Math.floor(weightOz / 16)), String(weightOz % 16)]
  return { name: name ?? '', lb, oz, date: bornOn ?? '', time: bornAt ?? '', place: placeText(place) }
}

/** The weight in ounces, or null for none. An empty field next to a filled one counts as 0. */
export function readWeight(lb: string, oz: string): { weightOz: number | null; errors: { lb?: string; oz?: string } } {
  if (lb.trim() === '' && oz.trim() === '') return { weightOz: null, errors: {} }
  const whole = (text: string, max: number) => {
    const value = text.trim() === '' ? 0 : Number(text)
    return Number.isInteger(value) && value >= 0 && value <= max ? value : null
  }
  const [pounds, ounces] = [whole(lb, 20), whole(oz, 15)]
  if (pounds === null || ounces === null) {
    return {
      weightOz: null,
      errors: { ...(pounds === null ? { lb: texts.pounds } : {}), ...(ounces === null ? { oz: texts.ounces } : {}) },
    }
  }
  const weightOz = pounds * 16 + ounces
  return weightOz >= 1 && weightOz <= 320 ? { weightOz, errors: {} } : { weightOz: null, errors: { lb: errorText('bad_weight') } }
}

/** The signs of a birth. The math needs the date and the coordinates, and the rising sign needs the time too. */
async function signsOf(date: string, time: string, place: Place | null): Promise<Signs> {
  if (date === '' || place === null || place.lat === null || place.lng === null || place.timeZone === null) return noSigns
  const { bigThree } = await import('@/lib/signs')
  return bigThree({ date, time: time === '' ? undefined : time, lat: place.lat, lng: place.lng, timeZone: place.timeZone })
}

/** The signs for the preview, or null when there is no sign to show. */
export async function previewSigns({ date, time, place }: Pick<DetailsText, 'date' | 'time' | 'place'>): Promise<Signs | null> {
  const signs = await signsOf(date, time, (await readPlace(place)).place)
  return Object.values(signs).some((sign) => sign !== null) ? signs : null
}

/** What the form saves, with an error for each field that a person has to change first. */
export async function readDetails(text: DetailsText): Promise<ReadDetails & { errors: DetailsErrors }> {
  const { date, time } = text
  const name = text.name.trim()
  const weight = readWeight(text.lb, text.oz)
  const { place, errors } = await readPlace(text.place)
  const signs = await signsOf(date, time, place)
  return {
    details: {
      name: name === '' ? null : name, weightOz: weight.weightOz,
      bornOn: date === '' ? null : date, bornAt: time === '' ? null : time, ...signs,
    },
    place,
    errors: { ...errors, ...weight.errors, ...(date === '' && time !== '' ? { date: errorText('birth_date_needed') } : {}) },
  }
}

/**
 * The errors of the photo part, and the error of a form with nothing to share. A description with
 * no photo is an error too, so its text never gets lost without a word.
 */
export function shareErrors(form: { hasPhoto: boolean; alt: string; details: Details; saved: Details | null }): DetailsErrors {
  const described = form.alt.trim() !== ''
  if (form.hasPhoto) return described ? {} : { alt: errorText('photo_text_empty') }
  if (described) return { photo: errorText('photo_unreadable') }
  const empty = form.saved === null && Object.values(form.details).every((value) => value === null)
  return empty ? { save: texts.empty } : {}
}

/**
 * The text for a failed save. `detailsShared` is true when this form put the details on the page
 * before the photo failed. When the person can change nothing now, the text says that.
 */
export function saveErrorText(code: string, detailsShared: boolean): string {
  return detailsShared && code !== 'closed' && code !== 'no_access' ? texts.photoFailed : errorText(code)
}

/** The errors that stay after a change: all but those of the changed fields and of the last save. */
export function keepErrors({ photo, alt, lb, oz, date, lat, lng }: DetailsErrors, before: DetailsText, change: Partial<DetailsText>): DetailsErrors {
  return {
    photo, alt,
    ...('lb' in change || 'oz' in change ? {} : { lb, oz }),
    ...('date' in change || 'time' in change ? {} : { date }),
    ...keepPlaceErrors({ lat, lng }, before.place, change.place ?? before.place),
  }
}
