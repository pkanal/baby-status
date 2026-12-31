# Code structure

How the code is laid out, which way imports go, and which files belong to which work type. Rules with an id come from `CLAUDE.md` (H, P, S) and `docs/frontend.md` (F). `docs/checks.md` names the check for each rule.

## Repo tree for v1

Every folder below has at least one v1 file. Add a folder only for a file that needs it.

```text
.
├── CLAUDE.md                      rules for coding agents
├── README.md                      what the app is, and "Set up your own copy"
├── LICENSE                        MIT
├── index.html                     app shell: font preload, manifest link, 2 theme-color tags, theme script, noindex
├── package.json                   scripts and dependencies (npm, with package-lock.json)
├── vite.config.ts                 React, Tailwind, PWA plugin, base path, Vitest config
├── tsconfig.json                  strict TypeScript, the @/ path alias
├── .oxlintrc.json                 lint rules, layer import rules
├── sgconfig.yml                   ast-grep config
├── .size-limit.json               bundle budgets (F46)
├── playwright.config.ts           390 x 844 viewport, light and dark runs, built site
├── components.json                shadcn CLI config for the neobrutalism files
├── .env.example                   VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, VITE_HONEYCOMB_WEB_KEY, VITE_VAPID_PUBLIC_KEY (empty)
├── .github/
│   ├── workflows/pr.yml           jobs changes, rules, sql, e2e, pr (see docs/checks.md)
│   ├── workflows/deploy.yml       on merge to main: migrations, push function, build, Pages deploy, main screenshots
│   ├── workflows/pr-closed.yml    deletes the closed PR's screenshots
│   ├── workflows/ping.yml         daily ping() so the free project does not pause
│   ├── workflows/empty-db.yml     run by hand: empties the database before the page is shared
│   ├── ISSUE_TEMPLATE/ticket.md   people part (What and why, Screens, Done when, Out of scope), then Agent notes
│   └── pull_request_template.md   people part (What changed, Screenshots, How to test), then Agent notes
├── docs/
│   ├── architecture.md            data model, SQL functions, roles, sign-in, refresh rule
│   ├── code-structure.md          this file
│   ├── frontend.md                front-end rules F1 to F54, themes, page load
│   └── checks.md                  the check for every rule, CI jobs, auto-approval
├── rules/                         one ast-grep rule per file, named by rule id: F5-no-style-prop.yml
├── e2e/
│   ├── states.ts                  every route with its states and fixture data (F31)
│   ├── fixtures/                  fake RPC replies. names.ts holds the only person names.
│   ├── harness.ts                 the state types, openState(), the fake Supabase
│   ├── page-checks.ts             the page measures that screens.spec.ts uses: sizes, focus, requests
│   ├── route-coverage.test.ts     Vitest: every route has states, fixture names come from names.ts
│   ├── screens.spec.ts            each state in each theme: axe, sizes, focus, screenshots
│   ├── pwa.spec.ts                the service worker's saved files and the manifest
│   ├── photo.spec.ts              a phone photo comes out small, upright and with no GPS data
│   ├── push.spec.ts               a test push shows an alert, and a tap on it opens the status page
│   └── flows/                     one flow test file per area: sign-in, toast, status, stage, join, alerts
├── public/
│   ├── icons/                     icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png
│   ├── fonts/                     lexend-latin-wght.woff2 and its OFL license
│   └── robots.txt                 tells search engines not to list the page
├── scripts/
│   ├── check.mjs                  the one runner: runs checks, prints the table by rule id
│   ├── check-repo.sh              git, file, package and PR facts (see docs/checks.md)
│   ├── check-e2e.mjs              the Playwright rows of the table, and the time limits
│   ├── screenshots.mjs            pixelmatch compare, push to the screenshots branch, PR comment
│   ├── screenshots-lib.mjs        plain functions of screenshots.mjs, with screenshots-lib.test.mjs
│   ├── empty-db.sql               the SQL that the empty-db workflow runs
│   └── banned-words.txt           words that user-facing text never uses (H12)
├── src/
│   ├── main.tsx                   mounts the app, registers the service worker
│   ├── index.css                  Tailwind, tokens.css, one @import per theme, Lexend @font-face
│   ├── sw.ts                      service worker: precache every built file, show each push as an alert
│   ├── themes/                    tokens.css, light.css, dark.css, names.ts, color.ts, themes.test.ts (frontend.md, Themes)
│   ├── app/
│   │   ├── App.tsx                session context, Toaster, current route, page_load event
│   │   ├── routes.ts              the one route table: links and event names, no screens
│   │   ├── screens.ts             the screen for each route, lazy imports for all but Status
│   │   └── useHashRoute.ts        a small hash router (about 30 lines)
│   ├── screens/
│   │   ├── Status.tsx             #/ the stage for everyone, Next stage, Post update and Back for parents
│   │   ├── Join.tsx               #/join/<secret> a guest joins with the shared link
│   │   ├── SignIn.tsx             #/signin a person on the list signs in again
│   │   ├── People.tsx             #/people list, add a parent, remove, copy link (lazy)
│   │   ├── Install.tsx            #/install home screen steps for iPhone and Android (lazy)
│   │   ├── NotesLog.tsx           #/notes every note, 50 at a time (lazy)
│   │   ├── BabyDetails.tsx        #/details the photo, the name, the weight, the birth and a preview of the signs, for admins at the last stage (lazy)
│   │   ├── shared/BirthPhoto.tsx  the birth photo under the stage card (lazy in Status, only with a photo)
│   │   ├── shared/BabyFacts.tsx   the facts card and the signs (lazy in Status, only with details)
│   │   ├── shared/NotesBlock.tsx  the newest 3 notes and the note form, used by Status
│   │   ├── shared/AlertsPanel.tsx turn alerts on or off on this phone (lazy in Status)
│   │   ├── shared/NoteList.tsx    notes with writer and time, used by NotesBlock, NotesLog and AdminNotes
│   │   ├── shared/AdminNotes.tsx  the notes with tabs, "Hide" and "Show again", for admins (lazy in NotesLog)
│   │   ├── shared/SignInSteps.tsx email, code and name steps, used by Setup, Join and SignIn
│   │   └── setup/                 #/setup (lazy): Setup.tsx, PageStep, StagesStep, ParentsStep, DoneStep
│   ├── features/
│   │   ├── useSession.ts          signed in or not, my name and role
│   │   ├── useSignIn.ts           send code, verify code, then claim_setup or join
│   │   ├── useStatus.ts           the refresh rule (F24)
│   │   ├── refresh.ts             plain functions for the refresh rule, with refresh.test.ts
│   │   ├── savedStatus.ts         last known status in local storage, with savedStatus.test.ts
│   │   ├── timeAgo.ts             "updated 5 min ago" with Intl, with timeAgo.test.ts
│   │   ├── babyFacts.ts           the weight, and "Jun 3, 2030 at 4:12 AM" as the parent typed it, with babyFacts.test.ts
│   │   ├── newestNote.ts          the stage-move note or the newest update, with newestNote.test.ts
│   │   ├── usePostUpdate.ts       post_update, for "Post update" in the parent view
│   │   ├── useBabyDetails.ts      the details form: the photo, the text, the preview, check, share and remove
│   │   ├── detailsForm.ts         reads the form: the weight, the birth, the signs and the errors, with detailsForm.test.ts
│   │   ├── placeForm.ts           reads the typed birth place, for setup and the details form, with placeForm.test.ts
│   │   ├── sharePhoto.ts          the order of save_details, the file calls and save_photo, and who can open the form, with sharePhoto.test.ts
│   │   ├── usePhoto.ts            the address of the photo for an <img>
│   │   ├── photoHolder.ts         downloads each path once and frees the old photo, with photoHolder.test.ts
│   │   ├── useNotes.ts            post_note, for the note form on the status page
│   │   ├── usePush.ts             alerts on this phone: ask, subscribe, save, and turn off
│   │   ├── alerts.ts              on, off, blocked or install first, with alerts.test.ts
│   │   ├── homeScreenApp.ts       the iPhone home screen app or an iPhone browser, with homeScreenApp.test.ts
│   │   ├── useNotesLog.ts         get_status for the role, and list_notes, on open and on "Load more"
│   │   ├── useAdminNotes.ts       the 2 tabs, hide_note and show_note
│   │   ├── adminNotes.ts          who gets the admin notes, and the list after a hide, with adminNotes.test.ts
│   │   ├── notesLog.ts            pages, the cursor and "Load more (70 older)", with notesLog.test.ts
│   │   ├── noteTime.ts            "Yesterday 9:40 PM" on a note, with noteTime.test.ts
│   │   ├── joinLine.ts            "Joined 2 hours ago" on a People card, with joinLine.test.ts
│   │   ├── peopleList.ts          People cards, the last parent, the remove texts, with peopleList.test.ts
│   │   ├── useSetup.ts            setup steps and finish_setup
│   │   ├── usePeople.ts           list_people, remove_person, get_share_link
│   │   ├── useAddParent.ts        add_person with the parent role, for setup step 3 and People
│   │   ├── newLink.ts             the steps of "Make a new link", with newLink.test.ts
│   │   ├── useNewLink.ts          make_new_link, for usePeople
│   │   └── useAction.ts           runs one write: pending flag and error
│   ├── data/
│   │   ├── auth.ts                @supabase/auth-js client: send code, verify code, session, sign out
│   │   ├── rpc.ts                 the one fetch to /rest/v1/rpc/<name>, the one error path
│   │   ├── photo.ts               makes the 1 photo smaller, and uploads, loads and deletes it, with photo.test.ts
│   │   ├── api.ts                 one typed function per SQL function
│   │   ├── errors.ts              error code to simple English text, with errors.test.ts
│   │   └── database.types.ts      generated by npm run db:types. Never edit by hand.
│   ├── ui/                        shared parts (see the parts table), index.ts exports them all
│   ├── components/ui/             base files from the neobrutalism CLI
│   └── lib/
│       ├── utils.ts               cn(), which the base files import
│       ├── openStatus.ts          the message from the service worker to an open page after a tap on an alert
│       ├── pushMessage.ts         the title, body and tag of a push, with pushMessage.test.ts
│       ├── signs.ts               the sun, moon and rising signs of a birth, and checkPlace, with signs.test.ts. Only setup and the details form load it, with import().
│       └── track.ts               telemetry, off until a key is set
└── supabase/
    ├── config.jsonc               local Supabase config: 6-digit code, email limits, exposed schemas. The deploy reads its `functions` part.
    ├── functions/send-push/       the push sender, a Supabase Edge Function on Deno. send.ts decides who gets which alert, with send.test.ts. index.ts connects it.
    ├── migrations/                one file per change, never edited after merge
    ├── tests/                     pgTAP tests (see SQL layout)
    └── seed.sql                   made-up local test data, example.com only
```

