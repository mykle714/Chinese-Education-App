# WebKit smoke tests (Playwright)

A handful of headless **WebKit** end-to-end tests over the flows every learner touches,
run against the already-running dev app. They run **only on request**
(`npm run test:webkit`). They are not part of `npm test` and nothing runs them automatically.

## Why WebKit

The iOS app will be a Capacitor shell, so it renders in **WKWebView, which is WebKit**,
at whatever version the device's iOS ships (CLAUDE.md § "Target Platforms"). Development
happens in Chromium, so WebKit is the engine nobody looks at by default. These tests are a
cheap tripwire for a WebKit-only break: cookie handling of the refresh token, touch/mouse
gesture plumbing, data-URL and media quirks, CSS that only Chromium supports.

Headless Playwright WebKit (Linux build) is **not** iOS Safari. It shares the engine but not
the iOS media stack, fonts or safe-area behaviour, so a pass here does not prove the iOS
app is fine, and a failure should be checked against the spec before calling it iOS-only.

## Running

**Depends on:** `playwright.config.ts`, `e2e/webkit/global-setup.ts`, root `package.json` →
`test:webkit`.

```bash
# from the repo root, with the dev stack up (cow-frontend :3000, cow-backend :5000, cow-postgres)
npm run test:webkit                      # all flows
npx playwright test study.spec.ts        # one file
npx playwright show-report               # the HTML report of the last run
npx playwright show-trace test-results/<test>/trace.zip   # a failed test's trace
```

- **No `webServer` block.** The tests drive the app already running in Docker. The global
  setup probes `/` and `/api/health` (retrying for about 30 s, because nodemon restarts
  the dev backend on every server file save) and fails the whole run with one message
  naming what to start if either is down.
- `E2E_BASE_URL` points the run at another host. `E2E_EMAIL` / `E2E_PASSWORD` change the
  account.
- One worker, no retries, 90 s per test. A cold Vite load in Docker is slow, and the flows
  share one account.
- Artifacts go to `test-results/` and `playwright-report/` (both gitignored).

## What is covered

**Depends on:** `e2e/webkit/*.spec.ts`, `e2e/webkit/helpers.ts`.

The project is `webkit-iphone`: Playwright's `devices['iPhone 15']` descriptor (WebKit,
393×659 viewport at DPR 3, `hasTouch`, iOS Safari user agent).

| Spec | Flow | App code it exercises |
|---|---|---|
| `login.spec.ts` | Sign in by email + password through the real UI, land on the Deck Tower with the Flashcards tab lit, **reload**, and still be signed in (a cold start on `/` goes through the home screen) | `src/pages/LoginPage.tsx`, `pages/login/IdentifierStep.tsx`, `PasswordSignInForm.tsx`; the HttpOnly refresh cookie; `features/deckTower/DeckTowerPage.tsx`, `home/HomeEnterHint.tsx` |
| `study.spec.ts` | Tap the Learning tower, wait for the flp's card, tap to flip, swipe right, and assert `POST /api/flashcards/mark` → 200 | `DeckTowerPage` → `onStackTap`; `FlashcardsLearnPage/useCardGestureSurface.ts`, `useCardDrag.ts`; `server` mark route |
| `study.spec.ts` (**`test.fail`**) | No `Data URL decoding failed` console error during a session. Known bug, below | `src/services/tts/CloudTTSProvider.ts` → `SILENT_MP3` |
| `footer.spec.ts` | Dictionary navigates and lights its tab; Lessons shows its "Coming soon!" bubble without navigating; Flashcards returns to the tower; Menu raises the popover (`role="menu"`) and its scrim closes it | `src/components/MobileFooter.tsx` → `baseTabs`, `comingSoon/ComingSoonBubble.tsx`, `menuPopover/MenuPopover.tsx` |

**Side effect:** each run writes **one real mark** for the test user (`large@test.com`,
[TEST_USERS.md](./TEST_USERS.md)) on the dev DB. A mark inside the card's cooldown comes back
`suppressed: true`, which the test accepts.

