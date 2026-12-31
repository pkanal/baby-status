# Front-end rules

These rules cover all code in `src/`. Each rule has an id, F1 to F54. Each rule is pass or fail, and `docs/checks.md` names the check for each one. Only 3 rules need a person to read the diff: F4, F39 and F52. A person also reads the composition half of F53.

Terms:

- **Part**: a shared UI component in `src/ui/`.
- **Base file**: a neobrutalism component file in `src/components/ui/`, copied in by the shadcn CLI.
- **Screen**: one route's page, in `src/screens/`.
- **Hook**: a `useX` function in `src/features/` that gives a screen its data and actions.
- **Token**: a CSS custom property for a color, a shadow, the radius or a font, for example `--main`.
- **Theme**: one CSS file that gives every token a value.

## Components

- **F1.** A screen file exports one component: the screen. Other components in that file stay private to it. To share a component, move it to `src/ui/` (if it has styling) or `src/screens/shared/` (if it only composes parts).
- **F2.** A part gets data only through props and reports only through callbacks, for example `onConfirm`. A part imports nothing from `src/features/`, `src/data/`, `src/screens/`, `src/app/` or `src/lib/track.ts`.
- **F3.** A part has no `boolean` props, except `disabled`, `open`, `pending`, `required` and `invalid`. A look is a `variant` prop with up to 3 named values.
- **F4.** No prop drilling past 2 levels. If a value passes through 2 components that do not use it, pass a composed child instead, or call the hook nearer the use.
- **F52.** One part for each kind of thing. A new look of an existing kind is a variant of that part, not a new part. v1 has one `Button`, one card (`Panel`), one box (`Callout`), one field frame (`FieldFrame`) and one `Emoji`. Before you add a part, read the parts table in `docs/code-structure.md` (H15).
- **F53.** Parts compose. Content goes in as children or as a slot prop, for example `<Button><Emoji>🗑️</Emoji> Remove</Button>` or `action={<Button>…</Button>}`. Do not add a prop for each kind of content, such as `emoji` on a button. Every emoji in `src/ui/` goes through the `Emoji` part, so `aria-hidden` appears only in `Emoji.tsx`.
- **F54.** A part builds on the shared part of its kind, not on the base file. Only `Panel` and `StageCard` import the Card base file. Only `Callout` imports the Alert base file. Only `FieldFrame` imports the Label base file. F12 does the same for the Button base file.

## Styling

Screens say what to show. Parts decide how it looks. Themes decide the colors.

- **F5.** No `style={...}` prop anywhere in `src/`. Exceptions: none in v1. The progress bar width is the only run-time value, and Base UI sets it inside the library.
- **F6.** No `className` in `src/screens/`, `src/features/` or `src/app/`. Screens lay out with `Page`, `Stack` and `Row`, and show text with `Heading` and `Text`. Gaps have 3 names: `sm`, `md` and `lg`.
- **F7.** A part shows each look as a named `cva` variant. A part's props have no `className`.
- **F8.** Raw colors (hex, `rgb()`, `hsl()`, `oklch()`) appear only in `src/themes/`. Tailwind palette colors (`red-600`, `black`, `white`) appear nowhere in `src/`. Parts use token classes such as `bg-main`, `text-foreground`, `border-border`, `shadow-shadow` and `bg-danger`.
- **F9.** No arbitrary values such as `w-[37px]` in `src/ui/`. Base files are exempt. A new size goes in `src/themes/tokens.css` as a token.
- **F10.** The only CSS files are `src/index.css` and the files in `src/themes/`. `@font-face` appears only in those files.
- **F11.** Keep the neobrutalism look: 2 px borders, flat hard shadows, bold headings. No gradient, blur or soft shadow classes: `bg-linear-*`, `bg-gradient-*`, `blur-*`, `backdrop-blur-*`, `drop-shadow-*`, `shadow-sm` to `shadow-2xl`.
- **F12.** Only the `Button` part imports the base Button, and it passes `variant="noShadow"`. On phones, the hover move of the other variants sticks after a tap.
- **F13.** Every input and textarea has a computed font size of at least 16 px. Smaller input text makes iPhone zoom in.

## Themes

The owner wants fun themes later. So a new theme is one small CSS file, and no part changes. Four inputs at the top of `tokens.css` set the look: `--theme-page`, `--theme-main`, `--theme-celebrate` and `--theme-ink`. `light.css` and `dark.css` derive every other color from them, except the error red. To change the look, change the 4 inputs and the plain values in `dark.css`.

```text
src/themes/
  tokens.css     the 4 inputs, then @theme inline: maps each token into Tailwind classes
  light.css      [data-theme="light"] { every token }   derived from the inputs
  dark.css       [data-theme="dark"]  { every token }   plain values, then the derived ones in @supports
  names.ts       export type ThemeName = 'light' | 'dark'
  themes.test.ts fails if a theme misses a token or sets anything else, or if contrast is too low
  color.ts       color math for the test. The app does not load it
```

