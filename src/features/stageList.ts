/** One stage in the setup editor. `id` keeps each row stable while it moves. */
export type StageItem = { id: number; label: string }

/** The stages every new page starts with. */
export const defaultStages: readonly string[] = ['Waiting', 'Labor started', 'At the hospital', 'Baby is here!']

/** A page needs at least this many stages, so "Remove" stops here. */
export const minStages = 2

/** Editor rows for a list of labels. */
export function toItems(labels: readonly string[]): StageItem[] {
  return labels.map((label, i) => ({ id: i + 1, label }))
}

/** The labels to save: trimmed, with blank ones dropped. */
export function toLabels(items: readonly StageItem[]): string[] {
  return items.map((s) => s.label.trim()).filter((label) => label !== '')
}

/** The list with the stage at `index` moved one place up (-1) or down (1). Out of range changes nothing. */
export function moveStage(items: readonly StageItem[], index: number, by: -1 | 1): StageItem[] {
  const to = index + by
  const list = [...items]
  const moving = list[index]
  const other = list[to]
  if (moving === undefined || other === undefined) return list
  list[to] = moving
  list[index] = other
  return list
}

/** The list with a new stage at the end. A blank label changes nothing. */
export function addStage(items: readonly StageItem[], label: string): StageItem[] {
  const trimmed = label.trim()
  if (trimmed === '') return [...items]
  const id = Math.max(0, ...items.map((s) => s.id)) + 1
  return [...items, { id, label: trimmed }]
}

/** The list without the stage at `index`. It keeps at least `minStages` stages. */
export function removeStage(items: readonly StageItem[], index: number): StageItem[] {
  if (items.length <= minStages) return [...items]
  return items.filter((_, i) => i !== index)
}

/** The list with a new label for the stage at `index`. */
export function renameStage(items: readonly StageItem[], index: number, label: string): StageItem[] {
  return items.map((s, i) => (i === index ? { ...s, label } : s))
}

/** The name in a row's button labels, for example "Move Waiting up". A blank row uses "Stage 3". */
export function stageName(label: string, index: number): string {
  const trimmed = label.trim()
  return trimmed === '' ? `Stage ${index + 1}` : trimmed
}
