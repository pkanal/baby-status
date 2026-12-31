#!/usr/bin/env node
// The one runner. Runs the checks in parallel and prints one table by rule id (docs/checks.md).
//   node scripts/check.mjs          the fast checks: npm run check
//   node scripts/check.mjs --sql    pgTAP tests (needs Docker and `npm run db:start`)
//   node scripts/check.mjs --pr     PR checks (CI sets PR_BODY, PR_LABELS, PR_TITLE and BASE_REF)
//   node scripts/check.mjs --e2e    Playwright on the built site, with time limits. E2E_PROJECT=light or dark runs one theme
//   node scripts/check.mjs --all    the fast checks, pgTAP and Playwright
import { spawn } from 'node:child_process'
import { appendFileSync, readFileSync, readdirSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { e2e } from './check-e2e.mjs'

const root = new URL('..', import.meta.url).pathname
const bin = (name) => join(root, 'node_modules/.bin', name)
const mode = process.argv[2] ?? '--fast'
const started = Date.now()

/** Runs a command and resolves with its exit code and output. It never rejects. A timeout kills a stuck command. */
function run(cmd, args, env = {}, timeoutMs = 0) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { cwd: root, env: { ...process.env, FORCE_COLOR: '0', ...env } })
    let out = ''
    let timedOut = false
    const timer = timeoutMs > 0 ? setTimeout(() => ((timedOut = true), child.kill('SIGKILL')), timeoutMs) : undefined
    child.stdout.on('data', (d) => (out += d))
    child.stderr.on('data', (d) => (out += d))
    child.on('error', (e) => resolve({ code: 1, out: String(e), timedOut }))
    child.on('close', (code) => (clearTimeout(timer), resolve({ code: code ?? 1, out, timedOut })))
  })
}

const row = (rule, check, ok, detail = '') => ({ rule, check, result: ok === 'skip' ? 'skip' : ok ? 'pass' : 'FAIL', detail })
const firstLine = (text) => text.split('\n').find((l) => l.trim() !== '')?.trim() ?? ''

async function tsc() {
  const r = await run(bin('tsc'), ['--noEmit', '-p', 'tsconfig.json'])
  const detail = r.code === 0 ? '' : firstLine(r.out)
  return ['S1', 'S3', 'F28'].map((id) => row(id, 'tsc --noEmit', r.code === 0, detail))
}

async function oxlint() {
  const r = await run(bin('oxlint'), ['-f', 'json'])
  let diags = []
  try {
    diags = JSON.parse(r.out.slice(r.out.indexOf('{'))).diagnostics
  } catch {
    return [row('-', 'oxlint', false, firstLine(r.out))]
  }
  const S5 = /(no-floating-promises|no-misused-promises|await-thenable|no-cycle)\)$/
  const ruleOf = (d) =>
    /^H3:/.test(d.help ?? '') ? 'H3' : /^(F2:|Layers:)/.test(d.help ?? '') ? 'F2' : S5.test(d.code) ? 'S5' : /^typescript\(/.test(d.code) ? 'S1'
      : /no-unused-vars/.test(d.code) ? 'S3' : '-'
  const at = (d) => `${d.filename}:${d.labels?.[0]?.span.line ?? 0} ${d.code}`
  return [['H3', 'import layers: @supabase/*'], ['F2', 'import layers: folders'], ['S1', 'typescript rules'], ['S3', 'no unused vars'], ['S5', 'promises and import loops'], ['-', 'other lint rules']]
    .map(([id, name]) => {
      const hits = diags.filter((d) => ruleOf(d) === id)
      return row(id, `oxlint ${name}`, hits.length === 0, hits.map(at).slice(0, 2).join(', '))
    })
}

