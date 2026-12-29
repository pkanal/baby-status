/** The 2 stage moves: "Next stage" and "Back". */
export type Move = 'next' | 'back'

/** The stage after a move. `id` goes up by 1, so each move gives one toast. */
export type StageUpdate = { stage: string; id: number }

/**
 * True for the roles that see the parent view and can move the stage. v1 has parents only.
 * Helpers come later: add 'helper' here. The SQL functions already allow helpers.
 */
export function canMoveStage(role: string): boolean {
  return role === 'parent'
}

/** The label of the stage that a move goes to, or undefined at that end of the list. */
export function moveTarget(stages: readonly string[], current: number, move: Move): string | undefined {
  return stages[move === 'next' ? current + 1 : current - 1]
}

/** "Last updated by Jordan, 20 min ago." Without a name, "Last updated 20 min ago." */
export function lastUpdated(by: string, ago: string): string {
  return by === '' ? `Last updated ${ago}.` : `Last updated by ${by}, ${ago}.`
}
