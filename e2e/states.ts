import { fixedTime, type ScreenState, type Step, type States } from './harness'
import { authFixtures } from './fixtures/auth'
import { joinStates } from './fixtures/join'
import { peopleStates } from './fixtures/people'
import { fixtureNames } from './fixtures/names'
import { noteStates } from './fixtures/notes'
import { notesLogStates } from './fixtures/notesLog'
import { detailsStates, photoStates } from './fixtures/photo'
import { alertStates } from './fixtures/push'
import { asParent, noAccess, saved, statusFixtures } from './fixtures/status'
import { updateStates } from './fixtures/updates'

const { anHourLater, codeFailed, codeSent, done204, savedSession, signedIn, signedOut } = authFixtures(fixedTime)

/** The email step, filled in and sent. */
const toCode: Step[] = [
  { fill: 'Your name', value: fixtureNames[0] },
  { fill: 'Your email', value: 'robin@example.com' },
  { click: 'Email me a code' },
]

/** No one has set up the page yet. */
const open: ScreenState['rpc'] = { setup_open: { body: true } }

/** The email and code steps, then the claim. */
const toPage: Step[] = [...toCode, { fill: 'Enter your code', value: '615204' }, { click: 'Start setup' }]
/** Setup step 1 with the birth place typed, as in mockup 09. */
const toPlace: Step[] = [
  ...toPage,
  { fill: 'Page name', value: fixtureNames[2] },
  { fill: 'Due date (optional)', value: '2030-06-01' },
  { fill: 'Birth place name', value: fixtureNames[7] }, { fill: 'Latitude', value: '43.65' }, { fill: 'Longitude', value: '-79.38' },
]
const toStages: Step[] = [...toPlace, { click: 'Next' }]
const toParents: Step[] = [...toStages, { click: 'Next' }]
const toAdded: Step[] = [...toParents, { fill: 'Email', value: 'riley@example.com' }, { click: 'Add' }]
const toDone: Step[] = [...toParents, { click: 'Finish' }]

const claimed: ScreenState['rpc'] = {
  ...open,
  claim_setup: { body: fixtureNames[0] },
  save_settings: done204,
  save_stages: done204,
  add_person: done204,
}

const { minutesAgo, notesAt, waiting, labor, hospital, born } = statusFixtures(fixedTime)

/** A parent at "Labor started", as in mockup 07. */
const parentRpc: ScreenState['rpc'] = { get_status: { body: [asParent(labor)] } }
const toNext: Step[] = [{ click: 'Next stage: At the hospital' }]

/** A parent at the last stage, as in mockup 70. The parent sees the note there. */
const parentBornRpc: ScreenState['rpc'] = { get_status: { body: [{ ...born, role: 'parent' }] } }

/** Every route in src/app/routes.ts with its states and fake replies (F31). */
export const states = {
  home: {
    hash: '#/',
    list: true,
    states: {
      ...noteStates(fixedTime),
      ...updateStates(fixedTime),
      ...alertStates(fixedTime),
      ...photoStates(fixedTime),
      loading: { rpc: { get_status: 'hang' }, storage: savedSession },
      error: { rpc: { get_status: 'offline' }, storage: savedSession },
      filled: { rpc: { get_status: { body: [waiting] } }, storage: savedSession, ready: 'Stage 1 of 4' },
      note: { rpc: { get_status: { body: [labor] } }, storage: savedSession, shows: 'filled', ready: 'Note from Robin Example' },
      'new-update': {
        rpc: {
          check_status: { body: [{ change_id: labor.change_id, notes_changed_at: notesAt, closed: false }] },
          get_status: { body: [{ ...labor, changed_at: minutesAgo(0.5) }] },
        },
        storage: { ...savedSession, ...saved(waiting) },
        shows: 'filled',
        ready: 'New update!',
      },
      offline: {
        rpc: { check_status: 'offline' },
        storage: { ...savedSession, ...saved({ ...waiting, changed_at: minutesAgo(40) }) },
        shows: 'error',
      },
      parent: { rpc: parentRpc, storage: savedSession, shows: 'filled', ready: 'Short note (optional)', dialog: 'Next stage: At the hospital' },
      'parent-first': { rpc: { get_status: { body: [asParent(waiting)] } }, storage: savedSession, shows: 'filled', ready: 'Next stage: Labor started' },
      'confirm-next': { rpc: parentRpc, storage: savedSession, steps: toNext, shows: 'filled', ready: 'Yes, move it' },
      'confirm-back': { rpc: parentRpc, storage: savedSession, steps: [{ click: 'Back to: Waiting' }], shows: 'filled', ready: 'Yes, go back' },
      'stage-moved': {
        rpc: {
          check_status: { body: [{ change_id: labor.change_id, notes_changed_at: notesAt, closed: false }] },
          next_stage: done204,
          get_status: { body: [asParent(hospital)] },
        },
        storage: { ...savedSession, ...saved(asParent(labor)) },
        steps: [...toNext, { click: 'Yes, move it' }],
        shows: 'filled',
        ready: 'Everyone now sees: At the hospital',
      },
      'last-stage': { rpc: { get_status: { body: [born] } }, storage: savedSession, shows: 'filled', ready: 'Baby Bean arrived on' },
      'parent-last-stage': {
        rpc: parentBornRpc,
        storage: savedSession,
        shows: 'filled',
        ready: 'This is the last stage. Guests see the news now.',
        // "Close the page" is also a part of "Yes, close the page", so the F37 check uses "Back".
        dialog: 'Back to: At the hospital',
      },
      'confirm-close': {
        rpc: parentBornRpc,
        storage: savedSession,
        steps: [{ click: 'Close the page' }],
        shows: 'filled',
        ready: 'Yes, close the page',
      },
      'signed-out': { rpc: { setup_open: { body: false } }, shows: 'filled', ready: 'Type the email you joined with.' },
      // A session with no row on the list, for example after a quit on the name step: it ends.
      'no-row': {
        rpc: { get_status: noAccess, setup_open: { body: false }, check_email: { body: 'ok' } },
        auth: signedOut,
        storage: savedSession,
        shows: 'filled',
        ready: 'Type the email you joined with.',
      },
      removed: {
        rpc: { check_status: noAccess, setup_open: { body: false }, check_email: { body: 'removed' } },
        storage: { ...savedSession, ...saved(waiting) },
        shows: 'filled',
        ready: 'You no longer have access',
      },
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
      welcome: { rpc: claimed, auth: signedIn, steps: toPlace, shows: 'filled', ready: 'Welcome!' },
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
      parents: { rpc: claimed, auth: signedIn, steps: toAdded, shows: 'filled', ready: 'riley@example.com' },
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
        steps: [...toAdded, { click: 'Finish' }],
        shows: 'filled',
        ready: 'All set!',
      },
    },
  },
  ...joinStates(fixedTime),
  ...peopleStates(fixedTime),
  ...notesLogStates(fixedTime),
  ...detailsStates(fixedTime),
} satisfies States
