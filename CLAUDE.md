# CLAUDE.md

Rules for every coding agent in this repo. Read all of it before you change code.

## What this is

A free "is the baby here yet?" status page. Parents move a stage ("Waiting", "At the hospital", "Baby is here!"), and guests see it on their phones. Each family copies this public repo and runs it on its own free GitHub Pages site and its own free Supabase project.

Docs in the repo:

- `docs/architecture.md`: data model, SQL functions, roles, sign-in, refresh rule, PWA.
- `docs/code-structure.md`: repo tree, layers, shared parts, SQL layout, work types, speed.
- `docs/frontend.md`: front-end rules F1 to F54, themes, page load budgets.
- `docs/decisions.md`: the product and architecture decisions, with dates, newest last.
- `docs/checks.md`: the check for every rule, the `rules` CI job, the path to auto-approval.

If a doc and the code disagree, stop and say so in the PR. Do not guess.

## Commands

```sh
npm ci              # install
npm run dev         # local dev server
npm run check       # before every PR: all fast checks, prints a pass/fail table by rule id
npm run check:all   # check + SQL tests + Playwright (needs Docker and the Playwright browser)
npm run e2e         # Playwright only: screen states, axe, tap targets, themes, screenshots
npm run db:start    # local database only (supabase db start, needs Docker)
npm run db:reset    # apply all migrations and supabase/seed.sql
npm run db:test     # all pgTAP tests in supabase/tests/
npx supabase test db supabase/tests/locked_tables.test.sql   # the locked-tables test only
npm run db:types    # regenerate src/data/database.types.ts
```

`npm run check` runs every check that CI runs, except the SQL tests, Playwright and the PR checks. If Docker or the browser is not available, say so in the PR. CI runs them.

## Ticket process

1. One GitHub issue is one ticket. Work only on what the issue asks.
   - The issue follows `.github/ISSUE_TEMPLATE/ticket.md`. The top part is for people, in at most 150 words: "What and why", "Screens", "Done when" and "Out of scope".
   - "Screens" shows the design images for the screens and states that the issue builds. A tooling issue says "No screens:" and a reason.
   - One collapsed "Agent notes" block at the end holds "Steps", "Screen specs", "Data and functions", "Tests" and "Docs to read".
   - "Screen specs" gives, for each screen: the route, the parts from `src/ui/` from top to bottom with their variants, the layout part that holds each one, the exact text, and each state with its `e2e/states.ts` entry.
   - The design images are the target. If the code cannot match an image with the existing parts, say so in the PR.
2. Each issue and each PR has exactly one type label: `tooling` or `feature`. `docs/code-structure.md` lists the paths of each type.
3. A `feature` PR can change existing front-end code that the feature needs, for example a fix in a part in `src/ui/`. Split out a `tooling` PR only for CI, scripts, rules, root config, or a new part. Do not hold a feature for a small fix that it needs.
4. One branch per PR, named `<issue-number>-<short-slug>`, cut from the newest `main`.
5. The PR body follows `.github/pull_request_template.md`. The top part is for people. One collapsed "Agent notes" block at the end holds the detail:
   - `Closes #<issue-number>`.
   - "What changed": 1 to 3 plain sentences. Say what a person can see or do now, not which files changed.
   - "Screenshots": before and after images, light and dark. Or "No visual change:" and a reason.
   - "How to test": at most 3 steps.
   - "Decisions changed": "None", or one line per decision that the PR changes. A changed decision also goes in `docs/decisions.md`.
   - "Decisions for you": only if the maintainer must choose something. At most 3 numbered questions.
   - The people part has at most 150 words, not counting image markup.
   - `<details><summary>Agent notes</summary>`: "Done when", results, points for the reviewer, "New dependencies", follow-ups.
6. Agents never merge a PR. Agents never push to `main`. A maintainer reviews and merges.
7. If the issue is unclear or too big, ask in the issue. Do not widen the scope.

## Hard rules

Each rule is pass or fail. `docs/checks.md` names the check for each one.

- **H1.** Every database change is a new file in `supabase/migrations/`. Never edit a migration that is on `main`.
- **H2.** The front end never reads or writes a table. No `.from(`, `.storage` or `.channel(` in `src/`. SQL functions run only through `rpc()` in `src/data/rpc.ts`. `src/data/photo.ts` is the only exception. It calls the Storage API for the 1 photo, with plain `fetch`. No other file holds a `/storage/v1/` address.
- **H3.** Only `src/data/` imports a `@supabase/*` package. v1 uses `@supabase/auth-js` only.
- **H4.** Every function in the `public` schema is `security definer` with `set search_path = ''`.
- **H5.** Every member function starts with `private.require_role('<role>')`, and `supabase/tests/function_roles.sql` lists its minimum role. Only `ping`, `setup_open`, `check_email`, `claim_setup`, `join` and `photo_role_ok` skip it. `photo_role_ok` returns false where the others raise `no_access`.
- **H6.** Each function revokes `execute` from `public` and `anon`, then grants it to `authenticated`. Only `ping`, `setup_open` and `check_email` are open to `anon`.
- **H7.** Internal helpers (role checks, `log_event`) live in the `private` schema. The API does not expose it.
- **H8.** Every table has row level security on and no policies. `anon` and `authenticated` have no table privileges.
- **H9.** No secrets and no personal details in code, tests, fixtures, seeds, commits or issues. Emails use `example.com`. Names come from `e2e/fixtures/names.ts` and `supabase/seed.sql`, which hold made-up names only.
- **H10.** No Supabase URL or key in the code. They come from `import.meta.env`, set from repository variables.
- **H11.** A new dependency has one line in the "New dependencies" section of the PR's Agent notes, with a reason.
- **H12.** User-facing text: each sentence has at most 20 words, and no word from `scripts/banned-words.txt`. Use active voice and common words.
- **H13.** Telemetry goes only through `track()` in `src/lib/track.ts` and `private.log_event` in SQL. Event fields are numbers, booleans or fixed string values. Events never hold emails, names, note text, ids, the link secret, codes or tokens.
- **H14.** Commits use the GitHub noreply email.
- **H15.** Reuse a part in `src/ui/` before you add one. If a variant of an existing part gives the look, add the variant instead (F52). A new part needs a reason in the PR.

