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

/** True when this person is the only parent who joined. No one can remove them. */
export function isLastParent(person: Person, people: readonly Person[]): boolean {
  const joined = people.filter((p) => p.role === 'parent' && p.joinedAt !== '')
  return joined.length === 1 && joined[0]?.id === person.id
}

/** What one `PersonCard` shows. `locked` is for the last parent, whose "Remove" is off. */
export type Card = { person: Person; name: string; removeName: string; isNew: boolean; role: string; email: string; joined: string; locked: boolean }

/** The cards for the list, in the list's order. `now` is in ms. */
export function toCards(people: readonly Person[], now: number): Card[] {
  return people.map((person) => ({
    person,
    name: cardName(person),
    removeName: removeTexts(person).button,
    isNew: person.isNew,
    role: roleLabel(person.role),
    email: person.email,
    joined: joinLine(person, now),
    locked: isLastParent(person, people),
  }))
}

/** The remove confirm and the toast after it. A person with no name goes by their email. */
export function removeTexts(person: Person) {
  const who = person.name === '' ? person.email : person.name
  return {
    button: `Remove ${who}`,
    title: `Remove ${who}?`,
    text: `${who} loses access right away. ${person.email} cannot join again. With the shared link, they can still join with a different email.`,
    removed: `${who} removed`,
    removedText: `${person.email} cannot open the page or join again.`,
    failed: `Could not remove ${who}`,
  }
}
