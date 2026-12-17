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

/** No one has set up the page yet. */
const open: ScreenState['rpc'] = { setup_open: { body: true } }

/** Just past the 1 hour that a code works. */
const anHourLater = new Date(fixedTime.getTime() + 60 * 60 * 1000 + 1000).toISOString()

/** Every route in src/app/routes.ts with its states and fake replies (F31). */
export const states = {
  home: {
    hash: '#/',
    list: false,
    states: {
      loading: { rpc: { setup_open: 'hang' } },
      error: { rpc: { setup_open: 'offline' } },
      filled: { rpc: { setup_open: { body: false } }, ready: 'connected' },
    },
  },
  setup: {
    hash: '#/setup',
    list: false,
    states: {
      loading: { rpc: { setup_open: 'hang' } },
      error: { rpc: { setup_open: 'offline' } },
      closed: { rpc: { setup_open: { body: false } }, shows: 'filled', ready: 'This page is already set up' },
      email: { rpc: open, shows: 'filled', ready: 'Set up your page' },
      'email-offline': { rpc: open, auth: { otp: 'offline' }, steps: toCode, shows: 'error' },
      code: { rpc: open, auth: codeSent, steps: toCode, shows: 'filled', ready: 'Check your email' },
      'code-wrong': {
        rpc: open,
        auth: { ...codeSent, verify: codeFailed },
        steps: [...toCode, { fill: 'Enter your code', value: '482931' }, { click: 'Start setup' }],
        shows: 'error',
      },
      'code-expired': {
        rpc: open,
        auth: { ...codeSent, verify: codeFailed },
        steps: [...toCode, { fill: 'Enter your code', value: '482913' }, { clock: anHourLater }, { click: 'Start setup' }],
        shows: 'error',
      },
    },
  },
} satisfies States
