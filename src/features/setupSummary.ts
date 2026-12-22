const dayFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })

/** "Baby Bean, due Jun 1", or "Baby Bean" with no due date. `dueDate` is YYYY-MM-DD. */
export function pageLine(name: string, dueDate: string): string {
  if (dueDate === '') return name
  const due = new Date(`${dueDate}T00:00:00Z`)
  return Number.isNaN(due.getTime()) ? name : `${name}, due ${dayFormat.format(due)}`
}

/** '4, starting at "Waiting"'. */
export function stagesLine(labels: readonly string[]): string {
  const first = labels[0]
  return first === undefined ? '0' : `${labels.length}, starting at "${first}"`
}

/** "Jordan, riley@example.com": the first parent's name, then each added parent's email. */
export function parentsLine(you: string, added: readonly string[]): string {
  return [you, ...added].filter((part) => part !== '').join(', ')
}
