import { authFixtures } from './auth'
import { testSecret } from './join'
import { fixtureNames } from './names'
import { newLinkStates } from './newLink'
import { asParent, statusFixtures } from './status'

const [robin, sam, , max, aunt, parks] = fixtureNames

// Literal kinds, so e2e/states.ts can check these states against its types.
const [filled, hang, offline] = ['filled', 'hang', 'offline'] as const

/**
 * The People route with its states and fake replies (F31). `now` is the fixed clock. The viewer is
 * Sam Sample, a parent. Every row has a name and an adder, because route-coverage.test.ts reads an
 * empty name as a name that is not in names.ts.
 */
export function peopleStates(now: Date) {
  const { done204, savedSession } = authFixtures(now)
  const { labor, minutesAgo } = statusFixtures(now)
  const row = (id: number, name: string, role: string, joinedMinutesAgo: number) => ({
    id: `00000000-0000-4000-8000-0000000000${String(id).padStart(2, '0')}`,
    name,
    email: `${name.split(' ').at(-1)?.toLowerCase() ?? 'person'}@example.com`,
    role,
    joined_at: minutesAgo(joinedMinutesAgo),
    added_by: name === sam ? robin : sam,
    is_you: name === sam,
  })
  const you = row(1, sam, 'parent', 14 * 24 * 60)
  const others = [
    row(2, parks, 'guest', 20),
    row(3, max, 'guest', 120),
    row(4, aunt, 'guest', 25 * 60),
    row(5, robin, 'parent', 3 * 24 * 60),
  ]
  const top = { get_status: { body: [asParent(labor)] }, get_share_link: { body: testSecret } }
  const all = { ...top, list_people: { body: [...others, you] } }
  /** Only one parent has joined, so their "Remove" is off. */
  const lastParent = { ...top, list_people: { body: [...others.slice(0, 3), you] } }
  /** Cousin Max and you, the only joined parent, as in mockups 33a and 39. */
  const maxAndYou = { ...top, list_people: { body: [others[1], you] } }
  const toConfirm = [{ click: `Remove ${max}` }]

  return {
    people: {
      hash: '#/people',
      list: true,
      states: {
        loading: { rpc: { get_status: hang }, storage: savedSession },
        error: { rpc: { get_status: offline }, storage: savedSession },
        empty: { rpc: { ...top, list_people: { body: [you] } }, storage: savedSession, ready: 'No guests yet' },
        filled: { rpc: all, storage: savedSession, ready: `${sam} (you)`, dialog: 'Add a parent' },
        'last-parent': { rpc: lastParent, storage: savedSession, shows: filled, ready: 'This is the only parent.' },
        'remove-confirm': { rpc: maxAndYou, storage: savedSession, steps: toConfirm, shows: filled, ready: `Remove ${max}?` },
        removed: {
          rpc: { ...maxAndYou, remove_person: done204 },
          storage: savedSession,
          steps: [...toConfirm, { click: 'Remove' }],
          shows: filled,
          ready: `${max} removed`,
        },
        add: {
          rpc: all,
          storage: savedSession,
          steps: [{ click: 'Add a parent' }, { fill: 'Email', value: 'casey@example.com' }],
          shows: filled,
          ready: 'When they sign in with this email',
        },
        ...newLinkStates(all, savedSession),
      },
    },
  }
}
