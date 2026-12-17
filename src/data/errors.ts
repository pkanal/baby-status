/** Simple English text for each error code that a person can see. */
const messages = {
  network: 'You are offline. Check your connection and try again.',
  wrong_code: 'Check the newest email from us and type the code again.',
  code_expired: 'Codes work for 1 hour. Tap "Send a new code" to get a new one.',
  unknown: 'Something went wrong. Try again.',
} as const

export type ErrorCode = keyof typeof messages

/** A short title above the text, for the codes whose error box has one. */
const titles: Partial<Record<ErrorCode, string>> = {
  wrong_code: 'That code is not right',
  code_expired: 'This code expired',
}

export function isErrorCode(code: string): code is ErrorCode {
  return Object.hasOwn(messages, code)
}

/** The text to show for an error code. An unknown code gets the general text. */
export function errorText(code: string): string {
  return isErrorCode(code) ? messages[code] : messages.unknown
}

/** The title to show above an error's text, or undefined for a code with no title. */
export function errorTitle(code: string): string | undefined {
  return isErrorCode(code) ? titles[code] : undefined
}