There is no top-level `tests/` folder. A Vitest test sits next to the file it tests, as `<name>.test.ts`. SQL tests sit in `supabase/tests/`. Browser tests sit in `e2e/`.

## Layers

Imports go one way only:

```text
app  ->  screens  ->  features  ->  data  ->  @supabase/auth-js, fetch
             |                        |
             v                        v
            ui  ->  components/ui  -> lib/utils        lib/track
            ui  ->  theme tokens (CSS only)
```

| Folder | Can import | Cannot import |
|---|---|---|
| `src/app/` | `screens`, `features`, `ui`, `lib` | `data`, `components/ui` |
| `src/screens/` | `features`, `ui` | `data`, `components/ui`, `lib`, `@supabase/*` |
| `src/features/` | `data`, `lib` | `ui`, `screens`, `components/ui`, `@supabase/*` |
| `src/data/` | `@supabase/auth-js`, `lib/track` | `ui`, `screens`, `features` |
| `src/ui/` | `components/ui`, `lib/utils` | `features`, `data`, `screens`, `app`, `lib/track` |
| `src/components/ui/` | `lib/utils`, `@base-ui/react` | everything else in `src/` |

Hooks return errors. Screens show them with a toast or an `ErrorBox`, so `features` never imports `ui`. oxlint enforces this table with `no-restricted-imports` overrides per folder. The bootstrap ticket checks that oxlint supports these overrides. If it does not, an ast-grep rule does the same job.

