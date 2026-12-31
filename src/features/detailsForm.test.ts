import { describe, expect, it } from 'vitest'
import { detailsText, keepErrors, noDetails, previewSigns, readDetails, readWeight, saveErrorText, shareErrors } from './detailsForm'

const place = { name: 'Toronto', lat: '43.65', lng: '-79.38', timeZone: 'America/Toronto' }
const text = { name: ' Robin ', lb: '7', oz: '4', date: '2030-06-03', time: '04:12', place }
const robin = { name: 'Robin', weightOz: 116, bornOn: '2030-06-03', bornAt: '04:12', sun: 'Gemini', moon: 'Cancer', rising: 'Taurus' }
const toronto = { name: 'Toronto', lat: 43.65, lng: -79.38, timeZone: 'America/Toronto' }
const noPlace = { name: '', lat: '', lng: '', timeZone: '' }

describe('readDetails', () => {
  it('gives the values and the 3 signs', async () => {
    expect(await readDetails(text)).toEqual({ details: robin, place: toronto, errors: {} })
  })

  it('gives no rising sign with no time, and no signs with no place or no date', async () => {
    expect((await readDetails({ ...text, time: '' })).details).toEqual({ ...robin, bornAt: null, rising: null })
    expect((await readDetails({ ...text, place: noPlace })).details).toEqual({ ...robin, sun: null, moon: null, rising: null })
    expect(await readDetails({ ...text, name: ' ', lb: '', oz: '', date: '', time: '' })).toEqual({ details: noDetails, place: toronto, errors: {} })
  })

  it('gives an error for each bad field', async () => {
    const { errors } = await readDetails({ ...text, oz: '16', date: '', place: { ...place, lat: '91' } })
    expect(errors).toEqual({ oz: 'Type a whole number from 0 to 15.', date: 'Please add the birth date.', lat: 'Type a number from -90 to 90.' })
  })
})

describe('readWeight', () => {
  it('adds the pounds and the ounces, and takes an empty one as 0', () => {
    expect(readWeight('7', '4').weightOz).toBe(116)
    expect(readWeight('7', '').weightOz).toBe(112)
    expect(readWeight(' ', '9').weightOz).toBe(9)
    expect(readWeight('20', '0').weightOz).toBe(320)
    expect(readWeight('', ' ')).toEqual({ weightOz: null, errors: {} })
  })

  it('refuses a part of an ounce, a word, a weight of 0 and more than 20 lb', () => {
    expect(readWeight('7', '4.5').errors).toEqual({ oz: 'Type a whole number from 0 to 15.' })
    expect(readWeight('seven', '-1').errors).toEqual({ lb: 'Type a whole number from 0 to 20.', oz: 'Type a whole number from 0 to 15.' })
    expect(readWeight('0', '0').errors).toEqual({ lb: 'The weight goes from 1 oz to 20 lb.' })
    expect(readWeight('20', '1').errors).toEqual({ lb: 'The weight goes from 1 oz to 20 lb.' })
  })
})

it('previewSigns gives the signs, or null when there is none', async () => {
  expect(await previewSigns(text)).toEqual({ sun: 'Gemini', moon: 'Cancer', rising: 'Taurus' })
  expect(await previewSigns({ ...text, date: '' })).toBeNull()
  expect(await previewSigns({ ...text, place: { ...place, lng: '-181' } })).toBeNull()
})

it('detailsText starts with an empty birth date and time, and gives saved values back', () => {
  expect(detailsText(null, toronto)).toEqual({ name: '', lb: '', oz: '', date: '', time: '', place })
  expect(detailsText(robin, toronto)).toEqual({ ...text, name: 'Robin' })
})

describe('shareErrors', () => {
  const form = { hasPhoto: false, alt: '', details: robin, saved: null }

  it('needs a description only with a photo, and a photo only with a description', () => {
    expect(shareErrors(form)).toEqual({})
    expect(shareErrors({ ...form, hasPhoto: true })).toEqual({ alt: 'Please describe the photo.' })
    expect(shareErrors({ ...form, alt: 'Asleep' })).toEqual({ photo: 'Please pick a JPEG or PNG.' })
    expect(shareErrors({ ...form, hasPhoto: true, alt: 'Asleep', details: noDetails })).toEqual({})
  })

  it('refuses an empty form, but lets a parent clear saved details', () => {
    expect(shareErrors({ ...form, details: noDetails })).toEqual({ save: 'Please add a photo or a detail first.' })
    expect(shareErrors({ ...form, details: noDetails, saved: robin })).toEqual({})
  })
})

it('keepErrors drops the errors of the changed field and of the last save', () => {
  const all = { photo: 'p', alt: 'a', lb: 'l', oz: 'o', date: 'd', lat: 'x', lng: 'y', save: 's' }
  expect(keepErrors(all, text, { oz: '4' })).toEqual({ photo: 'p', alt: 'a', date: 'd', lat: 'x', lng: 'y' })
  expect(keepErrors(all, text, { time: '' })).toEqual({ photo: 'p', alt: 'a', lb: 'l', oz: 'o', lat: 'x', lng: 'y' })
  expect(keepErrors(all, text, { place: { ...text.place, lat: '1' } })).toEqual({ photo: 'p', alt: 'a', lb: 'l', oz: 'o', date: 'd', lng: 'y' })
})

it('saveErrorText says that the details are on the page, but not when nothing can change', () => {
  const half = 'Everyone now sees the details, but the photo did not save. Please try again.'
  expect(saveErrorText('network', true)).toBe(half)
  expect(saveErrorText('network', false)).toBe('You are offline. Check your connection and try again.')
  expect(saveErrorText('closed', true)).toBe('This page is closed. Nothing can change now.')
})
