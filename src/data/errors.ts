/** Simple English text for each error code that a person can see. */
const messages = {
  network: 'You are offline. Check your connection and try again.',
  unknown: 'Something went wrong. Try again.',
} as const

export type ErrorCode = keyof typeof messages

export function isErrorCode(code: string): code is ErrorCode {
  return Object.hasOwn(messages, code)
}

/** The text to show for an error code. An unknown code gets the general text. */
export function errorText(code: string): string {
  return isErrorCode(code) ? messages[code] : messages.unknown
}
