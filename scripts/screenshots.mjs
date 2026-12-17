#!/usr/bin/env node
// Screenshots on the orphan `screenshots` branch (docs/checks.md, Screenshots on every PR).
//   node scripts/screenshots.mjs --pr     compare screens-out/ with main/, push changes to pr/<n>/, post one comment, check P6
//   node scripts/screenshots.mjs --main   replace main/ with screens-out/, after a deploy
//   node scripts/screenshots.mjs --close  delete pr/<n>/, after the PR closes
// The branch is always one commit with no parent, so its history never grows. Each push uses
// --force-with-lease and tries again on a race, so two runs never overwrite each other.
import { execFileSync } from 'node:child_process'
import { appendFileSync, existsSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { classify, commentBody, marker, p6Problem } from './screenshots-lib.mjs'

const mode = process.argv[2] ?? ''
const shots = 'screens-out'
const branch = 'screenshots'
const { GITHUB_REPOSITORY: repo = '', GITHUB_TOKEN: token = '', PR_NUMBER: pr = '', BASE_REF: base = 'main' } = process.env
const bot = { GIT_AUTHOR_NAME: 'github-actions[bot]', GIT_AUTHOR_EMAIL: '41898282+github-actions[bot]@users.noreply.github.com' }
const index = join(mkdtempSync(join(tmpdir(), 'shots-')), 'index')

const git = (args, opts = {}) =>
  execFileSync('git', args, { env: { ...process.env, ...bot, GIT_COMMITTER_NAME: bot.GIT_AUTHOR_NAME, GIT_COMMITTER_EMAIL: bot.GIT_AUTHOR_EMAIL, GIT_INDEX_FILE: index }, maxBuffer: 1 << 28, ...opts })
const text = (args) => git(args).toString().trim()

/** The sha of the remote branch, or '' when it does not exist yet. */
function fetchBranch() {
  try {
    git(['fetch', '--no-tags', '--depth=1', 'origin', `+refs/heads/${branch}:refs/remotes/origin/${branch}`], { stdio: 'pipe' })
    return text(['rev-parse', `refs/remotes/origin/${branch}`])
  } catch {
    return ''
  }
}

/** The PNGs under one folder of a commit. */
function readDir(sha, dir) {
  const files = new Map()
  if (sha === '') return files
  for (const path of text(['ls-tree', '-r', '--name-only', sha, `${dir}/`]).split('\n').filter(Boolean)) {
    files.set(path.slice(dir.length + 1), git(['show', `${sha}:${path}`]))
  }
  return files
}

/** Replaces one folder of the branch with these files, and pushes one new parentless commit. */
function publish(dir, files, message) {
  for (let attempt = 1; ; attempt++) {
    const sha = fetchBranch()
    if (sha === '' && files.size === 0) return ''
    git(sha === '' ? ['read-tree', '--empty'] : ['read-tree', sha])
    git(['rm', '--cached', '-r', '-q', '--ignore-unmatch', `${dir}/`])
    for (const [name, png] of files) {
      const blob = git(['hash-object', '-w', '--stdin'], { input: png }).toString().trim()
      git(['update-index', '--add', '--cacheinfo', `100644,${blob},${dir}/${name}`])
    }
    const tree = text(['write-tree'])
    if (sha !== '' && tree === text(['rev-parse', `${sha}^{tree}`])) return sha
    const commit = text(['commit-tree', tree, '-m', message])
    try {
      git(['push', `--force-with-lease=refs/heads/${branch}:${sha}`, 'origin', `${commit}:refs/heads/${branch}`], { stdio: 'pipe' })
      return commit
    } catch (e) {
      if (attempt >= 5) throw e
      console.log(`The ${branch} branch moved. Try ${attempt + 1} of 5.`)
    }
  }
}

function readShots() {
  if (!existsSync(shots)) return new Map()
  return new Map(readdirSync(shots).filter((f) => f.endsWith('.png')).sort().map((f) => [f, readFileSync(join(shots, f))]))
}

async function differs(a, b) {
  const { PNG } = await import('pngjs')
  const { default: pixelmatch } = await import('pixelmatch')
  const [x, y] = [PNG.sync.read(a), PNG.sync.read(b)]
  if (x.width !== y.width || x.height !== y.height) return true
  return pixelmatch(x.data, y.data, null, x.width, x.height, { threshold: 0.1 }) > 0
}

async function github(method, path, body) {
  const res = await fetch(`https://api.github.com${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
  if (!res.ok) throw new Error(`GitHub ${method} ${path}: ${res.status} ${await res.text()}`)
  return res.json()
}

/** Posts the comment, or edits the one that has the marker. */
async function upsertComment(body) {
  for (let page = 1; page <= 10; page++) {
    const list = await github('GET', `/repos/${repo}/issues/${pr}/comments?per_page=100&page=${page}`)
    const mine = list.find((c) => c.user?.login === 'github-actions[bot]' && c.body?.includes(marker))
    if (mine !== undefined) return github('PATCH', `/repos/${repo}/issues/comments/${mine.id}`, { body })
    if (list.length < 100) break
  }
  return github('POST', `/repos/${repo}/issues/${pr}/comments`, { body })
}

async function prMode() {
  const news = readShots()
  const mains = readDir(fetchBranch(), 'main')
  const diffs = new Map()
  for (const [f, png] of news) if (mains.has(f)) diffs.set(f, await differs(mains.get(f), png))
  const result = classify(news, mains, (f) => diffs.get(f) === true)
  const changed = [...result.changed, ...result.added]
  console.log(`${result.changed.length} changed, ${result.added.length} new, ${result.removed.length} removed, ${result.same.length} the same.`)

  if (process.env.FORK !== 'true') {
    const dir = `pr/${pr}`
    const sha = publish(dir, new Map(changed.map((f) => [f, news.get(f)])), `Screenshots for PR ${pr}`)
    const body = commentBody({ result, raw: `https://raw.githubusercontent.com/${repo}/${sha}`, prDir: dir })
    await upsertComment(body)
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, body.replace(marker, ''))
  }

  const paths = text(['diff', '--name-only', `origin/${base}...HEAD`]).split('\n').filter(Boolean)
  const problem = p6Problem(paths, changed.length, process.env.PR_BODY ?? '')
  if (problem !== null) {
    console.error(problem)
    process.exit(1)
  }
}

if (mode === '--pr') await prMode()
else if (mode === '--main') publish('main', readShots(), 'Screenshots of main')
else if (mode === '--close') publish(`pr/${pr}`, new Map(), `Remove the screenshots of PR ${pr}`)
else {
  console.error('Use --pr, --main or --close.')
  process.exit(2)
}
