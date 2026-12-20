# Feature Flags

One registry file switches whole features, and individual games, on and off:
**`server/contracts/featureFlags.ts`** → `FEATURE_FLAGS`, `isFeatureEnabled`,
`GAME_FLAGS`, `isGameEnabled`.

**Status: BUILT 2026-09-19; `writingNotebook` added 2026-10-06. No migration of its own.** (The `nightMarket` and `immersiveWorld` flags were deleted with their features on 2026-11-09 — [ARCHIVED_FEATURES.md](./ARCHIVED_FEATURES.md).)

| Flag | Gates | State |
|---|---|---|
| `studyChallenge` | Weekly head-to-head between friends ([STUDY_CHALLENGE.md](./STUDY_CHALLENGE.md)) | **OFF** |
| `community` | **Sharing** card designs with other learners ([COMMUNITY_PAGE.md](./COMMUNITY_PAGE.md)) | ON (again since 2026-12-07; off 2026-10-30 → 12-07) |
| `arena` | Weekly global division leaderboard ([ARENA_FEATURE.md](./ARENA_FEATURE.md)) | ON |
| `writingNotebook` | The Writing Notebook page and its entry, the paper stack on the Deck Tower's writing world ([WRITING_NOTEBOOK.md](./WRITING_NOTEBOOK.md)) | ON |
| `superpositionStoredGroups` | A data path, not a feature: Superposition reads the AI-authored tile groups stored on det instead of computing them ([SUPERPOSITION_GAME.md](./SUPERPOSITION_GAME.md) § Stored groups) | ON (since 2026-11-03) |
| `standaloneGames` | The two routed games' own pages (`/games/word-search`, `/games/match-speed`). Client-only; their flp breaks are not gated ([GAMES_FEATURE.md](./GAMES_FEATURE.md)) | **OFF** (since 2026-11-06) |
| `cyoa` | Adventures — branching stories + the author editor ([CYOA_FEATURE.md](./CYOA_FEATURE.md)). Learner pages partly built (plain-text passages, no editor yet) | ON (since 2026-11-20; needs migration 196) |
| `voiceAssistant` | Voice Tutor — the spoken Mandarin tutor ([VOICE_ASSISTANT.md](./VOICE_ASSISTANT.md)). Built end to end; needs migration 202 + `VOICE_AI_API_KEY` | OFF (default per VOICE_ASSISTANT.md § 10) |
| `sentenceTiles` | Sentence Tiles — the word-tile game judged by AI, by turns against another player or solo ([SENTENCE_TILES_GAME.md](./SENTENCE_TILES_GAME.md)). Needs migration 204 + `SENTENCE_TILES_AI_API_KEY`; feature testers only while testing | ON (testers only) |
| `imposter` | Imposter — the real-time social deduction word game ([IMPOSTER_GAME.md](./IMPOSTER_GAME.md)). Built (phase 1); feature testers only, like `sentenceTiles` | **ON** (testers only; since 2026-12-12) |
| `launchDuel` | Launch — the live two-player word duel ([LAUNCH_GAME.md](./LAUNCH_GAME.md)). Feature testers only, like `imposter` | **ON** (testers only; since 2026-12-19) |
| `verificationCodes` | Every one-time code the app sends: emailed (Resend) and texted (Firebase) sign-in, sign-up, reset, step-up and channel-change codes ([LOGIN_REWORK.md](./LOGIN_REWORK.md) § "Verification codes flag"). A **swap**, not a hide: off, sign-in and sign-up run on passwords alone | ON (since 2026-12-10; OFF 2026-12-07 → 2026-12-10 while the sender accounts did not exist) |
| `GAME_FLAGS['<gameId>']` | One switch per game, six of them ([GAMES_FEATURE.md](./GAMES_FEATURE.md)); `writing-grid` also gates the server's `/api/writingGrid/*` router (`server/server.ts`) | all ON except `writing-grid` (**OFF** since 2026-12-18) |

**`studyChallenge`, `standaloneGames`, `voiceAssistant` and the `writing-grid` game are the only things currently switched off.** Every other
flag exists so it *can* be switched off, and documents what would go away if it were.

