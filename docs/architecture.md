# Baby tracker architecture

## Decisions

The decisions log is [decisions.md](decisions.md). It lists each decision with its date, newest last.

## Terms

Terms used in this doc:

- **Admin**: a parent or a helper.
- **Member**: a person on the list who joined and is not removed.
- **Shared link**: the one link that admins send to guests. It holds a long random secret after the `#`.
- **Copy**: one family's own GitHub repo, made from the public repo, with its own Supabase project.

## The plan

| Part | Choice | Cost |
|---|---|---|
| App type | A website that people can add to the home screen (PWA) | $0 |
| Front end | Vite + React + TypeScript + Tailwind v4, with neobrutalism.dev components (MIT license). No Next.js. | $0 |
| Hosting | GitHub Pages on a public repo. A GitHub Actions workflow builds the page. Hash routes, so page links work on GitHub Pages. Vite `base` is the repo subpath. | $0 |
| Build variables | The Supabase URL and public key come from GitHub repository variables at build time. The code holds no URL, no key and no personal details. | $0 |
| Data and checks | Supabase Postgres. Row level security is on, and the browser cannot read any table directly. All reads and writes go through SQL functions. | $0 |
| Sign-in | Supabase email sign-in with a 6-digit code. Free Gmail SMTP sends the codes. | $0 |
| Access | One shared link. A person opens it, signs in with their email, and types their name. | $0 |
| Status | An ordered list of stages. One "Next stage" button, one "Back" button, and an optional short note. "Post update" sends the note alone, with no stage move. | $0 |
| Freshness | The open page checks about every 30 seconds with a small call. When something changed, it loads the full status. A hidden tab does not check. See "Refresh rule". | $0 |
| Notes | Members write notes, and every member sees them. The status page shows the newest 3. The note form is there too, but not in the parent view. A full log shows 50 a page. | $0 |
| PWA | Manifest, icons and a service worker in the first version. The service worker is push-ready. | $0 |
| Telemetry | A `track()` module and a server hook, both off until a Honeycomb key is set. | $0 |
| Photos | 1 birth photo, at the last stage, in a private Supabase Storage bucket. | $0 |
| Push | A phone alert for each stage move forward and each parent update, and for parents when a guest joins. See "Push". | $0 |

Accounts each family needs, all on a personal email:

1. A GitHub account.
2. A free Supabase account. Watch for a card prompt at signup.
3. A new Gmail account for the page, with 2-Step Verification and an app password.

Keep-awake: a free GitHub Actions job calls `ping()` once a day, so the project does not pause after 1 week of low use. The job stays in the first version.

## Set up your own copy

These are the steps another family follows, in order. This text also goes into the repo README.

1. On GitHub, open the public repo and click "Use this template". Make a new public repo. A template copy is not a fork, so its scheduled jobs run.
2. Make a free Supabase project.
3. In the new repo, add the repository variables `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`. Add the repository secrets `SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROJECT_REF` and `SUPABASE_DB_PASSWORD`. Then do the "Push keys" steps in the README. They add the variable `VAPID_PUBLIC_KEY` and the secret `VAPID_PRIVATE_KEY`.
4. Do the "Email setup" steps in Gmail and the Supabase dashboard.
5. In the repo settings, set Pages to deploy from GitHub Actions.
6. In the Actions tab, run the "Deploy" workflow. It applies the schema to your Supabase project, deploys the push sender, builds the page and deploys it. After this, each merge to `main` runs it again.
7. Open your Pages URL at once and sign in. You become the first parent. Do not share the URL before this step.
   To test first, run the "Empty the database" workflow when you finish testing, then do this step again. The README section "Before you share the page" has the steps.
8. Follow the setup screens: page name, due date, stages, admins. Copy the shared link and send it to your guests.

## Code rules

- No personal details in the repo: no names, emails, dates, places or photos. Examples in code use `example.com` and made-up names.
- No hard-coded Supabase URL or key. The build reads them from `import.meta.env`, and the Deploy workflow sets them from repository variables.
- Commits use the GitHub noreply email.
- A check runs before each push and looks for emails, keys and Supabase URLs in the code.

## Roles

| Role | Can do |
|---|---|
| Parent | Everything a helper can do. Also: make a person a parent, and remove or demote a helper or a parent. |
| Helper | Move the stage. Post an update with no stage move. Change the page name, due date and stages. Close the page. Hide, show and download notes. Add people, remove guests and restore people. Make a new shared link. |
| Guest | See the status. Read and write notes. |

Role rules:

1. Only a parent can make a person a parent.
2. Only a parent can demote a helper or a parent. Demote means any change from Parent or Helper to a lower role.
3. A helper can add a person as Helper or Guest, and can change a Guest to Helper.
4. Helpers can remove only guests. Only a parent can remove a helper or a parent.
5. No one can remove or demote the last parent.
6. A person with no pre-approval joins as Guest.

