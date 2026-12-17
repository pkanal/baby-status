import type { Step, States } from './harness'
import { fixtureNames } from './fixtures/names'

/** The email step, filled in and sent. */
const toCode: Step[] = [
  { fill: 'Your name', value: fixtureNames[0] },
  { fill: 'Your email', value: 'robin@example.com' },
  { click: 'Send me a code' },
]

/** Every route in src/app/routes.ts with its states and fake replies (F31). */
export const states = {
  home: {
    hash: '#/',
    list: false,
    states: {
      loading: { rpc: { ping: 'hang' } },
      error: { rpc: { ping: 'offline' } },
      filled: { rpc: { ping: { body: 'ok' } }, ready: 'connected' },
    },
  },
  setup: {
    hash: '#/setup',
    list: false,
    loads: false,
    states: {
      email: { rpc: {}, shows: 'filled', ready: 'Set up your page' },
      'email-offline': { rpc: {}, auth: { otp: 'offline' }, steps: toCode, shows: 'error' },
    },
  },
} satisfies States
