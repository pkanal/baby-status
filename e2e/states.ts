import { fixedTime, type ScreenState, type Step, type States } from './harness'
import { fixtureNames } from './fixtures/names'

/** The email step, filled in and sent. */
const toCode: Step[] = [
  { fill: 'Your name', value: fixtureNames[0] },
  { fill: 'Your email', value: 'robin@example.com' },
  { click: 'Email me a code' },
]

/** The auth server's reply to a wrong code and to an expired code alike. */
const codeFailed = { status: 403, body: { code: 403, error_code: 'otp_expired', msg: 'Token has expired or is invalid' } }

const codeSent: ScreenState['auth'] = { otp: { body: {} } }

/** Just past the 1 hour that a code works. */
const anHourLater = new Date(fixedTime.getTime() + 60 * 60 * 1000 + 1000).toISOString()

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
      code: { rpc: {}, auth: codeSent, steps: toCode, shows: 'filled', ready: 'Check your email' },
      'code-wrong': {
        rpc: {},
        auth: { ...codeSent, verify: codeFailed },
        steps: [...toCode, { fill: 'Enter your code', value: '482931' }, { click: 'Start setup' }],
        shows: 'error',
      },
      'code-expired': {
        rpc: {},
        auth: { ...codeSent, verify: codeFailed },
        steps: [...toCode, { fill: 'Enter your code', value: '482913' }, { clock: anHourLater }, { click: 'Start setup' }],
        shows: 'error',
      },
    },
  },
} satisfies States