## Shared UI parts for v1

Each part is one file in `src/ui/`. Screens carry no styling (F6), so every look lives in a part. "Layout only" means the part uses token classes and no base file.

| Part | What it is | Built on | Used by |
|---|---|---|---|
| `Page` | Page frame at phone width. Optional `title`, `subtitle` and a `top` slot above the title. `variant`: `phone`, `center` (content centered top to bottom). | layout only | all screens |
| `Panel` | The one card: a column of content on the card background. `size`: `md`, `sm`, `tile` (narrow sides, for 3 cards in a row). `gap`: `md` (16 px), `sm` (8 px). `align`: `start`, `center`. `Notice`, `Empty`, `StageNote`, `PersonCard`, `CopyLink`, `Loading` and the `BigThree` tiles are built on it. | Card | Setup, People, SignInSteps, Status (admin) |
| `Emoji` | An emoji with `aria-hidden`. `size`: `inline` (in text or a button), `lg`, `xl` (on its own line). Every emoji in the parts goes through it. | layout only | Join (welcome), SignIn (welcome back), buttons, Notice, StageCard, StageList |
| `Stack` | Vertical layout, `gap`: `sm`, `md`, `lg` | layout only | all screens |
| `Row` | Side-by-side layout, `gap`: `sm`, `md`. `align`: `start`, `between`, `halves` (2 equal columns that never wrap). It wraps on a narrow screen. | layout only | Status, People, StagesStep |
| `Heading` | `level`: `page`, `section`, `sub` (a part of a section, at the size of the text), `display` (the big stage text) | layout only | all screens, StageCard |
| `Text` | `variant`: `body`, `lead`, `small` | layout only | all screens |
| `TextLink` | Underlined link to a route from `routes.ts`, at least 44 px tall. With `onClick` instead of `href`, it is a button with the same look, for a step change inside one route or a small action. The button takes `pending`. `variant`: `text`, `row` (a box with a › at the end, for links only). | Emoji | SignIn, Join, Status (install help, all notes), SignInSteps (go back), NotesLog |
| `Button` | The one button part. `variant`: `main`, `neutral`. `size`: `sm` (48 px), `md` (56 px, default), `lg` (64 px). `width`: `full` (default, F35), `fit`, `fill`. With `label`, it is a 48 px square icon button, and `label` becomes `aria-label`. An emoji goes in as an `<Emoji>` child. | Button, `noShadow` | all screens |
| `Tag` | Small label: a role, "New", "Not joined yet". `variant`: `default`, `neutral`, `strong` ("New"). | Badge | People, ParentsStep, StageCard |
| `Field` | Label, input, optional `placeholder`, optional `suffix` (a unit after the input, for example "lb"), a hint below the input, error line. `label`, `type`, `autoComplete` are required. | Label, Input | SignInSteps, PageStep, ParentsStep, People |
| `TextAreaField` | Label, hint, a text box for a few lines, optional counter (`max`) and error line. Over `max`, the counter is bold and uses `--danger`. `invalid` or `error` sets `aria-invalid` and the `--danger` border. | Label, Textarea | Status (note with the next stage, or an update), NoteForm |
| `NoteForm` | The card for a new note: "Write a note", a hint, the text box with a counter, an optional error and "Post note". A blank or over-long note shows its error and does not call `onSubmit`. `sendNote.ts` decides that. | Panel, TextAreaField, ErrorBox, Button | Status (not in the parent view) |
| `FieldFrame` | The label, hint and error line that the 3 fields and the `PlaceField` select share. `fieldIds.ts` builds their `aria-describedby` ids. Not exported, so screens never use it. | Label | Field, TextAreaField, CodeField, PlaceField |
| `CodeField` | A visible label and 6-digit code boxes. `invalid` or `error` sets `aria-invalid` and the `--danger` border. | Input OTP | SignInSteps |
| `StageCard` | "{pageName} news", the current stage, "updated X min ago", by whom. `aria-live="polite"`. The last stage passes `celebrate` (an emoji and an optional line, "Meet Robin!") and uses `--celebrate`. | Card, Tag | Status |
| `BabyPhoto` | The photo in a 4 to 3 box, cut to fit. `size`: `lg` (full width), `sm` (160 px). While `src` is empty, it shows a `Loading` box of the same size. | Loading | PhotoField, Status (BirthPhoto) |
| `PhotoField` | Label, the photo or a dashed box, a button that opens the phone's photo picker, hint, error line. `onPick` gets the file. An empty `photoUrl` shows the loading box. | FieldFrame, BabyPhoto, Button, Emoji | BabyDetails |
| `StageNote` | "Note from {by}" and the note in quotes, with its line breaks: the note of the stage move or the newest parent update | Panel | Status |
| `StageList` | "Stage 2 of 4" and a progress bar (a `StepBar`), then the stage list with check marks | StepBar, NumberBox | Status |
| `NumberBox` | The small square with a step number. `variant`: `main`, `plain`. Not exported, so screens never use it. | layout only | StageList, NumberedSteps |
| `StepBar` | "Setup step 2 of 4" or, with `kind="stage"`, "Stage 2 of 4", and a progress bar | Progress | Setup, StageList |
| `List`, `ListRow` | Bordered list and one row with a label, a tag, detail and an action. `variant`: `row`, `note` (the action next to the label, the detail below at full width, with its line breaks), `mutedNote` (a note on the page color, for a hidden one). In a note, `detailAction` puts a button next to the detail. | Tag | People, ParentsStep, StagesStep, Status (notes), Notes |
| `NumberedSteps` | Numbered how-to steps. `variant`: `boxes` (default, big text), `plain` (a list at the size of the text, inside other text). | layout only | Install, Status (blocked alerts) |
| `FormDialog` | A dialog with a title, text and a form. Focus moves in, and back to the opener on close (F37). | Dialog | People (add a parent, new link) |
| `ConfirmDialog` | "Are you sure?" with OK and Cancel buttons | Alert Dialog | Status (Next stage, Back), People (remove) |
| `CopyLink` | The shared link in a read-only field, with "Copy link". Optional `hint` (`hintPlace`: `top`, `bottom`) and a `second` action. | Panel, Input, Button | DoneStep, People |
| `Notice` | Full-page message, centered: an optional `emoji`, a title, text, an optional bold `note` and an optional action | Panel, Emoji | Join (bad link, not ready), SignIn (not on the list), Status (removed), Setup (already set up) |
| `ErrorBox` | Inline error with an optional `title` and an optional "Try again". It is a `danger` `Callout`, so it has `data-part="error-box"` and uses `--danger`. | Callout, Button | all forms, Status (offline) |
| `Callout` | A box with an optional title, optional text (which can hold a `TextLink`) and an optional `action`. `variant`: `info` (a tip, `role="note"`), `danger` (an error, `--danger` tokens, `role="alert"`, `data-part="error-box"`). | Alert | Join (tip), SignIn (app box), Status (page closed), ErrorBox |
| `Empty` | Empty state: one line, or an optional bold `title` and a line. `data-part="empty"`. | Panel | People (only you) |
| `Loading` | Placeholder blocks while data loads. `data-part="loading"`. `variant`: `rows`, `status` (the shape of the status page), `fill` (one block that fills its box). | Skeleton, Panel | Status, People |
| `AdminNav` | "{pageName} admin", "You: {you}", and the admin menu with one equal column per item. The current item has `aria-current="page"` and an underline. | layout only, Tag | Status (admin), People |
| `Tabs` | Filter tabs under a visible `label`, for example "All (120)" and "Hidden (2)". The current tab has a check mark, so color is not alone. Each tab is 44 px tall. Load it with its screen through `lazy()`, because only admins see it (F46). | Tabs, Emoji | Notes (admin) |
| `PersonCard` | One person: name, tags, email, join time, actions and an optional reason | Panel | People |
| `BabyStats` | A card with one row for each fact: an emoji, a label and a value. A row with no value is not shown. | Emoji | Status (BabyFacts) |
| `BigThree` | The sun, moon and rising signs under a heading. `layout`: `tiles` (one card each), `list` (flat rows inside a `Panel`). A `null` sign is not shown. With no sign, it shows nothing. | Panel, Heading, Emoji | Status (BabyFacts), BabyDetails |
| `PlaceField` | The birth place, typed by hand. `mode`: `fields` (a name, latitude, longitude and time zone), `saved` (the place and "Change", which opens the fields). | Field, FieldFrame, Button | PageStep, BabyDetails |
| `Toaster`, `notify()` | Short messages after an action, with an optional second line: `notify(title, kind, text)` | Toast | App, every write |