Tokens. The names are the library's names, so the base files work with no edit. We add 5: `--danger`, `--danger-foreground`, `--celebrate`, `--celebrate-foreground` and `--shadow-color`.

| Token | What it colors or sets |
|---|---|
| `--background` | the page |
| `--secondary-background` | cards, lists, inputs |
| `--foreground` | text and icons |
| `--main` | the accent: buttons, progress, the current stage |
| `--main-foreground` | text on `--main`: the light card color or ink, whichever has more contrast on `--main` |
| `--border` | all 2 px borders |
| `--ring` | the focus ring |
| `--overlay` | the layer behind a dialog |
| `--danger`, `--danger-foreground` | error boxes and error lines |
| `--celebrate`, `--celebrate-foreground` | the "Baby is here!" card and the text on it |
| `--shadow-color`, `--shadow-x`, `--shadow-y` | the hard shadow. `tokens.css` builds `--shadow` from them. |
| `--radius` | corner radius |
| `--font-body`, `--font-heading`, `--font-weight-base`, `--font-weight-heading` | fonts |

- **F14.** Each theme file sets every token in `tokens.css`, and nothing else, under one `[data-theme="<name>"]` selector. A color that uses `oklch(from ...)` goes in a second rule with the same selector, inside `@supports (color: oklch(from red l c h))`. The first rule then holds a plain value for it, within 1 step per channel, for older phones. Its name is in `names.ts`.
- **F15.** A PR that adds a theme changes only `src/themes/` and one `@import` line in `src/index.css`.
- **F16.** No `dark:` classes anywhere in `src/`. Themes replace them.
- **F17.** Only the small script in `index.html` reads `prefers-color-scheme` or sets `data-theme`. No file in `src/` does.
- **F18.** With the phone in dark mode, `<html>` has `data-theme="dark"` before the first paint. Otherwise it has `data-theme="light"`. It follows a change of the phone setting. v1 has no toggle.
- **F19.** No runtime theme package and no CSS-in-JS package. Themes are plain CSS in the one CSS bundle, at about 0.5 KB gzip each. A theme font loads only on a page that uses it.
- **F20.** The built `index.html` has 2 `theme-color` meta tags, one for each `prefers-color-scheme` value. The manifest allows one `theme_color`, so it uses the light values. These are the only raw colors outside `src/themes/`.

Add a theme:

1. Copy `src/themes/light.css` to `src/themes/<name>.css`, and change the selector to `[data-theme="<name>"]`.
2. Change the token values. Keep every token name. The 4 inputs are shared, so a theme with its own palette sets plain colors.
3. Add one `@import` line in `src/index.css`, and add the name to `src/themes/names.ts`.
4. Run `npm run check`. A missing token makes the theme test fail.
5. Push. CI checks contrast in every theme and posts screenshots of each screen in the new theme.

Dark themes need extra care. Black borders and black shadows disappear on a dark page, so `--border` and `--shadow-color` are light in `dark.css`. In `dark.css`, `--foreground` is light but the celebrate card is light too, so its text uses `--celebrate-foreground`. `--overlay` is never lighter than the page.

`themes.test.ts` checks these pairs in every theme. Placeholder text in the base input and textarea needs 4.5 to 1 on `--secondary-background`. `--main` needs 3 to 1 on `--background` and on `--secondary-background`, because the progress bar and the current menu item are not text. These text colors need 4.5 to 1: `--foreground` on the page and on a card, `--main-foreground` on `--main`, `--celebrate-foreground` on `--celebrate`, and `--danger-foreground` on `--danger`. A part that sets `bg-main` behind text also sets `text-main-foreground`.

## State and data

- **F21.** Only `src/data/rpc.ts`, `src/data/photo.ts` and `src/lib/track.ts` call `fetch`. `photo.ts` calls only the Storage API, for the 1 photo. `@supabase/supabase-js` is not a dependency.
- **F22.** A screen imports at most 2 hooks from `src/features/`: `useSession` and its own hook. Its hook returns `{ data, loading, error }` plus actions.
- **F23.** `createContext` appears only in `src/app/`. No state library: no `redux`, `zustand`, `jotai`, `mobx`, `valtio`, `recoil`, `@tanstack/react-query` or `swr`.
- **F24.** The refresh rule. On open, the status screen shows the saved status from local storage at once, then calls `check_status()`. If there is no saved status, or `check_status()` shows a change, it calls `get_status()`. While the tab is visible, it calls `check_status()` every 30 seconds and nothing else. While the tab is hidden, it calls nothing. On open, a phone with alerts on also calls `save_push_subscription()` one time. The page downloads the birth photo on open, and again only when its path changes or a download fails, up to 3 tries.
- **F25.** After each write, the hook calls `get_status()` once.
- **F26.** After sign-out or a `no_access` error, local storage holds no saved status.

