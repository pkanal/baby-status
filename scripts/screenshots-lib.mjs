// Plain functions for scripts/screenshots.mjs, with scripts/screenshots-lib.test.mjs.

/** The hidden marker that finds the one bot comment on a PR. */
export const marker = '<!-- baby-status-screenshots -->'

/** 'home.loading.dark.png' to { screen: 'home · loading', theme: 'dark' }. */
export function parseShot(file) {
  const [route = '', state = '', theme = ''] = file.replace(/\.png$/, '').split('.')
  return { screen: `${route} · ${state}`, theme }
}

/** Sorts each new PNG into changed, added or same, against main. A main PNG with no new one is removed. */
export function classify(news, mains, differs) {
  // differs(file, before, after) is true when the two PNGs are not the same.
  const out = { changed: [], added: [], same: [], removed: [] }
  for (const [file, png] of news) {
    const before = mains.get(file)
    if (before === undefined) out.added.push(file)
    else if (differs(file, before, png)) out.changed.push(file)
    else out.same.push(file)
  }
  out.removed = [...mains.keys()].filter((f) => !news.has(f))
  for (const list of Object.values(out)) list.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
  return out
}

/** P6 applies to a PR that changes one of these folders. */
export const isVisualPath = (path) => /^src\/(screens|features|ui|themes)\//.test(path)

/** P6: null when it passes, or the reason it fails. */
export function p6Problem(paths, changedCount, body) {
  if (!paths.some(isVisualPath)) return null
  if (changedCount > 0 || /No visual change:/.test(body)) return null
  return 'P6: this PR changes src/screens, src/features, src/ui or src/themes, but no screenshot changed. Add "No visual change:" and a reason to the PR body.'
}

const img = (url, alt) => `<img src="${url}" alt="${alt}" width="195">`

/** The comment: one table per changed screen, before on the left and after on the right. */
export function commentBody({ result, raw, prDir, mainDir = 'main' }) {
  const lines = [marker, '### Screenshots', '']
  const n = (list) => list.length
  lines.push(`${n(result.changed)} changed, ${n(result.added)} new, ${n(result.removed)} removed, ${n(result.same)} the same as \`main\`.`)
  const rows = [
    ...result.changed.map((f) => [f, img(`${raw}/${mainDir}/${f}`, 'before'), img(`${raw}/${prDir}/${f}`, 'after')]),
    ...result.added.map((f) => [f, 'new', img(`${raw}/${prDir}/${f}`, 'after')]),
    ...result.removed.map((f) => [f, img(`${raw}/${mainDir}/${f}`, 'before'), 'removed']),
  ]
  if (rows.length === 0) return [...lines, '', 'No screenshot changed.', ''].join('\n')
  const screens = new Map()
  for (const [file, before, after] of rows) {
    const { screen, theme } = parseShot(file)
    screens.set(screen, [...(screens.get(screen) ?? []), `| ${theme} | ${before} | ${after} |`])
  }
  for (const [screen, cells] of [...screens].sort(([a], [b]) => a.localeCompare(b))) {
    lines.push('', `#### ${screen}`, '', '| Theme | Before | After |', '|---|---|---|', ...cells.sort())
  }
  return lines.join('\n') + '\n'
}
