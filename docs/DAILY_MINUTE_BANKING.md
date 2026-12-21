# Daily Minute Banking (td banking animation + AccountSheet bank banner)

> **Status: BUILT 2026-10-10 (migration 175); deployed to PPE 2026-10-10.** All design questions
> are answered (see the [question log](#question-log)); the numbers in § 4 are first-pass
> values still to be tuned on device. Migration 175 is expand-only and ships with a
> standard `/deploy` — no runbook.

Parent: [MINUTE_POINTS_SYSTEM.md](./MINUTE_POINTS_SYSTEM.md). Related:
[SHELF_REDESIGN.md](./SHELF_REDESIGN.md) (the `.hd .fire` treatment),
[UX_AND_NAVIGATION.md](./UX_AND_NAVIGATION.md) (the AccountSheet),
[DECK_TOWER.md](./DECK_TOWER.md) § "Daily banking" (how td hosts the run).

> **The run lives on the Deck Tower (td, `/`, the footer's Flashcards tab).** Menu has no
> banking run.

## 1. What it is

Two surfaces that tell one story: **a day's minutes are banked into a running total.**

1. **The banking animation (td, once per streak day).** On the learner's first visit to the
   Deck Tower (`/`) in a new streak day, the header flame opens on **yesterday's** minutes, holds
   a beat so the eye can read it, then drains — the number counts down and the flame's fill empties —
   while embers fly from the flame into the profile-picture button, which charges up a glow.
   The count always drains to 0. The flame never changes size (the earlier swell/pop
   phase was cut 2026-11-21 in favour of the burst-then-home ember spray). The avatar's glow then settles, and finally the flame relights while the count climbs from
   0 to today's minutes.
2. **The bank banner (AccountSheet).** A banner directly under the profile row showing
   the **banked** total — NET through the end of yesterday — with a "Today's minutes"
   column down its right side for today's not-yet-banked minutes. The real balance is banked + today;
   tomorrow's first td visit animates today's chip into the bank.

Everything about the animation's magnitude — how long the drain
takes, how bright the avatar glows, how many embers fly — is a function of yesterday's
minutes. A big day gets a big ceremony; a 3-minute day gets a quick nod.

## 2. ⚠️ The animation is a re-enactment, not a transaction

The server **already banks every minute the moment it is earned**:
`UserLanguagesDAL.incrementPoints` raises `user_languages."totalMinutePoints"` (NET) and
`"lifetimeMinutesEarned"` (GROSS) on every tick (see MINUTE_POINTS_SYSTEM.md § "Counters
are maintained, never aggregated"). There is no end-of-day settlement and this feature
does **not** add one. Yesterday's minutes are in the bank before the animation plays.

So the animation is purely presentational: it dramatizes a transfer that has already
happened. Consequences for the build:

- **No new write path, no new balance column.** The banner's "banked" figure is a
  display-only subtraction, `max(0, totalMinutePoints − todayMinutes)` (§ 6); the
  animation never mutates any balance. The one new column is the seen-today marker (§ 5).
- The banner must **not** count up as embers arrive — the banked figure already contains
  yesterday the moment the streak day rolls over at 04:00.
- If the animation is skipped (reduced motion, interrupted, another device saw it first),
  nothing is lost — the bank is already correct.

## 3. The sequence

Plays in td's header, where the flame sits right beside the corner avatar:
`[flame] [avatar]` (PageHeader `trailingContent` → `DeckTowerAvatar`). The embers fly a short
way from the flame (`MinutePointsFireBadge`, the `flame` anchor) into the 48px avatar plate.
The minute bank printed on td's platform floor (`TowerBankPrint`) takes no part: its figure
holds still, because yesterday is already in it (§ 2).

**Ember path — burst then home.** Each ember shoots out of the flame along its own launch
angle (any of 360°, picked per ember id by a deterministic hash so it holds one path for
its whole flight), travels 34–64 px outward, then bends round on a smooth curve into the
avatar. Geometrically it is a cubic Bézier: P1 sits out along the launch angle (`BURST_PX`)
and P2 sits `HOMING_SHARE` of the way from P1 to the avatar. A sine time-warp
(`burstThenHome`, `BURST_HANG`) makes the ember fast leaving the flame, slower at the turn
and fast again arriving at the avatar. Embers launched upward can briefly leave the top of
the viewport, because the header sits at the screen edge.
Code: `src/minutePoints/dailyBanking/BankingEmbers.tsx` → `BankingEmbers`, `emberNoise`, `burstThenHome`.

| # | Phase | Flame badge | Avatar | Notes |
|---|---|---|---|---|
| 0 | **Rest-on-yesterday** | Shows yesterday's count, flame **full** (solid, in yesterday's bracket colour, held through the drain — see § 7) | Normal | Held briefly so the eye can read the number before it moves. |
| 1 | **Drain + flight** | Count ticks down to **0**; flame fill empties in step (bottom-anchored window from `FireCount`'s `fillPct`, top → 0). The badge stays at 1× throughout. | Each arriving ember adds charge: glow radius/opacity ramps toward `peakGlow` | **One ember per minute drained**, launched the instant the count drops by that minute, so the stream literally *is* the minutes. |
| 2 | **Settle** | Empty flame at 0 | Glow holds a beat at peak, then decays to none | Yesterday is in the bank. |
| 3 | **Count up** | Flame relights to solid while the count climbs 0 → **today's minutes** (`countUpMs`, 450–1200 ms, sized by today on the same log curve). With nothing earned today the count stays at 0 and the flame just relights (`relightOnlyMs`, 300 ms). | Normal | End state = exactly what the header would show with no animation. |

**The drain always goes to 0** (Q2, revised 2026-10-10). Yesterday empties completely, and
only then does today's count, if any, climb back up from 0 in phase 3. So "yesterday banked"
and "today so far" read as two separate beats rather than one blended number.

**When it does NOT play:**
- Yesterday's minutes for the selected language are 0 (nothing to bank — including any
  missed day, where the penalty cron, not this feature, is the story).
- Already played this streak day — recorded **server-side, once per account across
  devices**, per language: `user_languages."lastBankingShownDate"` (Q1, Q3, Q10).
- Signed out (the flame and avatar both render null).
- (`prefers-reduced-motion` is deliberately **not** honored for now — Q7. The run plays for
  everyone; tracked in [DEFERRED_WORK.md](./DEFERRED_WORK.md).)

"Day" means the **04:00-local streak day** (`streakDateOf`), not midnight — the same
boundary the ledger uses, so "yesterday" always means the previous `userminutepoints` row.

Code: `src/minutePoints/dailyBanking/bankingAnimation.ts` → `sampleBankingRun` (the whole
timeline as a pure function of elapsed ms). Two details the table leaves open, as built:

- **Phase 3 relights the flame.** The drain ends on an empty (ghost-only) flame, but td
  is off-study (it is a menu; only a session studied inside it earns), where the header draws a solid flame. Phase 3 refills it alongside the
  count-up, so the hand-back to the live badge is invisible.
- **A hidden tab pauses the run.** The clock advances by real frame time, and a gap over
  100 ms (rAF stops in a background tab) is not counted (`MAX_FRAME_GAP_MS` in
  `DailyBankingContext.tsx`).

## 4. Magnitude scaling

One normalized intensity drives every parameter, so the knobs can never disagree
about how big a day was:

```
intensity(m) = clamp( ln(1 + m) / ln(1 + M_CAP), 0, 1 )      m = yesterday's minutes
param        = lerp(param_min, param_max, intensity)
```

Log, not linear: the difference between a 3- and a 30-minute day should feel large, and
between 120 and 150 small. `M_CAP` is the day size that earns the full ceremony.

| Parameter | min (m = 1) | max (m ≥ M_CAP) | Proposed `M_CAP` |
|---|---|---|---|
| Total duration (phases 1–2, excluding the settle phase's extra ember-flight time) | ~1.3 s | ~4 s | 120 min |
| `peakGlow` (avatar halo spread) | 3 px | 14 px | |

**Ember count = exactly yesterday's minutes**, uncapped (decided 2026-10-10, replacing the
original 3–14 cap). Ember `i` launches when the count ticks from `Y − i` to `Y − i − 1`. The
count is `round(Y · (1 − d))`, where `d` is the eased drain, so that tick is at
`d = (i + 0.5) / Y`, inverted through the drain's easing (`emberLaunchMs`).

- Only embers in the air are mounted, about one flight's worth (0.8 s) of the drain, so a
  200-minute day has a few dozen nodes up at once, not 200.
- All per-frame values (ember transforms, fill height, avatar glow) go in
  `style`, never MUI `sx`, because emotion mints a new CSS class for every distinct `sx`
  value.

Constants live together in `BANKING_ANIMATION`
(`src/minutePoints/dailyBanking/bankingAnimation.ts`), so tuning is one edit. Also there:
the phase split (`phaseShare`: drain 72.5% / settle 27.5%), the 500 ms phase-0
rest, and the 800 ms ember flight. The last ember launches as the count reaches 0, so the
settle phase begins with one extra flight time for it to land. Only then does the glow hold
and decay.

## 5. Layers and components

| Layer | Piece | Responsibility |
|---|---|---|
| **DB** | `user_languages."lastBankingShownDate" DATE NULL` — `database/migrations/175-add-last-banking-shown-date.sql` | The streak date (04:00-local, as `streakDateOf` computes it) on which this (user, language)'s banking run last **started**. NULL = never. Per language because each language has its own yesterday and its own bank. Yesterday's minutes need nothing new: they are `userminutepoints."minutesEarned"` for `(userId, streakDate − 1, language)`. |
| **DAL** | `IUserLanguagesDAL.getProgress` / `getAllProgress` (`lastBankingShownDate` on `LanguageProgress`), `markBankingShown` | The marker rides the row read the summary already makes. `markBankingShown` is a plain UPDATE, not an upsert: a run is only owed when yesterday has minutes, and earning a minute creates the row. |
| **DAL** | `IUserMinutePointsDAL.getMinutesForDateAndLanguage` (existing) | Reused for `streakDate − 1`. |
| **Service** | `UserMinutePointsService.getLanguageSummary` | Returns `yesterdayMinutes` and `bankingPending` (= yesterday > 0 AND marker ≠ today) beside the existing fields. Three parallel single-row reads. The server decides "owed today?" so the client never compares dates. |
| **Service** | `UserMinutePointsService.markBankingSeen` | Resolves the streak date from the client's (timestamp, tz), clamped to server time like the increment path, then stamps the marker. |
| **Controller / API** | `GET /api/users/minutePoints/summary`, `POST /api/users/minutePoints/bankingSeen` (`UserMinutePointsController.markBankingSeen`) | Summary fields are additive. The POST body is `{ language, timestamp, tz }`. `language` is **required** (400 otherwise), because stamping the wrong language would silently suppress that language's run. Returns 204. The client sends it when the run **starts**. |
| **Client API** | `src/minutePoints/minutePointsSync.ts` → `fetchLanguageSummary`, `markBankingSeen` | `markBankingSeen` goes through `src/api/http.ts` (no token). |
| **Client state** | `src/minutePoints/dailyBanking/DailyBankingContext.tsx` → `DailyBankingProvider`, `DailyBankingOptOut`, `useBankingFrame`, `useBankingAnchorRef`, `useBankingAnchors` | DeckTowerPage mounts the provider around its `MobileTabScreen`, `held` while td's launch screen is up, and then while the launch's home screen is up until the learner first leaves it (`DeckTowerPage` → `bankingHeld`; the run waits for them to go, since it is stamped seen as it starts — docs/LAUNCH_SCREEN.md, docs/HOME_SCREEN.md § What waits). It works in two steps (`useDailyBankingRun`). **The plan**: on mount, *even while held*, it fetches the summary itself and, if a run is owed, puts the run's opening frame (yesterday's figure on a full flame) in the store and holds it, so the header flame is the run's flame from its first paint and never paints today's live flame first. **The clock**: once released, it fires `markBankingSeen` (fire-and-forget) and drives the timeline with rAF. Where no cover is up (a warm return to td), the fetch can still lose the race to the header's first paint. Frames go into a small external store read through `useSyncExternalStore`, so only the three leaf views re-render at 60 fps, never the tower scene. Outside the provider — or inside a `DailyBankingOptOut`, which td puts around its flp sessions so their own header flames neither draw the run nor steal the `flame` anchor — `useBankingFrame()` is always null. |
| **Client view-model** | `src/minutePoints/dailyBanking/bankingAnimation.ts` → `BANKING_ANIMATION`, `bankingIntensity`, `planBankingRun`, `sampleBankingRun` | Pure maths for the timeline. Tests: `src/minutePoints/__tests__/bankingAnimation.test.ts`. |
| **Client view** | `MinutePointsFireBadge` | While a frame is live, draws the run's `displayCount`, fill and scale instead of the live readout, and registers itself as the `flame` anchor. |
| **Client view** | `HeaderAvatarButton` (`glowPx`, `buttonRef` props) + `src/minutePoints/dailyBanking/BankingAvatarButton.tsx` | `HeaderAvatarButton` draws a `glowColor` halo (default `fireActive`; `BankingAvatarButton` passes the last-landed ember's bracket colour) of `glowPx` on a layer BEHIND its floating plate (`header-avatar-button__glow`) — not on the button's own box-shadow, which an inline per-frame style would override (wall, cast shadow and press with it). `DeckTowerAvatar` renders the `BankingAvatarButton` wrapper (forwarding td's `nightShare` for the plate's cast shadow), which subscribes to the run and registers the `avatar` anchor, so per-frame updates stay inside that leaf. |
| **Client view** | `src/minutePoints/dailyBanking/BankingEmbers.tsx` | A `position: fixed` layer portaled to `<body>` that flies flame glyphs along a burst-then-home cubic Bézier (§ 3) between the two anchors' live rects. Rects are re-read every frame, so scrolling and any header movement are tracked. |
| **Client view** | `src/minutePoints/BankBanner.tsx`, rendered by `AccountSheet` | § 6. |

**Why the provider fetches its own summary.** The original plan was to surface
`yesterdayMinutes` through `useMinutePoints`. The live minute clock (one app-wide
`MinutePointsProvider` since 2026-12-12) knows only today, so td makes one extra summary GET on
mount.

## 6. The AccountSheet bank banner

Sits **directly under the profile row** (Q4 answered), tying it to the avatar the embers
flew into.

One centered figure printed **straight on the sheet's ground**, with today's minutes as a
**pill badge on its top-right corner** — no card, no title, no today box or label
(user, 2026-12-14).

```
       🔥 21h 24m (+🔥 1h 26m)    ← big figure: NET through end of yesterday;
                                    pill: today's minutes (unbanked), top edge level
                                    with the digits' top
```

- **Both figures read as durations** ("1h 26m"), not raw counts — `minutesAsDurationParts` /
  `formatMinutesAsDuration` in `src/utils/formatDuration.ts`, on the full y-w-d-h-m ladder
  (flat 365-day year, no month — its suffix would clash with minutes). The big figure sets
  its unit letters at 24px in `COLORS.textSecondary` against 48px digits, which keeps a long
  balance inside the accumulated column at phone width. The today figure uses the same split
  at 15px digits / 11px units in the pill's flame ink (today's progress-bracket colour),
  **with** its trailing "m" (it was dropped while a "Today's minutes" label named the unit;
  that label went 2026-12-14). The main figure's flame sits in the flow, so the
  **flame + duration are centered together** as one unit.
- **Main figure = banked** = `max(0, totalMinutePoints − todayMinutes)`. Clamped because
  the template-author `−N` dev tool debits NET without lowering today's `minutesEarned`,
  so in principle NET < today; nothing a learner can do produces that.
- **Structure: a bare centered block** carrying `SectionCard`'s `14px 18px 0` gutter so it
  lines up with the library panel below. Not built on `StatCard`: that is one centered
  figure under a mono overline inside a card.
- **Big figure**: StatCard's numeral recipe (600 / −0.035em) set at **48px** with a 40px
  flame. **No title** and **no caption**.
- **Today pill**: absolutely positioned on the figure's inline box (`left: 100%`,
  `top: 8px`, 4px off the figure), so it hangs off the right and does **not move the banked
  figure off centre** — except when the pill would run past the banner's right edge (a
  long balance on a narrow phone): then the figure slides left by exactly the overflow,
  clamped so its own left edge stays inside the banner
  (`src/minutePoints/BankBanner.tsx` → `useTodayPillShift`). `top: 8px` puts the pill's top edge level with the top of the
  digits (Instrument Sans's cap line sits ~0.17em below the 48px / 1.05 line box's top) —
  retune it if the figure's size or line-height changes. The pill sits on the bracket's
  **surface** (`iconBg` under 3m, `org` 3m+, `blu` 10m+, `pur` 20m+, `yel` 40m+) and reads
  `+🔥 26m` — a `+` sign tucked directly against a 19px `BracketFlame`, then the today
  figure, all in the bracket's flame ink (`src/minutePoints/progressBracket.ts` →
  `bracketPaintFor`) — `todayMinutes` from the same summary. **Not rendered** while
  `todayMinutes` is 0 (Q11b); it appears with the first minute of the day.
