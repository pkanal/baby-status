# Checks

How CI checks each rule in `CLAUDE.md` (H, P, S) and `docs/frontend.md` (F). A **deterministic** check gives the same result on the same code every time, with no person in the loop.

Count: 83 rules. 73 have a fully deterministic check. 5 have a partly deterministic check. 5 are reviewer only.

## Tools

The fewest tools that cover the most rules. Each tool covers one kind of fact, and no two tools check the same thing.

| Tool | What it checks | Why this tool | Runs in |
|---|---|---|---|
| `tsc --noEmit` (TypeScript 7) | Types, strict mode, required props, unused code | Already needed. The native compiler is fast. | `check` |
| oxlint | Import layers, import loops, TypeScript rules, type-aware promise rules, React hook rules, `jsx-a11y` rules, the "correctness" and "suspicious" groups | One fast linter. The mockups already use it. Type-aware mode uses the pinned `oxlint-tsgolint` package. | `check` |
| ast-grep | Code patterns: `style=`, `className` in screens, `.from(`, `dark:`, raw colors, `#/` strings, lazy imports | Matches the syntax tree, so comments and strings in the wrong place give no false hits. Rules are short YAML files. It runs in well under a second. | `check` |
| `scripts/check-repo.sh` | Facts outside the code: git history, file lists, `package.json`, build output, PR labels and body | Plain shell and `git`. No dependency. | `check`, and `--pr` in CI |
| Vitest | Plain logic, theme files, coverage | Shares the Vite config. Fast in the `node` environment. | `check` |
| size-limit | Bundle budgets | Measures gzip size of build files, with no browser. | `check` |
| pgTAP | SQL rules from the Postgres catalog, and function behavior | The only way to test row level security and grants for real. | CI `sql` job |
| Playwright with axe and pixelmatch | Run-time rules on the built site: states, accessibility, tap targets, themes, requests, cache, screenshots | One browser run covers 25 rules. axe and pixelmatch are libraries inside it, not new tools. | CI `e2e-light` and `e2e-dark` jobs |

ast-grep replaces most `grep` lines, because it reads the code's structure. `check-repo.sh` keeps only the facts that are not code.

## One entry point

`npm run check` runs `scripts/check.mjs`. It runs the fast checks in parallel and prints one table by rule id:

```text
Rule  Check                         Result
H2    ast-grep no-table-access      pass
F5    ast-grep no-style-prop        FAIL  src/screens/Status.tsx:12
F46   size-limit main-chunk         pass  96 KB of 120 KB
...
61 pass, 1 fail, 14 run in CI only
```