## Sign-in and joining

Everyone signs in the same way. The page calls `signInWithOtp` with the email, then `verifyOtp` with `type: 'email'` and the 6-digit code. The code flow has no redirect, so the hash routes and the iPhone home-screen app both work.

There are 3 sign-in screens:

| Screen | Who uses it | What happens |
|---|---|---|
| `/#/setup` | The first person on a new copy | Name and email, then code. Then `claim_setup(name)` makes them the first parent. The page shows this screen only while `setup_open()` is true. |
| `/#/join/<secret>` | A new person with the shared link | Email, code, name. Then `join(secret, name)` adds them. |
| `/#/signin` | A person already on the list: a pre-approved person, a restored person, or a member on a new phone | Email, code. Then `join(null, name)` links them to their row. A person not on the list gets "Ask for the link." |

The `/#/signin` screen also helps the iPhone home-screen app, which has its own storage and has to sign in again. Research did not check that iOS keeps the `#secret` in the home-screen start address.

### First parent

When the page opens, it calls `setup_open()`. This function needs no sign-in. If no parent exists, it returns true. Then the page shows `/#/setup`.

The first person to finish the email code and call `claim_setup(name)` becomes the first parent. `claim_setup` does 2 things in one transaction:

```sql
insert into public.page (id) values (1) on conflict (id) do nothing;
-- if no row was inserted, raise 'setup_closed'
insert into public.people (email, user_id, name, role, joined_at)
values (auth.jwt() ->> 'email', auth.uid(), name, 'parent', now());
```

The primary key on `page.id` is the guard. If 2 people call it at the same time, Postgres lets only one insert win. The other caller gets "setup_closed". Because `claim_setup` makes the `page` row and the first parent together, "no `page` row" and "no parent" mean the same thing. After the first claim, the `page` row exists, so setup is closed to everyone else for good. The last-parent rule keeps a parent on the list after that.

The first parent can call `claim_setup` again until `finish_setup` runs, for example after a reload or a lost reply. Then it changes nothing and returns their name. The setup screen uses this: if `setup_open()` is false and the person is signed in, it calls `claim_setup` once more. If that works, setup goes on at step 1. Otherwise the page shows "This page is already set up". After `finish_setup`, `claim_setup` refuses everyone.

Then the first parent:

1. Types the page name, due date and stages.
2. Adds other parents and helpers with a name (optional), an email and a role.
3. Taps "Finish". `finish_setup()` makes the first shared link and the page shows it to copy.

### Pre-approval

An admin adds a person with a name (optional), an email and a role, in setup and on the People screen. This makes a `people` row with no `user_id` yet. People shows the row as "Not joined yet" until `joined_at` is set. When that person signs in, through the shared link or `/#/signin`, `join` finds the row by email and links it. They get the role the admin chose.

### Removal and restore

An admin removes a person. `remove_person` sets `removed_at` on their row and adds a `removed` row to `people_events`. The `people` row stays, so the email stays blocked. Every function checks the caller's row on every call. So the next call from a removed person fails, and the page shows "You no longer have access" within one refresh.

If a removed person still has the shared link, they can sign up again with a different email. So the remove dialog offers "Remove and make a new link" as one button.

An admin restores a person. `restore_person` clears `removed_at`, sets the role to Guest and adds a `restored` row to `people_events`. The person signs in again on `/#/signin`. An admin can then give them a higher role, within the role rules. Coming back as a guest is a default, and the owner can change it.

A removed person's notes stay as they are. Admins can still hide them. This is a default, and the owner can change it.

The email step checks for a removed email before any code goes out. The sign-in screens call `check_email(email)` first. If the email is removed, the page shows "You no longer have access" and does not call `signInWithOtp`. So a removed person cannot use up the email limit from the page.

The removed list shows each removed person, who removed them and when. If the person was restored, it also shows who restored them and when.

## Data model

All tables live in the `public` schema. Row level security is on for each table, with no policies. The browser cannot read or write any table directly. No table holds a family id, because one database holds one page.

### `page`

One row only. The settings for the page, and the shared link. `claim_setup` makes the row. No row means setup is open.

| Column | Type | What it is for |
|---|---|---|
| `id` | `int` primary key, check `id = 1` | Keeps the table to one row. Guards the first-parent claim. |
| `name` | `text`, null | The page name, for example "Baby R" |
| `due_date` | `date`, null | Shown on the status page |
| `join_secret` | `text`, null | The shared link secret, so admins can copy the link again. Only `get_share_link()` returns it, to admins. Null until setup finishes. |
| `link_made_at` | `timestamptz`, null | When the current shared link was made |
| `setup_done_at` | `timestamptz`, null | Null until the first parent finishes setup. Guests cannot join before it. |
| `closed_at` | `timestamptz`, null | Set when an admin closes the page |
| `notes_changed_at` | `timestamptz` | Set when a note or a parent update is posted, when a note is hidden or shown, and when the photo or the baby details change. The refresh check reads it. |

