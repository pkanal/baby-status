import type { States } from './harness'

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
} satisfies States
