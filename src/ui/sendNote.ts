export type NoteProblem = 'blank' | 'too-long'

type SendNote = {
  value: string
  max: number
  pending: boolean
  onSubmit: () => void
}

/** Calls `onSubmit` for a note that can go out. Otherwise it returns the problem, and sends nothing. */
export function sendNote({ value, max, pending, onSubmit }: SendNote): NoteProblem | null {
  if (value.trim() === '') return 'blank'
  if (value.length > max) return 'too-long'
  if (!pending) onSubmit()
  return null
}
