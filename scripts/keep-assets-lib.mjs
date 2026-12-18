// Keeps the assets/ files of earlier deploys, so a page that opened before a deploy still finds its files (#29).
// The list maps each kept file name to the date of the last deploy whose build had it.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export const keepDays = 14
export const listName = 'assets.json'

const dayMs = 24 * 60 * 60 * 1000

/**
 * Decides which old files to keep. A file in the new build is always kept, with today's date.
 * An old file stays while its last deploy is at most `days` days before today.
 * @param {{ list: Record<string, string>, oldFiles: string[], newFiles: string[], today: string, days?: number }} input
 */
export function planAssets({ list, oldFiles, newFiles, today, days = keepDays }) {
  const fresh = new Set(newFiles)
  const next = Object.fromEntries(newFiles.map((f) => [f, today]))
  const copy = []
  const remove = []
  for (const file of oldFiles) {
    if (fresh.has(file)) continue
    const last = list[file] ?? today
    const age = (Date.parse(today) - Date.parse(last)) / dayMs
    if (age > days) remove.push(file)
    else {
      copy.push(file)
      next[file] = last
    }
  }
  const sorted = Object.fromEntries(Object.entries(next).sort(([a], [b]) => (a < b ? -1 : 1)))
  return { copy: copy.sort(), remove: remove.sort(), list: sorted }
}

const filesIn = (dir) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).filter((d) => d.isFile()).map((d) => d.name) : [])

/**
 * Copies the kept old files into distDir/assets, and never over a new file.
 * Then it writes the tree of the deployed-assets branch to outDir: assets/ and the list.
 * oldDir holds that branch as it was: assets/ and the list, or nothing on the first deploy.
 * @param {{ oldDir: string, distDir: string, outDir: string, today: string }} dirs
 */
export function mergeAssets({ oldDir, distDir, outDir, today }) {
  const listPath = join(oldDir, listName)
  const list = existsSync(listPath) ? JSON.parse(readFileSync(listPath, 'utf8')) : {}
  const newAssets = join(distDir, 'assets')
  const plan = planAssets({ list, oldFiles: filesIn(join(oldDir, 'assets')), newFiles: filesIn(newAssets), today })
  mkdirSync(newAssets, { recursive: true })
  for (const file of plan.copy) {
    const target = join(newAssets, file)
    if (!existsSync(target)) copyFileSync(join(oldDir, 'assets', file), target)
  }
  const outAssets = join(outDir, 'assets')
  mkdirSync(outAssets, { recursive: true })
  for (const file of Object.keys(plan.list)) copyFileSync(join(newAssets, file), join(outAssets, file))
  writeFileSync(join(outDir, listName), `${JSON.stringify(plan.list, null, 2)}\n`)
  return plan
}