/** H12: a sentence has at most 20 words, and no word from banned-words.txt. */
function textProblems(matches) {
  const banned = readFileSync(join(root, 'scripts/banned-words.txt'), 'utf8').split('\n').map((w) => w.trim().toLowerCase())
    .filter((w) => w !== '' && !w.startsWith('#'))
  const problems = []
  for (const m of matches) {
    const at = `${m.file}:${m.range.start.line + 1}`
    for (const sentence of m.text.split(/[.!?]+(?:\s|$)/)) {
      const words = sentence.match(/[\p{L}\p{N}'’-]+/gu) ?? []
      if (words.length > 20) problems.push(`${at} has a sentence of ${words.length} words`)
      const bad = words.find((w) => banned.includes(w.toLowerCase()))
      if (bad !== undefined) problems.push(`${at} uses "${bad}"`)
    }
  }
  return problems
}

async function astGrep() {
  const r = await run(bin('ast-grep'), ['scan', '--json=compact'])
  let matches = []
  try {
    matches = JSON.parse(r.out.slice(r.out.indexOf('[')))
  } catch {
    return [row('-', 'ast-grep', false, firstLine(r.out))]
  }
  const ids = readdirSync(join(root, 'rules')).filter((f) => f.endsWith('.yml')).map((f) => f.replace(/\.yml$/, '')).sort()
  return ids.map((id) => {
    const hits = matches.filter((m) => m.ruleId === id)
    const problems = id.startsWith('H12-') ? textProblems(hits) : hits.map((m) => `${m.file}:${m.range.start.line + 1}`)
    return row(id.split('-')[0], `ast-grep ${id.slice(id.indexOf('-') + 1)}`, problems.length === 0, problems.slice(0, 2).join(', '))
  })
}

/** Parses the RULE<TAB>check<TAB>result<TAB>detail lines of check-repo.sh. */
async function checkRepo(...args) {
  const r = await run('bash', [join(root, 'scripts/check-repo.sh'), ...args])
  const rows = r.out.split('\n').filter((l) => l.includes('\t')).map((l) => {
    const [rule = '-', check = '', result = '', detail = ''] = l.split('\t')
    return row(rule, `check-repo ${check}`, result === 'skip' ? 'skip' : result === 'pass', detail)
  })
  return rows.length > 0 ? rows : [row('-', `check-repo ${args.join(' ')}`, false, firstLine(r.out))]
}

async function vitest() {
  const out = join(mkdtempSync(join(tmpdir(), 'check-')), 'vitest.json')
  const r = await run(bin('vitest'), ['run', '--coverage', '--reporter=json', `--outputFile=${out}`])
  let report
  try {
    report = JSON.parse(readFileSync(out, 'utf8'))
  } catch {
    return [row('-', 'vitest unit tests', false, firstLine(r.out))]
  }
  const failed = report.testResults.filter((t) => t.status !== 'passed')
  const themes = report.testResults.filter((t) => t.name.endsWith('themes.test.ts'))
  const coverage = r.out.match(/ERROR: Coverage for .*/)?.[0] ?? ''
  return [
    row('-', 'vitest unit tests', failed.length === 0, failed.map((t) => t.name.replace(root, '')).join(', ')),
    row('F14', 'vitest themes.test.ts', themes.length > 0 && themes.every((t) => t.status === 'passed'), themes.length ? '' : 'no theme test'),
    row('F50', 'vitest coverage 90% lines', coverage === '', coverage),
  ]
}

/** Build once, then the checks that read dist/. */
async function buildAndSize() {
  const b = await run(bin('vite'), ['build', '--logLevel', 'error'])
  if (b.code !== 0) return [row('F46', 'vite build', false, firstLine(b.out))]
  const [size, dist] = await Promise.all([run(bin('size-limit'), ['--json']), checkRepo('--dist')])
  let entries = []
  try {
    entries = JSON.parse(size.out.slice(size.out.indexOf('[')))
  } catch {
    return [row('F46', 'size-limit', false, firstLine(size.out)), ...dist]
  }
  const kb = (n) => `${(n / 1000).toFixed(1)} kB`
  const rows = entries.map((e) => row('F46', `size-limit ${e.name}`, e.passed, `${kb(e.size)} of ${kb(e.sizeLimit)}`))
  const assets = join(root, 'dist/assets')
  const lazy = readdirSync(assets).filter((f) => f.endsWith('.js') && !f.startsWith('index-'))
  const big = lazy.map((f) => [f, gzipSync(readFileSync(join(assets, f))).length]).filter(([, n]) => n > 30 * 1000)
  rows.push(row('F46', 'lazy chunks 30 KB each', big.length === 0, big.length ? big.map(([f, n]) => `${f} ${kb(n)}`).join(', ') : `${lazy.length} lazy chunks`))
  return [...rows, ...dist]
}

/** pgTAP: locked_tables covers H2 H4 H6 H7 H8, and generic_roles covers H5. */
async function sql() {
  const tests = readdirSync(join(root, 'supabase/tests')).filter((f) => f.endsWith('.test.sql')).map((f) => `supabase/tests/${f}`)
  const r = await run(bin('supabase'), ['test', 'db', ...tests])
  // pg_prove prints "<file> .. ok", or "<file> .." followed by its "# Failed test" lines.
  const lines = r.out.split('\n')
  const fails = (file) => {
    const start = lines.findIndex((l) => new RegExp(`${file} \\.+`).test(l) && !l.startsWith('psql:'))
    if (start === -1) return firstLine(r.out) || 'no result'
    if (/ \.+ ok\s*$/.test(lines[start])) return ''
    const end = lines.findIndex((l, i) => i > start && /\.test\.sql \.+/.test(l) && !l.startsWith('psql:'))
    const part = lines.slice(start, end === -1 ? undefined : end).join('\n')
    return [...part.matchAll(/# Failed test \d+: "(.*)"/g)].map((m) => m[1]).join(', ') || firstLine(part)
  }
  const locked = fails('locked_tables.test.sql')
  const roles = fails('generic_roles.test.sql')
  return [
    ...['H2', 'H4', 'H6', 'H7', 'H8'].map((id) => row(id, 'pgTAP locked_tables', locked === '', locked)),
    row('H5', 'pgTAP generic_roles', roles === '', roles),
  ]
}

const fast = [tsc, oxlint, astGrep, () => checkRepo(), vitest, buildAndSize]
const browser = () => e2e(run, row, root)
const plan = { '--fast': fast, '--all': [...fast, sql, browser], '--sql': [sql], '--e2e': [browser], '--pr': [() => checkRepo('--pr')] }[mode]
if (plan === undefined) {
  console.error(`Unknown mode ${mode}. Use --fast, --all, --sql, --e2e or --pr.`)
  process.exit(2)
}

const rows = (await Promise.all(plan.map((check) => check()))).flat()
const width = Math.max(...rows.map((r) => r.check.length), 5)
const lines = [`${'Rule'.padEnd(6)}${'Check'.padEnd(width + 2)}Result`]
for (const r of rows) lines.push(`${r.rule.padEnd(6)}${r.check.padEnd(width + 2)}${r.result.padEnd(6)}${r.detail ? `${r.detail}` : ''}`)
const count = (result) => rows.filter((r) => r.result === result).length
const seconds = ((Date.now() - started) / 1000).toFixed(1)
const ciOnly = mode === '--fast' ? ', CI only: pgTAP (H2 H4 H5 H6 H7 H8), Playwright (npm run check:all), PR checks (P1 P2 P5 F15 H11 P7 P8 P9)' : ''
lines.push('', `${count('pass')} pass, ${count('FAIL')} fail, ${count('skip')} skip, in ${seconds} s${ciOnly}`)
console.log(lines.join('\n'))

if (process.env.GITHUB_STEP_SUMMARY) {
  const md = ['| Rule | Check | Result | Detail |', '|---|---|---|---|', ...rows.map((r) => `| ${r.rule} | ${r.check} | ${r.result} | ${r.detail.replaceAll('|', '\\|')} |`)]
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### ${mode.slice(2)} checks\n\n${md.join('\n')}\n\n${lines.at(-1)}\n`)
}
process.exit(count('FAIL') > 0 ? 1 : 0)
