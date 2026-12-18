#!/usr/bin/env node
// Old assets/ files on the orphan `deployed-assets` branch (#29, docs/architecture.md, Deploy).
//   node scripts/keep-assets.mjs --merge   after `npm run build`: copy the kept old files into dist/assets/,
//                                          and write the new branch tree to deployed-assets-out/
//   node scripts/keep-assets.mjs --push    after the Pages deploy works: push deployed-assets-out/ to the branch
// Each deploy replaces the whole Pages site. Vite puts a hash in each file name, so an old file never
// replaces a new one. The branch is one commit with no parent, so its history never grows.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { listName, mergeAssets } from './keep-assets-lib.mjs'

const mode = process.argv[2] ?? ''
const branch = 'deployed-assets'
const outDir = 'deployed-assets-out'
// The branch sha that --merge read. --push leases on it, so it never pushes over a deploy it did not see.
const baseFile = join(outDir, 'base-sha')
const bot = { GIT_AUTHOR_NAME: 'github-actions[bot]', GIT_AUTHOR_EMAIL: '41898282+github-actions[bot]@users.noreply.github.com' }
const index = join(mkdtempSync(join(tmpdir(), 'assets-')), 'index')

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

function merge() {
  const sha = fetchBranch()
  const oldDir = mkdtempSync(join(tmpdir(), 'old-assets-'))
  if (sha !== '') execFileSync('tar', ['-x', '-C', oldDir], { input: git(['archive', sha]), maxBuffer: 1 << 28 })
  const today = new Date().toISOString().slice(0, 10)
  const plan = mergeAssets({ oldDir, distDir: 'dist', outDir, today })
  writeFileSync(baseFile, sha)
  console.log(sha === '' ? `No ${branch} branch yet. This deploy starts it.` : `Old files kept: ${plan.copy.length}. Old files removed: ${plan.remove.length}.`)
}

function push() {
  const sha = readFileSync(baseFile, 'utf8').trim()
  if (fetchBranch() !== sha) throw new Error(`${branch} moved after --merge read it. Run the deploy again.`)
  git(['read-tree', '--empty'])
  const files = [listName, ...readdirSync(join(outDir, 'assets')).map((f) => `assets/${f}`)]
  for (const path of files) {
    const blob = git(['hash-object', '-w', '--stdin'], { input: readFileSync(join(outDir, path)) }).toString().trim()
    git(['update-index', '--add', '--cacheinfo', `100644,${blob},${path}`])
  }
  const tree = text(['write-tree'])
  if (sha !== '' && tree === text(['rev-parse', `${sha}^{tree}`])) {
    console.log(`${branch} has no change.`)
    return
  }
  const commit = text(['commit-tree', tree, '-m', `Assets of the deploy of ${process.env.GITHUB_SHA ?? 'a local build'}`])
  git(['push', `--force-with-lease=refs/heads/${branch}:${sha}`, 'origin', `${commit}:refs/heads/${branch}`], { stdio: 'pipe' })
  console.log(`Pushed ${files.length - 1} files to ${branch}.`)
}

if (mode === '--merge') merge()
else if (mode === '--push') push()
else {
  console.error('Use --merge or --push.')
  process.exit(1)
}
