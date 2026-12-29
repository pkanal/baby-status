import { describe, expect, it } from 'vitest'
import { errorText, errorTitle, isErrorCode } from './errors'

describe('errorText', () => {
  it('gives the text for a known code', () => {
    expect(errorText('network')).toBe('You are offline. Check your connection and try again.')
  })

  it('gives the general text for an unknown code', () => {
    expect(errorText('no_such_code')).toBe('Something went wrong. Try again.')
    expect(errorText('toString')).toBe('Something went wrong. Try again.')
  })

  it('gives the setup texts', () => {
    expect(errorText('setup_closed')).toBe('A parent already set up this page.')
    expect(errorText('too_few_stages')).toBe('The page needs a name and at least 2 stages. Check them, then try again.')
  })

  it('gives the stage move texts', () => {
    expect(errorText('at_last_stage')).toBe('The page is already at the last stage.')
    expect(errorText('at_first_stage')).toBe('The page is already at the first stage.')
  })

  it('gives the add a parent text', () => {
    expect(errorText('duplicate_email')).toBe('This email is already on the list.')
  })

  it('gives the closed page text', () => {
    expect(errorText('closed')).toBe('This page is closed. Nothing can change now.')
  })

  it('gives the note texts', () => {
    expect(errorText('note_empty')).toBe('Please write something first.')
    expect(errorText('note_too_long')).toBe('Your note is too long. Please keep it under 500 characters.')
    expect(errorText('update_too_long')).toBe('Your update is too long. Please keep it under 200 characters.')
    expect(errorText('note_rate_limit')).toBe('You posted 10 notes this hour. Try again later.')
  })

  it('gives the no_access text', () => {
    expect(errorText('no_access')).toBe('You no longer have access.')
  })

  it('gives the photo texts, with the size when there is one', () => {
    expect(errorText('photo_too_big', 31)).toBe('This photo is 31 MB. Please pick a photo up to 25 MB.')
    expect(errorText('photo_too_big')).toBe('Please pick a photo up to 25 MB.')
    expect(errorText('photo_unreadable')).toBe('Please pick a JPEG or PNG.')
  })

  it('knows which codes it has', () => {
    expect(isErrorCode('unknown')).toBe(true)
    expect(isErrorCode('setup_closed_x')).toBe(false)
  })
})

describe('errorTitle', () => {
  it('gives the title of the code errors', () => {
    expect(errorTitle('wrong_code')).toBe('That code didn’t work')
    expect(errorTitle('code_expired')).toBe('That code has expired')
    expect(errorText('code_expired')).toBe('Codes expire after 1 hour. Tap “Resend code” to get a new one.')
  })

  it('gives no title for other codes', () => {
    expect(errorTitle('network')).toBeUndefined()
    expect(errorTitle('no_such_code')).toBeUndefined()
  })
})

describe('the join codes', () => {
  it('knows each join code', () => {
    for (const code of ['removed', 'not_on_list', 'bad_link', 'not_ready', 'name_needed']) expect(isErrorCode(code)).toBe(true)
  })

  it('gives name_needed no text, because the name step shows instead', () => {
    expect(errorText('name_needed')).toBe('')
  })
})