## Forms

- **F27.** No `<input>`, `<textarea>` or `<select>` outside `src/ui/` and `src/components/ui/`. Only `Field`, `TextAreaField`, `CodeField` and `CopyLink` import the base Input, Textarea or Input OTP.
- **F28.** `Field` requires `label`, `type` and `autoComplete` props. TypeScript fails without them.
- **F29.** Screens and hooks never show `error.message`. They show `errorText(code)` from `src/data/errors.ts`.
- **F30.** While a form sends, its submit button is disabled. A double tap sends one request.

User-facing text follows H12 in `CLAUDE.md`.

## Loading, empty and error states

- **F31.** Each part that shows a state has a `data-part` attribute: `loading`, `empty`, `error-box`. `e2e/states.ts` lists every route in `src/app/routes.ts` with its named states. Each route shows `filled`. Each route that calls the server shows `error-box`. A route that calls no server function sets `fails: false` and has no error state. A route that calls the server on open also shows `loading`. Each route with a list also shows `empty`. A state that only shows after a person types or taps, or after time passes, lists those `steps`. Its sign-in calls get fake `auth` replies.
- **F32.** With the network off, the status screen shows the saved stage, "updated X min ago" and an `ErrorBox`.

## Mobile first

- **F33.** At 390 by 844 px, every button, link and input is at least 44 by 44 px.
- **F34.** At 320 px wide, no screen scrolls sideways.
- **F35.** Each `Button` with `width="full"` (the default) is as wide as its container.

## Accessibility

- **F36.** axe finds no violations on any screen state, in every theme. This covers labels, names for icon buttons, `aria` use and text contrast of 4.5 to 1.
- **F37.** On each screen, a control with keyboard focus shows a ring. A dialog moves focus into itself, and focus goes back to the opener after it closes.
- **F38.** The stage card has `aria-live="polite"`.
- **F39.** Color never carries meaning alone. A done stage has a check mark. An error has text. A removed person has the word "Removed".

## Routing

- **F40.** Hash routes only. No `history.pushState` and no router package.
- **F41.** Strings that start with `#/` appear only in `src/app/routes.ts`.
- **F42.** After `join` succeeds, the address bar holds no secret. The secret is never in local storage, session storage or any request except `join`.

## PWA

The service worker is our own `src/sw.ts`, built by `vite-plugin-pwa` with `injectManifest`. It precaches every built file: `index.html`, every JS and CSS file in `assets/`, the font and the icons. So an open page of an old build always finds its own screen files. The same file shows each push as an alert, and a tap on the alert opens the status page.

- **F43.** After sign-in and RPC calls, Cache Storage holds no URL with `/rest/v1/`, `/auth/v1/` or `/storage/v1/`. The precache list holds no Supabase URL.
- **F44.** The built manifest has the fixed generic `name` and `short_name` from `vite.config.ts`. It never holds a family's page name.

## Page load

Targets for a mid-range phone on 4G. They are targets, not rules, until Lighthouse CI arrives (later).

| What | Target |
|---|---|
| Status visible, first visit | 2.0 s |
| Status visible, repeat visit | 1.0 s, from cache and local storage |

Repeat visits are fast because the service worker serves the shell (F43) and the saved status shows at once (F24). Sign-in and RPC use `@supabase/auth-js` plus plain `fetch`, because the full `supabase-js` also bundles 4 clients that v1 does not use. The bootstrap ticket measures both and records the sizes in its PR.

- **F45.** `Setup`, `People` and `Install` load only through `lazy()`. No file imports them directly. Guests never load them when the page opens. The service worker can save them in the background after the page shows.
- **F46.** Bundle budgets, checked by `size-limit`: main JS chunk 120 KB gzip, each lazy chunk 30 KB gzip, CSS 15 KB gzip, first load (HTML, JS, CSS, font) 200 KB.
- **F47.** The page sends requests only to its own origin and to the Supabase URL. No font server, no outside script.
- **F48.** The built `index.html` preloads the one Lexend `woff2` file, and its `@font-face` sets `font-display: swap`.
- **F49.** The build output has no image files except the PWA icons. No icon package and no icon font. Icons are emoji in the text, for example ✅ and ✖️. Plain symbols such as ✓ are not icons. A decorative icon has `aria-hidden="true"`. An icon that carries meaning has a text label.

## Testing a front-end PR

- **F50.** Plain functions in `src/features/` (files that do not start with `use`) and `src/data/errors.ts` keep at least 90% line coverage in Vitest.
- **F51.** The `e2e` job saves one screenshot per route, state and theme, at 390 px wide. Fixtures take person names only from `e2e/fixtures/names.ts`, which holds made-up names. The PR author never takes screenshots by hand. P6 in `CLAUDE.md` and `docs/checks.md` say how CI posts them.