The shared link is 2 columns here, not its own table. Only one link works at a time, and nothing needs the old links.

### `people`

One row per email. Pre-approvals and members share this table.

| Column | Type | What it is for |
|---|---|---|
| `id` | `uuid` primary key | Person id, used by notes and status changes |
| `email` | `text` unique, lowercase | The sign-in email. Admins see it. Blocks a removed email from joining again. |
| `user_id` | `uuid` unique, references `auth.users`, null | Null for a pre-approval. Set when the person signs in the first time. |
| `name` | `text`, null | The name an admin typed at pre-approval, or null. When the person joins, the name they type replaces it. |
| `role` | `text`, check in `parent`, `helper`, `guest` | What they can do |
| `added_by` | `uuid` references `people`, null | The admin who pre-approved them. Null for the first parent and for guests who joined by link. |
| `joined_at` | `timestamptz`, null | When they first signed in. Null means pre-approved, not joined. People shows it as "Not joined yet". |
| `removed_at` | `timestamptz`, null | Not null means no access now. `restore_person` sets it back to null. |
| `people_seen_at` | `timestamptz`, null | Admins only. The last time this admin opened the People list. Drives the "new" mark and the "N new since you last looked" banner. |
| `join_pushed_at` | `timestamptz`, default `now()` | When the push sender took this join. Null means that its alert waits. Only the first `join` of a guest sets null. No function returns it. |

Pre-approvals live in `people`, not in their own table, for 3 reasons:

1. One email has one row, so a role change, a join and a removal all touch the same row.
2. A removed email stays blocked, because its row stays.
3. `join` makes one lookup by email, not two.

### `people_events`

The log of removals and restores. Functions only add rows. No function changes or deletes a row.

| Column | Type | What it is for |
|---|---|---|
| `id` | `bigint` identity primary key | Order of events |
| `person_id` | `uuid` references `people` | The person who was removed or restored |
| `kind` | `text`, check in `removed`, `restored` | What happened |
| `done_by` | `uuid` references `people` | The admin who did it |
| `done_at` | `timestamptz`, default `now()` | When it happened |

Why a table, not columns on `people`: one person can be removed, restored and removed again. Columns such as `removed_by` and `restored_by` keep only the last time, so the log loses history. `people.removed_at` stays as the current state, because every function checks it on every call. `remove_person` and `restore_person` write both in one transaction.

### `stages`

The ordered list of stages.

| Column | Type | What it is for |
|---|---|---|
| `id` | `int` primary key | Stage id |
| `position` | `int` unique | Order on the page, from 1 |
| `label` | `text` | What people see, for example "At the hospital" |

### `status_changes`

The history of stage moves. The newest row is the current stage.

| Column | Type | What it is for |
|---|---|---|
| `id` | `bigint` identity primary key | Order of changes. The refresh check reads the newest id. |
| `stage_id` | `int` references `stages`, on delete set null | The stage after this move |
| `label` | `text` | A copy of the stage label, so the history still reads right after a stage is renamed or removed |
| `note` | `text`, null, max 200 characters | The optional short note with the move |
| `changed_by` | `uuid` references `people` | The admin who moved it |
| `changed_at` | `timestamptz` | Shown as "updated 5 min ago" |
| `pushed_at` | `timestamptz`, default `now()` | When the push sender took this move. Null means that its alert waits. Only `next_stage` sets null. |

### `notes`

Notes from members.

| Column | Type | What it is for |
|---|---|---|
| `id` | `bigint` identity primary key | Order, and the cursor for paging |
| `person_id` | `uuid` references `people` | Who wrote it. The page shows their name. |
| `body` | `text`, max 500 characters | The note |
| `kind` | `text`, check in `note`, `update` | `update` is a parent update from `post_update`. It shows with a "Parent" tag, and next to the stage while it is the newest news. |
| `created_at` | `timestamptz` | Shown with the note, and used for the rate limit |
| `hidden_at` | `timestamptz`, null | Set when an admin hides the note |
| `hidden_by` | `uuid` references `people`, null | The admin who hid it |
| `pushed_at` | `timestamptz`, default `now()` | When the push sender took this update. Null means that its alert waits. Only `post_update` sets null. |

### `baby`

The birth photo, the baby details and the birth place. One row only. The first save of a place, a photo or a detail makes it, so a row can exist before the birth. Null means not known yet.

