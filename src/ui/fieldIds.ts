/** The ids that a control inside a `FieldFrame` links to. */
export function fieldIds(id: string) {
  return { label: `${id}-label`, hint: `${id}-hint`, error: `${id}-error` }
}

/** The aria-describedby value for the hint, the error and any extra ids that exist. */
export function describedBy(id: string, parts: { hint?: string; error?: string; extra?: string[] }) {
  const ids = fieldIds(id)
  const list = [parts.hint !== undefined && ids.hint, ...(parts.extra ?? []), parts.error !== undefined && ids.error]
  const value = list.filter((v): v is string => typeof v === 'string').join(' ')
  return value === '' ? undefined : value
}
