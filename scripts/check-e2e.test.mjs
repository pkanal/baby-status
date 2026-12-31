import { describe, expect, test } from 'vitest'
import { tally, testsOf } from './check-e2e.mjs'

const passed = { status: 'expected', annotations: [], results: [{ status: 'passed', duration: 5 }] }
const failed = { status: 'unexpected', annotations: [], results: [{ status: 'failed', duration: 5, errors: [{ message: 'F36: axe' }] }] }
const onPurpose = { status: 'skipped', annotations: [{ type: 'skip', description: 'Light only.' }], results: [{ status: 'skipped', duration: 0 }] }
// What Playwright writes when the time runs out: no result for a test that waits, a skipped result for an open one.
const waiting = { status: 'skipped', annotations: [], results: [] }
const cutOff = { status: 'skipped', annotations: [], results: [{ status: 'skipped', duration: 0 }] }

const report = (...tests) => ({
  suites: [{ specs: [], suites: [{ specs: tests.map((t, i) => ({ title: `test ${i}`, tests: [{ projectName: 'light', ...t }] })) }] }],
})
const tallyOf = (...tests) => tally(testsOf(report(...tests)))

describe('tally', () => {
  test('passes when each test passed or skipped itself on purpose', () =>
    expect(tallyOf(passed, passed, onPurpose)).toEqual({ ok: true, detail: '3 of 3' }))
  test('fails when some tests did not run, and says how many', () =>
    expect(tallyOf(passed, onPurpose, waiting, waiting, cutOff)).toEqual({ ok: false, detail: '2 of 5, 3 did not run' }))
  test('counts a failed test and a test that did not run apart', () =>
    expect(tallyOf(passed, failed, waiting)).toEqual({ ok: false, detail: '1 of 3, 1 did not run' }))
  test('fails when a test failed', () => expect(tallyOf(passed, failed)).toEqual({ ok: false, detail: '1 of 2' }))
  test('fails when there are no tests', () => expect(tallyOf()).toEqual({ ok: false, detail: 'no tests ran' }))
})
