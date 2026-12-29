#!/usr/bin/env bash
# Facts outside the code: git history, file lists, package.json, build output, PR labels and body.
# Prints one line per check: RULE<TAB>check<TAB>pass|FAIL|skip<TAB>detail
#   check-repo.sh          repo facts (H1 H3 H7 H9 H10 H14 S2 F10 F19 F23 F40 F49-packages)
#   check-repo.sh --dist   build output facts (F49-files), after vite build
#   check-repo.sh --pr     PR facts (P1 P2 P5 F15 H11 P7 P8 P9). Needs PR_BODY, PR_LABELS, PR_TITLE and BASE_REF.
set -u
cd "$(dirname "$0")/.."

row() { printf '%s\t%s\t%s\t%s\n' "$1" "$2" "$3" "${4:-}"; }
# row RULE check: pass when the detail is empty.
verdict() { if [ -z "$3" ]; then row "$1" "$2" pass; else row "$1" "$2" FAIL "$(printf '%s' "$3" | head -3 | tr '\n' ' ')"; fi; }

BASE="origin/${BASE_REF:-main}"
has_base() { git rev-parse --verify --quiet "$BASE" >/dev/null; }
changed() { has_base && git diff --name-only "$BASE"...HEAD; git diff --name-only HEAD; git ls-files -o --exclude-standard; }
files() { git ls-files -co --exclude-standard; }
deps_of() { node -e 'const s=require("fs").readFileSync(0,"utf8");const p=s.trim()?JSON.parse(s):{};console.log(Object.keys({...p.dependencies,...p.devDependencies}).join("\n"))'; }
deny() { deps_of < package.json | grep -xE "$1" || true; }
# Prints an email as a***@domain, so a public CI log never shows the full address.
mask() { sed -E 's/([A-Za-z0-9])[A-Za-z0-9._%+-]*@/\1***@/g'; }

repo_checks() {
  # H1: a migration that is on main is never edited, renamed or deleted.
  if has_base; then
    verdict H1 "migrations on main unchanged" "$(git diff --name-status "$BASE"...HEAD -- supabase/migrations | grep -vE '^A' || true)"
  else row H1 "migrations on main unchanged" skip "no $BASE"; fi

  verdict H3 "no @supabase/supabase-js package" "$(deny '@supabase/supabase-js')"

  # H7: the API exposes only public, never private.
  verdict H7 "private not in exposed schemas" "$(grep -E '"schemas"' supabase/config.jsonc | grep -E 'private' || true)"

  local text; text=$(files | grep -vE '^(package-lock\.json|public/fonts/|.*\.(png|woff2|ico)$)' | grep -vE '^scripts/check-repo\.sh$')

  # H9: emails only at example.com or the GitHub noreply domain. No phone numbers.
  verdict H9 "no personal emails or phones" "$(printf '%s\n' "$text" | xargs grep -nHoE '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|\+?[0-9]{3}[ .-][0-9]{3}[ .-][0-9]{4}\b' 2>/dev/null \
    | grep -vE '@(example\.com|users\.noreply\.github\.com|anthropic\.com)$|noreply@anthropic\.com' \
    | grep -vE ':[^:]*@(base-ui|supabase|vitejs|tailwindcss|types|vitest|size-limit|ast-grep)/' | mask || true)"

  # H10: no Supabase URL or key in the repo.
  verdict H10 "no Supabase URL or key" "$(printf '%s\n' "$text" | xargs grep -nHE 'https?://[a-z0-9]{8,}\.supabase\.co|sb_(publishable|secret)_[A-Za-z0-9_-]{8,}|eyJ[A-Za-z0-9_-]{10,}\.eyJ' 2>/dev/null || true)"

  # H14: every commit on the branch, and the next one, uses the GitHub noreply email.
  # Merge commits are skipped: GitHub makes the PR's test merge commit with the account email.
  local emails; emails=$( { has_base && git log --no-merges --format='%ae%n%ce' "$BASE"..HEAD; git config user.email; } | sort -u | grep -vE '^$|@users\.noreply\.github\.com$|^noreply@github\.com$' | mask || true)
  verdict H14 "commit emails are noreply" "$emails"

  # S2: a file has at most 200 lines. Generated files and base files are exempt.
  local long; long=$(files | grep -E '\.(ts|tsx|mjs|js|sh|sql|css|yml|yaml)$' \
    | grep -vE '^(src/components/ui/|src/data/database\.types\.ts$)' \
    | while read -r f; do [ -f "$f" ] && n=$(wc -l < "$f") && [ "$n" -gt 200 ] && echo "$f has $n lines"; done)
  verdict S2 "files at most 200 lines" "$long"

  # F10: the only CSS files are src/index.css and src/themes/*.css. @font-face lives only there.
  local css; css=$(files | grep -E '\.css$' | grep -vE '^src/index\.css$|^src/themes/[^/]+\.css$' || true)
  local ff; ff=$(files | grep -E '^src/' | grep -vE '^src/index\.css$|^src/themes/' | xargs grep -l '@font-face' 2>/dev/null || true)
  verdict F10 "CSS only in index.css and themes" "$css$ff"

  verdict F19 "no theme or CSS-in-JS package" "$(deny 'styled-components|@emotion/.*|next-themes|@stitches/.*|@vanilla-extract/.*|@linaria/.*|goober|jss|react-jss|theme-ui|@mui/.*')"
  verdict F23 "no state library package" "$(deny 'redux|@reduxjs/toolkit|react-redux|zustand|jotai|mobx|mobx-react.*|valtio|recoil|@tanstack/react-query|swr')"
  verdict F40 "no router package" "$(deny 'react-router|react-router-dom|@tanstack/react-router|wouter|preact-router|@reach/router')"
  verdict F49 "no icon package" "$(deny 'lucide-react|lucide|@heroicons/.*|@radix-ui/react-icons|@tabler/icons-react|@phosphor-icons/.*|font-awesome|@fortawesome/.*|react-icons|material-icons|material-design-icons|bootstrap-icons|ionicons')"
}