Mockup styles that no v1 part covers yet. Add each part with the feature that needs it:

- Laptop two-column status (mockup 27): a `wide` variant on `Page`, with notes.
- The "N new since you last looked" banner: a `Banner` part, with the people "new" mark.
- Role picker tabs: a `RoleTabs` part, with helpers and roles.
- The mockups use `red-600`, `bg-black` and `text-white` for errors. v1 uses the `--danger` tokens in `ErrorBox` and `Field` instead.

Base files for v1: button, card, input, textarea, label, input-otp, badge, progress, alert, alert-dialog, dialog, toast, skeleton. Notes add tabs. Add a base file with the neobrutalism CLI only. The CLI files import `lucide-react` icons: change each one to an emoji (F49). A change to a base file needs a reason in the PR.

## The data module

`src/data/` is the only place that talks to Supabase (H2, H3, F21).

- `rpc.ts` holds one function: `rpc(name, args)`. It sends one `fetch` POST to `<VITE_SUPABASE_URL>/rest/v1/rpc/<name>`, with the publishable key and the session token. It is the one place for errors. It turns each failure into an `AppError` with a code. For an unknown error, it calls `track('rpc_error', { rpc, error_code, duration_ms })`. It also holds one type guard per SQL function in `isReply`. A reply that fails its guard is a `bad_reply` error. A feature PR that adds a SQL function adds its guard line.
- `photo.ts` is the only file that calls the Storage API (H2). `shrinkPhoto(file)` makes an upright JPEG of at most 1600 px and 1 MB, with no GPS data. `uploadPhoto`, `loadPhoto` and `deletePhoto` send the session token. `loadPhoto` returns a `blob:` address, and the caller revokes it.
- `api.ts` holds one typed function per SQL function, for example `nextStage(note)` and `getShareLink()`. Its types come from `database.types.ts`. Hooks call `api.ts`, never `rpc()`.
- `errors.ts` maps each error code to simple English text. A SQL function raises a short code, for example `raise exception 'setup_closed'`. An unknown code shows "Something went wrong. Try again."
- `auth.ts` sets up `@supabase/auth-js` with `persistSession` and `autoRefreshToken` on. The session lives in local storage and refreshes itself. A person signs in once on each browser. The iPhone home screen app has its own storage, so it needs one more sign-in.
- The shared link: `page.join_secret` holds the secret. `get_share_link()` returns it to admins only, so `People` can show `CopyLink` at any time. `make_new_link()` replaces it.
- `track()` lives in `src/lib/track.ts`. If `VITE_HONEYCOMB_WEB_KEY` is empty, it returns at once. Event names and field types are TypeScript types (H13).

