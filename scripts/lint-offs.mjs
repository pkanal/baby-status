#!/usr/bin/env node
// P9 helper: prints each rule that .oxlintrc.json turns off now, but that main's .oxlintrc.json has on.
//   node scripts/lint-offs.mjs <main config file> <rules json file>
// The rules json file is the output of `oxlint --rules -f json`, which gives each rule its category.
// A rule is on in main when main sets it to a level other than off, or when its category is on in main
// and its plugin is in main's plugins. A rule that main never turned on can be off, for example a false
// hit in a category that this PR turns on.
import { readFileSync } from 'node:fs'

const [mainFile, rulesFile] = process.argv.slice(2)
const read = (file) => JSON.parse(readFileSync(file, 'utf8'))
const main = read(mainFile)
const head = read(new URL('../.oxlintrc.json', import.meta.url))
const known = read(rulesFile)

const isOff = (level) => {
  const l = Array.isArray(level) ? level[0] : level
  return l === 'off' || l === 0 || l === 'allow'
}
// "react/x" or "x" (an eslint rule) to its plugin scope and rule name, as `oxlint --rules` writes them.
const split = (name) => {
  const at = name.lastIndexOf('/')
  return at === -1 ? ['eslint', name] : [name.slice(0, at).replaceAll('-', '_'), name.slice(at + 1)]
}

/** Each place a config sets a rule: [scope, rule, level]. The scope is "root" or the override's files. */
function settings(config) {
  const out = Object.entries(config.rules ?? {}).map(([rule, level]) => ['root', rule, level])
  for (const o of config.overrides ?? []) {
    for (const [rule, level] of Object.entries(o.rules ?? {})) out.push([(o.files ?? []).join(','), rule, level])
  }
  return out
}

const mainSettings = settings(main)
const mainPlugins = new Set(['eslint', ...(main.plugins ?? []).map((p) => p.replaceAll('-', '_'))])
const onCategories = new Set(Object.entries(main.categories ?? {}).filter(([, l]) => !isOff(l)).map(([c]) => c))

function onInMain(rule) {
  if (mainSettings.some(([, r, level]) => r === rule && !isOff(level))) return true
  const [scope, name] = split(rule)
  const info = known.find((k) => k.scope === scope && k.value === name)
  return info !== undefined && mainPlugins.has(scope) && onCategories.has(info.category)
}

const offInMain = (scope, rule) => mainSettings.some(([s, r, level]) => s === scope && r === rule && isOff(level))
for (const [scope, rule, level] of settings(head)) {
  if (isOff(level) && !offInMain(scope, rule) && onInMain(rule)) console.log(`.oxlintrc.json: ${rule} off in ${scope}, on in main`)
}