dist_checks() {
  if [ ! -d dist ]; then row F49 "no images in build output" FAIL "no dist/: run vite build first"; return; fi
  verdict F49 "no images in build output" "$(find dist -type f \( -iname '*.png' -o -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.gif' -o -iname '*.webp' -o -iname '*.avif' -o -iname '*.svg' -o -iname '*.ico' \) | grep -v '^dist/icons/' || true)"
}

# The PR body without HTML comments, which can span lines.
body_text() { printf '%s\n' "${PR_BODY:-}" | tr -d '\r' | perl -0pe 's/<!--.*?-->//gs'; }
# The people part: the body above "<details>".
people_part() { body_text | awk '/^[[:space:]]*<details>/{exit} {print}'; }
# The text of one section: the lines after "## <name>" or "### <name>", up to the next heading or </details>.
section() { body_text | awk -v h="$1" '$0 ~ "^###? " h "[[:space:]]*$" {on=1; next} /^###? |^[[:space:]]*<\/?details>/{on=0} on' | grep -vE '^\s*$' || true; }
# The Agent notes: the body inside "<details>".
agent_part() { body_text | awk '/^[[:space:]]*<details>/{on=1; next} /^[[:space:]]*<\/details>/{on=0} on'; }
# Words in the people part, without image markup.
people_words() { people_part | perl -pe 's/!\[[^\]]*\]\([^)]*\)//g; s/<img\b[^>]*>//gi' | wc -w | tr -d ' '; }

