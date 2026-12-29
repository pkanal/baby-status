import { expect, test } from 'vitest'
import { bigThree, checkPlace, toUtc } from './signs'

const toronto = { lat: 43.65, lng: -79.38, timeZone: 'America/Toronto' }
const utc = (date: string, time: string, timeZone = toronto.timeZone) => toUtc(date, time, timeZone).toISOString()

test('finds the 3 signs of 2 births', () => {
  expect(bigThree({ date: '2030-06-03', time: '04:12', ...toronto })).toEqual({ sun: 'Gemini', moon: 'Cancer', rising: 'Taurus' })
  expect(bigThree({ date: '2020-06-15', time: '14:30', ...toronto })).toEqual({ sun: 'Gemini', moon: 'Aries', rising: 'Libra' })
})

test('at sunset south of the equator, the rising sign is opposite the sun', () => {
  // Sydney's sunset on this day is at 16:54. Gemini goes down, so the sign across from it comes up.
  const sydney = { lat: -33.87, lng: 151.21, timeZone: 'Australia/Sydney' }
  expect(bigThree({ date: '2030-06-03', time: '16:54', ...sydney })).toMatchObject({ sun: 'Gemini', rising: 'Sagittarius' })
})

test('inside the Arctic Circle, the rising sign is still the one in the east', () => {
  // Swiss Ephemeris gives Aries. The formula alone gives Libra, which sets in the west.
  const longyearbyen = { lat: 78.22, lng: 15.63, timeZone: 'Arctic/Longyearbyen' }
  expect(bigThree({ date: '2027-03-28', time: '03:30', ...longyearbyen }).rising).toBe('Aries')
})

test('gives the sign on each side of a sign edge', () => {
  // The June solstice of 2030 is at 07:31:13 UTC. The sun is in Cancer from then on.
  const sun = (time: string) => bigThree({ date: '2030-06-21', time, ...toronto }).sun
  expect(sun('03:31')).toBe('Gemini')
  expect(sun('03:32')).toBe('Cancer')
})

test('without a time there is no rising sign', () => {
  expect(bigThree({ date: '2030-06-03', ...toronto })).toEqual({ sun: 'Gemini', moon: 'Cancer', rising: null })
})

test('without a time, a sign that changes on that day is null', () => {
  expect(bigThree({ date: '2030-06-02', ...toronto })).toEqual({ sun: 'Gemini', moon: null, rising: null })
  expect(bigThree({ date: '2030-06-21', ...toronto })).toEqual({ sun: null, moon: 'Pisces', rising: null })
})

test('toUtc uses the offset of the day, before and after a clock change', () => {
  expect(utc('2030-03-10', '01:59')).toBe('2030-03-10T06:59:00.000Z')
  expect(utc('2030-03-10', '03:00')).toBe('2030-03-10T07:00:00.000Z')
  expect(utc('2030-11-03', '00:59')).toBe('2030-11-03T04:59:00.000Z')
  expect(utc('2030-11-03', '02:00')).toBe('2030-11-03T07:00:00.000Z')
})

test('toUtc takes the first of a doubled hour, and moves a skipped time forward', () => {
  expect(utc('2030-11-03', '01:30')).toBe('2030-11-03T05:30:00.000Z')
  expect(utc('2030-10-27', '02:30', 'Europe/Berlin')).toBe('2030-10-27T00:30:00.000Z')
  expect(utc('2030-03-10', '02:30')).toBe('2030-03-10T07:30:00.000Z')
})

test('toUtc works in a zone with a half-hour offset and across midnight', () => {
  expect(utc('2030-06-03', '04:12', 'Asia/Kolkata')).toBe('2030-06-02T22:42:00.000Z')
})

test('checkPlace accepts real coordinates, with the limits', () => {
  expect(checkPlace({ lat: 43.65, lng: -79.38 })).toBeNull()
  expect(checkPlace({ lat: -90, lng: -180 })).toBeNull()
  expect(checkPlace({ lat: 90, lng: 180 })).toBeNull()
})

test('checkPlace names the field that is out of range or not a number', () => {
  expect(checkPlace({ lat: -90.01, lng: 0 })).toBe('lat')
  expect(checkPlace({ lat: 90.01, lng: 0 })).toBe('lat')
  expect(checkPlace({ lat: 0, lng: -180.01 })).toBe('lng')
  expect(checkPlace({ lat: 0, lng: 180.01 })).toBe('lng')
  expect(checkPlace({ lat: NaN, lng: 0 })).toBe('lat')
  expect(checkPlace({ lat: 0, lng: NaN })).toBe('lng')
})
