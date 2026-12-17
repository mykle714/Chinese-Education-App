# Guest Mode

> ↑ Part of [TOKEN_EXPIRATION_IMPLEMENTATION.md](./TOKEN_EXPIRATION_IMPLEMENTATION.md) (the
> auth umbrella), next to [LOGIN_REWORK.md](./LOGIN_REWORK.md).

> **STATUS: BUILT on dev 2026-12-16, NOT deployed.** Migration **220** (expand-only, safe to
> auto-run before the new code) and a third step in the `cow-maintenance` timer; both ship with
> a standard `/deploy` (Step 3 re-runs `database/cron/install-timers.sh`). No new env var is
> required; `GUEST_DICTIONARY_AI_DAILY_LIMIT` is optional (default 3).

A learner can use the whole app without making an account. The login screen's **Continue as
guest** creates a real account that has no way to sign back in, and a permanent banner on the
Deck Tower says so. Signing up from that session turns the same account into a real one, so
nothing is copied and nothing is lost.

**The promise (owner, 2026-12-16):** none. A guest account may be lost at any time (cleared
cookies, a new device, 180 days away, a log out), and the banner tells the learner exactly
that. This is why the design needs no recovery path, no merge, and no idle-days heuristic.

---

## 1. The model

| | Guest | Account |
|---|---|---|
| `users."claimedAt"` (migration 220) | `NULL` | when it got a way to sign in |
| email / phone / password | none (`chk_users_guest_has_no_credentials`) | at least one channel (`chk_users_has_channel`) |
| username | generated, `guest_` + 10 random chars, never shown | chosen |
| What reaches it | **only** the refresh-token cookie on the device that made it | any sign-in method |
| Wire flag | `UserProfile.isGuest = true` (derived in `UserDAL.findById`) | `false` |

A guest row is an ordinary `users` row: every per-user table (vet rows, marks, minute points,
streaks, settings) works unchanged, which is why the guest experience is the full app.

`claimedAt` has `DEFAULT now()`: any INSERT that does not name it is a real account, so the
pre-guest code that runs between the migration and the rebuild keeps working. Only
`UserDAL.createGuest` writes an explicit `NULL`. Existing rows were backfilled to `createdAt`.

## 2. Flows

### Starting a guest
`/login` step 1 → **Continue as guest** → `POST /api/auth/guest { tz }` →
`SignInController.startGuestImpl` → `SignInService.startGuest` → `UserService.createGuest` →
`UserDAL.createGuest`; the session is issued like any sign-in (`sendSignedIn`), and LoginPage
leaves through the exit circle to `/`.

- **Idempotent per device.** If the request carries a live guest's refresh cookie
  (`UserService.liveGuestIdForRefreshToken`), that guest is signed back in and the presented
  token is swapped for a fresh one. The client also short-circuits: a guest already signed in
  just navigates back ("Back to my guest account"), with no call.
- Rate-limited per IP: `guestLimiter`, 10 an hour (`server/middleware/rateLimits.ts`).

### Finishing the account (claim)
Guest banner / Account & security → **Create account** (`src/components/guest/CreateAccountButton.tsx`)
→ `/login`. A guest session is **not** "signed in" for LoginPage (`signedIn = isAuthenticated &&
!user.isGuest`), so it sees the form. The ordinary verify-first flow runs; on the details step,
`POST /api/auth/signUp` reads the refresh cookie (scoped to `/api/auth`, so it rides the request;
the 15-minute access token is deliberately not used, since the form can outlast it):

- live guest → `SignInService.completeSignUp(input, guestId)` → `UserService.claimGuest` runs
  the same checks as `createUser` (shared `prepareAccountFields`) and `UserDAL.claimGuest` fills
  in the row and stamps `claimedAt` in **one** UPDATE guarded by `"claimedAt" IS NULL` (a double
  submit claims once; the second gets 409 `ERR_GUEST_ALREADY_CLAIMED`). Every guest refresh
  token is revoked; the new session is issued for the same `userId`.
- no guest → `createUser`, as before.

The client sees the same `user.id` with `isGuest: false`: the banner disappears, LoginPage's
`signedIn` flips, and the exit circle runs.

