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

/** A made-up session token: a JWT shape with no real signature. */
const fakeToken = ['eyJhbGciOiJIUzI1NiJ9', 'eyJzdWIiOiIwMDAwMDAwMC0wMDAwLTQwMDAtODAwMC0wMDAwMDAwMDAwMDEiLCJyb2xlIjoiYXV0aGVudGljYXRlZCJ9', 'c2lnbmF0dXJl'].join('.')

const session = {
  access_token: fakeToken,
  token_type: 'bearer',
  expires_in: 3600,
  refresh_token: 'fake-refresh-token',
  user: { id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', email: 'robin@example.com' },
}

/** The auth server's reply to a right code: a session. */
const signedIn: ScreenState['auth'] = { ...codeSent, verify: { body: session } }

/** A session saved before the page opens, as after a reload. */
const savedSession = {
  // No email in it: the fixture check reads this whole string as one value.
  'baby-status-auth': JSON.stringify({
    ...session,
    user: { id: session.user.id, aud: 'authenticated' },
    expires_at: Math.floor(fixedTime.getTime() / 1000) + 3600,
  }),
}

/** A void SQL function replies 204 with no body. */
const done204 = { status: 204, body: null }

/** The email and code steps, then the claim. */
const toPage: Step[] = [...toCode, { fill: 'Enter your code', value: '615204' }, { click: 'Start setup' }]
const toStages: Step[] = [
  ...toPage,
  { fill: 'Page name', value: fixtureNames[2] },
  { fill: 'Due date (optional)', value: '2030-06-01' },
  { click: 'Next' },
]
const toDone: Step[] = [...toStages, { click: 'Next' }]

const claimed: ScreenState['rpc'] = {
  ...open,
  claim_setup: { body: fixtureNames[0] },
  save_settings: done204,
  save_stages: done204,
}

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
      page: { rpc: claimed, auth: signedIn, steps: toPage, shows: 'filled', ready: 'Welcome!' },
      'claim-closed': {
        rpc: { ...open, claim_setup: { status: 400, body: { code: 'P0001', message: 'setup_closed' } } },
        auth: signedIn,
        steps: toPage,
        shows: 'filled',
        ready: 'This page is already set up',
      },
      resume: {
        rpc: { setup_open: { body: false }, claim_setup: { body: fixtureNames[0] } },
        storage: savedSession,
        shows: 'filled',
        ready: 'Welcome!',
      },
      stages: { rpc: claimed, auth: signedIn, steps: toStages, shows: 'filled', ready: 'Guests see these stages in order.' },
      'too-few-stages': {
        rpc: { ...claimed, finish_setup: { status: 400, body: { code: 'P0001', message: 'too_few_stages' } } },
        auth: signedIn,
        steps: toDone,
        shows: 'error',
      },
      'done-after-retry': {
        rpc: {
          ...claimed,
          save_stages: { status: 400, body: { code: 'P0001', message: 'setup_closed' } },
          finish_setup: { body: 'Qm7xFakeSecretForScreenshots0123456789abcde' },
        },
        auth: signedIn,
        steps: toDone,
        shows: 'filled',
        ready: 'All set!',
      },
      done: {
        rpc: { ...claimed, finish_setup: { body: 'Qm7xFakeSecretForScreenshots0123456789abcde' } },
        auth: signedIn,
        steps: toDone,
        shows: 'filled',
        ready: 'All set!',
      },
    },
  },
} satisfies States
