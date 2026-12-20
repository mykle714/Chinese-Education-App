# Calendar Stickers

> **Status: migration 215 DEPLOYED to PPE 2026-12-12. The owed queue (migration 218)
> DEPLOYED 2026-12-13.** The queue started EMPTY (owner, 2026-12-13: no backfill).
> The faded border and every timing in § 4 are first-pass values for the owner to tune.
> Decisions marked "(owner, 2026-12-12)" are the owner's.

Parent: [MINUTE_POINTS_SYSTEM.md](./MINUTE_POINTS_SYSTEM.md). Related:
[DAILY_MINUTE_BANKING.md](./DAILY_MINUTE_BANKING.md) (the other minutes ceremony, and a
scene lock), [FLP_GAME_BREAKS.md](./FLP_GAME_BREAKS.md), [PRACTICE_WRITING.md](./PRACTICE_WRITING.md),
[WRITING_NOTEBOOK.md](./WRITING_NOTEBOOK.md), [BEGINNER_KEYBOARD.md](./BEGINNER_KEYBOARD.md).

## 1. What it is

Learners **collect stickers on their calendar**. An accomplishment earns a sticker and
raises the **sticker scene**: the calendar slides on screen, zooms into the day the sticker
was earned on, and the learner places it by touch. Two kinds exist: the **flame** (§ 2, the
day's minutes) and the **trophy** (§ 2a, an arena promotion).

- **The calendar is a free canvas.** A sticker is stored at a point, not in a slot. Only
  PLACEMENT is regulated: the centre must land inside its day's cell. Once placed, a sticker
  may bleed into neighbouring cells, and the board clips whatever passes its edge.
- **Every calendar render shows the stickers**: the AccountSheet, the tdp, and the scene's
  zoomed board (owner, 2026-12-12).
- **Placements are immutable**: position, angle and size never change. The one rewrite is
  a tier upgrade, which takes the old tier off and lets the learner place the new one
  anywhere in the cell (owner, 2026-12-12).
- **Per language** (owner, 2026-12-12), like the minutes it is earned from.
- **Several stickers per day** are allowed, and the newest draws on top (owner, 2026-12-12).
  The flame itself is one per day.

## 2. The flame sticker (one sticker, four tiers)

| Tier | Earned when the day's minutes (this language) reach | Drawn as |
|---|---|---|
| `lit` | 3 (the streak goal) | orange flame |
| `bright` | 10 | blue flame (simmering) |
| `blazing` | 20 | purple flame (burning) |
| `radiant` | 40 | gold flame (roaring, with its glowing aura) |

The tiers ARE the progress brackets (`server/contracts/wire.ts` → `PROGRESS_BRACKETS`).

- **The sticker is `BracketFlame`**, the app's own flame component, animation and all, drawn
  at its tier's floor (`src/stickers/stickerArt.ts` → `flameMinutesFor`). There is no die-cut
  border or sticker-paper effect (owner, 2026-12-12).
- **A jump skips to the earned tier.** Going from 2 to 12 minutes owes one blue sticker,
  not an orange one and then a blue one (owner, 2026-12-12).
- **Upgrades.** The scene peels the lower tier off, then the learner places the new one.
- **Penalties never take a sticker.** The cron penalises only a day under 3 minutes, and
  that day never earned a flame (owner, 2026-12-12).

## 2a. The trophy sticker (an arena promotion; owner, 2026-12-14)

A sparkly gold trophy cup, earned by **promoting** in the arena ([ARENA_FEATURE.md](./ARENA_FEATURE.md) § 7).

- **Who earns it:** every human whose final score is in the promotion zone
  (`server/services/arenaZones.ts` → `zoneForScore` = `'promote'`), the tie-grown zone
  included. The top division (12) cannot promote, so its top finishers earn none. Bots earn
  nothing.
- **Which cell:** the streak day of the arena's CLOSE, in the arena's timezone
  (`streakDateOf(closesAt, timezone)`). That is Sunday, the cell the calendar captions "Last day
  for arena!". It is not the day the cron happened to run.
- **Queued by the arena cron**, not the minute write: `ArenaService.resolveDue` →
  `queuePromotionTrophies` → `StickerService.enqueue(…, 'trophy', null)`. It is queued only by the
  run that STAMPED the arena (`ArenaDAL.resolveArena` returns whether it did), so a retried
  tick never queues a second trophy after the first was placed. It is best-effort: a failure is
  logged (`[ARENA] trophy enqueue failed`), and the ladder move it follows is already committed.
  Like every owed sticker, it never lapses, and the scene offers it at the learner's next chance.
- **Tierless, one per (day, language).** One live arena per (user, language) a week means at
  most one promotion per Sunday. It sits beside the day's flame, and the newest is drawn on top.
  It is placed with `CalendarStickersDAL.writeTierless`, which dequeues first and inserts only
  if a row was owed, in one transaction.
- **The art is `src/stickers/TrophySticker.tsx`**, at the purple flame's level of
  embellishment (owner: "a purple-flame-level embellishment sparkly trophy"):
  - three tones in the arena's metal: `gld` body, `gldFrame` shaded flank, and a white
    highlight;
  - a `fireSpark` star emblem;
  - six twinkling sparkles;
  - a gentle rock-and-swell.

  It has no aura and no glint; those are the gold flame's. The bronze edge borrows
  `fireGoldRim`, because the arena metal has no dark tone (see the file header).
  `src/stickers/StickerArt.tsx` maps a kind to its art for the layer and the scene.

## 3. When the scene plays

### 3a. Locked activities (owner, 2026-12-12)

The scene never interrupts a **locked activity**. A sticker earned during one waits, and the
scene plays **the moment the lock clears**. The lock gates only the scene's START; once the
scene is up, nothing takes it down.

| Locked activity | Lock source (`src/stickers/stickerSceneLock.ts`) |
|---|---|
| an flp **game break** (any break phase but `"cards"`) | `FlashcardsLearnPage` → `useLockStickerScene(breakUp)` |
| **any drawable canvas** on screen | `src/components/handwriting/WritingCanvas.tsx` (every writing surface draws through it) |
| **any keyboard** up: the OS keyboard or the Beginner Keyboard | ambient: an editable element has focus |
| **mid-drag** (any pointer pressed) | ambient: a document pointerdown/up/cancel set. A missed pointerup (the app backgrounded mid-touch) is healed: a primary pointerdown clears stale ids, and the page going hidden clears the set. Without that heal, one stale press locked the scene for the whole session |
| **any panel**: every `SheetPanel` (eip, Compare, AccountSheet, …) | `src/components/sheet/SheetPanel.tsx` (mounted = open) |
| the **Menu popover** | `src/components/menuPopover/MenuPopover.tsx` |
| any **MUI modal** (Dialog, Drawer, Popover, Menu) | ambient: `.MuiModal-root` under `<body>` |
| the td **daily banking run** | `DailyBankingContext` → `acquireStickerSceneLock()` while a run plays |
| the td **home stage** (owner, 2026-12-14: the home is never a place to get a sticker), from the moment it is up until the descent onto the tower has landed, and again on every return home. A sticker owed at launch therefore plays on the tower, after the learner taps Enter | `DeckTowerPage` → `useLockStickerScene(homeUp)` (docs/HOME_SCREEN.md) |
| the whole **Launch** page (owner, 2026-12-19), lobby and queue included, because a duel can start at any moment | `src/features/launchDuel/LaunchDuelPage.tsx` → `useLockStickerScene(true)` ([LAUNCH_GAME.md](./LAUNCH_GAME.md)) |
| the **login / register** screens (any `access: "open"` route), or signed out | `StickerSceneHost` |

Holders bump a counter: `useLockStickerScene(active)`, or `acquireStickerSceneLock()` for a
holder that isn't tied to a component's lifetime. It is a counter, not a flag, so two holders
can't release each other's lock. The ambient locks are installed once by the scene host
(`installAmbientStickerLocks`). The MUI check watches only `<body>`'s child list and re-polls
once a second while it reads "open", because a keepMounted modal closes by a class change.

### 3b. What is owed: the `owed_stickers` queue (owner, 2026-12-13)

**An earned sticker is queued on the server the moment it is earned, and waits there until
it is placed. It never lapses.** A sticker earned during a locked activity, after which the
learner leaves the app, is offered at the next chance: on the next launch, on a return to
the foreground, or the moment the lock clears. The queue is generic across kinds, so a
future sticker kind earned during a lock waits the same way, with its own trigger calling
`StickerService.enqueue`.

- **Enqueue (the flame):** the minute write. `UserMinutePointsService.incrementMinutePoints`
  calls `StickerService.noteMinutesEarned(previous, new)` after banking the minute. A move
  into a higher progress bracket queues that day's flame at the new tier. Best-effort, like
  the arena credit: a queue failure is logged (`sticker enqueue failed`) but never refuses
  the minute.
- **One row per (user, language, day, kind).** A higher tier of an unplaced flame RAISES
  the queued row (`CalendarStickersDAL.enqueueOwed`, an upsert ranked by `FLAME_TIERS`), so a
  jump still owes one sticker at the earned tier.
- **Dequeue:** `CalendarStickersDAL.writeFlame` writes the placement and deletes the owed
  row of the placed tier in ONE transaction. If the queue was raised between the read and
  the placement, the higher tier stays queued and is offered next.
- **Read:** `StickerService.listPending` returns the queue oldest day first, each row
  joined to the day's placed flame (`replacesId` for an upgrade). A row the placement
  already covers (a placed tier ≥ the queued tier) is never offered, and `place` refuses it.
- **No backfill** (owner, 2026-12-13): the queue started empty at migration 218. Before
  it, what was owed was derived from the day ledger over a 2-day lookback, and older owed
  flames lapsed. That loss is what the queue fixes.

**A sticker goes in the cell of the day it was EARNED**, not the day it is placed (owner,
2026-12-12). A flame earned at 03:50 and placed at 04:10 goes on yesterday's cell, and the
scene zooms into that cell (and onto an earlier month's board, if that is where it falls).

### 3c. The trigger

1. **The minute clock signals.** `src/minutePoints/useMinutePoints.ts`: every time the
   server acknowledges a minute (live or retried), it calls `noteStickersMaybeOwed()`
   (`src/stickers/stickerStore.ts`). It does not wait for the on-screen count to cross a
   bracket: after a failed send the server runs behind the screen and crosses on a later
   minute. A check that fails is also repeated a minute later this way.
2. **The host checks.** `src/stickers/StickerSceneHost.tsx` (mounted once in
   `MobileDemoFrame`) marks a check due on the signal, on sign-in, on a language switch, on
   a return to the foreground (`visibilitychange` → visible) and after each scene. A due check waits for the lock to clear. It then waits `SETTLE_MS`
   (450 ms, letting a closing sheet finish its exit), re-reads the lock, and calls
   `GET /api/stickers/pending`.
3. **One scene for everything owed** (owner, 2026-12-12). The scene places each pending
   sticker in turn, oldest day first.

**The minute clock runs once.** Before 2026-12-12, every `useMinutePoints()` caller ran its own
1-second clock. Since then `MinutePointsProvider` (mounted in `src/App.tsx`) owns the clock
and the hook only reads it, so one banked minute raises one signal.

### 3d. Rehearsal (the test chip)

td's feature-tester actions row has a **🔥 Sticker** chip (and a **🏆 Trophy** chip)
(`src/features/deckTower/StickerTestChip.tsx`; docs/DECK_TOWER.md § Feature-tester rows). It calls `requestStickerRehearsal()` (`src/stickers/stickerStore.ts`), and
`StickerSceneHost` opens the scene at once, skipping both the lock and the pending check:

- One flame at a random tier (`FLAME_TIERS`), on today's cell (`streakDayLabel`). A second
  chip, **🏆 Trophy**, rehearses the arena trophy instead (`requestStickerRehearsal("trophy")`).
- If today already holds a flame in the loaded month (`peekMonthStickers`), the scene plays
  the upgrade's erase on it first.
- `StickerScene`'s `rehearsal` prop stops it before `placeSticker`: the placement is drawn
  locally only, and both it and the erased flame come back as they were once the board is
  closed. A rehearsal never changes what is stored or owed.

## 4. The scene (`src/stickers/StickerScene.tsx`)

| Stage | What happens | Time |
|---|---|---|
| `offstage` → `enter` | the board slides in from the right over `COLORS.modalScrim` | `SLIDE_MS` 460 |
| `zoomIn` | `translate + scale` (origin top-left) puts the day cell at the scene's centre, `ZOOM_CELL_SHARE` (46 %) of the scene's width. The **faded border** is a radial gradient from clear (`FADE_CLEAR_CELLS` 0.95 cell-widths) to the paper ground `COLORS.background` (fully faded by `FADE_FULL_CELLS` 1.75) | `ZOOM_MS` 720 |
| `erase` | upgrades only: the old tier peels off | `STICKER_ERASE_MS` 480 |
| `place` | at the top of the faded area: **"Touch to place your sticker!"** with the sticker itself drawn beside the text, not named (owner, 2026-12-12) | waits |
| `cheer` | the sticker stamps down. A canned cheer (`success!!`, `Congrats!!`, `yay!!`, `hurray!!`, `let's go!!`) pops above it in the serif face, ink with a white keyline | 520 + `CHEER_HOLD_MS` 1500 |
| `zoomOut` | back to the whole board. If more stickers are owed, zoom into the next one's day | `ZOOM_MS` |
| `rest` | the board waits, with "Tap anywhere outside to close" under it. A tap **off the board** closes the scene; a tap **on a day cell** zooms into that day (owner, 2026-12-12). A tap on the board's title strip or a blank cell does nothing | until tapped |
| `inspect` | zoomed into the tapped day (the same zoom and faded border as `zoomIn`), with "Tap anywhere to zoom out" at the top. A tap anywhere goes back through `zoomOut` to `rest` | until tapped |
| `leaving` | the board slides off to the left, and the scrim clears | `FLY_OFF_MS` 320 |

**The board is drawn at the zoomed size throughout** (`rasterScale` in `StickerScene`). A
browser stretches a layer's existing picture while its transform animates and redraws it
afterwards, so a board drawn at 1× looks blurry through the zoom and snaps sharp on landing.
`.sticker-scene__raster` therefore carries a static `scale(rasterScale)` (the zoom's own
scale, measured on mount by `zoomScaleFor`), and the animated `.sticker-scene__zoom` divides
by it, reaching scale 1 when zoomed in. Its `will-change: transform` is required: without it
Chromium redraws at the shrunk on-screen size. Layout stays at 1×. The cost is a layer about
`rasterScale`² times larger in memory for as long as the scene is open.

**Placement (owner, 2026-12-12).** A sticker is placed on touch-DOWN, without waiting for
the release (a quick tap is the one that ends first; see "One finger waits a beat").
- **One finger:** the sticker lands at the touch, `DEFAULT_SIZE` (0.4 cell-widths) wide,
  tilted randomly within ±`RANDOM_ANGLE_BOUND_DEG` (20°).
- **Two fingers:** the sticker lands at the fingers' **midpoint**, tilted along the line
  between them (normalised to (−90°, 90°], so it is never upside down), and sized to their
  spread in cell-widths, clamped to [`MIN_SIZE` 0.2, `MAX_SIZE` 1.6].
- **The placement point must be inside the day's cell.** That means the touch for one finger
  and the midpoint for two. A touch outside the cell is ignored.
- **One finger waits a beat.** Two fingers never land in the same frame, so a lone touch
  waits `SECOND_FINGER_GRACE_MS` (90 ms) for a second one. A finger that lifts during the
  wait (a quick tap) places at that moment; a cancelled touch places nothing. A mouse or pen
  places at once.
- The scene draws the sticker optimistically and posts it at once. If the server refuses
  it, the sticker peels back off, and an owed sticker is offered again on the next check.

**Closing is a tap, not a swipe** (owner, 2026-12-12; it replaced the first build's
`useSwipeCommit` dismiss swipe). Rest-stage taps are handled as **clicks** (on release),
unlike placement: a close on touch-down would let a long press release onto the app beneath
once the scene unmounts.

The scene sits at z 1500: above sheets (1200s) and the Beginner Keyboard (1300), below
notifications (2000). It calls `useBlockEdgeSwipe(true)` and takes every touch
(`touch-action: none`), so two fingers never pinch-zoom the page.

## 5. Drawing stickers (`src/stickers/StickerLayer.tsx`)

- **One layer over the whole grid**, inside `MonthlyCalendar`'s face (`z 2`, over the
  dates and today's outline; pointer-transparent). It is not one layer per cell, because a
  later cell would then paint over an earlier cell's bleeding sticker, and "newest on top"
  could not hold across cells. The face's `overflow: hidden` clips stickers at the board's edge.
- **Dates under, minutes over** (owner, 2026-12-12). In date mode the stickers cover the
  date figures. With the minutes key on, each minutes figure is lifted to `z 3`
  (`MonthlyCalendar`, the figure's `zIndex`), so a day's minutes always read over its
  stickers. Future days keep their date in minutes mode, so they stay under.
- **Position needs no measuring.** The day's cell is (col, row) in the 7-column grid, so the
  sticker's centre is at `left = (col + x) / 7` and `top = (row + y) / rows`. Its width is
  `size / 7` of the grid, with a square box. Every board size, the zoom included, follows
  without measuring. `size` is in cell WIDTHS (cells are 7:6).
- **Stacking** is the month list's order, oldest `placedAt` first.
- **Offscreen stickers pause.** An IntersectionObserver pauses every CSS animation in the
  layer while it is out of view, because a month can hold 30+ animated flames.
- The client's copy of placements is a module store (`stickerStore.ts` → `useMonthStickers`,
  `applyPlacedSticker`) keyed by (language, month), so a placement shows on every mounted
  calendar without a refetch.

## 6. Data

### 6a. `calendar_stickers` (migration 215, approved by owner 2026-12-12)

| Column | Type | Meaning |
|---|---|---|
| `id` | serial PK | |
| `userId` | uuid → users (cascade) | |
| `language` | text | the calendar it belongs to |
| `streakDate` | date | the streak day whose cell holds it, named after `userminutepoints."streakDate"` |
| `kind` | text | `'flame'` or `'trophy'` (§ 2a) |
| `tier` | text, null | `'lit'` / `'bright'` / `'blazing'` / `'radiant'`; null for a tierless kind |
| `x`, `y` | real, CHECK 0–1 | centre, as a fraction of the cell |
| `angle` | real | degrees clockwise, normalised to (−180, 180] |
| `size` | real, CHECK > 0 | width in cell-widths. **Added after the table's approval** to store the two-finger size |
| `placedAt` | timestamptz | stacking order |

Indexes: `idx_calendar_stickers_user_lang_date` (the month read), and the partial unique
`uq_calendar_stickers_flame_per_day` (`WHERE kind = 'flame'`): one flame per day, while a
future kind can allow several without a schema change.

### 6b. `owed_stickers` (migration 218, approved by owner 2026-12-13)

The queue of § 3b. One row per sticker earned but not yet placed.

| Column | Type | Meaning |
|---|---|---|
| `id` | serial PK | |
| `userId` | uuid → users (cascade) | |
| `language` | text | the calendar it belongs to |
| `streakDate` | date | the streak day it was earned on, i.e. the cell it must be placed in |
| `kind` | text | `'flame'` or `'trophy'` (§ 2a) |
| `tier` | text, null | the tier owed; raised in place by a later bracket; null for a tierless kind |
| `earnedAt` | timestamptz | queue order within a day (the first earning's slot) |

Index: unique `uq_owed_stickers_user_lang_day_kind` (`userId`, `language`, `streakDate`, `kind`).

### 6c. API and layers

| Route | Purpose |
|---|---|
| `GET /api/stickers?language&yearMonth` | a month's placements |
| `GET /api/stickers/pending?language` | the owed queue |
| `POST /api/stickers/place` `{ language, streakDate, kind, x, y, angle, size }` | place a queued sticker (dequeues it); 409 when nothing is queued |

- **Route:** `server/routes/stickerRoutes.ts`, mounted in `server/server.ts` (no feature flag).
- **Controller:** `server/controllers/StickerController.ts`. Its `language` is required on
  `place`, since a sticker placed on the wrong calendar is permanent.
- **Service:** `server/services/StickerService.ts`. It owns the queue (`noteMinutesEarned`,
  `enqueue`, `listPending`) and enforces immutability. `ArenaService` calls `enqueue` for the
  trophy, through the narrow `ArenaStickerQueue` shape. The day a flame is owed for is the
  minute write's own streak day (already clamped to server time there), so the sticker
  routes take no timezone.
- **DAL:** `server/dal/implementations/CalendarStickersDAL.ts` (`ICalendarStickersDAL`).
  `writeFlame` runs in one transaction: `INSERT … ON CONFLICT DO NOTHING` for a first
  flame, or an `UPDATE … WHERE tier = <the tier the caller saw>` for an upgrade, then the
  dequeue. Two devices placing the same flame can't both succeed.
- **Wire contract:** `server/contracts/stickers.ts` (`STICKER_PLACEMENT`, `FLAME_TIERS`),
  shared by both halves.
- **Client API:** `src/api/stickers.ts`.
- **Tests:** `server/__tests__/stickerService.test.ts` and
  `server/__tests__/arenaPromotionTrophy.test.ts` (who gets a trophy, which day, and that
  only the stamping run queues one).

## Question log

**Answered (owner, 2026-12-12):**
- The sticker is the live `BracketFlame`, and a jump skips to the earned tier.
- An upgrade may choose a new spot; otherwise placements are immutable.
- Penalties never undo a sticker.
- Locks: "flp games" means game breaks only; any drawable canvas, any keyboard, anything
  mid-drag, every panel and the login screen also lock the scene.
- A waiting scene plays on unlock, and several owed stickers share one scene.
- The prompt shows the sticker itself, not its name.
- A touch outside the cell is ignored, and placement happens on touch-down.
- One-finger placement uses a ±20° random tilt and 40 % of the cell's width.
- Two-finger placement goes at the midpoint (which must be inside the cell), with the size
  set by the fingers' spread.
- A sticker goes in the cell it was awarded on.
- Several stickers per day are allowed, newest on top.
- Stickers are per language, positions are cell-relative, and there is no die-cut effect.
- Stickers show on every calendar render, and other kinds come later.

**Answered (owner, 2026-12-13):**
- An owed sticker never lapses. It lives in a real queue (`owed_stickers`), enqueued by
  the server on the minute write, generic across kinds, and not backfilled.

**Open:**
- **Q1** The `size` column was added after the table was approved. Is it confirmed?
- **Q2** The banking run locks the scene, but the scene does not hold off the banking run.
  On the first td visit of a day, both are decided by async fetches, so they can overlap.
  Should the banking run wait for an open scene?
- **Q3** A placement the server refuses is offered again on the next check. If a server
  fault keeps refusing it, the scene comes back after every close. Should repeats be
  capped?