### Signing in to an existing account from a guest session
An email or phone that already has an account goes to sign-in, as it always has (there is no
merge; owner, 2026-12-16). LoginPage shows a notice while a guest is present ("Signing in to an
account you already have leaves it behind"). Every sign-in passes through
`SignInController.sendSignedIn` (and the legacy `UserController.login`), which calls
`UserService.retireGuestLeftBehind`: the guest's refresh tokens are all revoked, so it becomes
unreachable and the cleanup deletes it.

### Logging out
SettingsBody's confirm warns a guest that its progress will be lost for good. The ordinary
logout revokes the session's token, which leaves the guest with no live token.

## 3. Cleanup

`database/cron/delete-dead-guests.sql`, step 3 of `cow-maintenance.service` (hourly, PPE only;
[STREAK_EXPIRATION_CRON.md](./STREAK_EXPIRATION_CRON.md) § Scheduling). Deletes every guest with
**no unrevoked, unexpired refresh token** and `createdAt` older than one hour (the grace covers
the gap between the row's INSERT and its first token). This is exact, not a guess: a guest's
only key is a refresh token, so with none left nobody can ever reach it.

A guest becomes deletable by: 180 days without opening the app (the refresh TTL slides on every
visit), logging out, signing in to another account on the device, or the reuse check burning
its token family. A guest whose cookie was merely **cleared** on the device waits out its
180 days, because its token is still valid in the table. Deletion cascades through every
per-user table (FKs are `ON DELETE CASCADE`, a few `SET NULL`; none blocks).

Log: `logs/guest-cleanup.log` on PPE (`guests_deleted` per run).

## 4. What a guest cannot do

Rule: **a guest is never shown to another user.** Everything else is the full app.

| Surface | Behaviour for a guest | Enforced in |
|---|---|---|
| Follow search | never found | `FollowDAL.searchUsers` |
| Others' Followers lists | never listed (a guest may still follow people and see their velocity board) | `FollowDAL.listFollowers` |
| Being followed / blocked | NotFound, like an unknown id | `FollowsService.requireOtherAccount` |
| Global leaderboard | not on it | `UserDAL.getLeaderboardRoster` |
| Arena | cannot opt in; the page offers Create account instead of Join | `ArenaService.optIn`, `ArenaDAL.listUnseatedCandidates`, `src/features/arena/ArenaPage.tsx` → `joinControl` |
| Community feeds | a guest's designs never appear (browsing, voting, saving work) | `CommunityLayoutDAL` (the three `owner` joins) |
| Study Challenge | cannot challenge or be challenged; the Follow tab hides the tile | `StudyChallengeService.requireChallengeable`, `FollowBody` |
| Sentence Tiles, Imposter | already feature-tester only; a guest is never a tester | `SentenceTilesService.assertTester`, Imposter's tester gate |
| AI lookups (dictionary AI, Compare, sentence explain) | `GUEST_DICTIONARY_AI_DAILY_LIMIT` (3) a day instead of 10 | `server/services/aiAllowance.ts` → `assertAiAllowance` |

Unchanged for guests on purpose: minute points, streaks and the inactivity penalty cron (a guest
is a full account in every private respect).

## 5. UI

| Piece | Where | Layer |
|---|---|---|
| Continue as guest / Back to my guest account | `src/pages/login/IdentifierStep.tsx` (`guest` prop) under an "or" divider, above "Other ways to sign in" | page view |
| Guest notices on the login screen | `src/pages/LoginPage.tsx` (`login-page__guest-notice`, `login-page__guest-kept`) | page |
| Permanent banner | `src/features/deckTower/GuestBanner.tsx`, in td's header layer under the header row (rides and fades with the header; gone during a study session like the header itself). No dismiss. | feature view |
| Create account button | `src/components/guest/CreateAccountButton.tsx` — the login screen's gold primary plate | shared view |
| Account menu opens on Settings → Account & security | `src/pages/AccountSheet.tsx` (`openedAsGuest`, `SETTINGS_TAB_INDEX`) → `SettingsBody initialView` | page |
| Guest view of Account & security | `src/pages/account/AccountSecurityBody.tsx` → `GuestAccountSection` | page |

## 6. Code map

| Layer | File → symbol |
|---|---|
| Migration | `database/migrations/220-add-users-claimed-at.sql` |
| Cron | `database/cron/delete-dead-guests.sql`, `database/cron/cow-maintenance.service.template` (step 3) |
| Route | `server/routes/authRoutes.ts` → `POST /api/auth/guest` |
| Controller | `server/controllers/SignInController.ts` → `startGuestImpl`, `signUpImpl`, `sendSignedIn`; `UserController.login` |
| Service | `server/services/auth/SignInService.ts` → `startGuest`, `completeSignUp`; `server/services/UserService.ts` → `createGuest`, `claimGuest`, `prepareAccountFields`, `liveGuestIdForRefreshToken`, `retireGuestLeftBehind` |
| DAL | `server/dal/implementations/UserDAL.ts` → `createGuest`, `claimGuest`, `findById` (`isGuest`) |
| Contract | `server/contracts/wire.ts` → `UserProfile.isGuest`; `server/types/index.ts` → `User.claimedAt`, `UserCreateData.claimedAt` |
| Client API | `src/api/auth.ts` → `startGuestSession` |
| Tests | `server/__tests__/signInService.test.ts` → "guest accounts" |

## 7. Open questions / known gaps

- **Capacitor (iOS `WKWebView`) cookie persistence** has not been tested; for a guest a lost
  cookie is a lost account, not a re-login. Check on a device before the iOS shell ships.
- **The tester dashboard's user counts** (`UsageStatsDAL`) count guests as users.
- **App Check** is not required on `POST /api/auth/guest`; the IP limiter is the only throttle.
