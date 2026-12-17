# baby-status

A free "is the baby here yet?" status page. Parents move a stage, for example "Waiting", "At the hospital" or "Baby is here!". Guests see it on their phones.

Each family copies this repo and runs its own copy, on its own free GitHub Pages site and its own free Supabase project. The code holds no personal details. Each family's details live only in its own Supabase project.

## Set up your own copy

You need a GitHub account, a free Supabase account and a new Gmail account for the page.

Your copy has 2 sites, each with its own Supabase project. You test on the test site. The production site stays empty until launch day. `docs/deployment.md` explains both sites and the deploy order.

1. On GitHub, open the public repo and click "Use this template". Make a new public repo. A template copy is not a fork, so its scheduled jobs run.
2. Do "Set up the test site" in `docs/deployment.md`. It makes the test repo, the `test` environment, the deploy key and the test Supabase project.
3. In the new repo, add the repository secret `SUPABASE_ACCESS_TOKEN`.
4. Do the "Email setup" steps in Gmail and the test project's Supabase dashboard.
5. In the repo settings, set Pages to deploy from GitHub Actions.
6. In the Actions tab, run the "Deploy" workflow. It applies the schema to the test project and deploys the test site. The production jobs skip. After this, each merge to `main` runs it again.
7. On launch day, do "Launch day" in `docs/deployment.md`. Open the production site at once and sign in. You become the first parent. Do not share the URL before this step.
8. Follow the setup screens: page name, due date, stages, admins. Copy the shared link and send it to your guests.

Where to find the values in the Supabase dashboard. Each project has its own values, in its own GitHub environment:

| Name | Kind | Where |
|---|---|---|
| `SUPABASE_URL` | variable | Project Settings > Data API > Project URL |
| `SUPABASE_PUBLISHABLE_KEY` | variable | Project Settings > API Keys > Publishable key |
| `SUPABASE_PROJECT_REF` | secret | The part of the project URL before `.supabase.co` |
| `SUPABASE_DB_PASSWORD` | secret | The database password that you chose for the project |
| `SUPABASE_ACCESS_TOKEN` | secret | Account > Access Tokens > Generate new token. One token for the repository. |

> Steps 7 and 8 need the sign-in and setup screens, which later issues add. Until then, if a site can reach its database, it says "connected". The test site also shows a "Test site" tag.

### Email setup

1. Make a new Gmail account for the page. Turn on 2-Step Verification and make an app password.
2. In Supabase, set custom SMTP to `smtp.gmail.com`, port 587, with the app password.
3. In both the "Magic link or OTP" and "Confirm sign up" templates, show only `{{ .Token }}`. Remove the link. If a link stays, people can still click it.
4. Set the Site URL to the exact URL of the project's own site. Add the same URL as a redirect URL.
5. Set **Authentication > Rate Limits > "Rate limit for sending emails"** to 60 an hour.

Email limits:

- Gmail sends up to 500 emails a day.
- Supabase has its own limit on emails an hour, for the whole project. You can change it only after custom SMTP is on. Research did not check its starting value. We set it to 60 an hour.
- One email can ask for a new code once every 60 seconds.
- A code expires after 1 hour by default.

## Work on the code

Read `CLAUDE.md` first. It has the rules, the commands and the ticket process. The docs in `docs/` hold the architecture, the code layout, the front-end rules and the checks.

```sh
npm ci
npm run dev       # local dev server
npm run check     # the fast checks, with a pass/fail table by rule id
```

## License

MIT. The Lexend font in `public/fonts/` uses the SIL Open Font License, in `public/fonts/OFL.txt`.