- Each ast-grep rule file has the rule id in its name, for example `rules/F5-no-style-prop.yml`. So the runner maps each hit to a rule id.
- `npm run check` stays under 30 seconds: tsc, oxlint, ast-grep, the repo script, Vitest, build and size-limit. oxlint runs in type-aware mode there too, because it adds well under a second.
- Too slow for `check`, so CI only: pgTAP (needs a Postgres container), Playwright (needs a browser and a build), and the PR checks (need the PR's labels and body). `npm run check:all` runs pgTAP and Playwright locally too.

## CI jobs

One workflow, `pr.yml`. A first `changes` job reads the changed paths. Then these jobs run in parallel. Each job uses `scripts/check.mjs`, and each job writes its rows of the table to the GitHub job summary.

| Job | Runs | Skipped when | Time target |
|---|---|---|---|
| `rules` | the same checks as `npm run check` | only `docs/` changed | 1 min |
| `sql` | pgTAP on `supabase db start` | `supabase/` has no change | 2 min |
| `e2e-light`, `e2e-dark` | Playwright on the built site, one job per theme, and its screenshots | no change in `src/`, `e2e/`, `index.html` or the browser test scripts | 2 min |
| `e2e` | passes only if both theme jobs passed, then posts the screenshot comment for both themes | the same as the theme jobs | 45 s |
| `pr` | labels, work type paths, PR body sections, the issue title, the decisions log, new dependency lines, lint rules turned off | never | 15 s |

The wall time is the slowest theme job plus `e2e`, because `e2e` waits for both.

Branch protection requires `e2e`, not the 2 theme jobs. GitHub counts a skipped required check as passed. So `e2e` also runs when a theme job fails, times out or is cancelled, and then it fails. It skips only when the path filter finds no browser test paths, or on a label or body edit.

## Time limits on the browser run

A stuck wait fails fast with a message. It never hangs a local run or a CI job.

| Limit | Value | Set in |
|---|---|---|
| One test | 10 s | `playwright.config.ts` |
| One wait, click or page open | 3 s, 3 s, 5 s | `playwright.config.ts` |
| The build and the preview server start | 30 s | `playwright.config.ts` |
| The whole Playwright run | 120 s | `playwright.config.ts` |
| A hard stop on the process | 150 s | `scripts/check-e2e.mjs` |

`node scripts/check.mjs --e2e` adds 2 `Speed` rows to the table. One row fails when a test takes over 3 s. The other row fails when the run takes over 60 s locally, or over `E2E_BUDGET_S` seconds in CI. The reporter is `list`, never `html`, because the html reporter waits for Ctrl+C after a failure. Each theme job has its own limits, because each one starts Playwright once. The `playwright tests pass` row also fails when a test did not run, for example "297 of 340, 43 did not run". A test that skips itself on purpose counts as passed. `E2E_PROJECT=light` or `dark` runs one theme. Without it, both run.

## Screenshots on every PR

The owner wants screenshots of every visual change, with no manual step.

1. Each theme job visits each route in `e2e/states.ts` with fixture data. It saves one PNG for each route, state and theme, at 390 by 844 px. The states are `loading`, `empty`, `error` and `filled`. The themes are `light` and `dark`. The job saves its PNGs as a build artifact, also after a failed test.
2. Each screenshot is stable: a fixed clock, animations off, fonts loaded before the shot, and one pinned Playwright version on one pinned runner image.
3. After each deploy of `main`, the deploy workflow takes the same screenshots and stores them in `main/` on an orphan branch called `screenshots`.
4. On a PR, the `e2e` job downloads both artifacts, and pixelmatch compares each new PNG with the one in `main/`. The job keeps only the changed screenshots and the new ones.
5. The job pushes them to `pr/<number>/` on the `screenshots` branch. Then it posts or edits one comment by `github-actions[bot]`, found by a hidden marker. The comment has a table per changed screen: before on the left, after on the right. The images use `raw.githubusercontent.com` links, which work for free in a public repo.
6. Clean-up: the `screenshots` branch is one commit, amended and force-pushed each time, so its history never grows. When a PR closes, a small workflow deletes `pr/<number>/`. Each deploy replaces `main/`. A `concurrency` group serializes the pushes.
7. Fixtures take names only from `e2e/fixtures/names.ts` and emails only at `example.com`. So the screenshots in the public repo hold no personal details (H9).

Rule P6 makes this a check. A PR that changes `src/screens/`, `src/features/`, `src/ui/` or `src/themes/` produces at least one changed screenshot. Otherwise the PR body has "No visual change:" and a reason. The `e2e` job is a required check, so a failed screenshot job blocks the merge.

Time added: about 60 screenshots at 0.3 s each, a 5 s compare and a 10 s push and comment. Each theme job takes half of the screenshots. The compare, the push and the comment run once, in the `e2e` job.

A PR from a fork cannot push to the repo. For a fork PR, the `e2e` job skips the comment, and the images are in the artifacts of the theme jobs. v1 has no fork PRs.

## Rule table

### Hard rules (`CLAUDE.md`)

| Rule | Check | Tool | Catches | Deterministic |
|---|---|---|---|---|
| H1 | Changed migration files against `main` | `check-repo.sh` | A migration on `main` edited, renamed or deleted | yes |
| H2 | Call pattern ban, direct `select` test | ast-grep, pgTAP | `.from(`, `.storage`, `.channel(` in `src/`. A `/storage/v1/` address outside `src/data/photo.ts`, the only exception: it calls the Storage API for the 1 photo. A table that answers a direct read. | yes |
| H3 | Import ban, package deny-list | oxlint, `check-repo.sh` | `@supabase/*` imported outside `src/data/`. `@supabase/supabase-js` in `package.json`. | yes |
| H4 | Catalog query | pgTAP `locked_tables` | A public function without `security definer` or with another `search_path` | yes |
| H5 | Generic role test | pgTAP `generic_roles` | A listed function that runs for a removed person or a lower role. A public function missing from `function_roles.sql`. | yes |
| H6 | Catalog query | pgTAP `locked_tables` | `anon` can run a function other than the 3 open ones | yes |
| H7 | Catalog query, API schema list | pgTAP, `check-repo.sh` | A helper name in `public`. `private` in the exposed schemas in `config.jsonc`. | yes |
| H8 | Catalog query, direct `select` | pgTAP `locked_tables` | RLS off, a policy, a table privilege | yes |
| H9 | Regex on the diff, fixture name test | `check-repo.sh`, Vitest | Emails outside `example.com`, phone numbers, tokens. Fixture names outside `names.ts`. | partly |
| H10 | Regex on the diff | `check-repo.sh` | `*.supabase.co`, `sb_publishable_`, `sb_secret_`, `eyJ` tokens | yes |
| H11 | New packages against the PR body | `check-repo.sh --pr` | A new package with no line in "New dependencies" | partly |
| H12 | Text scan of JSX text and string props in `src/screens/`, `src/ui/`, `src/data/errors.ts` | ast-grep, `check-repo.sh` | A sentence over 20 words, a word from `banned-words.txt` | partly |
| H13 | Type test, call pattern ban | Vitest type test, ast-grep | A `track()` field typed as plain `string`. A Honeycomb call outside `track.ts`. | partly |
| H14 | Commit author emails | `check-repo.sh` | An author email outside `users.noreply.github.com` | yes |
| H15 | None | reviewer | A new part that an existing part already covers | no |

### PR rules

| Rule | Check | Tool | Catches | Deterministic |
|---|---|---|---|---|
| P1 | PR body regex | `check-repo.sh --pr` | No `Closes #N` at the start | yes |
| P2 | PR body sections and length | `check-repo.sh --pr` | A missing or empty "What changed", "Screenshots", "How to test", "Done when" or "New dependencies". Over 150 words above the Agent notes. | yes |
| P3 | Branch protection on `main` | GitHub branch rules | A direct push or a merge without passing checks | yes |
| P4 | None | reviewer | Work the issue did not ask for, "Done when" not met | no |
| P5 | Labels and changed paths | `check-repo.sh --pr` | Zero or 2 type labels. Files outside the label's paths. A `tooling` PR that changes `.oxlintrc.json` or `rules/` can edit existing `feature` files, but cannot add one. | yes |
| P6 | Changed screenshot count, PR body line | Playwright, pixelmatch | A visual PR with no changed screenshot and no "No visual change:" line | yes |
| P7 | PR title against the issue title, from `gh issue view` | `check-repo.sh --pr` | A PR title that differs from the title of the issue in `Closes #N` | yes |
| P8 | "Decisions changed" in the PR body, changed paths | `check-repo.sh --pr` | No "Decisions changed" above the Agent notes. A section that is not "None" in a PR that does not change `docs/decisions.md`. | yes |
| P9 | Added lines in the diff, `.oxlintrc.json` against `main`, PR labels | `check-repo.sh --pr`, `lint-offs.mjs` | A new `oxlint-disable` or `eslint-disable` comment in code. A rule set to `"off"` or `0` that `main` runs, by name or by its category (from `oxlint --rules`). A rule that `main` never ran can be off. The `lint-exception` label skips the check. | yes |

### Style rules

| Rule | Check | Tool | Catches | Deterministic |
|---|---|---|---|---|
| S1 | Strict compile, lint rules | tsc, oxlint | `any`, `@ts-ignore`, `!` non-null assertions | yes |
| S2 | Line count | `check-repo.sh` | A file over 200 lines | yes |
| S3 | `noUnusedLocals`, `noUnusedParameters`, `no-unused-vars` | tsc, oxlint | Unused variables, imports, parameters | yes |
| S4 | Comment pattern | ast-grep | `TODO` without `(#N)` | yes |
| S5 | `typescript/no-floating-promises`, `typescript/no-misused-promises`, `typescript/await-thenable`, `import/no-cycle` | oxlint | A promise that nobody awaits or handles, a promise where a plain value goes, `await` on a value that is not a promise, an import loop | yes |

### Front-end rules (`docs/frontend.md`)

| Rule | Check | Tool | Catches | Deterministic |
|---|---|---|---|---|
| F1 | Export count in screen files | ast-grep | A screen file with 2 or more exports | yes |
| F2 | Import ban | oxlint | A part that imports `features`, `data`, `screens`, `app` or `track` | yes |
| F3 | Prop type pattern | ast-grep | A `boolean` prop on a part outside the allow-list | yes |
| F4 | None | reviewer | Prop drilling past 2 levels | no |
| F52 | None | reviewer | A new part for a look that a variant of an existing part can give | no |
| F53 | Attribute ban | ast-grep | `aria-hidden` in `src/ui/` outside `Emoji.tsx`. A person reads whether content goes in as children. | partly |
| F54 | Import ban | ast-grep | The Card, Alert or Label base file imported outside its shared part | yes |
| F5 | JSX attribute ban | ast-grep | `style=` in `src/` | yes |
| F6 | JSX attribute ban | ast-grep | `className` in `src/screens/`, `src/features/`, `src/app/` | yes |
| F7 | Prop type pattern | ast-grep | `className` in a part's props | yes |
| F8 | String and CSS pattern | ast-grep | Hex, `rgb()`, `hsl()`, `oklch()` outside `src/themes/`. Palette colors anywhere. | yes |
| F9 | Class pattern | ast-grep | `-[` arbitrary values in `src/ui/` | yes |
| F10 | File list, CSS pattern | `check-repo.sh` | Another CSS file. `@font-face` elsewhere. | yes |
| F11 | Class pattern | ast-grep | Gradient, blur and soft shadow classes | yes |
| F12 | Import ban, attribute check | ast-grep | The base Button imported elsewhere, or used without `noShadow` | yes |
| F13 | Computed font size | Playwright | An input under 16 px | yes |
| F14 | Token sets of each theme file | Vitest `themes.test.ts` | A missing token, an extra rule, a name not in `names.ts`, a plain value that differs from its derived color | yes |
| F15 | Changed paths of a theme PR | `check-repo.sh --pr` | A theme PR that touches other files | yes |
| F16 | Class pattern | ast-grep | `dark:` in `src/` | yes |
| F17 | Call and string pattern | ast-grep | `prefers-color-scheme` or `data-theme` in `src/` | yes |
| F18 | Dark and light color scheme runs | Playwright | A wrong or late `data-theme` | yes |
| F19 | Package deny-list | `check-repo.sh` | A theme or CSS-in-JS package | yes |
| F20 | Built `index.html`, page color of each theme | Playwright, Vitest `themes.test.ts` | A missing `theme-color` tag for a scheme. A tag or manifest color that is not the page color. | yes |
| F21 | Call pattern, package deny-list | ast-grep, `check-repo.sh` | `fetch(` outside `rpc.ts`, `photo.ts` and `track.ts` | yes |
| F22 | Import count | ast-grep | A screen with a third hook from `features` | yes |
| F23 | Call pattern, package deny-list | ast-grep, `check-repo.sh` | `createContext` outside `src/app/`. A state library. | yes |
| F24 | Plain function test, fake clock run | Vitest, Playwright | A call other than `check_status()` on the timer. A call in a hidden tab. | yes |
| F25 | Request count after a write | Playwright | No `get_status()`, or more than one | yes |
| F26 | Local storage after sign-out and `no_access` | Playwright | A saved status left behind | yes |
| F27 | JSX element ban, import ban | ast-grep | A raw `<input>`, or the base Input used outside the 4 parts | yes |
| F28 | Required props | tsc | `Field` without `label`, `type` or `autoComplete` | yes |
| F29 | Member pattern | ast-grep | `.message` shown in a screen or hook | yes |
| F30 | Slow fake response, double tap | Playwright | An enabled button while sending, or 2 requests | yes |
| F31 | State matrix, route coverage | Playwright, Vitest | A route with no entry in `states.ts`. A state with no `data-part`. | yes |
| F32 | Offline run | Playwright | No saved stage, or no `ErrorBox`, with the network off | yes |
| F33 | Box sizes | Playwright | A button, link or input under 44 by 44 px | yes |
| F34 | `scrollWidth` at 320 px | Playwright | Sideways scroll | yes |
| F35 | Box widths | Playwright | A full-width `Button` narrower than its container | yes |
| F36 | axe scan per state and theme | Playwright with axe | Missing labels and names, bad `aria`, contrast under 4.5 to 1 | yes |
| F37 | Tab through, dialog open and close | Playwright | No focus ring. Focus not moved into a dialog or not given back. | yes |
| F38 | Attribute | Playwright | No `aria-live="polite"` on the stage card | yes |
| F39 | None | reviewer | Meaning by color alone | no |
| F40 | Call pattern, package deny-list | ast-grep, `check-repo.sh` | `history.pushState`, a router package | yes |
| F41 | String pattern | ast-grep | A `#/` string outside `routes.ts` | yes |
| F42 | Address bar, storage and requests after join | Playwright | The secret left anywhere | yes |
| F43 | Cache Storage and precache list | Playwright | A cached `/rest/v1/`, `/auth/v1/` or `/storage/v1/` URL | yes |
| F44 | Built manifest | Playwright | A `name` or `short_name` that is not the fixed value | yes |
| F45 | Import pattern | ast-grep | A direct import of `Setup`, `People` or `Install` | yes |
| F46 | Gzip sizes | size-limit | A chunk or the first load over budget | yes |
| F47 | Request log | Playwright | A request to any other origin | yes |
| F48 | Built `index.html` and CSS | Playwright | No font preload, no `font-display: swap` | yes |
| F49 | Build file list, package deny-list | `check-repo.sh` | An image outside the icons, an icon-font package | yes |
| F50 | Coverage thresholds | Vitest | Plain function files under 90% line coverage | yes |
| F51 | Screenshot set, fixture names | Playwright, Vitest | A route, state or theme with no screenshot. A fixture name outside `names.ts`. | yes |

## What a person still reads

Reviewer only, 5 rules. Each one needs judgment:

1. **H15.** A new part is needed, and no existing part does the job.
2. **P4.** The PR does what the issue asks, and nothing more.
3. **F4.** No prop drilling past 2 levels.
4. **F39.** Color never carries meaning alone.
5. **F52.** A new look is a variant of an existing part, not a new part.

Partly deterministic, 5 rules. CI catches the clear cases, and a person reads the rest:

1. **H9.** The regex finds emails, phones and keys. A person still reads new text for real names, places and dates.
2. **H11.** CI finds a new package with no line. A person reads whether the reason is good.
3. **H12.** CI finds long sentences and banned words. A person reads whether the text is clear.
4. **H13.** Types block personal fields in `track()`. A person reads the values that SQL passes to `private.log_event`.
5. **F53.** CI finds `aria-hidden` outside `Emoji.tsx`. A person reads whether new content goes in as children, not as a new prop.

## Path to auto-approval

Later, not v1. Auto-approval means a bot approval. A person still merges, until the owner decides otherwise. These conditions must all be true before a PR can auto-approve:

1. Every job that ran passes: `rules`, `e2e`, `pr` and `sql`. `e2e` covers the 2 theme jobs.
2. The PR has the `feature` label. `tooling` PRs never auto-approve at first, because they change shared parts or the checks themselves.
3. Every changed file is in `src/screens/`, `src/features/`, `src/app/routes.ts`, `src/app/screens.ts`, `e2e/states.ts` or `e2e/fixtures/`, or is a test of those files. No `supabase/`, no `package.json`, no lock file, no `.github/`, no `scripts/`, no `rules/`, no config file.
4. The diff has fewer than 300 changed lines.
5. The screenshot comment exists. The owner reads it. If the screens are right, the owner adds the `looks-good` label. This covers P4, F4 and F39 for small feature PRs, so the owner can approve from the comment alone.

Only then does the bot approve.
