# Launch

> **STATUS: BUILT 2026-12-19, flag `launchDuel` ON, feature testers only, deployed to PPE
> 2026-12-20 (`5cb55da`).** No
> migration. Open questions: § 12.
> Text marked **Proposed** is how it is built, chosen without an explicit owner decision. Numbers
> marked *(tune)* live in ONE block: `server/contracts/launchDuel.ts` → `LAUNCH_TUNING`.

A real-time, two-player word duel. Both players first fight over **which words are in the match**,
then hurl those words at each other: dragging a definition from your bench onto the matching
Chinese word **launches** that word onto your opponent's side, where it bounces around and sticks.
You lose when a stuck word on your side crosses the partition.

**Language scope:** `zh` only (Spanish is paused, CLAUDE.md).

Not a `GAME_REGISTRY` game (not an flp break), so it takes a feature flag, not a `GAME_FLAGS`
entry: the same reasoning as [Imposter](./IMPOSTER_GAME.md) and
[Sentence Tiles](./SENTENCE_TILES_GAME.md).

### Terms

| Term | Meaning |
|---|---|
| **Side** | One player's half of the screen. Your own side is always drawn at the bottom |
| **Partition** | The line between the two sides. The top edge of your side |
| **Bench** | The strip at a side's outer edge. Definition blocks queue on it, and stuck words rest on it |
| **dd block** | One draggable definition on the bench |
| **Stuck word** | A word that is frozen in place: not being launched and not falling |
| **Flying word** | A launched word that has not landed yet |
| **Match** | Dropping a dd block on the word it defines. (The whole contest is a **duel**, to keep the two apart) |
| **Word set** | The words agreed in the draft, spawned until they run out |
| **Draft** | Phase 1, where the word set is chosen |
| **Connected** | Touching the bench, directly or through other stuck words |

---

## 1. Decisions (owner)

| Date | Decision |
|---|---|
| 2026-12-19 | Two-player PvP, played live. Phase 1 is a live word selection (the draft), phase 2 is the duel |
| 2026-12-19 | The draft is a **10-second scramble** (5 s until the first playtest), to get familiar with the words and to compete for favourable ones |
| 2026-12-19 | Draft layout: one short **discard strip** at the top; the rest of the screen is a shared space, and **every word showing in it goes into the set**. Dragging a word to the strip discards it, and a new word spawns in its place |
| 2026-12-19 | Draft words come from **all words at the players' level** |
| 2026-12-19 | Each player owns a side with a bench. dd blocks queue on it, sliding in from the right. The queue is as long as the screen is wide |
| 2026-12-19 | Dragging a dd block onto its Chinese word **on your own side** launches the word to the enemy side at a **random angle**. It bounces off edges until it hits a stuck word there or the bench, then becomes stuck |
| 2026-12-19 | Words are drawn in **Memory Map's style** |
| 2026-12-19 | The **4th** match of a word (two per player) despawns it instead of launching it. A new word then drops at a random place from the top of the **opponent's** side toward their bench |
| 2026-12-19 | After a despawn **or a launch**, stuck words no longer connected to the bench **fall** toward it |
| 2026-12-19 | A player **loses when a stuck word on their side is over the partition** |
| 2026-12-19 | **Tapping** a dd block dismisses it, making room for more |
| 2026-12-19 | When the word set runs out: **overtime**. New words come first from words in **both** players' U/T/C (not M), then from the easiest words in **neither** player's UTCM |
| 2026-12-19 | Overtime words **grow**: each new one spawns a little bigger, and each match makes a word a little bigger. It continues until someone loses |
| 2026-12-19 | Overtime words arrive in **batches**, so the dd queue can draw on them without giving away which word a dd matches |
| 2026-12-19 | Overtime words also despawn on their 4th match |
| 2026-12-19 | **Both sides start 60% full** (first stated as half full; § 3f). No extra words spawn for a player who is nearly clear: by then the enemy has probably lost |
| 2026-12-19 | **Clearing your side does not win by itself.** Starting volume and word size are balanced so that a player who clears their side has probably already won |
| 2026-12-19 | A dd dropped on the **wrong word**: the red shake animation, and that player is locked from acting for **1 second** |
| 2026-12-19 | The bench is a **naive bag of words**, with no steering toward playable ones |
| 2026-12-19 | **Minute points** are earned. Matches emit **correct and incorrect marks** |
| 2026-12-19 | A player who leaves simply takes no actions and should eventually lose. If **both** leave, the duel is terminated after **15 seconds** |
| 2026-12-19 | Entry by **matchmaking only**. No friend or direct challenges for now, and **no solo mode** |
| 2026-12-19 | Matchmaking pairs players of the **same level** |
| 2026-12-19 | Numbers marked *(tune)* are placeholders. The owner tunes them by playing the game, so they need no further analysis before it is built |
| 2026-12-19 | Marks **do not need a card**: they use the app's existing hidden rows (§ 5) |
| 2026-12-19 | **Bots fill in**, and are **not labelled** |
| 2026-12-19 | **Reading only: no pinyin anywhere, and one queue.** Replaces the earlier two queues, pinyin on and off |
| 2026-12-19 | The calendar **sticker scene never plays** on the Launch page |

