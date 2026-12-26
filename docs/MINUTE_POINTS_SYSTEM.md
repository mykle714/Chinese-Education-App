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

- `useMinutePoints` (hook) — local accumulating timer + reads the per-language server summary (`fetchLanguageSummary`). Scoped to `user.selectedLanguage`; re-seeds today/total/streak when the language changes. localStorage is keyed by `(userId, language)`. The timer runs only while `isActive`, which `useActivityDetection` sets on the first `click`/`keydown`/`touchstart`/`pointerdown` and holds for `ACTIVITY_TIMEOUT_MS` (15s) after the last interaction. **Every earning surface starts active (user, 2026-12-12):** on ENTERING any eligible surface (an eligible route, a move between two eligible routes, or a claimed study surface — td's flp session and card view) the hook calls `recordActivity()`, so accrual starts immediately instead of at the first tap. The 15s idle timeout still applies, so a page entered and left untouched earns at most one window. (Before this, only `MINUTE_POINTS_AUTO_ACTIVE_PAGES` started on entry; that list is now redundant — every eligible page behaves that way.) The entry auto-start is a **layout** effect and the hook's first state is **seeded synchronously from localStorage** (`initialMinutePointsState`), both so a freshly mounted or newly eligible badge paints its real figure and active colour on the first frame — a passive effect plus a 0-seeded state flashed an empty grey flame on every entry (2026-12-12).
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
- **Unsent-minutes retry queue (2026-12-14).** The hook counts a minute on screen the
  moment it lands and only THEN posts it, so a failed post (backend restarting, dropped
  signal, a 401 mid-refresh, the 59 s cooldown) used to leave the badge ahead of the
  server for the rest of the day — the loader's `max(local, …)` kept the local figure,
  while the AccountSheet's `BankBanner` (which reads the server) showed less. A failed
  live post is now **queued, not dropped**: `src/minutePoints/pendingMinutes.ts` keeps one
  localStorage array per `(userId, language)` (`minutePointsPending_<userId>_<language>`)
  of the ISO times the minutes were EARNED, capped at 240. `useMinutePointsClock` →
  `drainPendingMinutes` resends the oldest one with its original time
  (`incrementMinutePoint`'s `earnedAt`), so it is filed on the streak day it was earned on.
  - **Cadence.** A retry goes out only when no increment (live or retry) has been sent for
    `RETRY_GAP_MS` (65 s), checked every `RETRY_CHECK_INTERVAL_MS` (15 s) while signed in,
    on any page, plus once on app open. The server mints at most one minute per 59 s and
    a studying learner already sends one every 60 s, so a retry during study would only
    swap places with the live minute; the queue drains once the learner pauses, one
    minute per gap.
  - **Claim, then send.** The entry leaves storage before the request and is put back at
    the front on failure, so two tabs cannot send the same minute.
  - **Stale entries are dropped** (`pruneStaleMinutes`): a minute from an earlier 04:00
    streak day would be clamped onto today by the server's 30-minute skew guard
    (`clampToServerNow`), and the loader has already stopped showing it.
  - After a successful retry the hook signals `noteStickersMaybeOwed` (the server may only
    now have crossed a bracket) and, once the queue is empty, re-reads the streak.
  - **Known limits:** a post that reached the server but whose response was lost is
    retried and counted twice (rare; bounded by the cooldown to one minute per gap). A
    language's queue drains only while that language is selected.
  Tests: `src/minutePoints/__tests__/pendingMinutes.test.ts`.
- `useCalendarMinutePoints` (hook) — fetches the calendar endpoint with `?language=`, derives `isToday`/`hasData` in browser tz.
- `minutePointsSync.incrementMinutePoint(language, token, earnedAt?)` — POSTs `{ timestamp, tz, language }` (`timestamp` = `earnedAt`, default now; the retry queue passes a minute's original earn time); `language` is the hook's accrual language (`languageRef.current`), matching the badge/localStorage it just incremented optimistically. `fetchLanguageSummary` GETs `/summary?language&tz&timestamp`. The tz comes from `utils/browserTimezone.getBrowserTimezone` — the app-wide helper (it lived in this file until 2026-08-28, when five callers outside minute points made it a shared util).
- `authSync.notifyLogin` — fired from `AuthContext` after login and session restore; POSTs `{ tz }` to `/api/auth/onLogin` so `users.timezone` stays fresh even for users who don't earn points. Failures are logged via `authDebug.authError` rather than swallowed — the symptom they hide (a deadline rendered at the wrong hour) is untraceable otherwise.
- `authSync.syncTimezoneIfChanged` — same POST, but only when the browser's zone differs from what this tab last sent. Wired to `visibilitychange` in `AuthContext` for the long-lived-tab case.
- `utils/tokenRefresh.doRefresh` — sends `{ tz }` on `POST /api/auth/refresh`, piggybacking the ~15-minute rotation.
- `MonthlyCalendar` (`src/components/MonthlyCalendar.tsx`) — this month's study days drawn as a BOARD in the Deck Tower's object style (user, 2026-12-10): a white plate (`COLORS.white`, a `COLORS.header` grey title strip; white/grey since 2026-12-12, it was the card stock's cream + beige) with an 18px radius, standing on a 10px DIAGONAL wall (two-sided, the tower's (1, 1); `BoardWall`) in solid `COLORS.grey` (`BOARD_WALL_COLOR`, 2026-12-21: the board is a white plate, so it takes the white keys' edge colour; a stack-of-pages fill — alternating white pages and grey lines — was tried the same day and undone). Its outer bottom-right curve is 5px rounder than the face's (`BOARD_OUTER_CORNER_EXTRA_PX`). History: from 2026-12-18 the wall was filled with the four utcm band colours; on 2026-12-21 a white fade over them, solid ink, and a one-sided 4px lip were each tried and undone; 2026-12-12 → 12-18 the board was flat. No outline (removed 2026-12-21 to match td: the wall alone draws the edge) and no cast shadow. Face + wall is centred in the host (`silhouetteCenteredInsets`), by default with the page's 18px card gutter either side of the silhouette (`DEFAULT_SIDE_INSET_PX`); the tdp passes `BOARD_FLUSH_SIDE_INSET_PX` to span its column. The face stays neutral; its colour lives in the minutes figures. There is no legend (removed 2026-12-12). The grey title strip carries the month at the 22px `SIZE.title` step, left-set (16px in; the minutes key holds the right), at its foot, the weekday initials over each column (no cells or lines of their own). Below it, a gridline calendar runs edge to edge (no inner padding), and each cell shows ONE figure top-left: the date, or — while the **minutes key** (a latched 34px half keycap with a flame, rightmost in the title strip; not persisted, always opens on dates) is down — the day's minutes, signed (`signedMinutes`: `+N` / `−N`, a bare `0`). Cells have NO background tint (dropped 2026-12-12), so a day's result shows only in minutes mode: goal met = minutes in the day's progress bracket colour (`fireActive` 3–9m, `fireBlue` 10–19m, `firePurple` 20–39m, the bronze `fireGoldRim` 40m+ (the gold flame's figure ink), see § "Bracketed progress"); under goal = grey minutes; penalty = the day's NET, minutes earned minus the minutes the inactivity penalty took that day (the cron stamps it on the missed day itself; 1–2m is still under goal, so a day can carry both): `−N` in `dangerInk` (ink), or grey if a floor-absorbed penalty leaves it ≥ 0; quiet / inactive days show no minutes. The key flips only today and earlier: future days keep their faint date in both modes (`isFuture` in the cell loop). **Arena days** (2026-12-14): while `FEATURE_FLAGS.arena` is on, a FUTURE Tuesday carries an "Arena opens!" caption, centred under its date, and a future Sunday "Last day for arena!", each cell tinted `RAMP.org.tint` (the board's only tinted cells — an exception to the no-tint rule above) ([ARENA_FEATURE.md](./ARENA_FEATURE.md) § 3), shown to every learner, taken from the weekday alone (`arenaCaptionFor`, using `ARENA_WEEK_START_DOW` / `ARENA_CLOSE_DOW` from `src/utils/arenaWeek.ts`). Today's cell is outlined in a 2px ink ring drawn over its gridlines, flush with the face's edge on a side that lies on it, and rounded to the face's radius in the bottom corners (its number ink + bold, no pill). "Today" and the month shown are the 04:00-bounded streak day (`streakDayLabel`, in both the component and `useCalendarMinutePoints`), so between midnight and 04:00 the new date is still a future day: no outline, no data. Hosted on the AccountSheet's General tab (`AccountPane`, between the library panel and Goals) and on the tdp. **Month nav** (`monthNav`, the AccountSheet's calendar only, 2026-12-12): ‹ › keys left of the minutes key step back to the month of the learner's first activity and forward to the current month, never a future one; each step swipes the whole board (it slides out, the month swaps, and the new board slides in from the other side, clipped at the host's edges); not remembered, reset by a language switch. Every render also draws the learner's placed **stickers** in one `StickerLayer` over the whole grid ([CALENDAR_STICKERS.md](./CALENDAR_STICKERS.md) § 5); props `yearMonth`, `stickers` and `stickerAnimations` exist for the sticker scene, and each day cell carries `data-day`.
- `StreakCounter` / `LeaderboardPlaceholder` — tdp UI surfaces.
- `FireCount` (`src/minutePoints/FireCount.tsx`) — the flame-and-number VISUAL, pure
  and presentational: the `local_fire_department` flame (`BracketFlame`) beside a mono
  tabular count, in one tone or — given `flameMinutes` — in that figure's layered bracket
  flame, optionally with a bottom-anchored fill window over the glyph (ink band 8%–85% of
  the em box, `INK_BOTTOM_PCT` / `INK_TOP_PCT`). It takes the
  number as a prop and reads no hooks, which is what lets a screen show a minutes figure
  that is **not** the signed-in viewer's — a friend's expanded leaderboard row
  (`FollowExpandedDetail`) shows somebody else's banked balance with it.
- `MinutePointsFireBadge` — the app's earning indicator. Rendered by `PageHeader` itself,
  last in the right slot, on **every** page header, the Deck Tower's included (its
  platform floor also prints the minute bank, which excludes today: [DECK_TOWER.md](./DECK_TOWER.md) § "The minute bank on the floor"); pages do not pass it. `null` when signed
  out. The count always reserves two digit widths (`HEADER_FIRE_COUNT_MIN_CHARS` →
  `FireCount`'s `countMinChars`, left-aligned), so the flame stays where it is when the
  count goes from 9 to 10: the badge sits at the right of a right-aligned cluster, and a
  wider count would otherwise push the flame left. A 100+ day still widens it once more.
  It draws in one of two **modes**, keyed on `isEligiblePage` (not on `isActive`):
  - **Off-study** (any page that cannot accrue — the hubs, the deck/collection browsers,
    the mastery centers; **not** the cdps or the dictionary, which earn since 2026-09-04): one
    flat, solid flame beside the count, in today's progress-bracket colour (§ "Bracketed progress"). No ghost layer, no fill, no pulse —
    a gauge on a page that cannot move it only invites the learner to watch a frozen
    level.
  - **Study** (`MINUTE_POINTS_ELIGIBLE_PAGES`): the ghost + fill treatment. Today's bracket
    colour while earning, light grey (`textFaint`) when idle, struck-through count when paused. On a game's accent
    surface (every `GameLeafPage`) `gameSurfaceSx`
    overrides all of this: glyph AND count are ink. "Orange" in both modes means today's
    progress-bracket flame colour: grey (`textSecondary`) under 3 minutes, orange from 3, then light blue from 10, then purple from 20, then gold from 40. Progress toward the next
    point (`progressToNextPoint`) is drawn as a rising fill inside the flame glyph rather
    than as a seconds number — see [SHELF_REDESIGN.md](./SHELF_REDESIGN.md) § the
    `.hd .fire` decisions. `liveSeconds` is
  still consumed, but only for the badge's `title` text. **The minute clock runs ONCE**
  (since 2026-12-12): `MinutePointsProvider` (`src/minutePoints/useMinutePoints.ts`, mounted in
  `src/App.tsx`) owns the 1-second tick, the activity listeners and the increments, and
  `useMinutePoints()` only reads it. Until then every hook caller ran its own clock, so two badges
  counted twice. One mounted **badge** at a time remains a DESIGN rule (one place to look): an flp game break draws a badge outside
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
| `MINUTE_POINTS_AUTO_ACTIVE_PAGES` | prefix; **redundant since 2026-12-12** (every eligible page now starts accruing on entry; the hook no longer reads it) | `/games` |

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

A claimed surface also **starts active** on entry like any eligible route (2026-12-12): the
flp clock starts as the camera lands on the first card, not at the first tap.
The session's header (`TowerStudyHeader`) is on screen through the dive and the climb, either
side of that claim, so it passes `PageHeader` → `flameGauge` → `MinutePointsFireBadge` →
`gauge`: the flame is the partial-fill gauge from its first frame (lit in today's bracket
colour until the claim lands) instead of the off-study full flame jumping to the gauge.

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

### Activity pulse (2026-12-12)

`src/minutePoints/activityPulse.ts` → `pulseMinutePointsActivity`, `MINUTE_POINTS_ACTIVITY_EVENT`;
listened for by `src/hooks/useActivityDetection.ts` (in its default event list, beside click /
keydown / touchstart / pointerdown).

The opposite of suppression: a page declares that the learner IS studying with no input, by
dispatching a DOM event that refreshes the activity window like a tap. It passes through the
same gates as a tap (eligible route, suppression, the pause flag). Current user: the Imposter
game during an active game, every 10 s while the tab is visible, because a player may only watch
the board and read chat ([IMPOSTER_GAME.md](./IMPOSTER_GAME.md) § 6). The same page holds
`setMinutePointsPaused(true)` outside an active game. Launch
([LAUNCH_GAME.md](./LAUNCH_GAME.md) § 5) does both the same way.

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

This is also how **Compare** earns. Compare has no route since 2026-09-04
([WORD_COMPARE_FEATURE.md](./WORD_COMPARE_FEATURE.md)) — it is a mode of the eip, over the page
you are already on — so it cannot appear in any of these lists. It accrues because every
surface that can open it does: the flp, the acp, the Dictionary page and td's card view. **Keep the two in step:** a
future host that raises the eip from a non-earning page would silently make
Compare stop earning there, and nothing would report it.

Like every eligible surface, these **start active on entry** (2026-12-12) and then stay active
only on **interaction** (`useActivityDetection`'s 15-second window), so a detail or search page
opened and walked away from earns at most one window.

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
| `penalty` | 0–2 | grey (`textSecondary`)\*, one tone | `iconBg` / `iconBg` |
| `lit` | 3–9 | orange (`fireActive` #E65100), one tone | `orgTint` / `org` |
| `bright` | 10–19 | **two tone**: light blue body (`fireBlue` #16A4E2) + pale core (`fireBlueCore` #8FE7FD); about once a second a yellow welding streak (`fireSpark`) shoots up and slightly out from somewhere along the core's upper edge (eight start points spread from flank to flank, each leaning toward its own side) and fades before its path turns over (`flameWeld`); the flame **simmers** (`flameMotion: "simmering"`): purple's sway, core flicker and swell on the same periods at about half the amplitude, with no pop | `bluTint` / `blu` |
| `blazing` | 20–39 | **three tone, burning**: purple body (`firePurple` #8C5EE8) + hot-pink core (`firePurpleCore` #F674D0) + a yellow heart inside the core (`flameHeart` = `fireSpark` #FFD12E), plus yellow sparks (`fireSpark`); the body sways and keeps swelling and popping as if about to burst, the core flickers, and sparks shoot off the flame's upper edge on arcs, fall well below where they started (the lowest to the flame's base), twinkle and burn out | `purTint` / `pur` |
| `radiant` | 40+ | **four tone, roaring** (user, 2026-12-12: "even more elaborate than the purple flame"): gold body (`fireGold` #EFB805) stroked with a bronze **rim** (`flameRim` = `fireGoldRim` #9A6509, `RIM_STROKE`), a butter core (`fireGoldCore` #FFEC95, purple's 24%-larger core) and a **white** heart (`COLORS.white`, purple's 70% heart) — the one flame that burns white-hot. Behind it an **aura** (`flameAura` = `fireGoldAura` #F5E19C): one soft glow (the halo, `AURA_HALO_R`, ~15% past the box's sides and ~20% below it) that breathes, a radial gradient fading to nothing at its rim (`HALO_STOPS`) so it reads as emitted light, not a disc. Nothing else: triangular rays (a top fan, then a full ring) and outward light pulses were tried and dropped on 2026-12-12 ("crusader-y"). A metal **glint** (`flameGlint` = `white`) sweeps across the body every 3.4s, clipped to the silhouette. It **roars** (`flameMotion: "roaring"`): purple's whole burn (sway, flicker, swell-and-pop) plus ten extra sparks (`EXTRA_SPARKS`), sixteen in all, some leaving as low as the body's widest point, each a **two-tone star** (`GOLD_SPARK_OUTER` / `GOLD_SPARK_INNER`): an eight-point star in the body gold rimmed in bronze so it holds its shape on paper, with a four-point twinkle in the butter core tone turned onto its diagonals (purple keeps its plain four-point `SPARK`); and it throws blue's weld arcs, in the streak orange (`fireActive`) since yellow vanishes on gold. Figures beside it (header count, calendar minutes) take the rim's bronze (`ink`), as the gold body is only 1.75:1 on paper (the rim's bronze is 4.75:1) | `yelTint` / `yel` |

**Depth, not just colour (user, 2026-12-10).** A plain hue swap made an upgrade feel like a
palette change, so each higher bracket gains a layer. The flame is therefore an inline SVG,
`src/minutePoints/BracketFlame.tsx` → `BracketFlame`, not the Material Symbols ligature: it
draws Google's Material Symbols Rounded paths in the font's own 960-unit em box, so the
one-tone flame is the same shape as the glyph. The multi-tone flames fill the outer
silhouette (no bite at the base) and lay the teardrop core over it; purple and gold draw the core 24% larger and nest a 70%-size copy of the teardrop (the heart) inside it; gold also strokes the silhouette with its rim. Every moving (roaring, burning or simmering) flame
keys its animation phase off the wall clock, so the header badge's ghost and fill layers
sway together; calendar days offset theirs by day of month. All motion stops under
`prefers-reduced-motion` and on `still` flames (banking embers), which keep all three
tones in a rest pose (sparks drawn at the top of their arcs). The blue flame's welding arcs are
a flash rather than a tone, so a still blue flame has none; gold's glint is a flash too, while its
aura is a tone and stays (motionless). Sparks and weld arcs fly up to ~25%
of the glyph's size outside its box (`overflow: visible`), so `BracketFlame` → `layers` can draw
the flame and its sparks (arcs included) separately: FireCount's gauge draws the sparks once as their own
unclipped layer, since its fill window clips. Gold's aura overflows too but sits BEHIND the flame,
so it is its own `layers="aura"`, which the gauge draws first, under its ghost (`"flame"` never
includes it). The glint's silhouette `<clipPath>` takes a per-instance id from `useId`. A flame forced to a single ink (`color`, e.g. the badge's idle grey)
drops its extra layers.

**The sky glow (user, 2026-12-12; a glow since 2026-12-13).** The blue flame (`fireBlue`) is
1.53:1 on the Deck Tower's clear day sky (`skyClear`), so there, and only there, a **blue** flame and
its count stand on a faint white **glow**. Orange, purple and the idle grey get none, and
neither does any flame at night (the navy sky sets blue off unaided): "only during the blue
flame during the daytime". Until 2026-12-13 this was a white keyline ring round the flame and
a text-shadow outline round the count; the user replaced both with the glow. The wiring still
carries the old name (`keyline`, `flameKeyline`, `skyFlameKeyline`).
- **The glow** — `FireCount` → `fire-count__scene-glow` (`SCENE_GLOW_OPACITY`,
  `SCENE_GLOW_BLEED_Y_PX` / `_X_PX`, `SCENE_GLOW_FADE`): one radial `COLORS.white` wash behind
  the flame and the count, bleeding a little past the readout. It is always mounted and only
  its opacity moves, so it **fades in and out** on every change (a bracket crossing, day to
  night, the banking run's tier hand-off). It also fades up on mount (`glowArmed`). The gauge's
  ghost stays its normal 24% copy of its own hue: the glow is its ground.
- **Leftover:** `BracketFlame` still has its `keyline` prop / `layers="keyline"` /
  `KEYLINE_STROKE` ring, but no caller asks for it any more.
- **Blue only** — `MinutePointsFireBadge` → `isBlueBracket`: the badge passes `keyline` on only
  while its lit flame (or the banking run's flame tier, `BankingFrame.flameMinutes`) is in the `bright` bracket.
- **Day only** — `DeckTowerPage` → `skyFlameKeyline` (`light.nightShare < 0.5`, the card view's
  split) goes to its own header (`MobileTabScreen` → `headerFlameKeyline` → `PageHeader` →
  `flameKeyline`) and, through `TowerSkyFlameKeylineContext`
  (`src/features/flashcards/FlashcardsLearnPage/towerSkyFlameKeyline.ts`), to the two flame
  hosts inside a study session: `TowerStudyHeader` and `GameBreakChrome` (whose glow simply
  vanishes once the break's white circle is under it). No other surface sets it.

\* `penalty` minutes are drawn **grey** (`textSecondary`; user, 2026-12-12, reversing the
2026-12-10 "orange from the first minute" rule): a day with some study but under the
3-minute goal is lit but not yet orange, so crossing the goal reads as the flame catching.
This applies to the live badge before the third minute, the first two embers of a banking
run, and the bank banner's today pill (neutral `iconBg` ground). The header badge's
**idle / paused / unlit** flame is one step lighter, `textFaint`
(`MinutePointsFireBadge` → `IDLE_FLAME_TONE`), so "earning, under goal" and "not earning
right now" stay distinct. The calendar keeps its own under-goal treatment (grey minutes —
`MonthlyCalendar` → `dayTone`).

**Where the definition lives (by layer):**
- **Contract** — `server/contracts/wire.ts` → `ProgressBracketId`, `PROGRESS_BRACKETS`
  (ids + inclusive floors), `progressBracketFor`, `STREAK_RETENTION_MINUTES`. The `lit`
  floor IS the streak threshold: both `STREAK_CONFIG.RETENTION_MINUTES` copies
  (`server/constants.ts`, `src/constants.ts`) read `STREAK_RETENTION_MINUTES`, so client and
  server cannot disagree. `database/cron/expire-stale-streaks.sql` still hard-codes 3.
- **Client view-model** — `src/minutePoints/progressBracket.ts` → `bracketPaintFor`,
  `flameToneFor`, `figureInkFor`: the one place a bracket becomes colours (`flame`, `ink`,
  `flameRim`, `flameCore`, `flameHeart`, `flameSpark`, `flameAura`, `flameGlint`, `flameWeld`,
  `flameMotion`, `tint`, `surface`). `ink` is the colour of a FIGURE printed in the band: the
  flame colour, except gold's bronze rim. Text reads `figureInkFor`; glows and flames read
  `flameToneFor`.
- **Client view** — `src/minutePoints/BracketFlame.tsx` → `BracketFlame`: draws the layers.
  Read by `FireCount` (its `flameMinutes` prop), `BankingEmbers`, `BankBanner` and
  `MonthlyCalendar`. Tests:
  `src/minutePoints/__tests__/progressBracket.test.ts`.
- **Theme** — `COLORS.fireBlue` / `COLORS.firePurple` / `COLORS.fireGold`, and the layer tones
  `fireBlueCore`, `firePurpleCore`, `fireSpark`, `fireGoldRim`, `fireGoldCore`, `fireGoldAura`
  (`src/theme/colors.ts`), outside the
  ramp beside `fireActive`. They are matched to its OKLCH weight (63% L, 0.20 C) rather than
  taken from the ramp's mark tones (bluMk / purMk, ~83% L), which would make a higher bracket
  look like a weaker day. Gold is the exception to the weight match: at 63% L gold turns
  brown, so its body sits at 76% L and the bronze rim (56% L) carries the edge and the ink.

**Surfaces that show it:**
- `MinutePointsFireBadge`: the flame takes **today's** bracket (`currentPoints`, today's
  minutes) whenever it is lit (earning, or off-study), so it turns blue as today crosses 10,
  purple at 20 and gold at 60 (its count then in the bronze `ink`). Idle and paused stay grey (except under the tester override below).
- Daily banking run (td): each ember is one of yesterday's minutes and takes **that minute's**
  bracket (`EmberSample.minute`), so a 20-minute day sends 1 purple (the 20th), 10 blue
  (10th–19th) and 9 orange (1st–9th). The header flame takes the bracket of the count it is
  showing, so it steps down from purple through blue to orange while draining and climbs
  back through today's brackets during the count-up. The avatar halo takes the colour of
  the last ember to land (`BankingFrame.glowMinute`). See
  [DAILY_MINUTE_BANKING.md](./DAILY_MINUTE_BANKING.md).
- `BankBanner`: the today pill's fill and ink follow today's bracket.
- `MonthlyCalendar`: a met day's minutes ink (minutes mode) follows that day's bracket. (No legend
  since 2026-12-12.)

**Tester override.** Feature testers (`useTestingFeatures`) can pin the header badge's flame
to one bracket, or to the empty (unlit) flame, from the Deck Tower's "Flame:" cycle chip —
Live → Empty → Orange → Blue → Purple → Gold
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

**Not bracketed:** friend rows (`FollowExpandedDetail`, which only gets the friend's banked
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
- [CALENDAR_STICKERS.md](./CALENDAR_STICKERS.md) — **BUILT on dev 2026-12-12 (migration 215), not
  deployed**: crossing a progress bracket (3 / 10 / 20 m) earns a flame sticker the learner
  places on the day's `MonthlyCalendar` cell in the sticker scene; the scene's lock and queue;
  the minute clock's bracket signal (`useMinutePoints` → `noteStickersMaybeOwed`).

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
| `PROGRESS_BRACKETS` (`server/contracts/wire.ts`) | floors 0 / 3 / 10 / 20 / 40 | Both (shared constant) |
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
