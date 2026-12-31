# Decisions

The product and architecture decisions, one numbered line each, newest last. A PR that changes a decision changes this file, and P8 checks it.

Sections named in a line are in [architecture.md](architecture.md).

1. 2026-12-16. Stack: GitHub Pages + Supabase free plan.
2. 2026-12-16. One family per copy. Each family copies the public repo and makes its own free Supabase project. One database holds one page. No table knows about other families.
3. 2026-12-16. Setup happens in the app, with no SQL step. The first person to sign in on a new copy becomes the first parent. Then setup closes for good.
4. 2026-12-16. Roles: Parent, Helper and Guest. Any number of parents. Each person types their own name. No "owner" and no "Mom".
5. 2026-12-16. Powers: helpers and parents have equal powers, except for people. Helpers can remove only guests. Only a parent can remove or demote a helper or a parent. Only a parent can make a parent. No one can remove or demote the last parent.
6. 2026-12-16. Access: one shared link for everyone. An admin can make a new shared link, and the old link stops working.
7. 2026-12-16. Sign-in: everyone signs in with a 6-digit email code, guests and admins. No PINs.
8. 2026-12-16. Removal: an admin can remove a person and restore them later. The app keeps a log of each removal and each restore. A restored person comes back as a guest. This is a default, and the owner can change it.
9. 2026-12-16. A removed person's notes stay as they are. Admins can still hide them. This is a default, and the owner can change it.
10. 2026-12-16. Notes: every member sees them. Admins can hide a note and show it again. The status page shows the newest 3. The full log shows 50 a page.
11. 2026-12-16. Public and generic: the repo is public. The code holds no personal details. Each family's details live only in its own Supabase.
12. 2026-12-16. PWA in the first version: people can add the page to the home screen.
13. 2026-12-16. Push notifications: they come right after the first version. The first version is push-ready, so push needs no rebuild. See "Push-ready parts" and "Push".
14. 2026-12-16. Telemetry and alerts: later. The code is ready for telemetry from the start. See "Telemetry hooks" and "Later: alerts".
15. 2026-12-16. Photos: later. They come after the first version is live.
16. 2026-12-17. Babel as a dependency of a build plugin is OK, for example `vite-plugin-pwa` through `workbox-build`. Our code never runs through it.
17. 2026-12-22. The guests' service worker saves the Setup and People files (5.6 kB gzip) in the background. So a parent's old saved copy never misses a file after 2 deploys.
18. 2026-12-22. Flow tests live in `e2e/flows/`, one file per area. A new or edited file there is a `feature` path (P5), so a feature PR adds its own flow tests.
19. 2026-12-22. A closed page locks out nobody on the list for good. A joined member on a new phone and a pre-approved person can still sign in. People not on the list and removed people cannot join. See `join` in "How the server part works".
20. 2026-12-22. A route that calls no server function, for example the install help screen, has no error state. It sets `fails: false` in `e2e/states.ts`, and the coverage test fails if one of its states has a fake server reply.
21. 2026-12-28. Notes: the note form sits under the newest 3 notes on the status page. A closed page is read-only, so it shows the notes and no note form.
22. 2026-12-28. The parent home screen (the parent view) shows the newest 3 notes but no note form. Everyone else gets the form, helpers too while they see the guest page. "Post update" (#53) goes there, and 2 text boxes for almost the same thing confuse people. `post_note` still accepts every member.
23. 2026-12-28. Colors: 4 inputs in `src/themes/tokens.css` set the look, and light and dark derive the rest. Text on the main color is the light card color or ink, whichever has more contrast on it. Before, it was always ink. A navy main needs light text.
24. 2026-12-28. Parent updates ("Post update"): the status page shows only the newest one, the note of the stage move or the newest update. A move with no note clears an older update. Updates also show in the notes list and the full log, with a "Parent" tag. An update gives the "New update!" toast only on a page that is open when it arrives. There is no read tracking.
25. 2026-12-28. After close, nobody can hide or show a note. Admins see the same notes page as guests then, with no hidden notes. A closed page is read-only for everyone.
26. 2026-12-28. People has no "Latest notes" block. Admins hide and show notes only on the Notes screen.
27. 2026-12-29. A feature PR can change the push sender (`supabase/functions/`) and the existing `src/sw.ts` (P5). Each alert needs a database change and a sender change, so each alert is one PR. `deploy.yml` stays `tooling`.
28. 2026-12-29. `photo_role_ok` is the 6th function that skips `private.require_role` as its first line (H5). The photo storage policies need a yes or no, so it returns false where a member function raises `no_access`.
29. 2026-12-29. Signs: the parents' form computes the sun, moon and rising signs in the browser, in the tropical zodiac. The parent types the birth place by hand, so there is no place search and no outside service. Without a birth time there is no rising sign, and a sun or moon sign that changes on that day is not shown.
31. 2026-12-29. Photo code: `src/data/photo.ts` is the only exception to H2 and F21. It calls the Storage API with plain `fetch`, because a SQL function cannot take a file. The phone makes each photo smaller before the upload: a JPEG with a long edge of 1600 px, under 1 MB, and no GPS data. The largest file a person can pick is 25 MB.
32. 2026-12-29. Birth photo: 1 photo with a description, at the last stage. This ends the "later" of decision 15. Parents and helpers add, change and remove it. A photo change gives no "New update!" toast and no phone alert. A closed page keeps the photo, and nobody can change it.
34. 2026-12-31. Baby details: the name, the weight, the birth and the signs show at the last stage, after a parent or a helper saves them. They replace the line with the time of the stage move. The birth shows as the parent typed it, in every time zone. A missing value is not shown. `get_status` gives the birth place only to parents and helpers. A change of the details gives no "New update!" toast and no phone alert.
