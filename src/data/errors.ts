/** Simple English text for each error code that a person can see. */
const messages = {
  network: 'You are offline. Check your connection and try again.',
  wrong_code: 'Make sure you’re using the code from our latest email, then try again.',
  code_expired: 'Codes expire after 1 hour. Tap “Resend code” to get a new one.',
  setup_closed: 'A parent already set up this page.',
  no_access: 'You no longer have access.',
  at_last_stage: 'The page is already at the last stage.',
  at_first_stage: 'The page is already at the first stage.',
  too_few_stages: 'The page needs a name and at least 2 stages. Check them, then try again.',
  removed: 'An admin removed this email from this page.',
  not_on_list: 'This email is not on the list. To join, ask the parents for the shared link.',
  bad_link: 'This link does not work. Please ask the parents for the current link.',
  not_ready: 'This page is not ready yet. Please try again later.',
  duplicate_email: 'This email is already on the list.',
  closed: 'This page is closed. Nothing can change now.',
  note_empty: 'Please write something first.',
  note_too_long: 'Your note is too long. Please keep it under 500 characters.',
  update_too_long: 'Your update is too long. Please keep it under 200 characters.',
  note_rate_limit: 'You posted 10 notes this hour. Try again later.',
  last_parent: 'This is the only parent. No one can remove them.',
  // errorText() puts the size of the photo before this text.
  photo_too_big: 'Pick a photo up to 25 MB.',
  photo_unreadable: 'Please pick a JPEG or PNG.',
  photo_text_empty: 'Please describe the photo.',
  bad_lat: 'Type a number from -90 to 90.',
  bad_lng: 'Type a number from -180 to 180.',
  bad_time_zone: 'Pick a different time zone.',
  bad_pounds: 'Type a whole number from 0 to 20.',
  bad_ounces: 'Type a whole number from 0 to 15.',
  bad_weight: 'The weight goes from 1 oz to 20 lb.',
  birth_date_needed: 'Please add the birth date.',
  baby_name_too_long: 'Please keep the name under 41 characters.',
  details_empty: 'Please add a photo or a detail first.',
  // The page shows the name step for this code, so it has no text.
  name_needed: '',
  unknown: 'Something went wrong. Try again.',
} as const

export type ErrorCode = keyof typeof messages

/** A short title above the text, for the codes whose error box has one. */
const titles: Partial<Record<ErrorCode, string>> = {
  wrong_code: 'That code didn’t work',
  code_expired: 'That code has expired',
}

export function isErrorCode(code: string): code is ErrorCode {
  return Object.hasOwn(messages, code)
}

/** The text to show for an error code. An unknown code gets the general text. `sizeMb` is for `photo_too_big`. */
export function errorText(code: string, sizeMb?: number): string {
  if (code === 'photo_too_big' && sizeMb !== undefined) return `This photo is ${sizeMb} MB. ${messages.photo_too_big}`
  return isErrorCode(code) ? messages[code] : messages.unknown
}

/** The title to show above an error's text, or undefined for a code with no title. */
export function errorTitle(code: string): string | undefined {
  return isErrorCode(code) ? titles[code] : undefined
}