| Column | Type | What it is for |
|---|---|---|
| `id` | `int` primary key, references `page`, check `id = 1` | Keeps the table to one row |
| `photo_path` | `text`, null | The name of the file in the `photos` bucket. Null for no photo. |
| `photo_alt` | `text`, null, 1 to 120 characters | What the photo shows. A screen reader reads it out. |
| `name` | `text`, null, 1 to 40 characters | The name of the baby |
| `weight_oz` | `int`, null, 1 to 320 | The weight in ounces. The page shows pounds, ounces and kilograms. |
| `born_on`, `born_at` | `date` and `time`, null | The birth as the parent typed it, in `time_zone`. There is no `born_at` without `born_on`. Each phone shows it as typed. |
| `sun_sign`, `moon_sign`, `rising_sign` | `text`, null, one of the 12 names | The signs. The browser of the parent computes them. |
| `place_name`, `lat`, `lng`, `time_zone` | `text`, `numeric`, `numeric` and `text`, null | The birth place, typed by hand. Only parents and helpers can read it. |
| `updated_at` | `timestamptz` | When a value in this row last changed |

### `push_subscriptions`

The phones that get alerts, one row per phone. See "Push".

| Column | Type | What it is for |
|---|---|---|
| `id` | `bigint` identity primary key | Row id |
| `person_id` | `uuid` references `people`, on delete cascade | Whose phone it is. One person can have several rows. |
| `endpoint` | `text` unique | The push service address. It names one phone, so the same phone keeps one row. |
| `p256dh` | `text` | Push encryption key |
| `auth` | `text` | Push auth secret |
| `created_at` | `timestamptz` | When this phone was first saved |

Removing a person also deletes their push subscriptions: `remove_person` deletes that person's rows in the same transaction.

A phone keeps its own subscription until a person taps "Turn off alerts". So each time the status page opens on a phone with alerts on, it saves the phone again. This gives the phone to the person who is signed in now. It also brings back the row of a restored person.

## How the server part works

There is no server of our own. Supabase is the server.

1. Supabase gives every SQL function a web address. The page calls a function by name, for example `get_status`. Supabase sends the caller's sign-in token with each call.
2. Each function is `security definer` with `search_path = ''`. It runs with the table owner's rights.
3. Each function except `ping`, `setup_open`, `check_email`, `claim_setup`, `join` and `photo_role_ok` starts with one check. It finds the `people` row where `user_id = auth.uid()`. If there is no row, or `removed_at` is not null, it raises an error.
4. Admin functions then check the role. Parent-only steps check for `parent`.
5. Only the `authenticated` role can run the functions. `ping`, `setup_open` and `check_email` are the only functions that `anon` can run.
6. The shared link secret is 32 random bytes from `pgcrypto`. The database stores the secret itself in `page.join_secret`, so admins can copy the link again. No table is readable from the browser, and only `get_share_link()` returns the secret, to admins. A new link replaces it. This reverses the hash-only plan.

The birth photo goes in Supabase Storage, in a private bucket called `photos`. It takes JPEG files up to 2 MB. The phone makes each photo smaller before the upload, and this also removes the GPS data. The browser calls the Storage API for a file, not a SQL function. So policies on `storage.objects` hold the access rules, and each one calls `photo_role_ok`. Every member can read a file. Only parents and helpers can add, change or remove one. A file link without the sign-in gives nothing, and nobody can make a signed link, which works without the sign-in.

The page shows a photo only when `baby.photo_path` names it. So the browser uploads the new file first, then calls `save_photo`, then deletes the old file. If `save_photo` fails, it deletes the new file. If only the last delete fails, the save still counts, and an unused file stays in the bucket. The policies do not look at `closed_at`, but the page offers no change after close, and both photo functions refuse it.

Functions:

