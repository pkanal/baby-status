import type { Note, Status } from '@/data/api'

/** The local storage key of the last status this browser saw. */
export const savedKey = 'baby-status-status'

/** The part of local storage that the saved status uses, so tests can pass a plain object. */
export type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

const textFields = ['notesChangedAt', 'pageName', 'dueDate', 'stage', 'note', 'changedAt', 'changedBy', 'you', 'role', 'arrivedAt', 'updateBy', 'updateBody', 'updateAt'] as const

function isNote(value: unknown): value is Note {
  if (typeof value !== 'object' || value === null) return false
  const field = (name: string): unknown => Reflect.get(value, name)
  return typeof field('id') === 'number' && ['by', 'body', 'createdAt', 'kind'].every((name) => typeof field(name) === 'string')
}

function isPhoto(value: unknown): value is Status['photo'] {
  if (typeof value !== 'object') return false
  return value === null || ['path', 'alt'].every((name) => typeof Reflect.get(value, name) === 'string')
}

/** True for null, and for an object where each text field is text or null and each number field is a number or null. */
function isNullable(value: unknown, texts: string[], numbers: string[]): boolean {
  if (typeof value !== 'object') return false
  const all = (names: string[], type: string) => value === null || names.every((name) => [type, 'null'].includes(kindOf(Reflect.get(value, name))))
  return all(texts, 'string') && all(numbers, 'number')
}

const kindOf = (value: unknown): string => (value === null ? 'null' : typeof value)

function isStatus(value: unknown): value is Status {
  if (typeof value !== 'object' || value === null) return false
  const field = (name: string): unknown => Reflect.get(value, name)
  const stages = field('stages')
  const notes = field('notes')
  return (
    typeof field('changeId') === 'number' &&
    typeof field('current') === 'number' &&
    typeof field('closed') === 'boolean' &&
    typeof field('noteCount') === 'number' &&
    Array.isArray(notes) &&
    notes.every(isNote) &&
    isPhoto(field('photo')) &&
    isNullable(field('details'), ['name', 'bornOn', 'bornAt', 'sun', 'moon', 'rising'], ['weightOz']) &&
    isNullable(field('place'), ['name', 'timeZone'], ['lat', 'lng']) &&
    Array.isArray(stages) &&
    stages.every((s) => typeof s === 'string') &&
    textFields.every((name) => typeof field(name) === 'string')
  )
}

/** The saved status, or null when there is none, it does not parse, or storage is blocked. */
export function loadSaved(store: Store): Status | null {
  try {
    const text = store.getItem(savedKey)
    if (text === null) return null
    const value: unknown = JSON.parse(text)
    return isStatus(value) ? value : null
  } catch {
    return null
  }
}

/** Saves the status, so the next open shows it at once (F24). A blocked storage saves nothing. */
export function saveStatus(store: Store, status: Status): void {
  try {
    store.setItem(savedKey, JSON.stringify(status))
  } catch {
    // Private mode can refuse writes. The page still works, it only loads slower next time.
  }
}

/** Removes the saved status, after a no_access error or a sign-out (F26). */
export function clearSaved(store: Store): void {
  try {
    store.removeItem(savedKey)
  } catch {
    // Nothing was saved if storage is blocked.
  }
}
