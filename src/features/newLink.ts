/**
 * The steps of "Make a new link" on People. `made` is the secret in the new link dialog. `shown`
 * is the secret in the People top part after "Done". An empty `shown` keeps the loaded link.
 */
export type NewLink = { step: 'idle' | 'confirm' | 'making' | 'ready'; made: string; shown: string }

export type NewLinkEvent =
  | { type: 'ask' }
  | { type: 'cancel' }
  | { type: 'make' }
  | { type: 'made'; secret: string }
  | { type: 'failed' }
  | { type: 'done' }

export const noNewLink: NewLink = { step: 'idle', made: '', shown: '' }

/** The step each event starts from. An event in any other step changes nothing. */
const from: { [T in NewLinkEvent['type']]: NewLink['step'] } = {
  ask: 'idle',
  cancel: 'confirm',
  make: 'confirm',
  made: 'making',
  failed: 'making',
  done: 'ready',
}

/** The next step. "Done" and the close button both send `done`, and only then the top part changes. */
export function newLinkStep(state: NewLink, event: NewLinkEvent): NewLink {
  if (state.step !== from[event.type]) return state
  if (event.type === 'ask') return { ...state, step: 'confirm' }
  if (event.type === 'make') return { ...state, step: 'making' }
  if (event.type === 'made') return { ...state, step: 'ready', made: event.secret }
  if (event.type === 'done') return { step: 'idle', made: '', shown: state.made }
  // cancel and failed go back to idle.
  return { ...state, step: 'idle' }
}

/** The secret in the People top part: the newest one after "Done", or the loaded one. */
export function topSecret(state: NewLink, loaded: string): string {
  return state.shown === '' ? loaded : state.shown
}