| Function | Who can call it | What it does |
|---|---|---|
| `ping()` | Anyone, no sign-in | Keeps the project awake. Called by the daily GitHub Actions job. |
| `setup_open()` | Anyone, no sign-in | If no parent exists, returns true |
| `photo_role_ok(min_role)` | Anyone signed in | Returns true if the caller is a member with at least that role, and false for everyone else. The photo policies call it. |
| `check_email(email)` | Anyone, no sign-in | If the email belongs to a removed person, returns "removed". Otherwise returns "ok". The page calls it before it sends a code. |
| `claim_setup(name)` | Anyone signed in | Makes the `page` row and the first parent in one step, and returns their name. If the `page` row exists, it refuses with "setup_closed". The first parent can call it again until setup is done, and it returns their name. |
| `join(link_secret, name)` | Anyone signed in | Finds the `people` row by the caller's email. If the row is removed, it refuses. This is a second check, after `check_email`. If a row exists, it links `user_id`, sets the name and `joined_at`, and keeps the role. If no row exists, it checks the secret against `page.join_secret`, then adds the caller as Guest. Before setup is done, it refuses everyone with no pre-approved row. When the page is closed, it refuses everyone who is not on the list. A member on a new phone and a pre-approved person still get in. The first join of a guest starts the phone alert to parents. |
| `check_status()` | Member | The small refresh call. Returns the newest `status_changes.id`, `page.notes_changed_at`, and whether the page is closed. |
| `get_status()` | Member | Returns the page name, due date, stage list, current stage, its note and time, the newest 3 visible notes with the count of all visible notes, the newest visible parent update, the photo's path and description, the baby details with the signs, and the caller's name and role. A parent or a helper also gets the birth place. For a guest, the 4 place values are null. Each note has its `kind`. At the last stage, `arrived_at` is the time of the move to it. The page does not show it now, but a page that is already open needs it. `closed` is true after close. |
| `list_notes(before_id, only_hidden)` | Member | Returns up to 50 notes older than `before_id`, newest first. With no `before_id`, it returns the newest 50. A guest gets visible notes only. An admin also gets the hidden notes, with `hidden` true, and with `only_hidden` gets only those. After close, an admin gets what a guest gets. Each row has its `kind`, `older` (the count of notes after this page), `total` and `hidden_total`. |
| `post_note(body)` | Member | Saves a note, trimmed, and sets `page.notes_changed_at`. Refuses a blank note (`note_empty`), more than 500 characters (`note_too_long`), and more than 10 an hour from one person (`note_rate_limit`). |
| `post_update(body)` | Admin | Saves a parent update as a note with the kind `update`, trimmed, and sets `page.notes_changed_at`. It adds no `status_changes` row, so the stage and `arrived_at` stay. It also starts the phone alert. Refuses a blank update (`note_empty`), more than 200 characters (`update_too_long`), and more than 10 notes and updates an hour from one person (`note_rate_limit`). |
| `save_photo(path, alt)` | Admin | Puts an uploaded photo on the page with its description, trimmed, and sets `page.notes_changed_at`. Refuses a path with a wrong shape or no file (`bad_photo`), a blank description (`photo_text_empty`), and more than 120 characters (`photo_text_too_long`). Returns the path of the photo it replaced, or null. |
| `remove_photo()` | Admin | Takes the photo off the page and sets `page.notes_changed_at`. Returns its path, or null when there was none. |
| `save_details(name, weight_oz, born_on, born_at, sun_sign, moon_sign, rising_sign, place_name, lat, lng, time_zone)` | Admin | Saves every detail and the birth place in one step, and sets `page.notes_changed_at`. A value that is left out is cleared. Refuses a name over 40 characters (`baby_name_too_long`), a wrong weight (`bad_weight`), a time with no date (`birth_date_needed`), an unknown sign (`bad_sign`) and a wrong place (`bad_lat`, `bad_lng`, `bad_place`, `bad_time_zone`). |
| `save_push_subscription(endpoint, p256dh, auth)` | Member | Saves the caller's phone for alerts. A phone that another person saved before moves to the caller. Refuses a value with a wrong shape (`bad_subscription`), because the values come from the browser. Keeps the newest 10 phones of a person. |
| `remove_push_subscription(endpoint)` | Member | Deletes the caller's phone. Another person's phone stays. |
| `next_stage(note)`, `previous_stage(note)` | Admin | Adds a `status_changes` row for the next or previous stage. `next_stage` also starts the phone alert. `previous_stage` sends none, and it stops an alert that still waits. |
| `hide_note(note_id)`, `show_note(note_id)` | Admin | Hides a note or a parent update, or shows it again, and sets `page.notes_changed_at`. A call that changes nothing sets nothing. |
| `export_notes()` | Admin | Returns all notes, hidden ones included. The page turns them into a download. |
| `list_people()` | Admin | Returns each member and pre-approval with name, email, role, join time and who added them, pre-approvals first, then newest join. A null join time shows as "Not joined yet". It only reads. The "new" mark and its `people_seen_at` update come later. |
| `list_removed()` | Admin | Returns each removed or restored person with their `people_events` history: removed by whom and when, restored by whom and when |
| `add_person(name, email, role)` | Admin, within the role rules | Pre-approves an email with a role. `name` is optional. Only a parent can add a parent. Refuses a removed email. |
| `set_role(person_id, role)` | Admin, within the role rules | Changes a person's role. A helper can only change Guest to Helper. Only a parent can demote a helper or a parent. Refuses to demote the last parent. |
| `remove_person(person_id)` | Admin, within the role rules | Sets `removed_at`, adds a `removed` event and deletes the person's phones from `push_subscriptions`. A helper can remove only guests. Only a parent can remove a helper or a parent. Refuses to remove the last joined parent with `last_parent`. A person who is already removed is left as is. |
| `restore_person(person_id)` | Admin | Clears `removed_at`, sets the role to Guest and adds a `restored` event |
| `get_share_link()` | Admin | Returns the current shared link secret, so the People screen can show and copy the link |
| `make_new_link()` | Admin | Makes a new secret, stores it in place of the old one and returns it. The old link stops working. People who already joined keep access. |
| `save_settings(name, due_date, place_name, lat, lng, time_zone)` | Admin | Saves the page name, the due date and the birth place. With no place values, the saved place stays. An empty `place_name` alone clears it. It refuses a wrong place, as `save_details` does. Used by setup. |
| `save_stages(stages)` | Admin | Saves the ordered stage list. Refuses to remove the current stage. |
| `finish_setup()` | Parent | Needs a page name and at least 2 stages. Sets `setup_done_at`, adds the first `status_changes` row at stage 1, and returns the first shared link. |
| `close_page()` | Admin | Sets `closed_at`. A second close changes nothing. After close, `get_status()` and `check_status()` still work, so everyone keeps the last status. `join` refuses everyone who is not on the list with "closed". Every write function raises "closed", through `private.require_open()`. |
| `log_event(name, fields)` | Internal only. The browser cannot call it. | The telemetry spot. Does nothing until a Honeycomb key is in Vault. See "Telemetry hooks". |

