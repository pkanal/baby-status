import { describe, expect, it } from 'vitest'
import { keepPlaceErrors, placeText, readPlace } from './placeForm'

const typed = { name: ' Toronto ', lat: '43.65', lng: ' -79.38 ', timeZone: 'America/Toronto' }
const toronto = { name: 'Toronto', lat: 43.65, lng: -79.38, timeZone: 'America/Toronto' }
const latError = 'Type a number from -90 to 90.'
const lngError = 'Type a number from -180 to 180.'

describe('readPlace', () => {
  it('gives the trimmed name and real numbers, also for a copied minus sign', async () => {
    expect(await readPlace(typed)).toEqual({ place: toronto, errors: {} })
    expect(await readPlace({ ...typed, lng: '\u221279.38' })).toEqual({ place: toronto, errors: {} })
  })

  it('gives no place when only the time zone has a value', async () => {
    expect(await readPlace({ name: '', lat: ' ', lng: '', timeZone: 'America/Toronto' })).toEqual({ place: null, errors: {} })
  })

  it('works with no name, and takes the time zone of the phone', async () => {
    const { place } = await readPlace({ ...typed, name: '', timeZone: '' })
    expect(place).toEqual({ ...toronto, name: null, timeZone: new Intl.DateTimeFormat().resolvedOptions().timeZone })
  })

  it('gives an error for each coordinate that is not real', async () => {
    expect((await readPlace({ ...typed, lat: '91' })).errors).toEqual({ lat: latError })
    expect((await readPlace({ ...typed, lng: '-181' })).errors).toEqual({ lng: lngError })
    expect(await readPlace({ ...typed, lat: 'north', lng: '' })).toEqual({ place: null, errors: { lat: latError, lng: lngError } })
  })
})

it('placeText gives a saved place back as text, and empty text for none', () => {
  expect(placeText(toronto)).toEqual({ name: 'Toronto', lat: '43.65', lng: '-79.38', timeZone: 'America/Toronto' })
  expect(placeText(null)).toEqual({ name: '', lat: '', lng: '', timeZone: '' })
})

it('keepPlaceErrors drops the error of the changed coordinate only', () => {
  const errors = { lat: latError, lng: lngError }
  expect(keepPlaceErrors(errors, typed, { ...typed, lat: '1' })).toEqual({ lng: lngError })
  expect(keepPlaceErrors(errors, typed, { ...typed, lng: '1' })).toEqual({ lat: latError })
  expect(keepPlaceErrors(errors, typed, { ...typed, name: 'Riverside' })).toEqual(errors)
})