PR rules:

- **P1.** The PR body starts with `Closes #<issue-number>`.
- **P2.** The PR body has "What changed", "Screenshots" and "How to test" on top, each filled in, in at most 150 words. The Agent notes block has "Done when" and "New dependencies".
- **P3.** Agents never merge and never push to `main`. Branch protection enforces it.
- **P4.** The PR does what the issue asks, and nothing more.
- **P5.** The PR has exactly one type label, and its files match that type. Otherwise CI fails with "Split this PR: tooling and feature changes go in separate PRs."
- **P6.** A PR that changes `src/screens/`, `src/features/`, `src/ui/` or `src/themes/` changes at least one screenshot. If it has no visual change, the PR body says "No visual change:" and a reason. CI posts the before and after screenshots in one PR comment. Until the browser checks issue merges, the PR author takes the screenshots, pushes them to the `screenshots` branch and links them in "Screenshots".
- **P7.** The PR title is the title of the issue it closes. If the scope changes, update the issue title and body first. Otherwise CI fails.
- **P8.** The PR body has "Decisions changed" above the Agent notes. It says "None", or the PR also changes `docs/decisions.md`. Otherwise CI fails.
- **P9.** A PR never turns a lint rule off. CI fails a PR that adds an `oxlint-disable` or `eslint-disable` comment, or sets a rule to `"off"` in `.oxlintrc.json` that is on in `main`, by name or by its category. A PR that turns a category on can turn off a rule of that category that `main` never ran, for a false hit, with a reason in the PR. Only the owner can allow more, with the `lint-exception` label. Fix the code instead.

Front-end rules F1 to F54 in `docs/frontend.md` are hard rules too. The ones agents break most:

- No `style=` in `src/`. No `className` in `src/screens/`, `src/features/` or `src/app/`. Screens compose parts only (F5, F6).
- Colors come from theme tokens only. No `dark:` classes. A new theme is one file in `src/themes/` (F8, F14, F16).
- The 30-second refresh calls only `check_status()`, and only while the tab is visible (F24).
- The service worker never caches Supabase calls (F43).
- One part for each kind of thing. A new look is a variant, and content goes in as children: one `Button`, `Panel` for every card, `Callout` for every box, `FieldFrame` for every field, `Emoji` for every emoji (F52 to F54).

## Speed

These are targets. A PR that misses one says so.

- `npm run check` finishes in under 30 seconds on a laptop, after install.
- PR CI finishes in under 3 minutes, wall time.
- Bundle budgets are in `docs/frontend.md` (F46). `size-limit` fails the PR over budget.
- Unit tests use no network, no database and no real timers.
- Use only the chosen tools: Vite, Vitest, `tsc`, oxlint, ast-grep, size-limit, pgTAP, Playwright. No Jest, no Babel, no ESLint. Babel as a dependency of a build plugin is OK, but our code never runs through it.

## Style

- **S1.** TypeScript `strict` is on. No `any`, no `@ts-ignore`, no `!` non-null assertions.
- **S2.** A file has at most 200 lines. Generated files and base files in `src/components/ui/` are exempt.
- **S3.** No unused variables, imports or parameters.
- **S4.** A `TODO` comment names an issue: `TODO(#12)`.
- **S5.** Every promise is awaited or handled, and no module imports itself through a loop. oxlint also runs its "suspicious" group.

Guidance, not checked: names say what a thing is (`usePeople`, not `helpers`). Comments say why, not what. SQL uses lowercase keywords and `snake_case`.

## Testing

- A new or changed SQL function gets a pgTAP test in `supabase/tests/` for each rule it enforces, for example the last parent. The generic tests already cover sign-in, removed callers and roles.
- Logic with a branch goes in plain functions in `src/features/` or `src/data/`, with a Vitest test (F50).
- A new screen or state gets an entry in `e2e/states.ts` with fixture data (F31). Playwright then checks it and takes its screenshots.

## Do not

- Do not add features, settings or screens the issue does not ask for.
- Do not refactor code outside the issue. Note it in the PR as a follow-up idea.
- Do not add layers, wrappers or config "for later". The plug-in points in `docs/code-structure.md` are enough.
- Do not change CI, branch rules or the deploy workflow unless the issue asks.
- Do not disable a check, a lint rule or a test to make a PR pass.