The secret sits after the `#` in the shared link, for example `/#/join/<secret>`. Browsers do not send that part to GitHub.

## Refresh rule

This rule protects the 5 GB a month egress limit. Research found that a refresh with the full note list goes over it.

1. On load, the page calls `get_status()` once.
2. Every 30 seconds, while the tab is visible, the page calls `check_status()`. The reply is a few dozen bytes.
3. If the newest `status_changes.id` or `notes_changed_at` changed, the page calls `get_status()` again.
4. When a person opens the full log, the page calls `get_status` once for their role, and `list_notes`. "Load more", and a tab in the admin view, call `list_notes` again. The 30-second check never calls it.

`notes_changed_at` changes on a hide, not only on a new note. So a hidden note leaves guests' screens within one check. A change of the photo or of the details sets it too, but it is no news: it gives no "New update!" toast and no phone alert.

The page downloads the photo once each time it opens, and again only when `photo_path` changes. The 30-second check never downloads a photo that loaded. If a download fails, the next checks try again, up to 3 tries for one path. The count starts over when the phone is online again.

## Deploy

`.github/workflows/deploy.yml` runs on each merge to `main`. It applies new migrations, deploys the push sender, builds the page and deploys it to GitHub Pages.

The `functions` job copies `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` into the Supabase Edge Function secrets, then deploys `send-push`. `VAPID_SUBJECT` is the site URL, so no email is in it. If a push key is missing, the deploy stops before the migrations, so nothing changes.