---

## 2. The draft (phase 1)

```
┌──────────────────────┐
│       DISCARD        │  short strip: drop here → out for good
├──────────────────────┤
│  水果   跑步   便宜    │
│  机场   已经   雨伞    │  shared and live:
│  认真   蛋糕   方便    │  every word showing at 0:00
│  ...    ...    ...   │  is the word set
└──────────────────────┘
```

- **10 s** *(tune)*. Both players see the same board in the same places.
- A discarded word never returns in the draft. Its replacement comes from the same pool (§ 5).
- **Proposed:** a word being dragged is **held**: the other player sees it lift and cannot grab it.
  The first grab to reach the server wins.
- **Proposed:** each tile shows the word and its dd, because the draft is also the study moment.
- The number of tiles is the size of the word set, so it must fit on one screen: 30 *(tune)*, as 3
  columns of 10 (§ 3f).

---

## 3. The duel (phase 2)

### 3a. The life of a word

A word can only be matched by the player whose side it is on, so its matches always alternate:

| Match | Player | Result |
|---|---|---|
| 1 | A | launched to B |
| 2 | B | launched to A |
| 3 | A | launched to B |
| 4 | B | **despawns**; a new word drops on **A** |

Three consequences follow from these rules:

1. **Two matches each is guaranteed**; it needs no separate tracking.
2. **The total number of words on the board never changes.** Every despawn brings one spawn. The
   duel is a fight over *where* a fixed number of words sit.
3. **The replacement always lands on the side that started the previous word**, so starting words
   must be split evenly, or one player is the finisher of more words all duel.

### 3b. Clearing your side

Clearing your side is **not a win condition**. Because of (2), though, clearing it means every word is
now on the opponent's side, and the starting volume (§ 3f) is set so that this nearly always puts
them over the line first. At the proposed numbers it does in about 98% of simulated duels.

In the other 2%, the player with a clear side has nothing to match and waits. An active opponent
sends words back and play goes on. **An opponent who has left never does, so that duel would never
end (Q1).** Overtime cannot help, because no word despawns. **Proposed:** if a player has left
and the other side is clear, the player who left loses
(`LaunchDuelRoom.ts` → `checkAbandoned`).

### 3c. Flight

- The word leaves from where it sat, passes over its owner's own words, and **cannot come back**
  once it has crossed the partition, which acts as a one-way door.
- The angle is random inside a cone aimed at the enemy side (**proposed** ±60° from straight up
  *(tune)*); a near-horizontal launch would bounce between the walls for a long time.
- Its landing tilt is picked at launch and is what it collides with; the client eases into it.
- A flying word cannot be matched.

### 3d. Falling

- A stuck word that loses its connection to the bench falls straight down until it touches the bench
  or a connected word.
- The check runs after every despawn **and** every launch.
- **Proposed:** a floating cluster falls as one rigid piece, so nothing overlaps or reshuffles.

### 3e. Losing

**Proposed:** you lose when a word **comes to rest** with any part of it across the partition.
Words crossing in flight or still falling do not count. One tall, thin tower is therefore as deadly
as a full side, and clearing the *right* word matters more than clearing many.

### 3f. Size of the field

On an iPhone 16 (393 × 852) with the safe areas removed, each side is about 380 px tall. A 64 px
bench leaves a field of about **393 × 315**.

The starting volume is what makes "cleared your side" mean "won". Simulated 2026-12-19: 1,000 duels
per setting, one player launching every word over while the other does nothing; plain boxes, tilt
within ±25°, launch cone ±60°. Each cell is how often the idle player is over the line by the time
the active side is clear, with the median starting words per side in brackets:

| Character size | 50% full | 55% | **60%** | 65% | 70% |
|---|---|---|---|---|---|
| 28 px | 87% (16) | 97% (17) | 99.6% (19) | 100% (20) | 100% (21) |
| 32 px | 82% (12) | 95% (13) | 99% (14) | 99.6% (16) | 100% (17) |
| **36 px** | 76% (9) | 93% (10) | **98% (11)** | 99% (12) | 99.9% (13) |
| 40 px | 76% (8) | 89% (8) | 96% (9) | 99% (10) | 99.5% (11) |

Exactly half full is too little at every size; a little more fixes it. Volume matters far more than
word size. That table has only one active player. With **two bots** playing the real rules (150 duels per
setting, level 3), 60% full gives short duels and little overtime:

| Start | Median duel | 10th–90th percentile | Reached overtime |
|---|---|---|---|
| **60% (`startFill`)** | 51 s | 30–125 s | 5% |
| 50% | 144 s | 53–295 s | 34% |
| 40% | 307 s | 124–376 s | 77% |

So `startFill` trades duel length against how surely a cleared side means a win.

**Proposed** *(tune)*: **36 px, 60% full, 11 words per side (22 on the board), a word set of 30.** The
8 spare words run out, and overtime starts, at about match 70 if the duel lasts that long.

Starting words are split evenly between the sides, all with 0 matches.

---

## 4. The bench

- Blocks slide in from the right and stop against the block ahead. At about 110 px each, a phone
  fits **3 blocks**; definitions wrap to two lines.
- **The bag** holds the dd of every word still in the duel: on either side, or yet to spawn. It is
  shuffled, dealt out, then refilled. Each player has their own. Nothing steers it. A word that has
  despawned for good leaves the bag; a block for it already on the bench stays until dismissed.
  The only exception to naive: a word whose block is already on the bench is not dealt twice.
- **What that means in play:** with 11 of 30 words on your side, a block is playable about 37% of the
  time, so all 3 blocks are useless about a quarter of the time. Dismissing is a core action, not
  a rare one. It also helps whoever is **behind**: more words on your side means more playable blocks.
- **A dragged block stays under the spot it was pressed at**, never raised above the finger (owner,
  2026-12-19). The word that would be hit is the one under the finger, and it shows a blue ring
  (`useStageDrag.ts`, `LaunchField.tsx`).
- **A wrong drop**: the red shake, the block returns to the bench, and the player cannot act for 1 s.
  The server enforces the lock.
- **Dismissing** has no stated cost. **Proposed:** free, with the slide-in as the only delay.

---

## 5. Words

| Need | Source |
|---|---|
| Draft | Every discoverable word at the players' shared level, chosen at random |
| Overtime | 1. in both players' U/T/C → 2. the easiest words in neither player's UTCM |

- Discoverable words per level (dev, 2026-12-19, all at most 4 characters; the number grows as the
  backfill runs): level 1: 295 · 2: 452 · 3: 936 · 4: 3,073 · 5: 8,203 · 6: 15,800. Every level can
  fill a duel.
- **Level** = `StarterPacksService.estimateLevel`. Both players have the same one (§ 7).
- **No two words in a duel may share a dd.** The whole duel (draft, set and every overtime batch)
  must use the existing guard: `server/utils/definitions.ts` → `ddCollisionKey`, plus the
  near-identical groups in `gloss_meaning_groups` where they exist
  ([GLOSS_CONFUSABILITY.md](./GLOSS_CONFUSABILITY.md)).
- **Both players see the same dd**, the default sense, not each learner's own `selectedSense`.
  Otherwise the two would play different puzzles and the collision guard could not hold.
- "Easiest" = lowest difficulty level, then highest `frequencyScore`, discoverable rows only.

### Marks and minute points

- **Track:** always `reading` ([MASTERY_REWORK.md](./MASTERY_REWORK.md) § 1a).
- **Correct match** → a correct mark on that word. **Wrong drop** → an incorrect mark on the
  **Chinese word it was dropped on**, the rule Match Speed already uses
  ([MATCH_SPEED_GAME.md](./MATCH_SPEED_GAME.md)).
- A player can match the same word twice in a duel. The second mark falls inside the cooldown and is
  not recorded: the app-wide rule, no special handling.