Before this, the app had no flag mechanism at all — CLAUDE.md records the previous house
practice plainly ("Half B has **no feature flag** — it went live the moment the containers
rebuilt"). Rollback was a deploy or a `TRUNCATE`. This file does not replace that for data;
it covers the narrower case of a feature that is **built but should not be reachable**.

---

## 1. Where it lives, and why

`server/contracts/` is already the home for things both halves of the app must agree on.
`src/types.ts` documents the one-directional reach in full: the backend Docker build
context is `./server`, so a shared module cannot live at the repo root without changing the
deployment, while the frontend image copies the whole repo — so `src/** → server/contracts/**`
works and the reverse does not. A flag is read by the server (which routers to mount) and by
the client (which routes and entry points to render), so it is exactly that shape of
agreement.

It is a **separate file from `wire.ts`** deliberately: `wire.ts` is ~105 KB of
cross-the-wire type contract, and "which features are on" should not have to be found
inside it.

**Flags are build-time constants, not runtime config.** Flipping one is a code change and
needs a redeploy of *both* containers — the client inlines its copy at bundle time. That is
deliberate: this repo has no config service, and a pair of env vars (`X` + `VITE_X`) would
read as live-flippable when the client half still requires a rebuild.

A flag is **not** a permission check — per-user gating is `users.isValidator` /
`users.isFeatureTester` / `users.isAdmin` — and **not** a data rollback.
Client tester surfaces additionally require a per-device switch on top of `isFeatureTester`:
see [FEATURE_TESTING.md](./FEATURE_TESTING.md).

Referenced by: `server/contracts/featureFlags.ts` (the file's own header points back here).

---

## 2. Feature flags

### 2a. `studyChallenge` — OFF

| Layer | Site |
|---|---|
| Server mount | `server/server.ts` → `app.use(studyChallengeRoutes)` — gates all of `/api/studyChallenges/*` |
| **Leak** | `server/controllers/OnDeckVocabController.ts` → `resolveChallengeRound` returns `null` early. One guard covers **both** callers (`gamePool` and `wordSearchGrid`), since the challenge board is the only thing either does differently. Deliberately a silent fall-through to an ordinary pool rather than the 400/404 an unplayable challenge gets — a bookmarked `?challengeId=` URL should still yield a casual board |
| Routes | `src/routes/routeMeta.ts` → `FLAGGED_OFF_PATHS` removes the three `/friends/challenges*` paths |
| Entry points | `src/features/follows/FollowBody.tsx` — the Challenges `BentoTile` **and** its `fetchChallengeBadge` call (skipped, not caught: the endpoint is unmounted, so the request would 404 to learn `0`) |

**NOT gated:** the hourly `database/cron/expire-study-challenges.sql` pass keeps running, so
a challenge that was already live still resolves or expires on schedule instead of hanging
mid-week. No `study_challenges` row is touched.

### 2b. `community` — ON

Gates **sharing**, not **authoring**.

| Layer | Site |
|---|---|
| Server mount | `server/server.ts` → `app.use(communityRoutes)` — the 9 `/api/community/*` endpoints (feeds, vote, unvote, and the design library's `designs/add` / `designs/remove` / `designs/forEntry`) |
| **Leak** | `server/routes/userRoutes.ts` → `GET /api/users/:userId/designs` is registered inside an `isFeatureEnabled('community')` block. It serves the same designs from **outside** `communityRoutes.ts`, so not mounting that router would otherwise leave it live |
| Routes | `src/routes/routeMeta.ts` → `FLAGGED_OFF_PATHS` removes `/community` |
| Entry points | `src/features/deckTower/DeckTowerPage.tsx` → `menuItems` — the Deck Tower menu row's Community key, the **only** navigational entry (since 2026-12-07; a Menu popover row before) |
| | `src/features/profile/ProfileDesignGrid.tsx` (another account's designs, with its own vote flow) — **unreachable** since its only host, the profile page, was deleted 2026-11-13 |
| | `src/data/tips.ts` — the Community tip (`feature: "community"`), which would otherwise point at a 404 |
| **Leak** | `server/dal/shared/usingDesign.ts` → `usingDesignSelect`: every card read (`VocabEntryDAL`, `OnDeckVocabDAL`) carries a linked card's borrowed design as `usingDesign`. Off, it emits `NULL`, so linked cards render their own look. The `usingDesignOwnerId` links are kept and come back when the flag does (migration 210) |
| | `src/cardIcons/editor/useCardIconEditor.ts` → `useModeAvailable`: the card editor's **use** toggle and tray (hidden when off; a linked card opens in basic/adv) |

**NOT gated:** designing your own cards. The card icon editor, `CardIconLayer`,
`cardIconLayout.ts`, `VocabEntryService.updateIconLayout` and the `author` column
([CARD_ICON_LAYOUT.md](./CARD_ICON_LAYOUT.md)) all stay live.

### 2c. `arena` — ON

| Layer | Site |
|---|---|
| Server mount | `server/server.ts` → `app.use(arenaRoutes)`. **Arena has no leaked endpoint** — all six `/api/arena*` paths live in `arenaRoutes.ts`, so this single mount is the whole server gate |
| Routes | `src/routes/routeMeta.ts` → `FLAGGED_OFF_PATHS` removes `/arena` |
| Entry point | `src/components/menuPopover/menuDestinations.ts` → `useMenuDestinations` — the Arena row of the footer's Menu popover, the only navigational entry (a footer tab until 2026-11-10, a Menu row 11-10 → 11-27, a td menu key 11-27 → 12-07, a Menu row again since) |

**NOT gated, and worth knowing:**

- **`users."arenaMessage"` still ships on `GET /api/users/:id`.** It is in the explicit
  column list of `UserDAL.findById`. This is arena's analogue of a "leak", but it is a
  **column, not a route**, and gating it would mean building the DAL's select list
  conditionally — conditional SQL to hide a nullable string that no client code reads off
  that endpoint, and that nobody can set while `POST /api/arena/message` is unmounted.
  Left flowing on purpose; revisit only if a real disclosure concern appears.
- **The `cow-arena` hourly timer keeps running**, on the same reasoning as the challenge
  expiry pass: an arena week already in flight should finish its cycle rather than freeze.
- **`UserMinutePointsService`'s optional `arenaService`** is still injected. Per the
  no-gating-DI rule below, and harmless: `creditMinutes` finds no live membership when
  nobody can opt in, and the call is already best-effort inside a swallowed try/catch.
- No `arenas` / `arena_members` row, `user_languages.division`, `arenaOptInWeek` or
  `users."geoCell"` value is read or written differently because of the flag.


### 2d–2e. *(retired)*

`nightMarket` (2d) and `immersiveWorld` (2e) were deleted with their features on
2026-11-09 — [ARCHIVED_FEATURES.md](./ARCHIVED_FEATURES.md). The letters are kept so
existing § 2f+ citations stay valid.

### 2f. `writingNotebook` — ON

| Layer | Site |
|---|---|
| Server mount | `server/server.ts` → `app.use(writingNotebookRoutes)` — all five `/api/writingNotebook/*` endpoints. **No leaked endpoint**: the recogniser it calls is `recognizeChinese` in-process, not another route |
| Routes | `src/routes/routeMeta.ts` → `FLAGGED_OFF_PATHS` removes `/flashcards/writing/notebook` |
| Entry point | `src/features/flashcards/writingNotebook/notebookEntry.ts` → `useNotebookTotal` returns `undefined` with the flag off (skipping its summary fetch), and `DeckTowerPage` draws the writing world's paper stack — the only entry — only once that total is defined |

The notebook is a page, not a game, so it has a FEATURE flag rather than a `GAME_FLAGS`
entry. The `/flashcards/writing/notebook` row in `MINUTE_POINTS_ELIGIBLE_PAGES` is a path
list that simply stops matching.

### 2g. `superpositionStoredGroups` — ON

A data-path flag: no router, route or entry point. It decides where Superposition's tile groups
come from. On, they come from `dictionaryentries_zh."superpositionGroups"` (migration 180),
AI-authored by the `chinese/backfill-superposition-groups` pipeline step. Off, every device
computes them.

| Layer | Site |
|---|---|
| Service | `server/services/SuperpositionService.ts` → `deal` reads the column (`WritingGridDAL.findSuperpositionGroups`) and attaches `strokeGroups` only when on. Off, the column is never selected |
| Client | None needed: `board.ts` → `characterGroups` uses `strokeGroups` when the deal sends them, and computes for a character whose column is still NULL |

The writer is not gated. It is an ordinary pipeline step, and with the flag off its output is
simply unread.

### 2h. `standaloneGames` — OFF

A client-only route gate over the ROUTED games' pages. It exists because the Games hub that
launched them was deleted (2026-11-06): games are now played only as flp breaks inside the
Deck Tower, and their standalone pages would otherwise sit at reachable URLs with no way in.

| Layer | Site |
|---|---|
| Client | `src/games/registry.ts` → `ROUTED_GAMES` is `[]` while off. Through it: `GAME_ROUTE_META` (`routeMeta.ts`), `GAME_COMPONENTS` (`routes/registry.ts`), `GAME_ROUTES`, `originLabelFor`, and the route tests. The registry rows keep their `route` + `Component`, so `isRoutedGame` still tells routed from break-only |
| Server | **Not gated.** `/api/games/speedReading/*` and the pool endpoints are shared with the flp breaks |
| Entry points | None to hide: the hub and its Menu row are deleted. Study Challenge's `src/games/runtime/challengeLaunch.ts` still names the two routes; it is reachable only while `studyChallenge` is on, so turning that on needs this on too |

**Why not per-game `GAME_FLAGS` entries:** a game flag filters `GAME_REGISTRY`, which also feeds
the flp break candidates, so it would remove Match Speed's and Word Search's breaks too.
Switching it on needs no edit beyond the boolean, but the pages come back with no launcher
(and no end card — DEFERRED_WORK item 38). Bubble Match, Hydra Bubbles and Bucket Drop, which
had no break and so were reachable only through this flag, were archived on 2026-11-23
([ARCHIVED_FEATURES.md](./ARCHIVED_FEATURES.md)).

### 2i. `cyoa` — ON

Adventures ([CYOA_FEATURE.md](./CYOA_FEATURE.md)). Migration 196, the `/api/stories/*` stack
and a first cut of the learner pages exist; the learner page's reading engine (§ 4) and the
editor do not. Switched ON 2026-11-20 by the owner's call ahead of completion, so the Menu
shows **Adventures** with plain-text passages. **A deploy with the flag on must ship
migration 196 first**, or every `/api/stories` call 500s on the missing tables.

| Layer | Site |
|---|---|
| Server | `server/server.ts` → `if (isFeatureEnabled('cyoa')) app.use(storyRoutes)`. **No second entry point**: every story read and write is in `server/routes/storyRoutes.ts`. users."isAuthor" is read only by `StoryDAL.isAuthor` (not by `UserDAL.findById`), so nothing outside the router touches the new schema |
| Client | `src/routes/routeMeta.ts` → `FLAGGED_OFF_PATHS` drops `/adventures` (a redirect to `/reader`), `/adventures/:id` and the two editor routes; `src/features/reader/readerListOrder.ts` → `READER_COLLECTIONS` drops the Reader's **Adventures** key (the story list's only entry point since 2026-11-27, when the Menu row was removed), and `src/features/reader/useReaderStories.ts` skips GET /api/stories. `src/api/stories.ts` is called only from those Reader files and `src/features/cyoa/` |

### 2j. `voiceAssistant` — OFF

Voice Tutor ([VOICE_ASSISTANT.md](./VOICE_ASSISTANT.md)). Built end to end (2026-11-21): the
`/api/voice/*` REST router, its WebSocket, migration 202, the `/voice` pages and
the live sheet. OFF by default per VOICE_ASSISTANT.md § 10 until the owner has tried it.
**A deploy with the flag on must ship migration 202 first** and set `VOICE_AI_API_KEY` on the
backend (without the key the routes mount but report the tutor unavailable). See
[VOICE_ASSISTANT_DEPLOY_RUNBOOK.md](./VOICE_ASSISTANT_DEPLOY_RUNBOOK.md).

| Layer | Site |
|---|---|
| Server | `server/server.ts` → `if (isFeatureEnabled('voiceAssistant')) app.use(voiceRoutes)` AND, after `app.listen`, `if (isFeatureEnabled('voiceAssistant')) attachVoiceSocket(httpServer)` — the **second entry point**: the WebSocket on `/api/voice/session` is not an Express route, so the router gate alone would leave it open. `server/routes/voiceRoutes.ts` (and therefore `ws` / `@google-cloud/speech`) is still IMPORTED with the flag off, so the backend container needs those packages either way |
| Client | `src/routes/routeMeta.ts` → `FLAGGED_OFF_PATHS` drops `/voice` and `/voice/:sessionId`; `src/components/menuPopover/menuDestinations.ts` → `useMenuDestinations` hides the **Voice Tutor** row (the only entry point, Q2). `src/api/voice.ts` and `src/api/voiceSocket.ts` are called only from `src/features/voice/` |

### 2k. `sentenceTiles` — ON (feature testers only)

Sentence Tiles ([SENTENCE_TILES_GAME.md](./SENTENCE_TILES_GAME.md)), built 2026-11-22. The flag is
ON, but the game is **testing-only** by a second, per-user gate: `SentenceTilesService.assertTester`
refuses (403) any account without `users."isFeatureTester"` on every endpoint, and the Menu row
also requires testing features switched on. Opening it to everyone means removing that check and
the `testingFeatures` condition on the row. **A deploy must ship migrations 204, 221 and 222** (before the code; 222 ends unfinished games) and set
`SENTENCE_TILES_AI_API_KEY`; without the key the routes mount and new lines answer "judging is
unavailable".

| Layer | Site |
|---|---|
| Server | `server/server.ts` → `if (isFeatureEnabled('sentenceTiles')) app.use(sentenceTilesRoutes)`. **No second entry point**: every endpoint is in `server/routes/sentenceTilesRoutes.ts`, and nothing else reads the `sentence_tile_*` tables |
| Client | `src/routes/routeMeta.ts` → `FLAGGED_OFF_PATHS` drops `/sentence-tiles` and `/sentence-tiles/:gameId`; `src/components/menuPopover/menuDestinations.ts` → `useMenuDestinations` hides the **Sentence Tiles** row (the only entry point). `src/api/sentenceTiles.ts` is called only from `src/features/sentenceTiles/` |

### 2l. `verificationCodes` — ON

Added 2026-12-07 (owner): the login rework ([LOGIN_REWORK.md](./LOGIN_REWORK.md)) shipped to PPE
on 2026-11-14 without its sender accounts, so every email code failed (no `RESEND_API_KEY`) and,
because sign-up was verify-first, **nobody could sign up on PPE**. This flag is the app's only
one that **swaps** behaviour instead of hiding a feature: sign-in, sign-up and the settings
changes must keep working with it off, so each code flow has a password-only stand-in. The
owner's choices (2026-12-07): email + password sign-up stays open, phone is hidden, Settings is
password-only. Turned ON 2026-12-10 once the sender accounts existed: `RESEND_API_KEY` +
`EMAIL_FROM` and `FIREBASE_PROJECT_ID` in PPE's `.env`, the `VITE_FIREBASE_*` values in PPE's
`.env.production` (DEFERRED_WORK items 50–52). Switching it off again restores the password-only
stand-ins below.

| Layer | Site |
|---|---|
| Server routes | `server/routes/authRoutes.ts` → `codesOn`. ON mounts `email/sendCode`, `email/verifyCode`, `password/reset`, `password/resetWithPhone`, `phone/verify` (+ the dev phone pair), `stepUp/sendCode`, `email/startChange`, `email/confirmChange`, `phone/change`. OFF mounts none of those and mounts `POST /api/auth/email/startSignUp` and `POST /api/auth/email/change` instead. `password/signIn`, `signUp`, `stepUp/verify`, `password/set` and the username/name endpoints are mounted either way |
| **Leak** (service) | `server/services/auth/SignInService.ts`: `verifyStepUp` accepts only `{ password }` while off (a code or phone proof would otherwise still be checked); `completeSignUp` refuses an **unverified** ticket while ON (a ticket minted just before the flip has a 30-minute life); `startUnverifiedSignUp` / `changeEmailUnverified` throw 404 while ON (`assertCodesOff`), the service's own guard behind the route gate |
| **Leak** (methods) | `server/controllers/SignInController.ts` → `methodsImpl` answers `phone: false` while off, whatever Firebase says |
| Client | `src/utils/firebasePhone.ts` → `phoneAuthConfigured` is false while off: the one gate for every phone surface (login field, StepUpPanel's text proof, the settings phone row). `src/pages/login/IdentifierStep.tsx` → `FIRST_IDENTIFIER_MODE` opens on email and drops "Continue with phone"; `CodeStep.tsx` → `CODES_ON` swaps the code accordion for the password-only window ("Sign in with password", "Create an account", no "Forgot password?"); `DetailsStep.tsx` requires the password when `next.verified` is false; `src/pages/account/StepUpPanel.tsx` offers the password only; `AccountIdentitySection.tsx` → `CODES_ON` saves an email change at once (`changeEmailUnverified`) |
| Data | An account made or re-addressed while off has `users."emailVerifiedAt"` NULL. `SignInService.redeemSignInCode` stamps it on that account's first code sign-in once the flag is on. No column, table or migration was added |

Tests: `server/__tests__/signInService.test.ts` → "verificationCodes flag OFF" (the flag module
is mocked there; the rest of the suite runs with it ON).

---

## 3. Per-game flags

`GAME_FLAGS` holds one boolean per game, keyed by the game's real slug — the same
`GameDef.gameId` value the app already uses. A `gameWordSearch`-style
key would be a second spelling of an existing id, and the two could drift.

It is typed `Record<GameFlagId, boolean>` against `KNOWN_GAME_IDS` (via a **type-only**
import, erased at build, so no server code reaches the client bundle). **Adding a game is a
compile error until it is given a flag** — the alternative would let a new game silently
inherit a default and vanish from the hub.

| Layer | Site |
|---|---|
| Client | `src/games/registry.ts` → `GAME_REGISTRY = ALL_GAMES.filter((g) => isGameEnabled(g.gameId))`. **One chokepoint.** `ROUTED_GAMES` (the games with a `route`, further gated by `standaloneGames` — § 2h), and through it `GAME_ROUTE_META` in `routeMeta.ts`, `GAME_COMPONENTS` in `routes/registry.ts`, `GAME_ROUTES`, `originLabelFor` and the route tests, all derive from this array; so do the flp game-break candidates, which is the ONLY surface a break-only game (Speed Reading, Memory Map, Writing Grid, Superposition) has |
| Server | `server/server.ts` → a game with its own router is mounted only when its flag is on: `if (isGameEnabled('writing-grid'))`, `if (isGameEnabled('superposition'))`. Games served by shared endpoints (the onDeck pools, `/api/games/speedReading/*`, `/api/memoryMap/*`) are not gated server-side |
| Tips | `src/data/tips.ts` — a tip naming a game carries `game: "<slug>"` (Word Search) and is filtered by `isGameEnabled`. Not derived from `GAME_REGISTRY`, so it is a second client site to remember |

A disabled game's route therefore **stops existing** rather than 404-ing from a live row.
Because `GAME_COMPONENTS` derives from the same filtered array, the registry's boot-time
"row with no component" check cannot fire, and its dev-only orphan warning has nothing to
report — so games need no `FLAGGED_OFF_PATHS` entry.

The server half matters independently: a hidden tile does not stop a direct request. An
unmounted router answers **404**, not 403 — to a client a disabled game should be
indistinguishable from one that does not exist, and "this exists but is turned off"
discloses unshipped work. (The generic `GamesController` that gated `/api/games/:gameId/*`
was deleted 2026-11-23 with its routes; no client had called them.)

---

## 4. How the client route gate works

`ROUTE_META` filters `FLAGGED_OFF_PATHS` out of the route table. A path with no row **is not
a route**, so it falls through to `"*"` → `NotFoundPage`, and every consumer that derives
from that table (Layout's shell, the footer, the page transitions) stops knowing about it
for free.

**The component bindings in `src/routes/registry.ts` deliberately stay.** `APP_ROUTES` only
throws when a *row* lacks a component, never the reverse; the opposite direction is a
dev-only orphan `console.warn`, which now exempts `FLAGGED_OFF_PATHS`. Keeping the binding
is what makes flipping a flag back on a one-boolean change rather than a hunt for deleted
entries. The cost is only an unreferenced `lazy()` arrow — the page's chunk is built but
never fetched, because no route can match it.

`src/__tests__/routeRegistry.test.ts` derives its `/community` assertions from the flag for
the same reason, and its game assertions from `GAME_REGISTRY`, which is already filtered.

---

## 5. Adding a flag

1. Add one boolean to `FEATURE_FLAGS` with a comment saying what it gates.
2. Guard the feature's `app.use(...)` in `server/server.ts`.
3. **Find the leaks** — any endpoint, or column, serving the same feature from elsewhere.
   Several of the feature flags have one; assume yours does too until you have checked.
4. Add its paths to `FLAGGED_OFF_PATHS` in `src/routes/routeMeta.ts`.
5. Guard every client entry point (tiles, shelves, buttons, badge fetches, tips).
   For tips, tag the entry in `src/data/tips.ts` with `feature:` (or `game:` for a game) —
   `TIPS` filters on it, so a tip about a switched-off feature never shows.

**DI wiring in `server/dal/setup.ts` is deliberately NOT gated.** Services are injected into
other services — `StudyChallengeService` (and `SentenceTilesService`) into `FollowsService` as block hooks,
`CommunityLayoutDAL` into `UserProfileService`, `ArenaService` into
`UserMinutePointsService` — so skipping construction would mean teaching those call sites to
tolerate an absent dependency. That is a far larger change than declining to answer HTTP
requests, and it would have to be undone to turn the flag back on.

---

## 6. Deploying a flag flip

A flip is an ordinary `/deploy`: no migration, no runbook, no held-back step. Both
containers must rebuild — the server reads the constant at boot, the client inlines it at
bundle time, so rebuilding only one leaves a UI that offers pages the API refuses (or hides
pages the API still serves).

Turning a flag **off** is non-destructive: no rows are read, written or deleted, and every
table (`study_challenges`, `community_layout_votes`, `arenas`, the `author` column,
game save state) is left exactly as it was. Turning it back on restores the feature as it
stood.

### 2m. `imposter` — ON, feature testers only (since 2026-12-12)

Imposter ([IMPOSTER_GAME.md](./IMPOSTER_GAME.md)) was built 2026-12-12. It has **no REST router**;
its chokepoints are:

| Layer | Site |
|---|---|
| Server | `server/server.ts` → `if (isFeatureEnabled('imposter')) attachImposterSocket(httpServer)` — the WebSocket on `/api/imposter/socket` is the game's ONLY server entry point. Upgrades are dispatched by path through `server/routes/socketUpgrade.ts` → `registerSocketPath`, so with the flag off the path is unregistered and its upgrade is refused |
| Server, per user | `ImposterService.connect` refuses accounts without `users."isFeatureTester"` (socket close 4403) |
| Client | `src/routes/routeMeta.ts` → `FLAGGED_OFF_PATHS` drops `/imposter`; `src/components/menuPopover/menuDestinations.ts` shows the row only with the flag on AND `useTestingFeatures()` |

DI (`dal/setup.ts` → `imposterService`) is constructed regardless, per the rule above; it starts
no timer until a socket connects. Switched ON 2026-12-12 for the owner's playtest; like
`sentenceTiles` (§ 2k), only feature testers can reach it.

### 2n. `launchDuel` — ON, feature testers only (since 2026-12-19)

Launch ([LAUNCH_GAME.md](./LAUNCH_GAME.md)). No REST router and no migration; its chokepoints are:

| Layer | Site |
|---|---|
| Server | `server/server.ts` → `attachLaunchDuelSocket(httpServer)`: the WebSocket on `/api/launchDuel/socket` is its only server entry point |
| Server, per user | `LaunchDuelService.connect` refuses accounts without `users."isFeatureTester"` (socket close 4403) |
| Client | `src/routes/routeMeta.ts` → `FLAGGED_OFF_PATHS` drops `/launch-duel`; `menuDestinations.ts` shows the row only with the flag on AND `useTestingFeatures()` |
