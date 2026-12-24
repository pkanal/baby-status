import { authFixtures } from './auth'
import { fixtureNames } from './names'
import { statusFixtures } from './status'

/** A made-up shared link secret. */
export const testSecret = 'Qm7xFakeSecretForScreenshots0123456789abcde'

/** The error a SQL function raises with this code. */
const raises = (message: string) => ({ status: 400, body: { code: 'P0001', message } })

/** check_email() says the email can get a code. */
const emailOk = { check_email: { body: 'ok' } }

/** A guest's first join, with the name they typed. */
const firstJoin = { body: [{ role: 'guest', first_join: true, you: fixtureNames[1], page_name: fixtureNames[2] }] }

/** A person on the list who joined before. */
const returning = { body: [{ ...firstJoin.body[0], first_join: false }] }

/** The email step of join and sign-in, filled in and sent. */
const toCode = [{ fill: 'Your email', value: 'robin@example.com' }, { click: 'Send me a code' }]

/** The email step, then a code, then the code step's button. */
const withCode = (button: string, code = '615204') => [...toCode, { fill: 'Enter your code', value: code }, { click: button }]

/** The page opened from the iPhone home screen. */
const inApp = { standalone: true } as const

/** The sign-in screen first checks that setup is done. */
const setUp = { setup_open: { body: false } }

// Literal kinds, so e2e/states.ts can check these states against its types.
const [filled, error, hang, offline] = ['filled', 'error', 'hang', 'offline'] as const

/** The join and sign-in routes with their states and fake replies (F31). `now` is the fixed clock. */
export function joinStates(now: Date) {
  const { anHourLater, codeFailed, codeSent, savedSession, signedIn } = authFixtures(now)
  const { waiting } = statusFixtures(now)
  return {
    join: {
      hash: `#/join/${testSecret}`,
      list: false,
      states: {
        loading: { rpc: { join: hang }, storage: savedSession },
        error: { rpc: { join: offline }, storage: savedSession },
        email: { rpc: {}, shows: filled, ready: 'Join to follow along' },
        code: { rpc: emailOk, auth: codeSent, steps: toCode, shows: filled, ready: 'Check your email' },
        'code-wrong': { rpc: emailOk, auth: { ...codeSent, verify: codeFailed }, steps: withCode('Next', '482931'), shows: error },
        'code-expired': {
          rpc: emailOk,
          auth: { ...codeSent, verify: codeFailed },
          steps: [...toCode, { fill: 'Enter your code', value: '482913' }, { clock: anHourLater }, { click: 'Next' }],
          shows: error,
        },
        name: { rpc: { ...emailOk, join: raises('name_needed') }, auth: signedIn, steps: withCode('Next'), shows: filled, ready: 'What is your name?' },
        welcome: { rpc: { join: firstJoin }, storage: savedSession, shows: filled, ready: 'you are in!' },
        'welcome-parent': {
          rpc: { join: { body: [{ ...firstJoin.body[0], role: 'parent' }] } },
          storage: savedSession,
          shows: filled,
          ready: 'so you got this role when you joined.',
        },
        'bad-link': { rpc: { join: raises('bad_link') }, storage: savedSession, shows: filled, ready: 'This link does not work' },
        'not-ready': { rpc: { join: raises('not_ready') }, storage: savedSession, shows: filled, ready: 'This page is not ready yet' },
        closed: { rpc: { join: raises('closed') }, storage: savedSession, shows: filled, ready: 'Nobody new can join this page.' },
        removed: { rpc: { check_email: { body: 'removed' } }, steps: toCode, shows: filled, ready: 'This email cannot join' },
      },
    },
    signin: {
      hash: '#/signin',
      list: false,
      states: {
        loading: { rpc: { setup_open: hang } },
        error: { rpc: { setup_open: offline } },
        email: { rpc: setUp, shows: filled, ready: 'Type the email you joined with.' },
        code: { rpc: { ...setUp, ...emailOk }, auth: codeSent, steps: toCode, shows: filled, ready: 'Check your email' },
        name: {
          rpc: { ...setUp, ...emailOk, join: raises('name_needed') },
          auth: signedIn,
          steps: withCode('Sign in'),
          shows: filled,
          ready: 'What is your name?',
        },
        // Done when: a person on the list signs in and sees the status page.
      'to-status': {
        rpc: { ...setUp, ...emailOk, join: returning, get_status: { body: [waiting] } },
        auth: signedIn,
        steps: withCode('Sign in'),
        shows: filled,
        ready: 'Stage 1 of 4',
      },
      'not-on-list': {
          rpc: { ...setUp, ...emailOk, join: raises('not_on_list') },
          auth: signedIn,
          steps: withCode('Sign in'),
          shows: filled,
          ready: 'You are not on this page yet',
        },
        removed: { rpc: { ...setUp, check_email: { body: 'removed' } }, steps: toCode, shows: filled, ready: 'This email cannot join' },
        'app-email': { rpc: setUp, ...inApp, shows: filled, ready: 'You opened the home screen app' },
        'app-code': { rpc: { ...setUp, ...emailOk }, auth: codeSent, ...inApp, steps: toCode, shows: filled, ready: 'Your name does not change.' },
        // The status page after a sign-in in the iPhone app, with the toast (mockup 53).
        'app-welcome-back': {
          rpc: { ...setUp, ...emailOk, join: returning, get_status: { body: [waiting] } },
          auth: signedIn,
          ...inApp,
          steps: withCode('Sign in'),
          shows: filled,
          ready: `Welcome back, ${fixtureNames[1]}`,
        },
      },
    },
    install: {
      hash: '#/install',
      list: false,
      loads: false,
      fails: false,
      states: { filled: { rpc: {}, ready: 'Android (Chrome)' } },
    },
  }
}