- Both figures come from `src/minutePoints/useBankedMinutes.ts` → `useBankedMinutes` (one
  `fetchLanguageSummary` call when the banner mounts, again on return to the foreground),
  shared with the Deck Tower's floor print ([DECK_TOWER.md](./DECK_TOWER.md) § "The minute bank on the floor"). The
  sheet is mounted only while open, so every open is fresh, like its library counts and
  velocity. It does not read `useMinutePoints`: the banner shows a snapshot, not the live clock.
  The figures are a snapshot. The sheet opens only from td's avatar, which does not accrue, so
  they cannot go stale while it is open.
- The banked figure only moves at the 04:00 rollover (or on a penalty).

Constraints:

- The row is unboxed but carries `SectionCard`'s page gutter, since the sheet body has no side
  padding (see `AccountSheet`'s header comment). Uses the shelf system's `Label`.
- Language-scoped to `user.selectedLanguage`, like every minute figure since migration 130.
- The main figure's flame is `Icon name="local_fire_department"` in `COLORS.fireActive`; the
  today pill's flame is `BracketFlame` in today's progress bracket (one-tone orange,
  two-tone blue, three-tone burning purple, or four-tone roaring gold — MINUTE_POINTS_SYSTEM.md § "Bracketed progress").
- Not tappable and unboxed, so no outline (CLAUDE.md "Buttons & cards").

## 7. Color & motion tokens

- Flame and embers: the **progress-bracket** flame colours
  ([MINUTE_POINTS_SYSTEM.md](./MINUTE_POINTS_SYSTEM.md) § "Bracketed progress";
  `src/minutePoints/progressBracket.ts` → `flameToneFor`). Each ember is one of yesterday's
  minutes (`EmberSample.minute`, counting down from `fromCount`) and takes that minute's
  bracket: minutes 1–2 `textSecondary` grey (under the streak goal), 3–9 `fireActive`
  orange, 10–19 `fireBlue`, 20–39 `firePurple`, 40+ `fireGold`. A 20-minute day therefore
  sends 1 purple, 10 blue, 7 orange and 2 grey embers. Embers are `BracketFlame`s drawn
  `still`: blue ones two-tone, purple ones three-tone, gold ones four-tone with their aura,
  but none sway (an ember is already moving). The header flame does
  NOT follow the draining count: it holds the tier the learner earned
  (`BankingFrame.flameMinutes`, fed to `FireCount`'s `flameMinutes`) — yesterday's bracket
  through rest, drain and settle, then today's bracket for the count-up, which is the
  bracket the live badge takes over in (user, 2026-12-13; it used to step down
  gold → purple → blue → orange with the count). While it is purple it burns, and while it
  is gold it roars. Its count takes the same bracket's figure ink (`figureInkFor`: gold's
  is the bronze rim).
- Avatar glow: a halo (box-shadow at reduced alpha) in the colour of the **last ember to
  land** (`BankingFrame.glowMinute` → `flameToneFor`), so it shifts purple → blue → orange
  as the stream arrives. Q8 originally fixed it at flame orange; bracketed progress
  (2026-12-10) generalized that to "the flame's colour arriving in the avatar". It is
  deliberately NOT the `src/theme/lowSupplyGlow.ts` recipe (deleted 2026-11-10).
- The app has no shared motion/easing token module; keyframes are declared inline per
  component (`minutePointsFirePulse` in `MinutePointsFireBadge`). The banking keyframes
  follow that convention unless we decide to start one.

## 8. Feature-tester "always play" toggle (test tool)

Feature-tester accounts (`users.isFeatureTester`, migration 178; `isValidator` before) get a
multi-state chip on the tester settings row under td's header: **Bank: Daily** ↔
**Bank: Every visit**, one step per tap (`TesterCycleChip` inside a `TesterSharedRow`, `deck-tower-page__banking-*`;
[DECK_TOWER.md](./DECK_TOWER.md) § "Feature-tester rows").

While **Every visit** is chosen, the banking run plays on **every** landing on td: the
provider ignores the server's once-per-day `bankingPending`. The chip itself never plays
anything. To see the run as a learner meets it, on page entry, leave td and come back
(returning from a study session inside td is not a landing and does not replay it). A forced run still
POSTs `bankingSeen`, so after turning the toggle off, today counts as seen.

- **Storage:** localStorage key `dailyBanking.alwaysPlay`, per device, with every access
  wrapped in try/catch. It has no server state because nothing about it needs to follow
  the account.
- **Gate:** the provider honors the flag only when `useTestingFeatures()` (`user.isFeatureTester`
  AND the Settings testing switch — [FEATURE_TESTING.md](./FEATURE_TESTING.md)), so a stale key on a
  shared device cannot change a learner's experience.
- **Still needs yesterday > 0.** With an empty yesterday there is nothing to drain, so
  nothing plays even with the toggle on (Q11a).

Code: `src/features/deckTower/BankingAlwaysPlayToggle.tsx` →
`BankingAlwaysPlayToggle`; `src/minutePoints/dailyBanking/bankingAlwaysPlay.ts` →
`readBankingAlwaysPlay`, `writeBankingAlwaysPlay`; `DailyBankingContext.tsx` →
`useDailyBankingRun` (the `forced` override).

## Question log

Answered 2026-10-10:

| # | Question | Answer |
|---|---|---|
| Q1 | Where is "already seen today" recorded? | **Server-side, once per user across devices.** |
| Q2 | Already earned today before reaching Home — drain to today's count or to 0? | **Revised 2026-10-10: always drain to 0, then count up to today's minutes** as a separate final beat (§ 3 phase 3). The first answer was "today's count". |
| Q4 | Banner placement in AccountSheet? | **Directly under the profile row.** |
| Q5 | Banner content? | **NET through yesterday** as the main figure, plus today's minutes beside it (originally a small `+🔥 N` chip; since 2026-11-14 the "Today's minutes" right-side column; since 2026-12-14 a pill on the figure's top-right corner, § 6); the real total is the sum. |
| Q3 | Does a language switch replay it for the other language the same day? | **Yes** — one run per (user, language, streak day). |
| Q10 | Seen-today column shape? | **`user_languages."lastBankingShownDate" DATE NULL`** (per language). |
| Q6 | Does anything count up as embers land? | **No — only the avatar glow grows.** |
| Q8 | Avatar glow color? | **Flame orange** (`COLORS.fireActive` halo); not the `lowSupplyGlow` recipe. *Superseded 2026-12-10 by bracketed progress: the halo takes the last-landed ember's bracket colour (§ 7).* |
| Q9 | Plays if the learner reaches Home later in the day after other pages? | **Yes** — the first visit of the streak day, whenever it happens (now td's, § 1). |
| Q11a | Yesterday had 0 minutes? | **No animation**; the flame renders as normal. |
| Q7 | Honor `prefers-reduced-motion`? | **Ignored for now** — the run plays regardless; deferred. |
| Q11b | Banner's `+🔥` corner chip when nothing has been earned today? | **Not rendered** — the banner shows the banked figure alone until the first minute of the day lands. |

Answered 2026-11-04 (the move to td):

| # | Question | Answer |
|---|---|---|
| Q12 | Move the run to td, or run it on both Home and td? | **Move** — td only; Home's avatar is plain. |
| Q13 | Wait for the tower's opening animation before starting? | **No** — start on arrival. |
| Q14 | A dive into study mid-run? | **Let it finish unseen** — no tap blocking. |
| Q15 | Where does the tester always-play switch go? | **td's tester chip row**, not the header. |

## Code this doc depends on

- `database/migrations/175-add-last-banking-shown-date.sql`
- `server/dal/interfaces/IUserLanguagesDAL.ts` → `LanguageProgress.lastBankingShownDate`, `markBankingShown`
- `server/dal/implementations/UserLanguagesDAL.ts` → `getProgress`, `getAllProgress`, `markBankingShown`
- `server/services/UserMinutePointsService.ts` → `getLanguageSummary`, `markBankingSeen`
- `server/controllers/UserMinutePointsController.ts` → `getSummary`, `markBankingSeen`
- `server/routes/userRoutes.ts` → `POST /api/users/minutePoints/bankingSeen`
- `server/utils/streakDate.ts` → `streakDateOf`, `addDaysToDateString`
- `src/minutePoints/minutePointsSync.ts` → `LanguageMinuteSummary`, `fetchLanguageSummary`, `markBankingSeen`
- `src/minutePoints/dailyBanking/bankingAnimation.ts` → `BANKING_ANIMATION`, `planBankingRun`, `sampleBankingRun`
- `src/minutePoints/dailyBanking/DailyBankingContext.tsx` → `DailyBankingProvider`, `DailyBankingOptOut`, `useBankingFrame`, `useBankingAnchorRef`
- `src/minutePoints/dailyBanking/BankingEmbers.tsx` → `BankingEmbers`
- `src/minutePoints/dailyBanking/BankingAvatarButton.tsx` → `BankingAvatarButton`
- `src/minutePoints/BankBanner.tsx` → `BankBanner`
- `src/features/deckTower/BankingAlwaysPlayToggle.tsx` → `BankingAlwaysPlayToggle` (§ 8)
- `src/minutePoints/dailyBanking/bankingAlwaysPlay.ts` → `readBankingAlwaysPlay`, `writeBankingAlwaysPlay` (§ 8)
- `src/minutePoints/MinutePointsFireBadge.tsx` → `MinutePointsFireBadge`
- `src/minutePoints/FireCount.tsx` → `FireCount`, `INK_TOP_PCT`, `INK_BOTTOM_PCT`
- `src/components/PageHeader.tsx` → `PageHeader` (`trailingContent`, right slot)
- `src/components/HeaderAvatarButton.tsx` → `HeaderAvatarButton` (`glowPx`, `buttonRef`)
- `src/features/deckTower/DeckTowerPage.tsx` → `DeckTowerPage` (mounts the provider, the embers and the opt-out)
- `src/features/deckTower/DeckTowerAvatar.tsx` → `DeckTowerAvatar`
- `src/pages/AccountSheet.tsx` → `AccountSheet`
