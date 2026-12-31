// The Playwright part of scripts/check.mjs: one row per rule, plus time rows that catch a slow or stuck run.
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const rules = ['F13', 'F18', 'F20', 'F31', 'F33', 'F34', 'F35', 'F36', 'F37', 'F43', 'F44', 'F47', 'F48', 'F51']

/** Seconds the whole run may take. CI sets E2E_BUDGET_S, because its machine is slower. */
const budget = Number(process.env.E2E_BUDGET_S ?? 60)
/** Seconds one test may take. A test over this is slow or stuck on a wait. */
const slowTest = 3
/** The one theme to test, 'light' or 'dark'. CI sets it, so each theme has its own job. Empty means both. */
const project = process.env.E2E_PROJECT ?? ''

/**
 * A test that did not run has the status 'skipped' too. Only a test that skips itself on purpose has a note about it.
 * When the time runs out, a test that waits has no result, and a test that was open has a skipped result with no note.
 */
const didNotRun = (t) => t.status === 'skipped' && !(t.annotations ?? []).some((a) => a.type === 'skip' || a.type === 'fixme')

/** Every test in the JSON report, with its title, time and error messages. */
export function testsOf(suite, out = []) {
  for (const spec of suite.specs ?? []) {
    for (const t of spec.tests) {
      const results = t.results ?? []
      out.push({
        title: `[${t.projectName}] ${spec.title}`,
        ms: results.reduce((n, r) => n + r.duration, 0),
        status: didNotRun(t) ? 'did not run' : t.status,
        errors: results.flatMap((r) => r.errors ?? []).map((e) => e.message ?? ''),
      })
    }
  }
  for (const child of suite.suites ?? []) testsOf(child, out)
  return out
}

/** The result of the "tests pass" row: a test that did not run is not a pass. */
export function tally(tests) {
  if (tests.length === 0) return { ok: false, detail: 'no tests ran' }
  const missing = tests.filter((t) => t.status === 'did not run').length
  const passed = tests.filter((t) => t.status === 'expected' || t.status === 'skipped').length
  return { ok: passed === tests.length, detail: `${passed} of ${tests.length}${missing > 0 ? `, ${missing} did not run` : ''}` }
}

/** The rule id at the start of an error message, for example 'F36: axe finds no violations'. */
const ansi = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g')
const ruleOf = (message) => /\b([FHP]\d+):/.exec(message.replace(ansi, ''))?.[1] ?? '-'

export async function e2e(run, row, root) {
  const out = join(mkdtempSync(join(tmpdir(), 'e2e-')), 'report.json')
  const started = Date.now()
  // A hard stop above Playwright's own globalTimeout, in case the browser or the server hangs.
  const r = await run(join(root, 'node_modules/.bin/playwright'), ['test', '--reporter=json', ...(project === '' ? [] : [`--project=${project}`])], { PLAYWRIGHT_JSON_OUTPUT_NAME: out }, 150_000)
  const seconds = (Date.now() - started) / 1000
  let report
  try {
    report = JSON.parse(readFileSync(out, 'utf8'))
  } catch {
    return [row('-', 'playwright', false, r.timedOut ? 'stopped after 150 s: the run hung' : r.out.trim().split('\n').at(-1) ?? '')]
  }
  const tests = testsOf(report)
  // A spec that cannot load runs no test, and its error sits at the top of the report.
  const loadErrors = (report.errors ?? []).map((e) => ({ title: 'load', rule: '-', line: (e.message ?? '').replace(ansi, '').split('\n')[0] }))
  const errors = [...loadErrors, ...tests.flatMap((t) => t.errors.map((m) => ({ title: t.title, rule: ruleOf(m), line: m.split('\n')[0] })))]
  const rows = rules.map((id) => {
    if (tests.length === 0) return row(id, `playwright ${id}`, false, 'no tests ran')
    const hits = errors.filter((e) => e.rule === id)
    return row(id, `playwright ${id}`, hits.length === 0, hits.slice(0, 2).map((e) => e.title).join(', '))
  })
  const other = errors.filter((e) => !rules.includes(e.rule))
  rows.push(row('-', 'playwright other errors', other.length === 0, other.slice(0, 2).map((e) => `${e.title}: ${e.line}`).join(', ')))
  const { ok, detail } = tally(tests)
  rows.push(row('-', 'playwright tests pass', ok, detail))
  const slow = tests.filter((t) => t.ms > slowTest * 1000).map((t) => `${t.title} ${(t.ms / 1000).toFixed(1)} s`)
  rows.push(row('Speed', `each e2e test under ${slowTest} s`, slow.length === 0, slow.slice(0, 2).join(', ')))
  rows.push(row('Speed', `e2e run under ${budget} s`, seconds <= budget, `${seconds.toFixed(1)} s`))
  return rows
}