## SQL layout

```text
supabase/migrations/
  <timestamp>_base.sql           private schema, pgcrypto, revoke default execute from public and anon
  <timestamp>_private.sql        private.current_person(), private.require_role(), private.log_event()
  <timestamp>_fn_tables.sql      page, people, people_events, stages, status_changes. RLS on, no grants.
  <timestamp>_fn_setup.sql       setup_open, claim_setup, save_settings, save_stages, finish_setup
  <timestamp>_fn_access.sql      ping, check_email, join, get_share_link
  <timestamp>_fn_link.sql        make_new_link
  <timestamp>_fn_status.sql      check_status, get_status, next_stage, previous_stage
  <timestamp>_fn_people.sql      add_person
  <timestamp>_fn_people_list.sql list_people, remove_person
  <timestamp>_fn_close.sql       private.require_open, close_page, get_status with arrived_at and closed
  <timestamp>_fn_close_writes.sql the setup, people and join functions with the closed check
  <timestamp>_fn_close_people.sql remove_person and make_new_link with the closed check
  <timestamp>_fn_notes.sql       the notes table, post_note, get_status with the newest 3 notes
  <timestamp>_fn_notes_log.sql   list_notes, 50 notes a page
  <timestamp>_fn_updates.sql     post_update, and the note kind in get_status and list_notes
  <timestamp>_fn_notes_admin.sql hide_note, show_note, and the hidden notes in list_notes for admins
  <timestamp>_fn_push.sql        push_subscriptions, save_push_subscription, remove_push_subscription, and remove_person with the phones
  <timestamp>_base_photos.sql    the private photos bucket, photo_role_ok, the policies on storage.objects
  <timestamp>_fn_push_stage.sql  the trigger that calls send-push, its access, and at most 10 phones for each person
  <timestamp>_fn_push_updates.sql post_update with the alert, and the trigger on notes
  <timestamp>_fn_push_joins.sql  join with the alert, and the trigger on people
  <timestamp>_fn_photo.sql       the baby table, save_photo, remove_photo, and the photo in get_status
  <timestamp>_fn_details.sql     the birth place and the baby details in the baby table, save_details, and the place in save_settings
  <timestamp>_fn_details_status.sql get_status with the details, and with the place for admins only
supabase/tests/
  locked_tables.test.sql         catalog checks for every table and function (below), and who can use the photos bucket
  generic_roles.test.sql         calls every listed function as a removed person and each lower role
  function_roles.sql             each member function and its minimum role
  setup.test.sql, access.test.sql, status.test.sql, people.test.sql, notes.test.sql, notes_log.test.sql, notes_hide.test.sql, updates.test.sql, push.test.sql, push_stage.test.sql, push_updates.test.sql, push_joins.test.sql, photo.test.sql, details.test.sql   rules of each function group
supabase/seed.sql                made-up users at example.com, for local tests only
```

