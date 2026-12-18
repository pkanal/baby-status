import type { Person } from '@/data/api'
import { joinLine } from './joinLine'

/** The name on a card: the name, or "Not joined yet", and " (you)" on the viewer's own card. */
export function cardName(person: Person): string {
  const name = person.name === '' ? 'Not joined yet' : person.name
  return person.you ? `${name} (you)` : name
}

/** The role tag: "Parent", "Helper" or "Guest". */
export function roleLabel(role: string): string {
  return role.charAt(0).toUpperCase() + role.slice(1)
}

/** True when the viewer is the only person on the list. */
export function onlyYou(people: readonly Person[]): boolean {
  return people.every((person) => person.you)
}

/**
 * The list after a reload. A reload marks the list as seen, so it has no "New" marks. The people
 * who were new before stay new until the next visit.
 */
export function keepNew(before: readonly Person[], after: Person[]): Person[] {
  const wasNew = new Set(before.filter((person) => person.isNew).map((person) => person.id))
  return after.map((person) => (wasNew.has(person.id) ? { ...person, isNew: true } : person))
}

/** What one `PersonCard` shows. */
export type Card = { id: string; name: string; isNew: boolean; role: string; email: string; joined: string }

/** The cards for the list, in the list's order. `now` is in ms. */
export function toCards(people: readonly Person[], now: number): Card[] {
  return people.map((person) => ({
    id: person.id,
    name: cardName(person),
    isNew: person.isNew,
    role: roleLabel(person.role),
    email: person.email,
    joined: joinLine(person, now),
  }))
}
