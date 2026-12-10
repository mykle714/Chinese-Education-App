# Minute Points & Streak System

> **Per-language since migration 130.** Wallets, streaks and penalties are keyed
> `(userId, language)` in `user_languages`; `users.totalMinutePoints` /
> `.currentStreak` / `.lastStreakDate` / `.lastPenaltyDate` no longer exist. See
> [PER_LANGUAGE_STREAKS.md](./PER_LANGUAGE_STREAKS.md).

The minute-points system tracks active learning time and converts it into a daily
streak. One minute of focused activity = one minute point. The user's streak
counts consecutive days they earned at least `STREAK_CONFIG.RETENTION_MINUTES`
minute points (default `3`).

## Glossary

| Term | Meaning |
|---|---|
| **Minute point** | One unit of active study time, ≈ 60 seconds. Replaces the legacy "work point" terminology. |
| **Streak day** | A 4 AM-bounded day in the user's local timezone. Activity at 03:30 local on the 13th counts toward the 12th's streak day; activity at 04:00 counts toward the 13th. |
| **Streak** | Consecutive streak days where the user reached `RETENTION_MINUTES`. Hidden from non-public users on the leaderboard. |

## Layers

### Database

`users` columns (minute-points related):
- `lastMinutePointIncrement TIMESTAMP` — last successful tick (rate limit). Stays on
  `users`: the limit is one tick per user, not per language.
- `timezone` — the 4 AM local-day boundary, shared by all of a user's languages.

**Balances and streaks are NOT on `users`.** Migration 130 moved the wallet and the streak
to one row per (user, language) and dropped the old global columns in the same transaction
(`totalMinutePoints`, `currentStreak`, `lastStreakDate`, `lastPenaltyDate`). Migration 134 then
added the gross counter to that same row.

`user_languages` (PK = `userId, language`):
- `totalMinutePoints INTEGER` — **NET** balance for this language: earns raise it, penalties
  lower it (floored at the balance's 24-hour **checkpoint**, `floor(total/1440)*1440` — which
  is 0 for anything under 1440; see the NET bullet below).
- `lifetimeMinutesEarned INTEGER` — **GROSS** lifetime earned for this language (migration 134).
  **Monotonic** — nothing ever lowers it.
- `currentStreak INTEGER` — consecutive qualifying days for this language.
- `lastStreakDate DATE` — last day this language **on its own** reached
  `RETENTION_MINUTES`. Advanced only by the earn path; the penalty cron never moves it
  (it derives the escalating tier from `today − lastStreakDate`).
- `lastPenaltyDate DATE` — per-language once-per-local-day idempotency guard for the cron.

Invariant: **`lifetimeMinutesEarned >= totalMinutePoints`** — per row for every write path, but
only per USER immediately after migration 130's backfill, which concentrates a multi-language
account's whole pre-split wallet onto its primary language while gross stays genuinely
per-language. See the invariant note in `134-add-lifetime-minutes-earned.sql`. The two are EQUAL
for a never-penalized language and DIVERGE once a penalty lands.

