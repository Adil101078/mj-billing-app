# Android app: native look and fingerprint login

Date: 2026-11-27
Status: approved approach (option 1); owner answered review questions (shared code: refactor
allowed; cash received: correct the total); design awaiting approval

## Why

The Android app (Capacitor, `com.mjjewellers.billing`) shows the website's pages unchanged.
On the phone they read as web pages: wide tables (Invoices), one long scrolling page
(Dashboard), a slide-out side menu, a manual sun/moon theme button. The owner wants the
app to look and behave like a real Android app, with a bottom menu, the phone's
dark/light theme, native date pickers and number keypads, and fingerprint login.

The website (`mjjewellers.zavira.biz`) is used on computers and must stay exactly as it is.

## Goals

- Inside the APK only: an app shell with a title bar and a **bottom menu**, and
  phone-specific screens for Home, Invoices, New invoice, Customers and Settings.
- **Theme follows the phone's dark/light setting**; no theme button in the app.
- **Native Android calendar** for every date field in the app.
- **Number keypads** on every number-only field in the app.
- **Fingerprint login** (Android), as specified below.

## Non-goals

- No change to the website's look or behaviour. (Its code may be refactored so the app can
  share logic; see "Shared code" below. The owner approved this.)
- No editing of saved invoices beyond payment (cash received, paid/unpaid). Full edit
  (items, weights, customer, date) is explicitly out.
- No iOS work.
- No new business features (e.g. calling/WhatsApp a customer, reports).

## Anti-goals (would be a failure even if it works)

- Any visible change to the website, or a website regression.
- The app looking like generic stock Android instead of MJ Jewellers (gold brand, logo).
- Fingerprint login that weakens security compared to today (e.g. password stored in
  plain `localStorage`).
- A fingerprint prompt that nags: asking again after merely switching apps.

## Constraints

- Stack: React 18, Vite 5, Tailwind, shadcn/ui components, wouter routing,
  TanStack Query, Capacitor 8.6.3 (Android only, min SDK 24, target 36).
- The app loads its bundled files from `https://localhost`; API is
  `https://mjjewellers-api.zavira.biz/api` (from `.env.capacitor`, `vite build --mode capacitor`).
- Auth today: `POST /auth/login` (email + password) returns a 15-minute access token and a
  7-day refresh token, both in `localStorage` (`src/contexts/AuthContext.tsx`, `src/lib/api.ts`).
- Printing in the app already goes through the native `MJPrint` plugin (`src/lib/print.ts`,
  `android/.../PrintPlugin.java`); keep using it.
- Laptop limits: one heavy command at a time (builds, `tsc`, Gradle), no parallel builds.
- There is no automated test suite in this repo.

## Approaches considered

1. **Separate app screens in the same codebase, existing styling (chosen).** When running
   inside the APK, render an app shell plus phone-specific screens built with the existing
   Tailwind/shadcn components; reuse data hooks, API client and print helper. Website
   pages untouched. Keeps the MJ look, no new UI framework, website can't regress by
   accident. Cost: two sets of screens (accepted when choosing "only the app changes").
2. **Separate app screens with a mobile UI kit (Ionic / Konsta UI).** More stock-Android
   behaviour out of the box, but generic look unless restyled; Ionic's router clashes with
   wouter; larger bundle and another framework to maintain.
3. **Phone branches inside the existing pages.** Rejected: invoices and create-invoice are
   ~1,400 lines each, mixing two layouts makes both harder to change, and it edits the
   website's pages, against "only the app changes".

The owner chose option 1.

## Design

### Switching between website and app

- Detect the app with `Capacitor.isNativePlatform()`. In the app, `App.tsx` renders the new
  app shell and app screens; on the web it renders today's sidebar layout and pages, unchanged.
- App screens live in their own folder (e.g. `src/app/`), and share hooks
  (`src/lib/hooks`), the API client (`src/lib/api.ts`), `AuthContext`, and `src/lib/print.ts`.
- Website-only UI (sidebar, theme toggle, page layouts) stays as it is.

### Shared code (owner's choice: refactor, behaviour unchanged)

Logic the app needs currently lives inside website page components. Move it into shared
modules that both the website pages and the app screens import, so GST maths and the printed
invoice exist in exactly one place:

- From `src/pages/create-invoice.tsx`: the bill calculations (`calculateTotals`: subtotal,
  GST, discount, old gold, round-off, balance), item calculations, validation, and building
  the save request.
- From `src/pages/invoices.tsx`: building the printed invoice HTML (currently inside
  `handlePrintInvoice`), as a function of invoice + settings.