### Known WebKit bug held by `test.fail`

`CloudTTSProvider.SILENT_MP3` (the silent clip played inside a gesture to unlock iOS
audio) is **malformed base64**: 329 characters, and `329 % 4 === 1` is never a valid length.
Spec-strict decoders refuse it: WebKit's (the console logs `Data URL decoding failed`, and
`fetch()` of it rejects), and Node's `fetch`. Dropping the stray last character decodes to
the same 246-byte MP3. On WebKit the unlock `play()` therefore can never succeed. Found
2026-12-20 and **not fixed**. When it is fixed, that test passes unexpectedly and the run
fails: delete its `test.fail(...)` line.

## How the tests drive the app (gotchas)

- **Selectors** are the app's descriptive BEM classes (`.login-password-form__sign-in`,
  `.mobile-footer-item--menu`, `.deck-tower-page__study-layer--studied`), roles
  (`getByRole('button', { name: 'Start studying' })`, from
  `DeckTowerPlatform` → `stackTapLabel`) and visible text. No `data-testid` exists or was
  needed. Renaming one of these classes breaks the test that names it.
- **The tower never holds still** (idle sway, a walking pawn), so Playwright's "stable"
  check never passes: tap it with `click({ force: true })`.
- **Swipes are mouse drags.** Playwright's WebKit can synthesise touch taps but not touch
  moves. `useCardDrag` handles mouse as well as touch, so the swipe is
  `mouse.down` → 12 moves → `mouse.up`. A card must be **flipped first**
  (`useCardDrag` → `begin`: `canDrag = hasFlippedRef.current`).
- **The login step can remount right after first paint.** Seen in WebKit: "Continue with
  email" was visible, then detached, and the disclosure was folded shut again. The likely
  cause is the auth bootstrap's failed refresh (401 when signed out) re-rendering the tree;
  not investigated further. `logIn` therefore retries "open the disclosure → Continue with
  email" as a unit until the email box is visible.
- **The flp takes input only once the dive has landed.** The studied layer is painted
  during the camera dive with `pointer-events: none` (`DeckTowerPage` → study layer,
  `study.phase === "studying"`). The test polls for `auto` before tapping, and still
  retries flip-and-swipe up to three times: a lost flip tap turns the swipe into a refused
  drag on an unflipped card.
- **Cold start on `/`** shows the home screen ([HOME_SCREEN.md](./HOME_SCREEN.md)) before the
  tower. `expectDeckTower` taps its `.home-enter-hint` when it is there.

## Adding a flow

1. Add `e2e/webkit/<flow>.spec.ts`. Start from `logIn(page)` + `expectDeckTower(page)` in
   `helpers.ts`, and put any step a second spec could reuse into `helpers.ts`.
2. Select by role, text or the component's own class. Add a `data-testid` only when none of
   those is stable, and name the component in a comment.
3. Keep it a smoke test: one happy path per flow, asserting the user-visible outcome (a
   URL, a visible element, a 200 from the API), not layout pixels.
4. If it fails because of a real WebKit-only bug, keep the test, mark it
   `test.fail(true, '<why>')` with a comment naming the code, and record the bug here.
5. Add a row to the table above.

## Dependencies

- `@playwright/test`: root **devDependency** (added 2026-12-20).
- The WebKit browser build is downloaded by `npx playwright install webkit` into
  `~/.cache/ms-playwright/webkit-<rev>` (about 110 MB, plus a 2 MB ffmpeg), outside the
  repo. Re-run it after a `@playwright/test` upgrade. On this dev box no extra system
  packages were needed. On a fresh Linux box, `npx playwright install-deps webkit` installs
  them (needs root).
- The root vitest (`vite.config.ts` → `test.include: ['src/**/*.test.{ts,tsx}']`) never
  picks up `e2e/`. The specs are `*.spec.ts` outside `src/`.