- One file per function group. To change a function after merge, add a new migration such as `<timestamp>_fn_status_add_notes.sql`. It holds the full `create or replace function`.
- Every public function has this shape:

```sql
create or replace function public.next_stage(note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('parent');  -- raises no_access if not signed in, removed, or below the role
begin
  -- work here, with schema-qualified names only
  perform private.log_event('stage_changed', jsonb_build_object('stage_index', 2));
end;
$$;

revoke execute on function public.next_stage(text) from public, anon;
grant execute on function public.next_stage(text) to authenticated;
```

- The locked-tables test reads the Postgres catalog, so a new table or function is covered with no edit. It checks that:
  1. Every table in `public` has row level security on and no policies.
  2. `anon` and `authenticated` have no privileges on any table in `public`.
  3. A direct `select` on each table fails for `anon` and for `authenticated`.
  4. Every function in `public` is `security definer` with `search_path=""`.
  5. `anon` can run only `ping`, `setup_open` and `check_email`.
  6. No function in `public` has a `private` helper's name, for example `log_event`.
- The generic roles test reads `function_roles.sql`. A public function that is not in the list fails the test, except the 5 open ones and `photo_role_ok` (H5).
- `seed.sql` runs only on the local database. `supabase db push` in the deploy workflow does not run it.