- **Words the player has no card for** are marked too. Their first mark creates a hidden
  **`'tracked'`** row (migration 203, [PROVISIONAL_CARDS.md](./PROVISIONAL_CARDS.md) § 2 "Tracked
  rows"): it holds the progress, stays out of the player's decks, and is promoted in place with its
  marks if they later sort the word. No new tables or columns.
  - `'tracked'`, not `'provisional'`: nothing was lent to reach a card baseline, and a provisional
    row would be re-lent to the player later.
  - Create the row on the first mark, not when the duel starts, so unplayed words leave nothing behind.
  - Marks go through `FlashcardMarkService.applyMark`, which takes a card id, so the row must exist
    first: `LaunchDuelDAL.ensureWordCard` → `server/dal/shared/trackedRows.ts` →
    `ensureTrackedRows`, shared with the writing deck's character rows.
- Minute points are earned only while a duel is running, not in the queue or lobby (Imposter's rule).

### Overtime

- A batch is **6 words** *(tune)*. The dd queue may draw from the whole batch as soon as it opens,
  including words that have not dropped yet, so a new dd does not point at the newest word.
- **Proposed** growth *(tune)*: each overtime spawn starts 6% bigger than the one before, and each
  match adds 8% to that word.
- Growth applies when a word lands or spawns, never while it is stuck, so a resting word cannot
  swell into its neighbours or over the line.
- Overtime words despawn on their 4th match like any other.

---

## 6. Reading only

Pinyin is never shown, in the draft or the duel, and is not in the snapshots the server sends. There
is one queue and no setting. Memory Map likewise never shows pinyin on its field.

**Sticker scene:** the whole page holds the lock (`useLockStickerScene`), so an earned sticker waits
until the player leaves Launch ([CALENDAR_STICKERS.md](./CALENDAR_STICKERS.md) § 3a).

---

## 7. Finding an opponent

### Matchmaking

- One live queue. It pairs the two longest-waiting players of the **same level**.
- The level match is exact and **never widens** with waiting; a player with no equal gets a bot. This
  is simpler than Imposter's matchmaking (`allowedLevelGap`, `formRooms`), which widens to any level
  and fills 7 seats, so neither function is reused.
- The 6 levels are 6 separate pools, so many early duels will be against bots.
- Two players who have blocked each other are never paired.

### Bots

- A bot takes the empty seat after **20 s** *(tune, proposed)*, at the player's level, under an ordinary name from the
  Arena's filler pool, as Imposter does. Nothing tells the player.
- Bots serve the queue only: there is no "play with a bot" button.
- A bot must look human: reading time before each match, some wrong drops, speed scaled to the level.

### Not in this version

Friend and direct challenges. A duel needs both players at the same moment, so they would also need
online presence or push notifications, and the app has neither.

---

## 8. Keeping two phones in agreement

**The server owns the duel.** A client sends only what the player did (grabbed, trashed, dropped this
dd on that word, dismissed). The server decides the result and tells both.

- **Flights are computed, not streamed.** At launch the server picks the angle, works out the whole
  path with its bounces and landing, and sends it. Both phones play the same animation from that one
  message. If the board changes under a flight, the server sends a corrected path from that moment.
- Nothing is aimed and the angle is random, so ordinary network delay is not noticeable. The
  launching phone can lift the word at once while it waits for the path.
- Two actions on the same word are settled by arrival order on the server.

### Geometry: a constraint on "Memory Map style"

Memory Map packs words by each character's **measured ink**, in the learner's own font, on their own
device (`src/games/memory-map/glyphShapes.ts`). That cannot be used here as it is:

- two phones with different fonts would disagree about where a word lands; and
- each player sees their own side at the bottom, so one phone's field is turned 180°. Characters must
  stay upright on both, and upright ink does not match a half-turned ink shape.

**Built as:** collide on one **plain box per word** (characters × font size, `launchWordBox`), which is identical after
a half turn. The look stays Memory Map's (bare bold ink, tilted, no tile, coloured ring for states).
The cost is slightly looser packing: words touch box to box, not ink to ink.

---

## 9. Leaving, pausing and phone behaviour

- **One player leaves:** the duel carries on, their side stops acting, and they can return to it.
- **Both leave:** terminated after **15 s**, with no result. A bot does not count as present, so a
  player who leaves a bot duel also ends it after 15 s.
- This makes Launch an exception to the app-wide rule that backgrounding pauses every game clock
  ([GAMES_FEATURE.md](./GAMES_FEATURE.md) § "Backgrounding pauses the clock"). Backgrounding counts as leaving.
- A server restart ends every duel with no result, as in Imposter.
- **Back always goes to the Deck Tower** (`/`), from the lobby and from a duel, whatever page the Menu
  was opened over (owner, 2026-12-19).
- The page is footerless, `touchAction: "none"`, and calls `useBlockEdgeSwipe(true)`.
- Reduced motion: flights become a short fade from start to landing.

---

## 10. Layering

| Layer | Piece |
|---|---|
| Contract | `server/contracts/launchDuel.ts`: messages, snapshot, tuning constants |
| Route | `server/routes/launchDuelRoutes.ts` → `registerSocketPath` (`server/routes/socketUpgrade.ts`) |
| Controller | `LaunchDuelController`: socket auth and message validation only |
| Service | `server/services/launchDuel/LaunchDuelService.ts`: tester gate, queue, word supply, marks |
| Service internals (tested) | same folder: `LaunchDuelRoom.ts` (one duel's state machine), `physics.ts` (flight, landing, falling, connection), `words.ts`, `matchmaking.ts`, `bot.ts` (the last four pure) |
| DAL | `LaunchDuelDAL`: words at a level, words both players are learning, easiest unknown words, the mark's card |
| Client | `src/api/launchDuelSocket.ts`; `src/features/launchDuel/`: `useLaunchDuel` (socket, clock), `LaunchStage` (scales the server's units to the phone), `LaunchDraft`, `LaunchBoard` → `LaunchField` + `LaunchBench`, `LaunchCards` (lobby, intro, result), `useStageDrag` |

- **The room never polls.** Every future event has a due time, one timer is armed for the earliest,
  and `advance` plays each due event at its own time. Tests drive it with a fake clock.
- **Every server message is a full per-player snapshot**; movement is a path with absolute server
  times, so a reconnect needs no replay.
- A bench block is sent **without** its word's id, so the answer is not in the traffic.

- **Name in code: `launchDuel`**, not `launch`. "Launch" already means the app's boot scene and the
  focus lever's card launch in the Deck Tower (`src/features/deckTower/launch/`). Players still see
  "Launch".
- Flag `launchDuel`, feature testers only at first, entered from a Menu popover row: the same gates as
  Imposter.
- `LaunchWordText` draws its own ink instead of reusing `MemoryMapWord`: a plain box has no bow, and
  Launch's ring is a stack of text shadows (`launchStyles.ts` → `inkRing`), not a canvas mask.
- **Database: no new tables or columns proposed.** Duels live in memory; marks use existing
  rows (§ 5). No win/loss
  record is kept; adding one would need a table, to be confirmed first.

---

## 11. Phases and testing

Added around the two phases *(tune)*: a 3 s intro ("You vs …", words hidden) before the draft, and a
2.5 s countdown over the laid-out board before the duel.

- Tests: `server/__tests__/launchDuel.test.ts` (physics, draft, duel rules, leaving, full bot duels,
  matchmaking, service) and `src/features/launchDuel/__tests__/fieldGeometry.test.ts`.
- `LAUNCH_BOT_FILL_AFTER_MS=0` in the backend's environment skips the 20 s wait for a bot.

---

## 12. Open questions

| # | Question | Recommendation |
|---|---|---|
| Q1 | **The opponent left and your side is clear** (§ 3b, about 2% of abandoned duels): does the player who left lose at that point? | Yes; otherwise that duel never ends |

Everything else asked so far was answered 2026-12-19 and folded into § 1.

---

## 13. Code ↔ doc dependencies

The code is listed in § 10. Existing code it relies on: `server/routes/socketUpgrade.ts` →
`registerSocketPath`; `server/services/StarterPacksService.ts` → `estimateLevel`; `server/services/FlashcardMarkService.ts` →
`applyMark`; `server/dal/shared/vetTable.ts` → `VET_TRACKED_BUCKET`; `server/utils/definitions.ts` →
`ddCollisionKey`, `resolveDisplayDefinition`; `src/theme/keycapButton.ts`;
`src/minutePoints/activityPulse.ts`; `src/hooks/useBlockEdgeSwipe.ts`.

Linked from: [GAMES_FEATURE.md](./GAMES_FEATURE.md), [FEATURE_FLAGS.md](./FEATURE_FLAGS.md) § 2n,
[PROVISIONAL_CARDS.md](./PROVISIONAL_CARDS.md) § 2.
