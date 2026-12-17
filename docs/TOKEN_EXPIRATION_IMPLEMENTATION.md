# Authentication: Access + Refresh Token Scheme

## Overview
Authentication uses a **short-lived access token** plus a **long-lived, rotating
refresh token**. The client transparently refreshes an expired access token in
the background (reactively, on the first 401) and only redirects to `/login` when
the refresh itself fails. This replaces the old single 24h JWT that bounced the
user to login the moment it lapsed.

→ Login rework (boot cover before auth, redirect fixes, phone signup, email/phone
verification): [LOGIN_REWORK.md](./LOGIN_REWORK.md) — **DEPLOYED to PPE 2026-11-14**.

→ Guest mode ("Continue as guest": a real account with no way to sign back in, finished in
place by signing up; its cleanup is keyed on refresh tokens): [GUEST_MODE.md](./GUEST_MODE.md).

| Token | Lifetime | Form | Transport | Revocable? |
|---|---|---|---|---|
| **Access** | 15 min | stateless JWT (`userId` only since LOGIN_REWORK.md § 4d) | httpOnly cookie `token` (path `/`) + `Authorization: Bearer` header | No (short by design) |
| **Refresh** | 180 days, sliding (each rotation re-issues the full lifetime; raised from 30 days 2026-11-13) | opaque 256-bit random string | httpOnly cookie `refreshToken` (path `/api/auth`) | **Yes** — stateful, rotated |

Only the **hash** of each refresh token is stored server-side, and every refresh
**rotates** the token with **reuse detection** (theft defense).

## Server

### Database — `refresh_tokens` table (migration 85)
`database/migrations/85-create-refresh-tokens-table.sql`. One row per issued
refresh token. Columns: `id`, `"userId"` (FK→`users`, `ON DELETE CASCADE`),
`"tokenHash"` (SHA-256 hex — raw token is never stored), `"expiresAt"`,
`"createdAt"`, `"revokedAt"` (NULL = valid), `"replacedByHash"` (successor on
rotation → forms a per-login "family" chain), `"userAgent"`. Unique index on
`"tokenHash"`, index on `"userId"`.

### Token logic — `server/services/UserService.ts`
- `ACCESS_TOKEN_TTL = '15m'`, `REFRESH_TOKEN_TTL_MS` = 180 days (the refresh cookie's `maxAge` is derived from the token's `expiresAt` in `server/controllers/UserController.ts`).
- `generateAccessToken(user)` (~112-118) — signs the 15m access JWT (shared by
  login + refresh).
- `hashRefreshToken(raw)` (~121-123) — SHA-256 hex.
- `issueRefreshToken(userId, userAgent?)` (~130-145) — mints a random token,
  stores its hash, returns the **raw** token + expiry (the family root on login,
  or a successor on rotation).
- `rotateRefreshToken(raw, userAgent?)` (~165-215) — the refresh exchange:
  - unknown hash → reject (`Invalid refresh token`)
  - **already-revoked hash** → either a benign concurrency race OR a theft replay,
    indistinguishable from the token alone, so a **grace window** decides
    (`REFRESH_REUSE_GRACE_MS = 20_000`):
    - revoked **within** the grace window **and** has a successor
      (`replacedByHash !== null`) → treat as a **benign race** (a second tab / a
      retried refresh whose `Set-Cookie` was lost): fall through and issue a fresh
      pair, do **not** burn the family. `revoke` is idempotent (COALESCE), so the
      original revoke moment + successor link are preserved; the re-presentation
      just mints an additional sibling token.
    - otherwise (revoked too long ago, or no successor) → **REUSE DETECTED**:
      `revokeAllForUser` (burn the whole family) then reject.
  - expired → reject
  - valid → issue successor, revoke the presented token linked to it
    (`replacedByHash`), return new access token + new refresh token + user.

  The grace window fixes a false-positive logout: two tabs (or a network-retried
  refresh) racing the rotation near the 15m access-token boundary used to burn the
  family and bounce **both** sessions to `/login` mid-use (observed as a "crash" /
  lost in-progress edit). A genuine stolen-token replay surfaces minutes/hours
  later — outside the 20s window — so it still burns the family.
- `revokeRefreshToken(raw)` / `revokeAllRefreshTokens(userId)` — logout / "log out
  everywhere" / account deletion.

`authenticateUser` (~50-95) now signs only the access token; the controller issues
the matching refresh token.

