/** The 2 stage moves: "Next stage" and "Back". */
export type Move = 'next' | 'back'

/** True for the roles that can move the stage: parents and helpers. Guests keep the status view. */
export function isAdmin(role: string): boolean {
  return role === 'parent' || role === 'helper'
}

/** The label of the stage that a move goes to, or undefined at that end of the list. */
export function moveTarget(stages: readonly string[], current: number, move: Move): string | undefined {
  return stages[move === 'next' ? current + 1 : current - 1]
}

/** "Last updated by Jordan, 20 min ago." Without a name, "Last updated 20 min ago." */
export function lastUpdated(by: string, ago: string): string {
  return by === '' ? `Last updated ${ago}.` : `Last updated by ${by}, ${ago}.`
}