## Work types

Each issue and each PR has exactly one label: `tooling` or `feature` (P5). The paths decide the type, so CI can check it.

| Type | Paths |
|---|---|
| `tooling` | CI and scripts: `.github/`, `scripts/`, `rules/`. Root config: `package.json`, the lock file, `vite.config.ts`, `tsconfig.json`, `.oxlintrc.json`, `sgconfig.yml`. More root config: `.size-limit.json`, `playwright.config.ts`, `components.json`, `index.html`, `public/`. Front end: `src/ui/`, `src/components/ui/`, `src/themes/`, `src/index.css`, `src/lib/`, `src/main.tsx`, `src/sw.ts`. More front end: `src/app/` except `routes.ts`, `src/data/rpc.ts`, `src/data/auth.ts`, top-level `e2e/*.spec.ts` only. SQL: `supabase/config.jsonc`, `*_base*.sql` and `*_private*.sql` migrations, `locked_tables.test.sql`, `generic_roles.test.sql`. |
| `feature` | `src/screens/`, `src/features/`, `src/app/routes.ts`, `src/data/api.ts`, `src/data/errors.ts`, `supabase/migrations/*_fn_*.sql`, `supabase/tests/function_roles.sql`, the group tests in `supabase/tests/`, `supabase/seed.sql`, `e2e/states.ts`, `e2e/fixtures/`, `e2e/flows/*.spec.ts` |
| either | `docs/`, `README.md`, `src/data/database.types.ts`, `supabase/functions/`. Also edits to existing files in `src/ui/`, `src/components/ui/`, `src/themes/`, `src/lib/`, `src/sw.ts`, `src/data/rpc.ts`, `src/data/auth.ts`, `src/app/screens.ts` and top-level `e2e/*.spec.ts` only. A new file there is still `tooling`. In a `tooling` PR that changes `.oxlintrc.json` or `rules/`: edits to existing `feature` files, to fix what the new rule flags. A new file there is still `feature`. |

Why these lines:

- **Shared parts are tooling.** Every screen depends on them, and a new part needs a person's judgment (H15). So a feature PR that needs a new part waits for a small tooling PR first. This keeps feature PRs small enough to auto-approve later.
- **Migrations split by name.** A `fn_` migration holds a feature's functions, and it can create that feature's own table. It travels with the feature and its tests. The `base` and `private` migrations hold what every function depends on, so they are tooling.
- **The push sender goes with its alert.** Each alert needs a migration and a change in the sender, and sometimes in `src/sw.ts`. So a feature PR can change them, and each alert is one PR.
- **A lint rule fixes its own hits.** A new lint rule must pass on `main` when it merges. So the `tooling` PR that adds it can fix the hits in existing feature files, and the rule never waits for a second PR.
- **A test file follows the file it tests.** `refresh.test.ts` is `feature`, and `themes.test.ts` is `tooling`.

