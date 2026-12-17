import { expect, test } from 'vitest'
import { routes } from '@/app/routes'
import { fixtureNames } from './fixtures/names'
import type { States } from './harness'
import { states } from './states'

const names: readonly string[] = fixtureNames
const all: States = states

test('F31: every route in src/app/routes.ts has an entry in e2e/states.ts', () => {
  const missing = Object.keys(routes).filter((key) => !Object.hasOwn(states, key))
  expect(missing, 'add these routes to e2e/states.ts').toEqual([])
})

test('F31: each entry opens its route and has loading, error and filled, and empty for a list', () => {
  const problems = Object.entries(all).flatMap(([key, entry]) => {
    const route: { href: string } | undefined = Object.hasOwn(routes, key) ? routes[key as keyof typeof routes] : undefined
    const out: string[] = []
    if (route === undefined) out.push(`${key} is not in routes.ts`)
    else if (!entry.hash.startsWith(route.href)) out.push(`${key} opens ${entry.hash}, not ${route.href}`)
    if (entry.list && entry.states.empty === undefined) out.push(`${key} has a list but no empty state`)
    return out
  })
  expect(problems).toEqual([])
})

/** Every string in the fixtures, with the key that holds it. */
function strings(value: unknown, key: string, out: [string, string][]) {
  if (typeof value === 'string') out.push([key, value])
  else if (Array.isArray(value)) for (const v of value) strings(v, key, out)
  else if (typeof value === 'object' && value !== null) for (const [k, v] of Object.entries(value)) strings(v, k, out)
  return out
}

test('F51, H9: fixture names come from e2e/fixtures/names.ts, and emails use example.com', () => {
  const found = strings(states, '', [])
  const badNames = found.filter(([k, v]) => /(^|_)(name|by)$/i.test(k) && !names.includes(v)).map(([k, v]) => `${k}: ${v}`)
  const badEmails = found.filter(([, v]) => v.includes('@') && !/^[^@\s]+@example\.com$/.test(v)).map(([k, v]) => `${k}: ${v}`)
  expect(badNames, 'add the name to e2e/fixtures/names.ts, made up').toEqual([])
  expect(badEmails, 'use an @example.com address').toEqual([])
})