**Two display quantities (GROSS vs NET),** both now per language:
- **NET** — the prominent "Current Balance" number on the tester dashboard. Drops on penalty/loss, but **only within its 24-hour checkpoint band**:
  an inactivity penalty can never carry it across a multiple of 1440 minute points
  (`STREAK_CONFIG.CHECKPOINT_MINUTES`), so 1560 bottoms out at 1440 and 3300 at 2880.
  Below 1440 it is unprotected and can still reach 0. Checkpoints are **absorbing** — a
  balance resting exactly on one is permanently out of the penalty system. Full rules:
  [STREAK_EXPIRATION_CRON.md § Checkpoints](./STREAK_EXPIRATION_CRON.md#checkpoints--the-penalty-floor).
  The one debit path that ignores checkpoints is the template-author `−N` dev tool.
- **GROSS** — the secondary "N total minutes earned" caption. Only grows.

### Why per language

Two independent reasons, one per column family:
- **Counters.** The per-language study total was the last figure still computed as a SUM
  over the whole `userminutepoints` history (`getTotalMinutesForLanguage`), so its cost
  grew with account age. As a counter it is O(1). (Migration 133 had already done this for
  the global gross; 134 finished the job by making every counter per-language.)
- **Streak/penalty.** A learner studying two languages keeps and loses each language's
  streak on its own merits. Neglecting Spanish penalizes Spanish only.

### ⚠️ Semantic change: the threshold is per language

The daily `RETENTION_MINUTES` threshold used to be evaluated on the day's total summed
**across** languages — any 3 minutes kept the single global streak alive. It is now
evaluated **per language**: 3 minutes of zh advance the zh streak and nothing else. A user
splitting 2 minutes zh + 2 minutes es previously advanced their streak and now advances
neither.

### Counters are maintained, never aggregated

Which counter a write moves is decided by **which DAL method the caller reaches for**:

| Event | Method | NET | GROSS |
|---|---|---|---|
| Study tick +1 (`UserMinutePointsService.ts`) | `UserLanguagesDAL.incrementPoints` | ↑ | ↑ |
| Author adjust `+delta` | `UserLanguagesDAL.incrementPoints` | ↑ | ↑ |
| Author adjust `−delta` | `UserLanguagesDAL.adjustPoints` | ↓ floored | — |
| Hourly penalty cron | `expire-stale-streaks.sql` | ↓ floored | — |

`incrementPoints` bumps both columns in a **single UPSERT**, so there is no window
where one moved and the other did not; it rejects negative input, which is what makes it
safe to bind gross to it. `adjustPoints` deliberately touches net only — a penalty
must never lower gross.

### Global rollups

- The **leaderboard** (test-only) rolls up in SQL inside
  `IUserLanguagesDAL.getTotalsForAllUsers`: `SUM(totalMinutePoints)` and
  `MAX(currentStreak)` (the user's best language streak).

Both aggregate over one row per language — bounded by language count, never by account age.

`userminutepoints` (PK = `userId, streakDate, language`):
- `language VARCHAR(10) NOT NULL DEFAULT 'zh'` — the language the minute was earned studying (migration 62). One row per `(streakDate, language)`.
- `minutesEarned INTEGER` — sum across all of the user's devices, for that language.
- `penaltyMinutes INTEGER` — minutes deducted by the escalating inactivity penalty, stamped on the missed day (`today − 1`), attributed to **the language actually penalized** (migration 130; it used to be a guess at the user's `selectedLanguage`). Written by the cron and by the author dev tool's −N path. The cron stamps the **derived** amount (`total − new_total`, what actually left the wallet), never the nominal tier value, so a penalty partly absorbed by the 24-hour checkpoint records the real, smaller number. A **fully** absorbed penalty (0 removed) writes no row — this table has no missed-day flag, so an all-zero row would be indistinguishable from an absent one. Consequence for audits: an absent row means "nothing was taken", which covers both "the cron never examined this day" and "a checkpoint absorbed it"; the cron's NOTICE log is the only place those two are distinguished.
- `lastSyncTimestamp`, `updatedAt` — bookkeeping timestamps.

There is **no** device fingerprint and **no** longest-streak field.

**Why the per-day ledger stays.** With every counter now maintained per language, the
obvious next thought is to drop `userminutepoints` entirely. Don't — it is the sole
backing for four things a counter cannot reproduce:

| Consumer | Needs from the ledger |
|---|---|
| Per-language threshold crossing (`UserMinutePointsService.ts`) | this language's minutes on the current day |
| Study calendar, tdp (`getCalendar`) | per-day `minutesEarned` + `penaltyMinutes` for any past month |
| Per-language fire badge (`getLanguageSummary`) | today's minutes for one language |
| td daily banking run (`getLanguageSummary` → `yesterdayMinutes`) | the previous streak day's minutes for one language ([DAILY_MINUTE_BANKING.md](./DAILY_MINUTE_BANKING.md)) |
| Calendar `hasData` bound (`getFirstActivityDate`) | first activity date for the language |

Every one is bounded to a single day or a single month and hits the PK's leading `userId`
column, so none grows with account age the way the retired lifetime `SUM` did. Row growth
is ~365 per user per language per year, which is not a scaling concern at this size.

Note the ledger and the counters are **independent writes**, not derived from one another
— the reconstruction `Σ minutesEarned − Σ penaltyMinutes` is NOT guaranteed to equal
`totalMinutePoints`. Treat `user_languages` as authoritative for balances and the ledger as
authoritative for per-day history.

**Language scoping (migrations 62 → 134).** Migration 62 partitioned the day ledger by
language while the streak and balance stayed global. Migration 134 finished the job:
balances, streaks, and penalties are all per language now, and nothing about minute points
is global except the two rollups listed above.

### Server

- `server/utils/streakDate.ts` — `streakDateOf(timestamp, tz)`, plus tz validation and date-arithmetic helpers.
- `UserMinutePointsService.incrementMinutePoints` — adds 1 minute to the row for the **client-supplied `language`** (the language the client actually accrued for; falls back to `selectedLanguage` then `'zh'` when an old client omits it), then advances **that language's** streak when **that language's** day total crosses `RETENTION_MINUTES` (per-language since migration 130 — it used to be the cross-language sum advancing one global streak). Rate-limited to ~one call per 59 seconds. Attributing from the payload rather than re-reading `selectedLanguage` avoids crediting the wrong language when `selectedLanguage` has raced ahead of an in-flight increment.
- `UserMinutePointsService.getCalendar(userId, language, yearMonth)` — returns one row per day for the requested month and language, zero-filled.
- `UserMinutePointsService.getLanguageSummary(userId, language, timestamp, tz)` — returns `{ totalMinutePoints (this language's net), lifetimeMinutesEarned (this language's gross), todayMinutes (fire badge), yesterdayMinutes, bankingPending, currentStreak (this language's streak) }`. `yesterdayMinutes` and `bankingPending` drive the td daily banking run (migration 175; see [DAILY_MINUTE_BANKING.md](./DAILY_MINUTE_BANKING.md)). Backs `GET /api/users/minutePoints/summary`. **Every field is language-scoped** since migration 130; the field NAMES are unchanged because they are the client contract, only their scope moved. A language the user has never studied has no row and correctly returns all zeros.
- `UserMinutePointsService.markBankingSeen(userId, language, timestamp, tz)` — stamps `user_languages."lastBankingShownDate"` (migration 175) with the resolved streak date. Backs `POST /api/users/minutePoints/bankingSeen`. Presentational only; it moves no balance. See [DAILY_MINUTE_BANKING.md](./DAILY_MINUTE_BANKING.md).
- DAL split: the day ledger (`IUserMinutePointsDAL`) serves per-day/per-month reads; the wallet/streak/gross row (`IUserLanguagesDAL`) serves balances and streaks. `getMinutesForDate` still sums a day across all languages but is now used only by the test-only leaderboard — the streak threshold reads the single-language day total returned by `addMinutesForDate`.
- `database/cron/expire-stale-streaks.sql` — hourly Postgres cron, the **sole authority for streak breaks and point penalties**. For each user below the threshold (`today − lastStreakDate ≥ 2`, in the user's stored tz, 4 AM-bounded), it debits an **escalating** penalty by consecutive missed day (`3, 15, 30, 60, 90, 120`, then the remainder on day 7+) from `totalMinutePoints` — **floored at the balance's 24-hour checkpoint**, so no debit crosses a multiple of 1440 — resets `currentStreak = 0`, and stamps the amount actually debited as `penaltyMinutes` on the missed day (`today − 1`) unless that amount is 0. Once per user per local day (`lastPenaltyDate` guard). See `docs/STREAK_EXPIRATION_CRON.md`.
- `UserController.onLogin` — post-login hook (`POST /api/auth/onLogin`). Today: refreshes `users.timezone` from the client so the cron has an up-to-date tz for every active user. It is no longer the only such trigger: `UserController.register` sets the zone at creation, `UserController.refresh` re-syncs it on every ~15-minute token rotation, and a foregrounded tab re-sends it on change. All four funnel through `UserService.refreshUserContext` / `createUser`; the full contract is in [STREAK_EXPIRATION_CRON.md](./STREAK_EXPIRATION_CRON.md) ("Refresh path for `users.timezone`").
- `LeaderboardService` — masks `currentStreak` to `null` for non-public users.

### Client

- `useMinutePoints` (hook) — local accumulating timer + reads the per-language server summary (`fetchLanguageSummary`). Scoped to `user.selectedLanguage`; re-seeds today/total/streak when the language changes. localStorage is keyed by `(userId, language)`. The timer runs only while `isActive`, which `useActivityDetection` sets on the first `click`/`keydown`/`touchstart`/`pointerdown` and holds for `ACTIVITY_TIMEOUT_MS` (15s) after the last interaction. **Auto-active on game entry:** for pages matching `MINUTE_POINTS_AUTO_ACTIVE_PAGES` (`/games/*`, see `src/constants.ts`) the hook calls `recordActivity()` on mount so accrual starts immediately, without waiting for the first tap; other eligible pages (flashcards, reader) still require an interaction.
- **Sub-minute seconds survive leaving the page.** `incrementMinutePoint` only fires on a
  whole minute, so the server's `todayMinutes` is a floor and can never carry the 59
  seconds a learner banked before navigating away or closing the tab. Those milliseconds
  live in localStorage (`minutePointsStorage`, keyed by `(userId, language)`), written by
  the 1-second tick, the inactivity timeout, `beforeunload`, and the leaving-an-eligible-
  page effect. On load the hook reconciles as
  `max(localMilli, serverMilli + (localMilli % 60000))`: the local value normally wins
  because it holds the same whole minutes plus the loose seconds, and when another device
  has pushed the server ahead the local **remainder** is re-attached to the server's
  figure instead of being discarded. Worst case this re-credits under a minute of stale
  remainder, which is bounded and errs toward the learner. Same-streak-day only —
  `isSameStreakDay` gates the whole local value, so pre-04:00 progress is not resurrected
  on the next day's first login.
- `useCalendarMinutePoints` (hook) — fetches the calendar endpoint with `?language=`, derives `isToday`/`hasData` in browser tz.
- `minutePointsSync.incrementMinutePoint(language, token)` — POSTs `{ timestamp, tz, language }`; `language` is the hook's accrual language (`languageRef.current`), matching the badge/localStorage it just incremented optimistically. `fetchLanguageSummary` GETs `/summary?language&tz&timestamp`. The tz comes from `utils/browserTimezone.getBrowserTimezone` — the app-wide helper (it lived in this file until 2026-08-28, when five callers outside minute points made it a shared util).
- `authSync.notifyLogin` — fired from `AuthContext` after login and session restore; POSTs `{ tz }` to `/api/auth/onLogin` so `users.timezone` stays fresh even for users who don't earn points. Failures are logged via `authDebug.authError` rather than swallowed — the symptom they hide (a deadline rendered at the wrong hour) is untraceable otherwise.
- `authSync.syncTimezoneIfChanged` — same POST, but only when the browser's zone differs from what this tab last sent. Wired to `visibilitychange` in `AuthContext` for the long-lived-tab case.
- `utils/tokenRefresh.doRefresh` — sends `{ tz }` on `POST /api/auth/refresh`, piggybacking the ~15-minute rotation.
- `MonthlyCalendar` (`src/components/MonthlyCalendar.tsx`) — this month's study days drawn as a BOARD in the Deck Tower's object style (user, 2026-12-10): a cream card-stock face (`cardFace`, beige `cardBeige` title strip) with an 18px radius, standing on a 6px diagonal `cardWall` wall, with ONE 2.5px ink outline traced round face and wall as a single silhouette (the selected card stock's ring), and no cast shadow. The board stays neutral because the cells carry the colour; it is not interactive yet. Inside, a gridline calendar runs edge to edge (no inner padding): each cell shows the day number top-left and a flame + minutes figure (goal met = the day's bracket flame (`BracketFlame`, one/two/three tone) on a tint in the day's progress bracket: `fireActive` on `orgTint` for 3–9m, `fireBlue` on `bluTint` for 10–19m, `firePurple` on `purTint` for 20m+, see § "Bracketed progress"; outlined grey flame = under goal; `−N` on `redTint` = penalty); today's number in an ink pill. "Today" and the month shown are the 04:00-bounded streak day (`streakDayLabel`, in both the component and `useCalendarMinutePoints`), so between midnight and 04:00 the new date is still a future day: no pill, no data. Hosted on the AccountSheet's Account tab (`AccountPane`, between the library panel and Goals) and on the tdp.
- `StreakCounter` / `LeaderboardPlaceholder` — tdp UI surfaces.
- `FireCount` (`src/minutePoints/FireCount.tsx`) — the flame-and-number VISUAL, pure
  and presentational: the `local_fire_department` flame (`BracketFlame`) beside a mono
  tabular count, in one tone or — given `flameMinutes` — in that figure's layered bracket
  flame, optionally with a bottom-anchored fill window over the glyph (ink band 8%–85% of
  the em box, `INK_BOTTOM_PCT` / `INK_TOP_PCT`). It takes the
  number as a prop and reads no hooks, which is what lets a screen show a minutes figure
  that is **not** the signed-in viewer's — a friend's expanded leaderboard row
  (`FriendExpandedDetail`) shows somebody else's banked balance with it.
- `MinutePointsFireBadge` — the app's earning indicator. Rendered by `PageHeader` itself,
  last in the right slot, on **every** header; pages do not pass it. `null` when signed
  out. It draws in one of two **modes**, keyed on `isEligiblePage` (not on `isActive`):
  - **Off-study** (any page that cannot accrue — the hubs, the deck/collection browsers,
    the mastery centers; **not** the cdps or the dictionary, which earn since 2026-09-04): one
    flat, solid flame beside the count, in today's progress-bracket colour (§ "Bracketed progress"). No ghost layer, no fill, no pulse —
    a gauge on a page that cannot move it only invites the learner to watch a frozen
    level.
  - **Study** (`MINUTE_POINTS_ELIGIBLE_PAGES`): the ghost + fill treatment. Orange while
    earning, grey when idle, struck-through count when paused. On a game's accent
    surface (every `GameLeafPage`) `gameSurfaceSx`
    overrides all of this: glyph AND count are ink. "Orange" in both modes means today's
    progress-bracket flame colour: orange under 10 minutes, then light blue, then purple. Progress toward the next
    point (`progressToNextPoint`) is drawn as a rising fill inside the flame glyph rather
    than as a seconds number — see [SHELF_REDESIGN.md](./SHELF_REDESIGN.md) § the
    `.hd .fire` decisions. `liveSeconds` is
  still consumed, but only for the badge's `title` text. Because it calls `useMinutePoints` internally, a page must never mount two
  `PageHeader`s on an earning route — each hook instance runs its own 1-second accrual tick.
  The rule is really one mounted **badge** at a time: an flp game break draws a badge outside
  any `PageHeader` (`src/features/flashcards/FlashcardsLearnPage/gameBreak/GameBreakChrome.tsx`,
  the break's header row, drawn ONCE even though its other controls are doubled for the ink
  swap), and the flp hands it off by hiding the study header, badge included, for exactly the
  phases the break's area is up (`TowerStudyHeader` `hidden={gameBreak.areaMounted}`). See
  [FLP_GAME_BREAKS.md](./FLP_GAME_BREAKS.md) § 6.

### Which pages accrue (`src/constants.ts`)

Accrual is decided by path, not by what a page does:

| List | Match | Members |
| --- | --- | --- |
| `MINUTE_POINTS_ELIGIBLE_PAGES` | prefix (page + descendants) | **`/dictionary`** (prefix; matches only the search page), `/reader`, `/adventures` (the story pages — the list is under `/reader` since 2026-11-27; [CYOA_FEATURE.md](./CYOA_FEATURE.md) § 8; behind the `cyoa` flag), `/discover/sort`, `/games/{word-search,match-speed}`, `/flashcards/writing/notebook` ([WRITING_NOTEBOOK.md](./WRITING_NOTEBOOK.md)) |
| `MINUTE_POINTS_AUTO_ACTIVE_PAGES` | prefix; subset that starts accruing on mount | `/games` |

The `/games/*` entries (and the `/games` auto-active prefix) currently match nothing: the
Games hub was deleted 2026-11-06 and the routed games' pages are not mounted while the
`standaloneGames` feature flag is off (`src/games/registry.ts` → `ROUTED_GAMES`). They stay
listed so turning the flag back on needs no edit here.

The rule over those three lists is `isMinutePointsEligiblePath` / `isMinutePointsAutoActivePath`
(`src/minutePoints/eligibility.ts`), pulled out of `useMinutePoints` on 2026-09-07. (A fourth,
exact-path EXCLUSION list existed only for Immersive World's parameterized play route and
went with that feature on 2026-11-09 — [ARCHIVED_FEATURES.md](./ARCHIVED_FEATURES.md).) Both failure directions are **silent** — a study page that earns nothing
and a menu that farms points look the same on screen — so the rule is unit-tested rather than
resolved inline in a 450-line hook.

### Study surfaces on other routes (2026-10-24)

`src/minutePoints/studySurface.ts` → `useClaimStudySurface`, `useIsStudySurfaceClaimed`;
read by `useMinutePoints` (`isEligiblePage` = the path rule **or** a claimed surface).

The Deck Tower studies a tower IN PLACE: its flp session is laid over the tower scene on
`/`, with no route change ([DECK_TOWER.md](./DECK_TOWER.md) § "Studying the
tower"). This is the **only** way the flp is played (there is no flp route), and the
games are played only as breaks inside that session (`src/games/flpBreak/index.ts` →
`FLP_BREAK_GAMES`; the routed games' own pages are off behind `standaloneGames` since 2026-11-06). `/` itself is a menu and must not earn, so the page CLAIMS the study
surface while a session has its camera down, and a claimed surface counts exactly like an
eligible path: the first interaction starts the clock, the idle timeout stops it, and
releasing the claim saves and deactivates as leaving a study route does. A counter, so two
claimants (or a StrictMode double-mount) cannot release each other's claim. The
one-PageHeader rule still holds: the tower page unmounts its own header while the session's
is up.

**td's card view claims it too (2026-11-23).** A saved card tapped in td's cards page opens
in place over `/` (`features/deckTower/cardView/TowerCardView`, [DECK_TOWER.md](./DECK_TOWER.md)
§ "The card view"), so it earns the same way: `DeckTowerPage` calls
`useClaimStudySurface(cardViewUp)` while the view is up. The view draws no `PageHeader` of its
own — td's header stays mounted (faded) under it and runs the one tick. This replaced the
routed cdp's `/flashcards/card` entry in `MINUTE_POINTS_ELIGIBLE_PAGES`, deleted with that
route.

Only **study** surfaces earn. Menus and browse screens deliberately do not: the hubs
(the Deck Tower outside a study session, Menu, Games) and browse screens such as td's
cards page. They still show the flame — solid orange with the count, in the badge's
off-study mode (it was grey with a frozen fill level until 2026-08-28).

### Suppressed activity (2026-11-21)

`src/minutePoints/activitySuppression.ts` → `useSuppressMinutePointsActivity`,
`isMinutePointsActivitySuppressed`; read by `useMinutePoints` in its `useActivityDetection`
callback.

A page on an eligible route can declare that interactions right now are **not study**.
While it does, an interaction does not refresh the activity window. It is **not a pause**
(`minutePointsPause.ts`, which freezes the tick outright): a clock that is already running
keeps running until `ACTIVITY_TIMEOUT_MS` lapses, then stops unless something that counts
happens. It uses a counter, like study surfaces. Current user: the cyoa editors while the
system `abc` keyboard is up ([CYOA_FEATURE.md](./CYOA_FEATURE.md) § 8,
`src/features/cyoa/useAbcTypingIsNotActivity.ts`).

### The cdp, the dictionary, and Compare all earn (2026-09-04)

> The cdp half now applies to **td's card view**, which replaced the routed cdp
> (`/flashcards/card`) on 2026-11-23 and earns through a study-surface claim, not a path —
> § "Study surfaces on other routes" above.

`/flashcards/card` (saved-card cdp, until 2026-11-23) and `/dictionary` (the search page, whose results open in
the eip sheet) are **study surfaces**. A cdp is where a learner
reads the definition, the breakdown, the example sentences and a word comparison: the same
reading the eip does on the flp, which has always earned. Looking a word up and reading what
comes back is the same activity, so the dictionary earns as a whole. The line this list
draws is study vs. **navigation**, and none of these is a place you merely pick from a list.

`/dictionary` is a **prefix**. It now matches only the search page (the
read-only `/dictionary/card/:word` under it was deleted 2026-11-10). Adding a browse-shaped
route under `/dictionary` would silently make it earn.

This is also how the **compare sheet** earns. Compare has no route since 2026-09-04
([WORD_COMPARE_FEATURE.md](./WORD_COMPARE_FEATURE.md)) — it is a panel raised over the page
you are already on — so it cannot appear in any of these lists. It accrues because every
surface that can open it does: the flp, the acp, the Dictionary page and td's card view. **Keep the two in step:** a
future host that raises the compare sheet from a non-earning page would silently make
Compare stop earning there, and nothing would report it.

Accrual on these still requires **interaction** (`useActivityDetection`'s 15-second window).
None of them is in `MINUTE_POINTS_AUTO_ACTIVE_PAGES`: a detail or search page is easy to
leave open, and auto-active exists for game boards that are read for a few seconds before
the first tap, not for pages a learner might walk away from.

⚠️ `/flashcards` is deliberately **not** listed — as a prefix it would admit every
route under it, including any future browse screen there, so its earning children (the
notebook; the cdp until 2026-11-23) are named one at a time. (The bare `/flashcards` path used to earn through
a separate exact-match list, `MINUTE_POINTS_ELIGIBLE_EXACT_PAGES`, for the legacy desktop
flashcards page; both were deleted 2026-11-10.) It was a prefix until
2026-08-24, which is why the cdp and the Decks & Cards tab used to accrue minutes; the cdp
came back named explicitly (`/flashcards/card`), which was the difference that
mattered — the Decks & Cards tab did not come back with it. (That route was deleted
2026-11-23; its successor, td's card view, earns by claim.)

## Bracketed progress

A day's minutes (per user, language and local streak day) fall in one of four **progress
brackets**. The brackets are **purely visual**: they colour and layer the flame and change nothing
about streaks, penalties or minute points. The only bracket with a consequence is
`penalty`, and that consequence is the existing streak threshold.

| Bracket id | Minutes | Flame | Ground (tint / pill surface) |
|---|---|---|---|
| `penalty` | 0–2 | orange (`fireActive`)\*, one tone | — |
| `lit` | 3–9 | orange (`fireActive` #E65100), one tone | `orgTint` / `org` |
| `bright` | 10–19 | **two tone**: light blue body (`fireBlue` #16A4E2) + pale core (`fireBlueCore` #8FE7FD); about once a second a yellow welding streak (`fireSpark`) shoots up and slightly out from somewhere along the core's upper edge (eight start points spread from flank to flank, each leaning toward its own side) and fades before its path turns over (`flameWeld`); the flame **simmers** (`flameMotion: "simmering"`): purple's sway, core flicker and swell on the same periods at about half the amplitude, with no pop | `bluTint` / `blu` |
| `blazing` | 20+ | **three tone, burning**: purple body (`firePurple` #8C5EE8) + hot-pink core (`firePurpleCore` #F674D0) + a yellow heart inside the core (`flameHeart` = `fireSpark` #FFD12E), plus yellow sparks (`fireSpark`); the body sways and keeps swelling and popping as if about to burst, the core flickers, and sparks shoot off the flame's upper edge on arcs, fall well below where they started (the lowest to the flame's base), twinkle and burn out | `purTint` / `pur` |

**Depth, not just colour (user, 2026-12-10).** A plain hue swap made an upgrade feel like a
palette change, so each higher bracket gains a layer. The flame is therefore an inline SVG,
`src/minutePoints/BracketFlame.tsx` → `BracketFlame`, not the Material Symbols ligature: it
draws Google's Material Symbols Rounded paths in the font's own 960-unit em box, so the
one-tone flame is the same shape as the glyph. The multi-tone flames fill the outer
silhouette (no bite at the base) and lay the teardrop core over it; purple draws its core 24% larger and nests a 70%-size copy of the teardrop (its heart) inside it. Every moving (burning or simmering) flame
keys its animation phase off the wall clock, so the header badge's ghost and fill layers
sway together; calendar days offset theirs by day of month. All motion stops under
`prefers-reduced-motion` and on `still` flames (banking embers), which keep all three
tones in a rest pose (sparks drawn at the top of their arcs). The blue flame's welding arcs are
a flash rather than a tone, so a still blue flame has none. Sparks and weld arcs fly up to ~25%
of the glyph's size outside its box (`overflow: visible`), so `BracketFlame` → `layers` can draw
the flame and its sparks (arcs included) separately: FireCount's gauge draws the sparks once as their own
unclipped layer, since its fill window clips. A flame forced to a single ink (`color`, e.g. the badge's idle grey)
drops its extra layers.

\* `penalty` minutes are drawn **orange, not grey**: grey flames read badly, so the live
badge before the third minute and the first three embers of a banking run are simply the
start of the orange run. The calendar is the one exception: an already-finished day under
the goal keeps its outlined grey flame (`MonthlyCalendar` → `dayTone`).

**Where the definition lives (by layer):**
- **Contract** — `server/contracts/wire.ts` → `ProgressBracketId`, `PROGRESS_BRACKETS`
  (ids + inclusive floors), `progressBracketFor`, `STREAK_RETENTION_MINUTES`. The `lit`
  floor IS the streak threshold: both `STREAK_CONFIG.RETENTION_MINUTES` copies
  (`server/constants.ts`, `src/constants.ts`) read `STREAK_RETENTION_MINUTES`, so client and
  server cannot disagree. `database/cron/expire-stale-streaks.sql` still hard-codes 3.
- **Client view-model** — `src/minutePoints/progressBracket.ts` → `bracketPaintFor`,
  `flameToneFor`: the one place a bracket becomes colours (`flame`, `flameCore`,
  `flameHeart`, `flameSpark`, `flameWeld`, `flameMotion`, `tint`, `surface`).
- **Client view** — `src/minutePoints/BracketFlame.tsx` → `BracketFlame`: draws the layers.
  Read by `FireCount` (its `flameMinutes` prop), `BankingEmbers`, `BankBanner` and
  `MonthlyCalendar`. Tests:
  `src/minutePoints/__tests__/progressBracket.test.ts`.
- **Theme** — `COLORS.fireBlue` / `COLORS.firePurple`, and the layer tones `fireBlueCore`,
  `firePurpleCore`, `fireSpark` (`src/theme/colors.ts`), outside the
  ramp beside `fireActive`. They are matched to its OKLCH weight (63% L, 0.20 C) rather than
  taken from the ramp's mark tones (bluMk / purMk, ~83% L), which would make a higher bracket
  look like a weaker day.

**Surfaces that show it:**
- `MinutePointsFireBadge`: the flame takes **today's** bracket (`currentPoints`, today's
  minutes) whenever it is lit (earning, or off-study), so it turns blue as today crosses 10
  and purple at 20. Idle and paused stay grey (except under the tester override below).
- Daily banking run (td): each ember is one of yesterday's minutes and takes **that minute's**
  bracket (`EmberSample.minute`), so a 20-minute day sends 1 purple (the 20th), 10 blue
  (10th–19th) and 9 orange (1st–9th). The header flame takes the bracket of the count it is
  showing, so it steps down from purple through blue to orange while draining and climbs
  back through today's brackets during the count-up. The avatar halo takes the colour of
  the last ember to land (`BankingFrame.glowMinute`). See
  [DAILY_MINUTE_BANKING.md](./DAILY_MINUTE_BANKING.md).
- `BankBanner`: the today column's ground, pill and ink follow today's bracket.
- `MonthlyCalendar`: a met day's flame and cell tint follow that day's bracket. The legend
  lists one entry per lit bracket ("3m+", "10m+", "20m+"), built from `PROGRESS_BRACKETS`.

**Tester override.** Feature testers (`useTestingFeatures`) can pin the header badge's flame
to one bracket, or to the empty (unlit) flame, from the Deck Tower's "Flame:" cycle chip —
Live → Empty → Orange → Blue → Purple
(`src/features/deckTower/FlameBracketToggle.tsx`; DECK_TOWER.md § "Feature-tester rows").
The pin lives in `src/minutePoints/flameBracketOverride.ts` (`useFlameBracketPin`,
`usePinnedFlame`; per device, `localStorage` `minutePoints.flameBracketPin`, behind a
small external store so the badge on every page re-renders on the tap) and maps to the
bracket's floor from `PROGRESS_BRACKETS`. `MinutePointsFireBadge` draws the flame for those
minutes and keeps it lit even while idle, so the layers stay visible. **Empty** draws the
idle-grey flame everywhere, off-study pages included, with the gauge drained to 0 on a study
page. It is a look only: the count, streaks and minute points stay real (a bracket pin keeps
the real fill too), and the daily banking run, the
calendar, `BankBanner` and the embers ignore it. Ignored whenever testing features are off.

**Not bracketed:** friend rows (`FriendExpandedDetail`, which only gets the friend's banked
total and not their minutes today) and arena rows (`ArenaEntryRow`, whose figure is a weekly
total). Both stay `fireActive` orange. Adding friend rows would need a today-minutes field in
the profile stats payload.

## Day boundary

A streak day starts at **04:00 in the user's local timezone**. Implementation:

```
streakDateOf(t, tz) =
  let (y,m,d,hour) = t projected into tz
  if hour < 4: subtract 1 day
  return YYYY-MM-DD
```

The server resolves the streak day on every request from `(timestamp, tz)`.
There is no persisted `users.timezone` column — the client supplies its tz
on each call.

## API

| Method | Endpoint | Body / params | Notes |
|---|---|---|---|
| GET  | `/api/users/:id/totalMinutePoints`            | —                              | `{ totalMinutePoints, currentStreak }` — cross-language rollup (Σ net, MAX streak) computed in `UserService`; no longer called by the client hook |
| GET  | `/api/users/minutePoints/summary`              | query: `language`, `tz`, `timestamp` | `{ totalMinutePoints (NET), lifetimeMinutesEarned (GROSS), todayMinutes, currentStreak }` — **all four scoped to `language`** |
| POST | `/api/users/minutePoints/increment`            | `{ timestamp, tz, language? }` | Adds 1 to the payload `language` (falls back to `selectedLanguage`); may advance THAT language's streak |
| GET  | `/api/users/minutePoints/calendar/:yearMonth`  | path: `YYYY-MM`; query: `language` | Dense per-day list (one language) with `minutesEarned` and `penaltyMinutes` |
| POST | `/api/auth/onLogin`                            | `{ tz }`                       | Post-login bookkeeping (currently: refresh `users.timezone`) |
| POST | `/api/auth/signUp`                             | `{ signUpTicket, username, …, tz? }` | `tz` sets `users.timezone` at creation so the row is never born on the `'UTC'` default (replaced `/api/auth/register` 2026-11-14, [LOGIN_REWORK.md](./LOGIN_REWORK.md)) |
| POST | `/api/auth/refresh`                            | `{ tz? }`                      | Token rotation; `tz` is a best-effort timezone re-sync (never fails the rotation) |
| GET  | `/api/leaderboard`                              | —                              | Every row shows `currentStreak` (`isPublic` was removed 2026-11-14) and carries `username`, never `email` |

### Abuse resistance of the increment path

`POST /api/users/minutePoints/increment` is the app's **only currency source** — minute
points drive the leaderboard, the arena and streaks, so every guard here is an
economy guard, not a politeness limit. Two of them are load-bearing, and both were
originally written in a form a scripted client could walk straight past.

* **The 59-second cooldown is CLAIMED, not checked.**
  `UserMinutePointsService.incrementMinutePoints` calls
  `IUserDAL.claimMinutePointIncrement`, a single compare-and-set
  (`UPDATE … WHERE "lastMinutePointIncrement" IS NULL OR … <= now − 59s`). Postgres
  serialises concurrent updates of one row, so a burst of N simultaneous requests
  yields exactly one winner. The previous shape — read the column, compare in JS, bank
  the minute, stamp the column at the END of the method — let all N reads see the same
  stale timestamp and all N bank a minute, which minted unlock entitlement.
  ⚠️ Do not "simplify" this back into a read plus a later `updateLastMinutePointIncrement`.
* **The client timestamp is CLAMPED, not trusted.** The client's own clock legitimately
  decides which 04:00-bounded local day a minute lands on, but an unbounded value let a
  crafted request bank minutes into arbitrary days — fabricating calendar history, and
  stamping `user_languages."lastStreakDate"` into the future, where the hourly penalty
  cron reads the account as permanently current and the streak can never break.
  `clampToServerNow` replaces anything more than `MAX_CLIENT_CLOCK_SKEW_MS` (30 min)
  from server time with server now, so a genuinely skewed device still works.

`language` is already coerced at the HTTP edge by `resolveWriteLanguage`
(`server/utils/languageParam.ts`), which matters because `user_languages.language` has
**no CHECK constraint** — an unvalidated string there writes a progress row for a
language the app does not support.

Code: `server/services/UserMinutePointsService.ts` → `incrementMinutePoints`,
`clampToServerNow`; `server/dal/implementations/UserDAL.ts` →
`claimMinutePointIncrement`; `server/controllers/UserMinutePointsController.ts`.

## Streak break flow

1. User hits goal on 12/10 → `currentStreak = N`, `lastStreakDate = 2024-12-10`.
2. User skips 12/11 entirely.
3. At the next `HH:01` after the user's local 4 AM on 12/12, the hourly Postgres cron (`expire-stale-streaks.sql`) sweeps every user with `totalMinutePoints > 0` and `today_local - lastStreakDate >= 2`.
4. For each match it computes `tier = today_local - lastStreakDate - 1` (here `1`, the first missed day) and debits the tier penalty (`3` min): stamps `penaltyMinutes` on **2024-12-11** (the missed day = `today − 1`), resets `currentStreak = 0` (a missed day always breaks the streak, even if the checkpoint floor leaves the balance untouched), debits from `totalMinutePoints` (floored at the balance's 24-hour checkpoint), and stamps `lastPenaltyDate = today_local` for idempotency. `lastStreakDate` is **left unchanged**, so 12/13 escalates to tier 2 (`15` min), 12/14 to tier 3 (`30`), etc., resetting only when the user hits the threshold again.
5. The cron reads `users.timezone` directly; the client keeps that column fresh via `/api/auth/onLogin` and `/api/users/minutePoints/increment`.

## Related documents

- [DAILY_MINUTE_BANKING.md](./DAILY_MINUTE_BANKING.md) — **BUILT, on PPE since 2026-10-10 (migration 175)**: the
  once-per-streak-day td animation that re-enacts banking yesterday's minutes (flame
  drains, embers fly into the header avatar) and the AccountSheet bank banner.

- The leaderboard aggregate lives in `server/services/LeaderboardService.ts`. Every account
  is public since `users.isPublic` was dropped (migration 189, [LOGIN_REWORK.md](./LOGIN_REWORK.md)
  Q7), so it masks nothing; [PUBLIC_PRIVATE_USERS_IMPLEMENTATION.md](./PUBLIC_PRIVATE_USERS_IMPLEMENTATION.md)
  is a tombstone.
- **Superseded history** — the two documents below describe the system under its former
  "work points" name (renamed to minute points in migration 48). They are kept for the
  reasoning behind the sync design, NOT as a description of current behaviour; where
  they disagree with this file, this file wins.
  - [WORK_POINTS_SYNC_IMPLEMENTATION.md](./WORK_POINTS_SYNC_IMPLEMENTATION.md) — the
    daily-boundary client↔server sync.
  - [WORK_POINTS_DISPLAY_UPDATE_IMPLEMENTATION.md](./WORK_POINTS_DISPLAY_UPDATE_IMPLEMENTATION.md)
    — making the counter update without a refresh.

## Configuration

| Config | Default | Layer |
|---|---|---|
| `STREAK_RETENTION_MINUTES` (`server/contracts/wire.ts`) | 3 | Both (shared constant; the `lit` bracket's floor) |
| `PROGRESS_BRACKETS` (`server/contracts/wire.ts`) | floors 0 / 3 / 10 / 20 | Both (shared constant) |
| `STREAK_CONFIG.PENALTY_SCHEDULE_MINUTES` | `[3, 15, 30, 60, 90, 120]` | Both (constant) |
| `STREAK_CONFIG.CHECKPOINT_MINUTES` | `1440` (24 h) | Both (constant) |

`RETENTION_MINUTES` is **not** env-overridable any more: the
`STREAK_RETENTION_MINUTES` / `VITE_STREAK_RETENTION_MINUTES` env vars were dropped, because
the cron SQL hard-codes 3 and an override could only make the app and the cron disagree. The escalating penalty schedule and the
checkpoint interval are hard-coded constants in `server/constants.ts`, mirrored in
`src/constants.ts`, and hard-coded again in
`database/cron/expire-stale-streaks.sql` — all three must stay in sync, and the SQL
is the only copy any code actually executes. The 7th+ consecutive missed day takes
the whole remaining balance **down to its checkpoint** (no schedule entry). There is no longer a flat `DAILY_PENALTY_MINUTES`, `PENALTY_PERCENT`,
or `RETENTION_POINTS` config.