A PR with files of both types fails: "Split this PR: tooling and feature changes go in separate PRs." Open the tooling PR first. After it merges, open the feature PR from the newest `main`.

## Where later features plug in

| Feature | What it adds | What v1 already has |
|---|---|---|
| Download notes | `export_notes`, and a button in `AdminNotes`. | `notes.hidden_at`, `AdminNotes` |
| Helpers and roles | `set_role`. A `RoleTabs` part on the `Tabs` part. | `private.require_role()` already ranks parent, helper and guest |
| Removed log and restore | `list_removed`, `restore_person`, a tab in People | `remove_person` already writes `people_events` |
| Alerts | `check_alerts` function and `alerts.yml`, which replaces `ping.yml` | Daily ping job |
| Telemetry | A key in a repository variable and a Vault secret. No code change. | `track()` and `private.log_event()` calls are in place |
| More themes | One file in `src/themes/` per theme (`docs/frontend.md`, Add a theme) | Tokens, `data-theme`, the theme test, screenshots per theme |
| Parents pick a theme | A `page.theme` column. `save_settings` takes it, and `get_status` returns it. A picker on the Settings screen. `src/app/` sets `data-theme` from it, so F17 changes to allow that one file. The phone setting stays the default. | `data-theme` on `<html>`, `names.ts` |

## Speed

The owner wants build, tests and page load to be fast.

1. **Tools.** Vite builds. Vitest runs the unit tests and shares `vite.config.ts`. `tsc --noEmit` checks types with TypeScript 7, the native compiler. oxlint lints, because it is a Rust linter that runs in well under a second here, and the mockups already use it. ast-grep checks code patterns, also in under a second. No Jest, no Babel, no ESLint. Babel as a dependency of a build plugin is OK, but our code never runs through it.
2. **Test layers.** Most tests are Vitest unit tests on plain functions, with no network, no database and the `node` environment. pgTAP covers the SQL rules. Playwright covers the run-time rules, on the built site, with fake RPC replies and no network.
3. **Local Postgres.** CI and local runs use `supabase db start`, which starts only the Postgres container, with Supabase's roles and `auth` schema. It is faster than `supabase start`, which starts about 10 services. Plain Postgres needs extra setup for the `auth` schema and the `anon` and `authenticated` roles, so it is not faster in total. The bootstrap ticket checks that `auth.uid()` works under `supabase db start`. If it does not, CI uses `supabase start` with every service except the database turned off (`-x`).
4. **CI.** One workflow, `pr.yml`, with parallel jobs. Path filters skip jobs that a PR cannot affect. `actions/setup-node` caches npm. `concurrency` with `cancel-in-progress: true` stops older runs on the same branch. `docs/checks.md` lists the jobs.
5. **One local command.** `npm run check` runs every fast check and prints the table by rule id.

Budgets. The owner approved these numbers on 2026-12-16. A PR that misses one says so.

| Budget | Target | Checked by |
|---|---|---|
| `npm run check` on a laptop, after install | 30 s | the runner prints its time |
| PR CI wall time | 3 min | CI run time |
| Bundle and page load | F46 and the Page load table in `docs/frontend.md` | `size-limit`, and Lighthouse later |

## Review checklist

The checklist is the rule table in `docs/checks.md`, one row per rule: 83 rules. 73 have a fully deterministic check, and 5 have a partly deterministic check. 5 are reviewer only: H15 (reuse a part), P4 (scope), F4 (prop drilling), F39 (color alone) and F52 (one part per kind). A reviewer reads those 5 rules, plus the human half of the 5 partly checked rules (H9, H11, H12, H13, F53). CI checks the rest.

## Path to automated reviews

1. **Bootstrap ticket.** `pr.yml` runs the `rules`, `sql`, `e2e` and `pr` jobs from `docs/checks.md`, with the screenshot comment.
2. **Branch rule.** The maintainer turns on branch protection for `main` and requires all 4 jobs. It is free on a public repo.
3. **Option: an automated PR reviewer.** One option is the Claude Code GitHub Action. It reads `CLAUDE.md` and comments on the reviewer-only rules. It never approves and never merges. Add it after about 5 merged PRs. By then the rules are stable. It needs an API key or a subscription token as a repository secret, so check its cost against the $0 rule first. This is an option, not a decision.
4. **Later.** Auto-approval for small feature PRs, with the conditions in `docs/checks.md`. Lighthouse CI on the live site after each deploy, for the page load targets.