### Storage — `server/dal/implementations/RefreshTokenDAL.ts`
Pure storage (interface `server/dal/interfaces/IRefreshTokenDAL.ts`): `create`,
`findByHash`, `revoke(hash, replacedByHash)` (COALESCE-guarded so the first
revoke moment is preserved), `revokeAllForUser`. Wired in `server/dal/setup.ts`
(`refreshTokenDAL` → injected into `UserService`).

### HTTP — `server/controllers/UserController.ts` + `server/routes/authRoutes.ts`
- Route registrations live in `server/routes/authRoutes.ts` (split out of
  server.ts). `login`/`register` sit behind `authLimiter` (20/15min/IP) and
  `refresh` behind the looser `refreshLimiter` (120/15min/IP) — see
  `server/middleware/rateLimits.ts`. Every other **write** sits behind the global
  `writeLimiter` (600/5min, keyed on **userId**), mounted in `server.ts` ahead of the
  routers — see [API_ABUSE_HARDENING.md](./API_ABUSE_HARDENING.md) § 2. It recovers
  the userId by verifying the access token itself, because the routers apply
  `authenticateToken` individually and `req.user` does not exist yet at that point;
  that verification never throws and never responds, so token-failure status codes
  stay the auth middleware's business.
- `setAuthCookies` / `clearAuthCookies` — the access cookie is path `/`
  (sent with every request); the refresh cookie is path `/api/auth` (only sent to
  refresh/logout/delete-account, shrinking exposure). **`clearCookie` must use the
  same path + flags or the browser keeps the cookie.** Both cookies carry
  `secure: true` when `NODE_ENV === 'production'` (PPE is HTTPS-only; dev is
  http://localhost where `secure` would drop the cookies).
- `login` — authenticate → `issueRefreshToken` → `setAuthCookies`. The refresh
  token is **cookie-only**, never in the response body.
- `refresh` (`POST /api/auth/refresh`) — reads the refresh cookie, calls
  `rotateRefreshToken`, sets new cookies, returns `{ user, token }`. **Not behind
  `authenticateToken`** (the access token is expired by design here; the refresh
  cookie is the credential). On failure it clears cookies so a dead token stops
  being resent.
- `logout` (`POST /api/auth/logout`) — revokes the refresh token, clears cookies.
- `deleteAccount` (now `SignInController`) — checks the typed confirmation phrase, then deletes;
  ON DELETE CASCADE removes the account's `refresh_tokens` rows.

`authMiddleware.ts` is unchanged and still verifies the access token from header
**or** cookie (header wins — see the client retry note below).

## Client

### Shared refresh core — `src/utils/tokenRefresh.ts`
Single source of truth so the fetch interceptor, axios client, and AuthContext
share **one** in-flight refresh (a burst of concurrent 401s → exactly one
`/api/auth/refresh`). `attemptTokenRefresh()` POSTs to `/api/auth/refresh` (with
the refresh cookie), on success stores the new access token in authStorage's
**in-memory slot** (`src/utils/authStorage.ts` — the token is never persisted),
broadcasts it via `setRefreshHandlers`, and returns it; returns `null` on failure.
`restoreSession()` is the same shared rotation returning `{ token, user }`: the refresh
response has always carried the user (`UserController.refresh`), so the cold-start restore
needs no `/api/auth/me` call. A refresh payload without a `user` (with an `id`) counts as a
failure.
Captures the **native** fetch at module load so refresh requests are never
self-intercepted.

`endServerSession()` (same module, same native fetch) is the **one** way the client
ends a session: `POST /api/auth/logout` (revoking the refresh-token family and
clearing both cookies) plus the local in-memory clear. Used by the interceptor's
give-up path and `AuthContext.logout`.

> ⚠️ **A redirect to `/login` must always revoke the refresh cookie.** Clearing only
> the in-memory access token leaves the httpOnly refresh cookie alive, so the login
> screen sits on top of a *still-valid* session: the next cold-start restore signs
> the user back in behind the form, and deleting `/login` from the URL walks
> straight into the app. (Until 2026-12-14 the old `checkAuth` effect could also spin
> forever — refresh succeeds → `/api/auth/me` fails → clear → refresh … — nulling `user`
> each turn and clobbering a login just made. The restore is now mount-only and
> epoch-guarded, below, so neither can recur.)

### Interceptor — `src/utils/fetchInterceptor.ts`

This is the single auth layer: it monkeypatches the global `fetch`, so every
request (including those made via the `src/api/http.ts` typed wrapper) is covered.
(The former axios `apiClient` was retired — the app now uses one fetch-based
transport.)
On a **401** from a **refreshable** endpoint:
1. `attemptTokenRefresh()`.
2. On success, **retry the original request once** with the fresh token, then
   return the retry response (caller never sees the 401).
3. On failure (or still-401 retry), `endServerSession()` (revoke + clear cookies),
   clear auth state, set the `sessionExpired` flag, and redirect to `/login`.

**401 only — never 403.** `authenticateToken` (`server/authMiddleware.ts`) returns
401 for every missing/expired/invalid-token case; a 403 means the request *was*
authenticated and the server is refusing that specific resource (e.g.
`GET /api/texts/:id` for another user's document,
`server/controllers/TextController.ts`). Treating 403 as expiry logged valid
sessions out — users experienced it as the app "crashing" to the login screen.

`NO_REFRESH_PATHS` excludes `login`/`register`/`logout`/`refresh` (a 401 there is a
real failure or would recurse). **`/api/auth/me` is intentionally eligible** so an
expired access token on app load is refreshed instead of logging the user out.

**Header-precedence gotcha:** `authMiddleware` prefers the `Authorization` header
over the cookie, so the retry **rewrites the header** with the new token —
otherwise a stale header would override the freshly-set access cookie and 401
again. The native-`fetch` retry bypasses the interceptor (no recursion); the axios
retry uses a `_retried` flag.

### `src/AuthContext.tsx`
- Registers the refresh handler (`setRefreshHandlers`) to mirror a refreshed token
  into React state.
- `login` stores only the access token, **in memory** via
  `src/utils/authStorage.ts` (refresh lives in the httpOnly cookie; the access
  token is deliberately not persisted — see below).
- **Cold-start restore** (a mount-only effect; [LAUNCH_SCREEN.md](./LAUNCH_SCREEN.md)
  § "Auth on a cold start"). Every fresh load starts without an access token, so it calls
  `restoreSession()`: **one** round trip yielding the token and the user. The refresh body
  carries the timezone, so the restore skips `notifyLogin`'s `POST /api/auth/onLogin` and
  only `markTimezoneSent` (`src/utils/authSync.ts`).
  - **Optimistic**: when the device holds a cached user (`src/utils/cachedUser.ts` →
    `readCachedUser`, localStorage `auth.cachedUser`), it is adopted at once and `isLoading`
    ends before the refresh returns, so the app renders signed-in immediately. Requests made
    meanwhile 401 if the access cookie has expired; the interceptor awaits the SAME in-flight
    rotation and retries them.
  - **Restore fails** → the cache is cleared, `user`/`token` nulled, and — only when the app
    had rendered on a cached user — `markSessionExpired()` + `navigate('/login', { replace })`.
    A network failure counts as a failed restore (as before this change).
  - **`sessionEpoch`** (a ref bumped by `establishSession`, `logout`, `deleteAccount` and the
    interceptor's expiry/clear handlers): a restore that resolves after a newer session event
    drops its answer instead of overwriting it.
  - The cache is written on every non-null `user` change and cleared on every session-ending
    path (logout, delete, interceptor expiry, failed restore) — never on the transient null of
    a cold start.
  - Token rotations later in the session change `token` only; nothing re-validates on them.
- `logout` delegates to `endServerSession()` (no duplicated logout fetch).

### `src/pages/LoginPage.tsx`
Renders `null` while `isLoading`, then `<Navigate to={postLoginPath(location.state)} replace />`
when `isAuthenticated`. That one redirect serves both a successful submit (`AuthContext.login`
sets the user and no longer navigates itself) and landing on a live session. `postLoginPath`
(`src/utils/loginRedirect.ts`) returns the cold-start deep link `ProtectedRoute` recorded, else
`/`. Every path INTO `/login` uses `replace` ([LOGIN_REWORK.md](./LOGIN_REWORK.md) § 2). The form must never sit on top of a live session — that state is
reachable whenever a silent refresh restores a session after something bounced the
user to `/login`, and it used to be a dead end escapable only by hand-editing
`/login` out of the URL. Consequence: signing in as a different account requires
logging out first (which now genuinely revokes the session).

### Tracing — `src/utils/authDebug.ts`
The auth path spans four modules that mutate each other's state asynchronously
(`LoginPage` → `AuthContext.login` / the cold-start restore → `fetchInterceptor` →
`tokenRefresh`), so a failed login rarely has a single stack trace. Every step in
that chain emits one `console.log` line through `authLog()` / `authError()`, tagged
`[auth +Nms]` with a page-load-relative clock, so the console reads as an ordered
story. **Filter the browser console on `[auth]`.**

- On by default; silence with `localStorage.authDebug = 'off'`.
- Never logs a password; tokens go through `tokenPreview()` (length + first/last 4).
- The two lines that explain a surprise logout:
  - `interceptor: ENDING SESSION and redirecting to /login` — its `url` field names
    the request whose 401 killed the session.
  - `endServerSession: revoking refresh token` — its `calledFrom` field carries a
    3-frame stack slice naming the caller.
- `readBodySafely()` / `rateLimitInfo()` also harden the real code path: `login`
  used to call a bare `await response.json()` on the error branch, so a non-JSON
  error body (nginx HTML 502, empty 429) threw a `SyntaxError` and the user saw a
  JSON parse message instead of the server's actual complaint.

Referenced by: `src/utils/authDebug.ts`, plus the `authLog` call sites in
`src/AuthContext.tsx`, `src/pages/LoginPage.tsx`, `src/utils/fetchInterceptor.ts`,
`src/utils/tokenRefresh.ts`.

### Single-install guard — `setupFetchInterceptor()`
`src/utils/fetchInterceptor.ts` brands the patched function with
`Symbol.for('cow.fetchInterceptor.installed')` and returns early if `window.fetch`
already carries it. `AuthContext` calls `setupFetchInterceptor()` from a `useEffect`
with no cleanup, and it gets re-invoked two ways: StrictMode (`src/main.tsx`)
double-mounts in dev, and **Vite HMR re-evaluates the module on every edit**. Each
re-invocation captured the already-patched `window.fetch` as its "original",
stacking interceptors — 21 nested layers were observed in a real console trace, so
one 401 ran the refresh / retry / `endServerSession` logic 21 times over.

⚠️ The marker must live **on the function object**, not in a module-level `let`: HMR
resets module state while `window.fetch` stays patched from the previous
generation, so a `let installed = false` guard silently fails to guard.

## Security model
- Refresh tokens are opaque + **hashed at rest** → a DB leak yields no usable
  tokens.
- **Rotation + reuse detection**: replaying a spent refresh token revokes the
  entire family, forcing re-login (standard stolen-token defense). A short **20s
  reuse grace window** (`REFRESH_REUSE_GRACE_MS`) exempts benign concurrency races
  (multi-tab / retried refresh) from the family burn while keeping the theft-replay
  window tiny — the standard "reuse interval" trade-off.
- httpOnly cookies → tokens invisible to JS (XSS can't read them).
- **Access token is never persisted client-side** (`src/utils/authStorage.ts`
  holds it in a module variable; the old `localStorage['token']` copy — which an
  XSS payload could read off disk — is purged on load). Reloads/new tabs
  re-establish the session via the httpOnly refresh cookie; concurrent per-tab
  refreshes are covered by the 20s rotation-race grace window.
- Login and the anonymous sign-in endpoints (email codes, phone, sign-up, reset) are
  rate-limited (20/15min/IP, `authLimiter`) against brute force; the username check at
  300/15min/IP; refresh at 120/15min/IP. `server/middleware/rateLimits.ts`. The per-ADDRESS
  email-code limits live in `SignInService` ([LOGIN_REWORK.md](./LOGIN_REWORK.md) § 4b).
- Short 15m access window limits the blast radius of a leaked access token.

## Manual testing
The full server lifecycle (login → refresh/rotation → reuse detection → logout
revocation) is exercisable with curl against `http://localhost:5000`:
1. `POST /api/auth/login` → two `Set-Cookie`s (`token` Max-Age 900, `refreshToken`
   Max-Age ~2.6M, path `/api/auth`).
2. `POST /api/auth/refresh` (with cookies) → 200, new `token`, rotated
   `refreshToken`.
3. Replay the pre-rotation refresh token. **Within 20s** of the rotation it's
   treated as a benign race → `200` with a fresh pair (family preserved). **After
   20s** it's `401 Refresh token reuse detected` and the family is burned (the
   post-rotation token is dead too). To exercise the theft path deterministically,
   wait out `REFRESH_REUSE_GRACE_MS` before replaying.
4. `POST /api/auth/logout` → both cookies cleared; the token can no longer refresh.

To observe the client refresh-and-retry in a browser: log in, delete the `token`
cookie (DevTools → Application → Cookies) leaving `refreshToken`, then trigger any
API call — it should refresh transparently and NOT redirect to login. Delete the
`refreshToken` too and the next 401 redirects to `/login` with the session-expired
notice.

## ⛔ Client rule: never reload/reset a page on a silent token refresh

The access token rotates **every ~15 min** (and on the first 401 after idle), so
the `token` string from `useAuth()` **changes identity on every refresh** even
though the user and their session are unchanged. Any React effect that lists
`token` (or a `token`-memoized callback) in its dependency array therefore
**re-runs on each refresh** — reloading data and wiping in-progress UI.

**Real incident (2026-07-02 01:52 AM PDT, user `michael@michael.com`, iOS Chrome):**
a mid-game Word Search reset itself and broke until manual reload. Root cause was
`WordSearchPage`'s mount effect keyed on `[token, fetchGrid, startBoard]`: a
background refresh burst (3 rotations in 278 ms, visible in `refresh_tokens`)
changed `token`, re-ran the loader, and fetched a brand-new board (wiping found
words + timer). The concurrent `fetchGrid` calls racing the rotation left the
page in the broken state.

### The rule
> **A data-load / state-reset `useEffect` must key on a STABLE auth identity —
> `user?.id` or `isAuthenticated` (both `!!user`-derived, unchanged across a
> refresh) — NEVER on the raw `token` string.**

- `token` is still fine **inside** a memoized *fetch callback* (it closes over
  `token` for the `Authorization` header and self-heals via the interceptor's
  refresh-and-retry) — it just must not be a **reload trigger**. Pass `user?.id`
  as the trigger and read the callback without depending on it
  (`// eslint-disable-next-line react-hooks/exhaustive-deps` + a one-line reason).
- If a **fetch callback itself drives a load effect** (e.g. `useEffect(() => {
  fetchX(); }, [fetchX])`), the callback must not churn on refresh either: build
  its header with **`authHeader()`** (`src/utils/authHeader.ts`, reads the live
  in-memory token) and **drop `token` from the callback's deps**. Its identity
  then stays stable while the header stays fresh.
- Hooks that receive `token` as a prop/arg (no `useAuth()` in scope, e.g.
  `useWorkingLoop`) key on `Boolean(token)` — the stable auth-presence flag.

### `authHeader()` helper — `src/utils/authHeader.ts`
Returns `{ Authorization: 'Bearer <live token>' }` from authStorage's in-memory
slot (kept current by the refresh core), or `{}` when there is no token (the
request then falls back to the httpOnly access-token cookie every request already
sends). Use it in fetch callbacks that drive load effects so they don't need
`token` in their deps.

### Sites converted (reference)
Loader effects re-keyed to `user?.id` / `isAuthenticated` / `Boolean(token)`:
`WordSearchStage.tsx` (mount load),
`useWorkingLoop.ts` (distributed-loop fetch), `ReaderPage.tsx`,
`useCardLibrary.ts` (the card-library load; its former
hosts `FlashcardsDecksPage.tsx` and `CollectionViewPage.tsx` are deleted),
`VocabEntryCards.tsx` (×3), `PracticeWritingButton.tsx`, `useCategoryCounts.ts`,
`useMasteredCounts.ts` (also moved onto `src/api/masteredCounts.ts`, so it holds no token at all),
`EntryDetailPage.tsx`, `EditEntryPage.tsx`, `AddCardsPage.tsx`,
`DictionaryPage.tsx`, `CommunityPage.tsx`,
`useMinutePoints.ts` (reads `tokenRef.current`). Driver callbacks moved to
`authHeader()`: `useLeaderboard.ts`, `useCalendarMinutePoints.ts`
(`useNightMarket.ts` and later `useMarketWorld.ts` followed the same rule; both were
deleted with the Night Market on 2026-11-09).

## Future enhancements
1. Proactive refresh (decode `exp`, refresh just before expiry) in addition to the
   reactive path.
2. An "active sessions" UI backed by `refresh_tokens."userAgent"` + a "log out
   everywhere" button (server already supports `revokeAllRefreshTokens`).
3. Periodic cleanup of expired/revoked `refresh_tokens` rows (not required for
   correctness — expiry is checked at use).