- From `src/pages/settings.tsx`: the settings form logic where the app's Settings sub-screens
  need it (field lists, validation, save calls).

This is **phase 1, done and verified on its own before any app screen is built**:
- The website pages call the shared modules; their markup and behaviour do not change.
- Verify before/after on the website: same totals for the same invoice inputs (several cases:
  GST, discount, old gold, round-off), identical saved invoice payload, and an identical
  printed invoice (compare the generated HTML).

### App shell (all app screens)

- **Title bar** per screen: screen title, a back arrow on sub-screens, and per-screen actions
  (search, print, ⋮ menu).
- **Bottom menu**, always visible on the top-level screens: Home · Invoices · ＋ New ·
  Customers · Settings. It is hidden on the New invoice flow and on sub-screens that have
  a back arrow.
- **Phone Back button** goes back one screen; on Home it closes the app (`@capacitor/app`).
- **Pop-ups become bottom sheets** that slide up (existing `src/components/ui/drawer.tsx`).
- **Messages** show as small bars at the bottom (snackbar style).
- **Status bar and navigation bar** match the current light/dark theme; content never sits
  under them (safe-area insets).
- Touch targets at least 48dp; no hover-only affordances.
- **Pull down to refresh** on Home, Invoices and Customers.

### Theme

- The app follows the phone's dark/light setting (`prefers-color-scheme`) and updates live
  when the phone switches. No theme button in the app. The website keeps its sun/moon toggle
  and its saved choice.

### Home (in this order: owner's choice)

1. **Today's gold rates**: compact 2×2 tiles (name, price, up/down arrow). Tapping a tile
   shows its sparkline and day's high/low. Below them, **GOLD MCX / SILVER MCX** as one slim
   strip (price and change). Existing hide-on-error rules still apply: a source that fails
   is not shown.
2. **Today's sales**: headline amount, number of bills, change vs yesterday. Tapping the
   period label switches between Today / 7 days / 30 days / Custom; everything below follows it.
3. **The rest**, in today's order: figure cards (invoices, cash collected, outstanding,
   customers), sales chart, latest invoices, 30-day rate history.

- No greeting and no "New invoice" button at the top: ＋ is in the bottom menu.
- **Custom range** uses two native date fields, From and To.

### Invoices

- List rows: invoice number, total, customer name, date, and status ("✓ Paid" or "₹x due").
- Filter chips at the top: All · Due · Paid. A search action in the title bar (by number or
  customer, using the existing search parameter).
- Tapping a row opens the **invoice screen** full screen (slides up):
  - Title bar: back arrow, **Print** (via `printHtmlDocument`), ⋮ menu with **Delete**
    (with confirmation).
  - Customer details, items, weights, GST breakdown, total.
  - **Payment update** only:
    - **Total received** (owner's choice: a correction, not an added payment): the field is
      pre-filled with the current total received; the owner changes it to the correct total
      (decimal keypad) and saves. Balance due updates from it.
    - **Mark as paid / Mark as unpaid** button, using the existing `useUpdateInvoiceStatus`.
- The invoice HTML used for printing comes from the shared module (see "Shared code"), so it
  is identical to the website's.

#### API: setting the total received

- The existing `PATCH /invoices/:id/cash-received` **adds** an amount to what was received;
  the website uses it and it stays unchanged.
- Add a new route, `PUT /invoices/:id/cash-received`, that **sets** the total received to the
  given value, then recalculates `balanceAmount = total - cashReceived` and the status with
  the same rule the PATCH route uses (balance ≤ 0 → paid, otherwise unpaid). Same auth
  middleware as the other invoice routes. New API client method and hook for it.
- Validation (my call): the value must be a number from 0 up to the invoice total; otherwise
  return 400 with a clear message.
- Not used for cancelled invoices (my call): return 400 if the invoice is cancelled.
- The API must be deployed before the new APK is used, or this save fails.

### New invoice (opened from ＋)

- Full screen with a back arrow; bottom menu hidden. Leaving with unsaved items asks for
  confirmation.
- **Customer** row: opens a full-screen search list (name/phone) with **＋ New customer** at
  the top; new customer form is its own screen/sheet.
- **Date** row: native calendar.
- **Items**: compact rows (description, net weight, amount). **＋ Add item** opens a bottom
  sheet with one item's fields (description, type, HSN, pieces, gross weight, less weight,
  rate per 10 g, labour per g); tapping an item edits it in the same sheet; delete from the sheet.
- **Discount, old gold, cash received**: one row that opens a sheet with those fields.
- **Sticky total bar** at the bottom: total amount, ⌃ to expand the breakdown (subtotal,
  GST, discount, old gold, total, balance), and **Save**.
