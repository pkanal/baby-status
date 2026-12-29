// The sun, moon and rising signs of a birth, in the tropical zodiac.
// It pulls in astronomy-engine, so load it with import(), and only from the parents' form (F46).
import { e_tilt, EclipticGeoMoon, MakeTime, SiderealTime, SunPosition } from 'astronomy-engine'

const SIGNS = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
] as const

type Sign = (typeof SIGNS)[number]

type Birth = {
  /** "2030-06-03" */
  date: string
  /** "04:12", in the time zone of the birth place. */
  time?: string
  lat: number
  lng: number
  /** An IANA name, for example "America/Toronto". */
  timeZone: string
}

type BigThree = { sun: Sign | null; moon: Sign | null; rising: Sign | null }

const radians = (degrees: number) => (degrees * Math.PI) / 180

/** The sign at an ecliptic longitude in degrees. */
function signAt(longitude: number): Sign | null {
  const turn = ((longitude % 360) + 360) % 360
  return SIGNS[Math.floor(turn / 30)] ?? null
}

/** How far the clocks of a time zone are ahead of UTC at one moment, in ms. */
function offsetAt(ms: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
  }).formatToParts(ms)
  const get = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((p) => p.type === type)?.value)
  return Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second')) - ms
}

/**
 * A local date and time as a UTC `Date`. When the clocks go back, a time happens twice, and this
 * gives the first one. When they go forward, a skipped time counts as if they had not moved yet.
 */
export function toUtc(date: string, time: string, timeZone: string): Date {
  const local = Date.parse(`${date}T${time}Z`)
  const day = 24 * 60 * 60 * 1000
  const before = offsetAt(local - day, timeZone)
  const after = offsetAt(local + day, timeZone)
  const offset = [before, after].find((o) => offsetAt(local - o, timeZone) === o) ?? before
  return new Date(local - offset)
}

const sunSign = (at: Date) => signAt(SunPosition(at).elon)
const moonSign = (at: Date) => signAt(EclipticGeoMoon(at).lon)

/** The sign that comes up on the eastern horizon: the ascendant. */
function risingSign(at: Date, lat: number, lng: number): Sign | null {
  // The local sidereal time as an angle, which astrology calls RAMC.
  const ramc = radians((SiderealTime(at) + lng / 15) * 15)
  const tilt = radians(e_tilt(MakeTime(at)).tobl)
  const y = Math.cos(ramc)
  const x = -(Math.sin(ramc) * Math.cos(tilt) + Math.tan(radians(lat)) * Math.sin(tilt))
  // Inside the polar circles, this point is sometimes the one that sets in the west. Then the rising one is across from it.
  const isEast = y * Math.cos(ramc) * Math.cos(tilt) - x * Math.sin(ramc) > 0
  return signAt((Math.atan2(y, x) * 180) / Math.PI + (isEast ? 0 : 180))
}

/**
 * The 3 signs of a birth. Without a time there is no rising sign, and the sun or the moon is `null`
 * if it changes sign on that day.
 */
export function bigThree({ date, time, lat, lng, timeZone }: Birth): BigThree {
  if (time === undefined) {
    const start = toUtc(date, '00:00', timeZone)
    const end = toUtc(date, '23:59', timeZone)
    const allDay = (sign: (at: Date) => Sign | null) => (sign(start) === sign(end) ? sign(start) : null)
    return { sun: allDay(sunSign), moon: allDay(moonSign), rising: null }
  }
  const at = toUtc(date, time, timeZone)
  return { sun: sunSign(at), moon: moonSign(at), rising: risingSign(at, lat, lng) }
}

/** The first field of a place that is not a real coordinate, or `null`. An empty or bad number is `NaN`. */
export function checkPlace({ lat, lng }: { lat: number; lng: number }): 'lat' | 'lng' | null {
  if (!(Math.abs(lat) <= 90)) return 'lat'
  if (!(Math.abs(lng) <= 180)) return 'lng'
  return null
}
