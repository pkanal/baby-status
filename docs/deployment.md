# Deployment

Where the app runs, how a merge deploys it, and how launch day works.

## Sites and databases

| | Test | Production |
|---|---|---|
| Site | `https://<owner>.github.io/<repo>-test/` | `https://<owner>.github.io/<repo>/` |
| Where the site lives | The `gh-pages` branch of a second, empty repo, `<repo>-test` | The main repo's Pages, from GitHub Actions |
| Database | The test Supabase project | The production Supabase project |
| GitHub environment | `test` | `production` |
| Who uses it | The family and the agents, for all testing | The real family and guests, from launch day |
| Look | A "Test site" tag in the header | No tag |

GitHub Pages gives one site per repo. So the test site lives in a second repo, which holds only the built site.

How a merge to `main` deploys:

1. The run migrates the test database, builds with `base` `/<repo>-test/`, and pushes the build to the test repo.
2. If that passes, the run migrates the production database, builds with `base` `/<repo>/`, and deploys to the main repo's Pages. So a broken migration stops on the test database first.
3. Before launch, the production values are not set. The production jobs then skip with a plain notice, and the run stays green.
4. A job never uses the other environment's values. If the test values are missing, the run fails.

Why two databases: first-parent setup happens only once. If someone tests setup on the production database, the real family cannot set up the page. So the production database stays empty until launch day, and nobody tests on it.

The built site holds only the Supabase URL, the publishable key and the Honeycomb browser key. These values are public by design. The database password, the access token and the deploy key never go into a build.

## Set up the test site

You do these steps once, on a new copy of the repo.

1. Make an empty public repo for the test site:

   ```sh
   gh repo create <owner>/<repo>-test --public --add-readme --description "Built files for the test site."
   gh api repos/<owner>/<repo>-test/git/refs -f ref=refs/heads/gh-pages \
     -f sha="$(gh api repos/<owner>/<repo>-test/commits/main --jq .sha)"
   ```

2. Make sure that the test repo's Pages serves the `gh-pages` branch. When the branch appears, GitHub turns this on. If it is off, run `gh api -X POST repos/<owner>/<repo>-test/pages -f 'source[branch]=gh-pages' -f 'source[path]=/'`.
3. Make the `test` environment: `gh api -X PUT repos/<owner>/<repo>/environments/test`.
4. Make a deploy key. A deploy key is an SSH key that can write to one repo only. Delete the key files after these commands:

   ```sh
   ssh-keygen -q -t ed25519 -N "" -C "deploy to <repo>-test" -f ./key
   gh repo deploy-key add ./key.pub -R <owner>/<repo>-test --allow-write --title "Deploy workflow"
   gh secret set TEST_SITE_DEPLOY_KEY --env test -R <owner>/<repo> < ./key
   rm ./key ./key.pub
   ```

5. Make a free Supabase project for the test site. Set its values in the `test` environment, as the table in "Values in GitHub" shows.
6. Do the "Email setup" steps in `docs/architecture.md` for the test project. Set its Site URL and redirect URL to the test site.

## Launch day

1. Make the production Supabase project, and do the "Email setup" steps in `docs/architecture.md` for it. Set its Site URL and redirect URL to the production site.
2. Set the `production` values in GitHub.
3. Merge any PR, or run the Deploy workflow. Both sites deploy.
4. Open the production site at once and sign in. You become the first parent.

Supabase's free plan allows 2 active projects, so the account needs no other active project. Preview deploys for each PR are not part of this.

## Keep-awake

Keep-awake: a free GitHub Actions job calls `ping()` once a day on each project, so a project does not pause after 1 week of low use. Before launch day, the production ping skips with a notice. The job stays in the first version.

## Values in GitHub

| Name | Kind | Where |
|---|---|---|
| `SUPABASE_URL` | variable | each environment |
| `SUPABASE_PUBLISHABLE_KEY` | variable | each environment |
| `SUPABASE_PROJECT_REF` | secret | each environment |
| `SUPABASE_DB_PASSWORD` | secret | each environment |
| `TEST_SITE_DEPLOY_KEY` | secret | `test` only. The private half of the deploy key, with write access to the test repo only. |
| `SUPABASE_ACCESS_TOKEN` | secret | the repository |
| `HONEYCOMB_WEB_KEY` | variable | the repository. Optional. Telemetry stays off while it is empty. |

The README's "Set up your own copy" says where to find each Supabase value in the dashboard.

If an environment does not set a name, GitHub uses the repository value with the same name. So keep the Supabase values only in the environments. If the production `SUPABASE_URL` is the test project's URL, the production jobs skip. So a repository value from before this change can never send production to the test database.

Secrets go in with `gh secret set`, never in chat, code or issues.

## Rules for `main`

- Every change goes through a PR. Nobody pushes to `main`.
- A PR merges only on a branch that is up to date with `main`.
- Before a PR merges, the checks `rules`, `sql`, `e2e` and `pr` must pass.
- Merge commits only, so each PR keeps its commits. The branch is deleted after the merge.
- Agents never merge.