- After saving, the new invoice's screen opens (with Print).
- All calculations, validation and the save request come from the shared module extracted
  in phase 1; the app has no formulas of its own.

### Customers

- List rows: name and phone; search bar; round **＋** button (bottom right) to add.
- Tapping a customer opens their details to edit; **Delete** in the ⋮ menu (with confirmation).

### Settings

- Android-style grouped list: **Shop details** · **Tax rates** · **Product types** ·
  **Fingerprint login** (switch) · **Log out**. Each of the first three opens its own screen
  with the same fields and save actions as the website's settings page.

### Login

- Same fields as today, restyled for the app. When fingerprint login is on, a
  **fingerprint button** is shown and the prompt opens automatically on app start.

### Dates and number fields (app only)

- Every date field uses a native date input (`<input type="date">`), which opens Android's
  calendar dialog. Dates are shown in Indian format (e.g. 27 Nov 2026).
- Keypads:
  - **Decimal keypad** (`inputMode="decimal"`): weights, rates, labour, amounts, discount,
    cash received, old gold weight/value, tax %.
  - **Digits only** (`inputMode="numeric"`, digits enforced): pieces and any other whole numbers.
  - **Phone keypad** (`inputMode="tel"`): phone numbers.

### Fingerprint login (owner's choice: "B", re-ask only after phone lock)

Behaviour:
- First login is email + password, as today. Right after it succeeds (on a phone with a
  fingerprint enrolled), the app offers **"Use fingerprint to log in?"**.
- When on, **opening the app** asks for the fingerprint instead of the password, including
  after the 7-day login has expired: the fingerprint logs in again without typing the password.
- Once unlocked, the app **does not ask again** while the phone stays unlocked (switching to
  other apps and back, minimising).
- After the **phone has been locked** (screen off/locked) and the user returns to the app,
  it asks for the fingerprint again.
- If the fingerprint fails, Android's prompt offers the phone's PIN/pattern; the login screen
  also keeps **"Use password instead"**.
- Phones with no fingerprint enrolled keep normal password login (no offer shown).
- **Settings → Fingerprint login** switch turns it on/off. **Log out** turns it off and
  deletes the stored login.

How (builder's calls within these rules):
- Plugin: `@capgo/capacitor-native-biometric` 8.x (Capacitor 8): `verifyIdentity` with
  device-credential fallback, and `setCredentials` / `getCredentials` / `deleteCredentials`,
  which keep the login in Android's Keystore-backed storage, never in `localStorage`.
- Stored login: the email and password, saved only after the user turns fingerprint login
  on, read only after a successful fingerprint check, then used for the normal
  `POST /auth/login`. No API change needed.
  - If the stored password no longer works (password changed), delete it, show the password
    form, and offer fingerprint again after the next successful login.
- **Phone-locked detection** (native): extend the app's native code (alongside `PrintPlugin`)
  to record when the screen turns off / the phone locks (e.g. `ACTION_SCREEN_OFF` broadcast),
  and expose it to the web code so that, when the app resumes (`@capacitor/app`
  `appStateChange`/`resume`), it knows whether to ask again. A cold start always asks.
- While locked, the app shows a lock screen (logo + fingerprint button) over the content,
  so nothing from the previous screen is visible.

## Testing and verification

- No automated tests exist; verification is:
  - `tsc` (one run) and `npm run apk` builds cleanly (one heavy command at a time).
  - Install on the owner's Android phone with `adb` and check each screen in light and dark
    mode, the Back button, date pickers, keypads, printing, and the fingerprint flows
    (enable, cold start, app switch = no prompt, phone lock = prompt, fallback, disable,
    logout, wrong stored password).
  - Website check after phase 1 (shared code) and again at the end: `npm run build` (web
    mode); same totals, same saved payload and same printed invoice as before the refactor.
  - API: the new `PUT /invoices/:id/cash-received` with a valid value, a negative value, a
    value above the total, and a cancelled invoice; the existing PATCH still adds.
- Bump `versionCode` / `versionName` in `android/app/build.gradle` for the new APK.

## Left to the builder

- Exact folder and file structure for app screens; how the app routes map to screens
  (wouter is already in use).
- Animations, exact spacing, icons (lucide-react is already used), and how pull-to-refresh
  is implemented (no new UI framework).
- Whether the status bar uses `@capacitor/status-bar` or Capacitor 8's built-in system-bar
  handling, as long as colours match the theme and nothing is drawn under the bars.
- The exact native mechanism for phone-lock detection, within the behaviour above.