The `project-url` job writes the project address to Supabase Vault under the name `project_url`. The stage trigger (#59) reads it there, so no address is in the code. A second run changes nothing. If the job fails, the page still deploys, and the error gives the one SQL line that does the same by hand.

Each Pages deploy replaces the whole site, but an open page loads its screen files later, by the old names. So after `npm run build`, one step downloads the `assets/` files of the live site that `dist/assets/` does not have (#29). It keeps only the deploy before. Vite puts a hash in each file name, so an old file never replaces a new one.

## PWA

The first version is an installable PWA.

1. `vite-plugin-pwa` with `strategies: 'injectManifest'`. We write our own service worker, `src/sw.ts`. The default mode makes a worker with no place for push code.
2. The manifest has `name`, `short_name`, `description`, `start_url`, `display: 'standalone'`, and `scope` from Vite `base`. The family's page name is not in the manifest, because the manifest is built from the repo.
3. Icons: PNG at 192x192 and 512x512, plus a `maskable` icon. The page head has an `apple-touch-icon` and `theme-color`.
4. The service worker caches only the app files. It never caches Supabase calls, so the status is always fresh.
5. The service worker registers on the first load, for every visitor.
6. A home-screen help screen shows the iPhone and Android steps. The installed app signs in on `/#/signin`.

### Push-ready parts

These parts are in the first version, so push needs no rebuild:

1. The service worker is our own file and registers from the start. It has a `push` handler and a `notificationclick` handler. A new alert replaces the old one with the same `tag`, and a tap opens the status page. Nobody has to install the app again.
2. The manifest meets the iPhone home-screen rules: `display: 'standalone'`, icons and `apple-touch-icon`. iPhone sends web push only to an app on the home screen.
3. Sign-in works inside the installed app, through `/#/signin`.
4. The data model has the `push_subscriptions` table and its delete rule. See "`push_subscriptions`" above.

## Telemetry hooks

Telemetry comes later, but the code is ready now. No personal data goes into any event.

Front end: one small module, `src/lib/track.ts`, with `track(event, fields)`.

- If `VITE_HONEYCOMB_WEB_KEY` is empty, `track` returns at once and sends nothing. The key comes from a repository variable, the same way as the Supabase settings.
- If the key is set, it sends one `fetch` with `keepalive` to the `web` dataset.
- The event name is a TypeScript type with the 4 web events below, so a typo does not compile.
- The page never calls `track` on a refresh check.

Server: one internal SQL function, `log_event(name, fields)`.

- It reads a Honeycomb key from Supabase Vault. If there is no key, it returns at once. So it is off by default.
- If the key is set, it calls `net.http_post` from `pg_net` to the `server` dataset. `pg_net` is async, so the function does not wait.
- `join`, `next_stage`, `previous_stage`, `post_note`, `post_update`, `remove_person`, `save_photo` and `remove_photo` call it.

Event names:

| Event | Dataset | Extra fields |
|---|---|---|
| `page_load` | web | `route` without the secret (`/join`, not `/join/<secret>`) |
| `signin_code_requested` | web | none |
| `signin_failed` | web | `reason` (`wrong_code`, `expired`, `rate_limited`) |
| `rpc_error` | web | `rpc` (function name), `error_code`, `duration_ms` |
| `joined` | server | `pre_approved` (true or false) |
| `stage_changed` | server | `stage_index` |
| `note_posted` | server | `note_length` |
| `update_posted` | server | `note_length` |
| `photo_saved`, `photo_removed`, `details_saved` | server | none |
| `person_removed` | server | `new_link` (true or false) |

Common fields on every event: `name`, `role`, `app_version`, `installed`. Never sent: emails, names, note text, the link secret, user ids, person ids, codes, tokens, the page name, the due date, stage names and IP addresses.

## Email setup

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

## Defenses

- Every function checks the caller's `people` row on every call. A removed person loses access on their next call.
- A removed email cannot join again. `check_email`, `join` and `add_person` all refuse it. Only `restore_person` lets it back.
- `check_email` runs in the page. A person who calls the Supabase sign-in API directly skips it. The 60 emails an hour limit still caps that.
- No one can remove or demote the last parent. `set_role` and `remove_person` both check it.
- Helpers can remove only guests. Only a parent can make a parent, or remove or demote a helper or a parent. A restored person comes back as a guest, so a restore never gives admin access.
- Setup claim: the primary key on `page.id` lets only one person become the first parent. After that, `claim_setup` always refuses. The risk is a stranger who opens a new copy's URL before the family does. The owner accepts this risk, because the app is unknown for now. So there is no GitHub secret and no first-parent email check. The family signs in right after the first deploy (step 7 of "Set up your own copy").
- Sign-up rate limit: each new person needs a new email code. So the Supabase email limit (60 an hour) and the Gmail limit (500 a day) cap new sign-ups. `join` adds at most one row for each signed-in user.
- Note rate limit: each person can post 10 notes an hour, up to 500 characters each. Parent updates count too, up to 200 characters each.
- Egress: the "Refresh rule" keeps each 30-second check to a few dozen bytes.
- Only admins can read the shared link secret, through `get_share_link()`. An admin can make a new link at any time, and the old one stops working.
- Admins see each person's name and email, with a "new" mark, so they spot people they do not know.
- Search engines are told not to list the page. The page can use a neutral name.

## Push

The parts are the key pair, the handlers in `src/sw.ts`, and the Edge Function `supabase/functions/send-push/`. The build gets the public key as `VITE_VAPID_PUBLIC_KEY`. The private key is only in the GitHub secret and the Supabase secrets.

Members turn on alerts on the status page:

1. The "Phone alerts" panel has "Turn on alerts". The permission request follows the tap. Then the page saves the phone with `save_push_subscription`.
2. "Turn off alerts" deletes the row first, then the phone's own subscription. If the first step fails, alerts stay on and the person sees an error.
3. iPhone sends push only to the home screen app. So iPhone Safari shows the way to the install steps, not the button.

A stage move, a parent update or a new guest sends the alerts:

1. "Next stage" saves the move with `pushed_at` null. "Post update" does the same in `notes`. The first join of a guest sets `people.join_pushed_at` to null. A trigger on each table then calls `send-push` through `pg_net`, which does not wait. It reads the project address from Vault, under the name `project_url`.
2. If the address is missing or `pg_net` fails, the move, the update or the join is still saved. The database log gets a warning, and the alert waits for the next call.
3. `send-push` sets `pushed_at` or `join_pushed_at` and reads the rows of each table in one update. So 2 calls at the same time never send twice. If more than one move or update waits, only one sends: the newest stage move, or the newest update when no move waits. A hidden update never sends.
4. It sends to each phone of a person who is not removed, except the person who moved the stage or wrote the update. For a stage move, the title is the stage name. The body is the note. With no note, it is "The stage moved.", or "Tap to see the news." at the last stage. For an update, the title is "Note from" and the name, and the body is the text, cut to 120 characters.
5. A join alert goes to parents only, for example "Sam joined". If more than one guest waits, one alert names them, or counts them when there are more than 3. It has its own tag, so it does not replace an alert about the status.
6. A push that gets a 404 or 410 deletes that phone. No push is sent again. Each push has 10 seconds, and 20 go out at the same time.

Safety of the sender:

- Anyone can call it, because the database has no user token. So it ignores what the caller sends, and it answers only "ok". A call with no waiting alert does nothing.
- It sends only to the push services of Google, Apple, Mozilla and Microsoft, and it follows no redirect. A phone's address comes from the browser, so a guest could save any address.
- It uses the project's secret key, which has the `service_role` role. That role can read only the columns that the sender needs. It can write only `pushed_at` in `status_changes` and `notes`, and `join_pushed_at` in `people`, and delete only from `push_subscriptions`.
- Its log holds only counts and HTTP status codes of the pushes.

## Later: alerts

The plan comes after the first version.

- One hourly GitHub Actions job replaces the daily `ping`. It calls `check_alerts(check_secret)` and emails the admins through the same Gmail account.
- Alerts: stranger joined, signup burst, close to a free limit, health check failed, notes flood.
- A "stranger" is a member with `added_by` null who is not the first parent. No new table is needed for this.
- An `alerts_sent` table stops repeats for 6 hours.
- The admin page shows the same alerts as a banner.
- Egress is the one free limit we can get near. The "Refresh rule" is in the first version for this reason.
- Honeycomb triggers are an add-on for RPC errors and failed codes.

## Ruled out

- Native app: guests will not install one.
- Firebase: server code, storage and SMS need the paid plan.
- SMS codes and Twilio: not free.
- babystatus.com itself: it costs $29 and has no free tier.
- Cloudflare Pages + Workers + D1: an earlier pick. The owner chose GitHub Pages + Supabase instead.
- One link per person: admins have to make and send about 100 links. Rejected.
- PINs: the email code proves who the admin is and works on any device. A PIN adds a hash, a lockout and a reset flow for no gain.
- Anonymous guest sign-in: a guest has no email. So admins cannot tell who joined, and a removed guest joins again with a new anonymous id.
- Supabase's built-in email sender: it sends only to project team members, 2 an hour.
- Seed SQL for the first parent: it needs a SQL step, and other families must do everything in the app. Replaced by `claim_setup`.
- Many families in one database: each family makes its own copy, so no table needs a family id.

## First backlog items, after approval

1. **Skeleton and configuration.** Done when: a person follows steps 1 to 6 of "Set up your own copy", opens their Pages URL, and sees "connected". The URL and key come from repository variables, and the daily `ping` job runs.
2. **Locked tables.** Done when: a person runs the security test with the public key and every direct table read fails. Every function call without sign-in fails, except `ping`, `setup_open` and `check_email`.
3. **Email sign-in.** Done when: a person types their email, gets a 6-digit code from the page's Gmail, and signs in.
4. **First-parent setup.** Done when: on a new copy, the first person to sign in becomes the parent. A second person who tries at the same time gets "setup is closed".
5. **Setup screens.** Done when: the first parent sets the page name, due date and stages, adds admins with a name, email and role, and copies the first shared link.
6. **Join.** Done when: a guest opens the shared link, signs in, types a name and sees the status. A pre-approved person gets their role.
7. **Status and refresh.** Done when: an admin taps "Next stage" on a phone, and an open page on another phone shows the new stage within 30 seconds. The 30-second check uses `check_status()` only.
8. **Notes.** Done when: a member writes a note. The status page shows the newest 3, and the full log shows 50 a page.
9. **People and roles.** Done when: an admin adds people with a name, email and role, sees "Not joined yet" and the "N new" banner, changes roles within the rules and makes a new link. Only a parent can demote an admin. No one can remove or demote the last parent.
10. **Remove and restore.** Done when: an admin removes a person within the role rules, sees them in the removed list with who and when, and restores them. The removed email gets "You no longer have access" with no code sent. The restored person signs in again as a guest.
11. **Note tools.** Done when: an admin hides a note, guests stop seeing it within 30 seconds, and the admin shows it again or downloads all notes.
12. **PWA, push-ready.** Done when: a guest adds the page to the home screen on iPhone and Android, opens it, and signs in inside it. The push-ready parts are in place: our own service worker registers on first load, and the manifest meets the iPhone home-screen rules.
13. **Telemetry hooks.** Done when: with no Honeycomb key, the page and the database send no events. The 9 event calls are in the code.
