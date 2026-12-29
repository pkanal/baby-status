import { afterEach, expect, test, vi } from 'vitest'
import { isPushService, sendStageAlert, type Connections, type Move, type Phone } from './send.ts'

const phone = (id: number, person_id: string, removed_at: string | null = null): Phone => ({
  id, person_id, endpoint: `https://web.push.apple.com/phone-${id}`, p256dh: 'key', auth: 'secret', people: { removed_at },
})
const move = (over: Partial<Move> = {}): Move => ({ id: 5, stage_id: 3, label: 'At the hospital', note: null, changed_by: 'mover', ...over })

/** A made-up database with the last stage 4, and a push service that answers with `status`. */
function fake(waiting: Move[], phones: Phone[], status: (p: Phone) => number | Error = () => 201) {
  const pushed: { id: number; text: unknown }[] = []
  const deleted: number[] = []
  const connections: Connections = {
    takeMoves: async () => waiting.splice(0),
    lastStage: async () => 4,
    phones: async () => phones,
    deletePhones: async (ids) => void deleted.push(...ids),
    push: async (p, text) => {
      const answer = status(p)
      if (answer instanceof Error) throw answer
      pushed.push({ id: p.id, text: JSON.parse(text) })
      return answer
    },
  }
  return { connections, pushed, deleted }
}

afterEach(() => vi.restoreAllMocks())

test('sends one push for each phone, and none to the mover or a removed person', async () => {
  const { connections, pushed } = fake([move()], [phone(1, 'guest'), phone(2, 'guest'), phone(3, 'mover'), phone(4, 'gone', '2030-01-01')])
  expect(await sendStageAlert(connections)).toEqual({ sent: 2, failed: 0, deleted: 0 })
  const text = { title: 'At the hospital', body: 'The stage moved.' }
  expect(pushed).toEqual([{ id: 1, text }, { id: 2, text }])
})

test('a second call sends nothing', async () => {
  const { connections, pushed } = fake([move()], [phone(1, 'guest')])
  await sendStageAlert(connections)
  expect(await sendStageAlert(connections)).toEqual({ sent: 0, failed: 0, deleted: 0 })
  expect(pushed).toHaveLength(1)
})

test.each([
  ['the note of the move', move({ note: 'All is well.' }), 'All is well.'],
  ['its own text at the last stage', move({ stage_id: 4 }), 'Tap to see the news.'],
  ['the note at the last stage', move({ stage_id: 4, note: 'Hello!' }), 'Hello!'],
])('the body is %s', async (_, waiting, body) => {
  const { connections, pushed } = fake([waiting], [phone(1, 'guest')])
  await sendStageAlert(connections)
  expect(pushed[0]?.text).toEqual({ title: 'At the hospital', body })
})

test('when 2 moves wait, only the newest sends', async () => {
  const { connections, pushed } = fake([move({ label: 'Labor started' }), move({ id: 6 })], [phone(1, 'guest')])
  await sendStageAlert(connections)
  expect(pushed.map((p) => p.text)).toEqual([{ title: 'At the hospital', body: 'The stage moved.' }])
})

test('a failed push does not stop the others, and only 404 and 410 delete the phone', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  const answers: Record<number, number | Error> = { 1: new Error('https://web.push.apple.com/phone-1'), 2: 410, 3: 404, 4: 500, 5: 302 }
  const phones = Array.from({ length: 50 }, (_, i) => phone(i + 1, 'guest'))
  const { connections, deleted } = fake([move()], phones, (p) => answers[p.id] ?? 201)
  expect(await sendStageAlert(connections)).toEqual({ sent: 45, failed: 3, deleted: 2 })
  expect(deleted).toEqual([2, 3])
  expect(JSON.stringify(log.mock.calls)).not.toContain('phone-')
})

test('a phone at an unknown host gets no push', async () => {
  const { connections, pushed } = fake([move()], [{ ...phone(1, 'guest'), endpoint: 'https://example.com/x' }])
  await sendStageAlert(connections)
  expect(pushed).toEqual([])
})

test.each([
  ['https://fcm.googleapis.com/fcm/send/x', true],
  ['https://web.push.apple.com/x', true],
  ['https://updates.push.services.mozilla.com/wpush/v2/x', true],
  ['https://wns2-by3p.notify.windows.com/w/?token=x', true],
  ['http://fcm.googleapis.com/x', false],
  ['https://fcm.googleapis.com:8443/x', false],
  ['https://fcm.googleapis.com.example.com/x', false],
  ['https://evilpush.apple.com/x', false],
  ['https://example.com/web.push.apple.com', false],
  ['https://fcm.googleapis.com@example.com/x', false],
  ['not an address', false],
])('isPushService(%s) is %s', (endpoint, known) => {
  expect(isPushService(endpoint)).toBe(known)
})
