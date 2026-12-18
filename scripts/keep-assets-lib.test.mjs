import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { listName, mergeAssets, planAssets } from './keep-assets-lib.mjs'

describe('planAssets', () => {
  const list = { 'Setup-old.js': '2026-12-10', 'Setup-gone.js': '2026-12-01', 'index-same.js': '2026-11-01' }
  const plan = planAssets({
    list,
    oldFiles: ['Setup-old.js', 'Setup-gone.js', 'index-same.js'],
    newFiles: ['Setup-new.js', 'index-same.js'],
    today: '2026-12-17',
  })
  test('keeps an old file from the last 14 days', () => expect(plan.copy).toEqual(['Setup-old.js']))
  test('removes a file older than 14 days that is not in the build', () => expect(plan.remove).toEqual(['Setup-gone.js']))
  test('dates each file in the build today, and keeps the date of an old file', () =>
    expect(plan.list).toEqual({ 'Setup-new.js': '2026-12-17', 'Setup-old.js': '2026-12-10', 'index-same.js': '2026-12-17' }))
  test('keeps a file exactly 14 days old', () =>
    expect(planAssets({ list: { 'a.js': '2026-12-03' }, oldFiles: ['a.js'], newFiles: [], today: '2026-12-17' }).copy).toEqual(['a.js']))
  test('keeps an old file that the list does not name', () =>
    expect(planAssets({ list: {}, oldFiles: ['a.js'], newFiles: [], today: '2026-12-17' }).list).toEqual({ 'a.js': '2026-12-17' }))
})

const write = (dir, files) => {
  mkdirSync(dir, { recursive: true })
  for (const [name, body] of Object.entries(files)) writeFileSync(join(dir, name), body)
}

describe('mergeAssets', () => {
  test('copies kept files into dist, never over a new file, and writes the branch tree', () => {
    const root = mkdtempSync(join(tmpdir(), 'keep-assets-'))
    const [oldDir, distDir, outDir] = ['old', 'dist', 'out'].map((d) => join(root, d))
    write(join(oldDir, 'assets'), { 'Setup-old.js': 'old', 'Setup-gone.js': 'gone', 'index-same.js': 'old copy' })
    writeFileSync(join(oldDir, listName), JSON.stringify({ 'Setup-old.js': '2026-12-10', 'Setup-gone.js': '2026-12-01' }))
    write(join(distDir, 'assets'), { 'Setup-new.js': 'new', 'index-same.js': 'new copy' })

    mergeAssets({ oldDir, distDir, outDir, today: '2026-12-17' })

    const dist = join(distDir, 'assets')
    expect(readdirSync(dist).sort()).toEqual(['Setup-new.js', 'Setup-old.js', 'index-same.js'])
    expect(readFileSync(join(dist, 'index-same.js'), 'utf8')).toBe('new copy')
    expect(readFileSync(join(dist, 'Setup-old.js'), 'utf8')).toBe('old')
    expect(readdirSync(join(outDir, 'assets')).sort()).toEqual(['Setup-new.js', 'Setup-old.js', 'index-same.js'])
    expect(Object.keys(JSON.parse(readFileSync(join(outDir, listName), 'utf8')))).toEqual(['Setup-new.js', 'Setup-old.js', 'index-same.js'])
  })

  test('starts the list on the first deploy, when the branch has nothing', () => {
    const root = mkdtempSync(join(tmpdir(), 'keep-assets-'))
    write(join(root, 'dist', 'assets'), { 'a.js': 'a' })
    const plan = mergeAssets({ oldDir: join(root, 'none'), distDir: join(root, 'dist'), outDir: join(root, 'out'), today: '2026-12-17' })
    expect(plan.list).toEqual({ 'a.js': '2026-12-17' })
  })
})
