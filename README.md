# baby-status

A free "is the baby here yet?" status page. Parents move a stage, for example "Waiting", "At the hospital" or "Baby is here!". Guests see it on their phones.

Each family copies this repo and runs its own copy, on its own free GitHub Pages site and its own free Supabase project. The code holds no personal details. Each family's details live only in its own Supabase project.

## Set up your own copy

You need a GitHub account, a free Supabase account and a new Gmail account for the page.

1. On GitHub, open the public repo and click "Use this template". Make a new public repo. A template copy is not a fork, so its scheduled jobs run.
2. Make a free Supabase project.
3. In the new repo, add the repository variables `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`. Add the repository secrets `SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROJECT_REF` and `SUPABASE_DB_PASSWORD`. Then do the "Push keys" steps.
4. Do the "Email setup" steps in Gmail and the Supabase dashboard.
5. In the repo settings, set Pages to deploy from GitHub Actions.
6. In the Actions tab, run the "Deploy" workflow. It applies the schema to your Supabase project, deploys the push sender, builds the page and deploys it. After this, each merge to `main` runs it again.
7. Open your Pages URL at once and sign in. You become the first parent. Do not share the URL before this step.
8. Follow the setup screens: page name, due date, stages, admins. Copy the shared link and send it to your guests.

Where to find the values in the Supabase dashboard:

| Name | Kind | Where |
|---|---|---|
| `SUPABASE_URL` | variable | Project Settings > Data API > Project URL |
| `SUPABASE_PUBLISHABLE_KEY` | variable | Project Settings > API Keys > Publishable key |
| `SUPABASE_PROJECT_REF` | secret | The part of the project URL before `.supabase.co` |
| `SUPABASE_DB_PASSWORD` | secret | The database password that you set when you made the project |
| `SUPABASE_ACCESS_TOKEN` | secret | Account > Access Tokens > Generate new token |

> Steps 7 and 8 need the sign-in and setup screens, which later issues add. Until then, the page at your Pages URL says "connected" when it can reach your database.

### Before you share the page

You can test on your page first: sign in, run setup, move stages. Before you send the link to anyone, empty the database:

1. In the Actions tab, open "Empty the database" and click "Run workflow". Only a repo admin can run it. For anyone else, the run stops and nothing changes.
2. Type `delete all data` and run it. Any other text stops the run, and nothing changes.
3. When the run is green, open your Pages URL at once and sign in. You become the first parent again.

The workflow deletes all data, all users and all photos in your Supabase project, but it keeps the schema. If it cannot delete the photos, it stops before it deletes anything else. There is no undo. So run it only before guests use the page.

### Push keys

Push alerts need a key pair. The private key stays secret, so this command shows neither key. You need Node, `jq` and the GitHub CLI (`gh`), signed in.

1. Put your own repo name in the first line.
2. Run the whole block once in a terminal:

```sh
repo=your-name/your-repo
keys=$(npx --yes web-push generate-vapid-keys --json) &&
  printf '%s' "$keys" | jq -j .publicKey | gh variable set VAPID_PUBLIC_KEY -R "$repo" &&
  printf '%s' "$keys" | jq -j .privateKey | gh secret set VAPID_PRIVATE_KEY -R "$repo"
unset keys
```

3. In the repo settings, under Secrets and variables > Actions, check that `VAPID_PUBLIC_KEY` is a variable and `VAPID_PRIVATE_KEY` is a secret.

The Deploy workflow copies both keys to your Supabase project. Do not make new keys later: every person then has to turn on alerts again.

### Email setup

1. Make a new Gmail account for the page. Turn on 2-Step Verification and make an app password.
2. In Supabase, set custom SMTP to `smtp.gmail.com`, port 587, with the app password.
3. In both the "Magic link or OTP" and "Confirm sign up" templates, show only `{{ .Token }}`. Remove the link. If a link stays, people can still click it.
4. Set the Site URL to the exact GitHub Pages URL.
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