# Work type of one path (docs/code-structure.md, Work types).
type_of() {
  case "$1" in
    docs/*|README.md|CLAUDE.md|LICENSE|.gitignore|.env.example|src/data/database.types.ts|supabase/functions/*) echo either ;;
    src/screens/*|src/features/*|src/app/routes.ts|src/data/api.ts|src/data/errors.ts|src/data/errors.test.ts) echo feature ;;
    supabase/migrations/*_fn_*.sql|supabase/tests/function_roles.sql|supabase/seed.sql|e2e/states.ts|e2e/fixtures/*|e2e/flows/*.spec.ts) echo feature ;;
    supabase/tests/locked_tables.test.sql|supabase/tests/generic_roles.test.sql) echo tooling ;;
    supabase/tests/*) echo feature ;;
    *) echo tooling ;;
  esac
}

# Existing files that a feature PR can also edit. A new file in these paths is still tooling.
editable() {
  case "$1" in
    src/ui/*|src/components/ui/*|src/themes/*|src/lib/*|src/sw.ts|src/data/rpc.ts|src/data/auth.ts|src/app/screens.ts|e2e/*.spec.ts) return 0 ;;
    *) return 1 ;;
  esac
}

# Work type of one changed path in this PR: an edit to an existing editable file is either type.
pr_type_of() {
  local t; t=$(type_of "$1")
  if [ "$t" = tooling ] && editable "$1" && has_base && git cat-file -e "$BASE:$1" 2>/dev/null; then echo either; else echo "$t"; fi
}

pr_checks() {
  local body="${PR_BODY:-}" labels=",${PR_LABELS:-},"
  if printf '%s' "$body" | tr -d '\r' | sed '/^\s*$/d' | head -1 | grep -qE '^Closes #[0-9]+'; then row P1 "body starts with Closes #N" pass
  else row P1 "body starts with Closes #N" FAIL "the first line must be Closes #<issue-number>"; fi

  # P2: the people part has its 3 sections in at most 150 words. The Agent notes have the other 2.
  local missing="" people; people=$(people_part)
  for s in "What changed" "Screenshots" "How to test"; do
    [ -z "$(PR_BODY="$people" section "$s")" ] && missing="$missing \"$s\""
  done
  local notes; notes=$(agent_part)
  for s in "Done when" "New dependencies"; do
    [ -z "$(PR_BODY="$notes" section "$s")" ] && missing="$missing \"$s\" in Agent notes"
  done
  local words; words=$(people_words)
  local p2="${missing:+missing or empty:$missing}"
  [ "$words" -gt 150 ] && p2="$p2 the part above Agent notes has $words words, over 150"
  verdict P2 "PR body sections, 150 words for people" "$p2"

  local types=0 type=""
  for t in tooling feature; do case "$labels" in *",$t,"*) types=$((types+1)); type=$t ;; esac; done
  local paths; paths=$(changed | sort -u)
  if has_base && ! git cat-file -e "$BASE:scripts/check-repo.sh" 2>/dev/null; then
    row P5 "one type label, files match" skip "this PR adds the P5 check itself"
  elif [ "$types" -ne 1 ]; then
    row P5 "one type label, files match" FAIL "the PR needs exactly one label: tooling or feature"
  else
    # A tooling PR that changes a lint rule can edit existing feature files, to fix what the rule flags.
    local lint=""; printf '%s\n' "$paths" | grep -qE '^(\.oxlintrc\.json|rules/.+)$' && lint=yes
    local other; other=$(printf '%s\n' "$paths" | while read -r f; do [ -n "$f" ] && t=$(pr_type_of "$f") && [ "$t" != either ] && [ "$t" != "$type" ] \
      && ! { [ "$type" = tooling ] && [ -n "$lint" ] && has_base && git cat-file -e "$BASE:$f" 2>/dev/null; } && echo "$f"; done)
    verdict P5 "one type label, files match" "${other:+Split this PR: tooling and feature changes go in separate PRs. $other}"
  fi

  # F15: a PR that adds a theme changes only src/themes/ and one @import line in src/index.css.
  if has_base && git cat-file -e "$BASE:src/themes/tokens.css" 2>/dev/null && git diff --name-status "$BASE"...HEAD -- 'src/themes/*.css' | grep -qE '^A'; then
    local extra; extra=$(printf '%s\n' "$paths" | grep -vE '^src/themes/|^src/index\.css$' || true)
    local lines; lines=$(git diff "$BASE"...HEAD -- src/index.css | grep -E '^[-+][^-+]' | grep -vcE '^\+@import "\./themes/[^"]+\.css";$' || true)
    verdict F15 "theme PR touches only themes" "$extra$( [ "${lines:-0}" -gt 0 ] && echo ' index.css has more than @import lines')"
  else row F15 "theme PR touches only themes" skip "not a theme PR"; fi

  # H11: each new package has a line in "New dependencies" in the Agent notes, with its name in backticks.
  local before=""; has_base && before=$(git show "$BASE:package.json" 2>/dev/null | deps_of)
  local deps; deps=$(PR_BODY="$(agent_part)" section "New dependencies")
  local undocumented; undocumented=$(comm -13 <(printf '%s\n' "$before" | sort -u) <(deps_of < package.json | sort -u) \
    | while read -r p; do [ -n "$p" ] && ! printf '%s\n' "$deps" | grep -qF "\`$p\`" && echo "$p"; done)
  verdict H11 "new packages listed" "${undocumented:+not in New dependencies: $(echo $undocumented)}"

  # P7: the PR title matches the title of the issue it closes. Then a scope change updates the issue first.
  local n it; n=$(body_text | grep -m1 -oE '^Closes #[0-9]+' | tr -dc '0-9')
  if [ -z "${PR_TITLE:-}" ] || [ -z "$n" ]; then row P7 "PR title matches issue" skip "no PR_TITLE or no Closes #N"
  elif ! it=$(gh issue view "$n" --json title -q .title 2>&1); then row P7 "PR title matches issue" FAIL "could not read issue #$n: $(printf '%s' "$it" | head -1)"
  elif [ "$it" != "$PR_TITLE" ]; then row P7 "PR title matches issue" FAIL "P7: the PR title differs from issue #$n. If the scope changed, update the issue title and body first."
  else row P7 "PR title matches issue" pass; fi

  # P8: "Decisions changed" says None, or the PR changes docs/decisions.md.
  local dec; dec=$(PR_BODY="$(people_part)" section "Decisions changed" | tr -d '[:space:].')
  if [ -z "$dec" ]; then row P8 "changed decisions logged" FAIL "P8: add \"Decisions changed\" above the Agent notes: None, or one line per changed decision."
  elif [ "$dec" != None ] && ! printf '%s\n' "$paths" | grep -qx docs/decisions.md; then row P8 "changed decisions logged" FAIL "P8: this PR changes a decision. Add it to docs/decisions.md."
  else row P8 "changed decisions logged" pass; fi

  # P9: no new lint disable comment, and no rule set to off, unless the owner adds the lint-exception label.
  if [ -n "$(lint_offs)" ] && [[ "$labels" != *",lint-exception,"* ]]; then
    row P9 "no lint rule turned off" FAIL "$(lint_offs | head -3 | tr '\n' ';') needs the lint-exception label from the owner"
  else row P9 "no lint rule turned off" pass; fi
}

# Lines that turn a lint rule off: an added disable comment in code, or a rule that is on in main set to off.
lint_offs() {
  { has_base && git diff -U0 "$BASE"...HEAD; git diff -U0 HEAD; } | awk '
    /^\+\+\+ / { f = substr($0, 7); next }
    /^\+/ && f ~ /\.(ts|tsx|js|jsx|mjs|cjs)$/ && /(oxlint|eslint)-disable/ { print f ": " substr($0, 2) }' \
    | sed -E 's/[[:space:]]+/ /g' | sort -u
  has_base && git cat-file -e "$BASE:.oxlintrc.json" 2>/dev/null && ! git diff --quiet "$BASE" -- .oxlintrc.json || return 0
  # The pr job has no node_modules, so it runs the pinned oxlint with npx to get each rule's category.
  local tmp; tmp=$(mktemp -d)
  git show "$BASE:.oxlintrc.json" > "$tmp/main.json"
  local ox=node_modules/.bin/oxlint ver; ver=$(node -p 'require("./package.json").devDependencies.oxlint')
  if [ -x "$ox" ]; then "$ox" --rules -f json > "$tmp/rules.json"; else npx --yes "oxlint@$ver" --rules -f json > "$tmp/rules.json"; fi
  node scripts/lint-offs.mjs "$tmp/main.json" "$tmp/rules.json"
  rm -rf "$tmp"
}
case "${1:-}" in
  --dist) dist_checks ;;
  --pr) pr_checks ;;
  *) repo_checks ;;
esac
