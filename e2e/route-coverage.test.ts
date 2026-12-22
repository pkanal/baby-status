import { expect, test } from 'vitest'
import { routes } from '@/app/routes'
import { fixtureNames } from './fixtures/names'
import { kindOf, type States } from './harness'
import { states } from './states'

const names: readonly string[] = fixtureNames
const all: States = states
const isRoute = (key: string): key is keyof typeof routes => Object.hasOwn(routes, key)

test('F31: every route in src/app/routes.ts has an entry in e2e/states.ts', () => {
  const missing = Object.keys(routes).filter((key) => !Object.hasOwn(states, key))
  expect(missing, 'add these routes to e2e/states.ts').toEqual([])
})

/** What is missing or wrong in each entry, against src/app/routes.ts (F31). */
function coverageProblems(entries: States): string[] {
  return Object.entries(entries).flatMap(([key, entry]) => {
    const route: { href: string } | undefined = isRoute(key) ? routes[key] : undefined
    const out: string[] = []
    if (route === undefined) out.push(`${key} is not in routes.ts`)
    else if (!entry.hash.startsWith(route.href)) out.push(`${key} opens ${entry.hash}, not ${route.href}`)
    const shown = new Set<string>()
    for (const [name, state] of Object.entries(entry.states)) {
      const kind = kindOf(name, state)
      if (kind === undefined) out.push(`${key}: ${name} needs shows: loading, error, empty or filled`)
      else shown.add(kind)
      if (kind === 'filled' && (state.ready ?? '') === '') out.push(`${key}: ${name} is filled, so it needs ready text`)
      if (name.includes('.')) out.push(`${key}: ${name} has a dot, which breaks the screenshot file name`)
      // fails: false skips the error state, so it holds only for a route that calls no server.
      const calls = Object.keys(state.rpc).length + Object.keys(state.auth ?? {}).length
      if (entry.fails === false && calls > 0) out.push(`${key}: ${name} has a fake server reply, so the route needs an error state, not fails: false`)
    }
    const needs = [...(entry.fails === false ? [] : ['error']), 'filled', ...(entry.loads === false ? [] : ['loading']), ...(entry.list ? ['empty'] : [])]
    for (const kind of needs) if (!shown.has(kind)) out.push(`${key} has no ${kind} state`)
    return out
  })
}

test('F31: each entry opens its route and shows error and filled, loading if it loads, and empty for a list', () => {
  expect(coverageProblems(all)).toEqual([])
})

test('F31: fails: false fails the check for a route with a fake server reply', () => {
  const calls: States = {
    home: { hash: '#/', list: false, loads: false, fails: false, states: { filled: { rpc: { get_status: { body: [] } }, ready: 'Stage 1 of 4' } } },
  }
  expect(coverageProblems(calls)).toEqual(['home: filled has a fake server reply, so the route needs an error state, not fails: false'])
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
