# flp Game Breaks

> **Status: PHASE 1 DEPLOYED to PPE (2026-11-01), no migration.** The break mechanism, the
> break's card, the server `seedIds` seed and the timer-eye move are built. **Match Speed,
> Word Search, Superposition and Speed Reading are in the rotation**, so the
> **core** flp offers Match Speed and Word Search (Pinyin), the **reading** flp offers Match
> Speed (No Pinyin, zh), Word Search (No Pinyin), Speed Reading (zh; on PPE 2026-11-04)
> and Memory Map (zh; on PPE 2026-11-04), and the **writing** flp offers Superposition (zh).
> **Writing Grid is switched OFF since 2026-12-18** (`GAME_FLAGS['writing-grid']`); its adapter is kept.
> Every remaining game is in the rotation. (Bubble Match, Hydra Bubbles and Bucket Drop were
> archived 2026-11-23 — [ARCHIVED_FEATURES.md](./ARCHIVED_FEATURES.md).)

Every 15 cards in an flp session (core, reading and writing alike), the learner is
offered a **game break**: one randomly chosen game whose mark type matches the flp's
bar, played on the cards just studied (topped up from the server to the game's
baseline). The break takes a position in the card sequence: the card behind card 15 is the
**break's card** (§ 5), a normal flashcard offering the game. Swiping card 15 away reveals
it. Only Play opens the game, which takes over the whole screen; Skip sends the card off
like any other.

Related docs: [GAMES_FEATURE.md](./GAMES_FEATURE.md) (game framework; § "Routes" covers
the page/Stage split), [MATCH_SPEED_GAME.md](./MATCH_SPEED_GAME.md) (the first Stage),
[FLASHCARD_REVIEW_HISTORY_IMPLEMENTATION.md](./FLASHCARD_REVIEW_HISTORY_IMPLEMENTATION.md)
(marking), [MASTERY_REWORK.md](./MASTERY_REWORK.md) § 6 (the flp-only mark line),
[PROVISIONAL_CARDS.md](./PROVISIONAL_CARDS.md) (top-up lending),
[MASTERY_REWORK.md](./MASTERY_REWORK.md) § "The reading flp" (rflp / wflp bars),
[DECK_TOWER.md](./DECK_TOWER.md) § "Studying the tower" (the flp's one host).

The flp runs only inside the Deck Tower (`FlashcardsLearnPage`'s `tower` prop is
required), always unrestricted and always in Study Mix: there is no study mode, no
deck or collection session and no routed flp.

---

## 1. Session sequence

```
card 1 … card 14 │ card 15 │ BREAK CARD │ (game) │ card 16 … card 30 │ BREAK CARD │ (game) │ …
```

- **Counter.** `cardsSinceBreak` counts every dismiss: left, right, the wflp tap, and
  cooldown-suppressed marks. Undo takes one back. It resets to 0 when a break ends,
  **played or skipped**. The counts come from `useWorkingLoop`'s `onDismissed` /
  `onUndone` callbacks, which fire only for a dismiss that actually advanced the stack and
  an undo that actually restored a card.
- **The count persists** across Deck Tower visits, reloads and app restarts: it is stored
  in localStorage per **(user, language, world)** (`flp.breakProgress:<user>:<lang>:<world>`),
  so core, reading and writing each keep their own count. It is written on every change,
  in the form the next session resumes from (`progressToResume`):
  - studying → `cardsSinceBreak % BREAK_INTERVAL`;
  - **mid-break** (`MID_BREAK_PHASES`: the break's card is up, or the game is growing or
    mid-run) → `BREAK_INTERVAL − 1`, so the next session's first card is the last before
    the break and swiping it brings the break back — re-planned, so possibly another game;
  - from `shrinking` on (the run is over), or Skip → the break is spent, 0.

  A parked visit (`reset`) keeps the count in the same way. No user → nothing is stored;
  a missing or malformed value reads as 0. Not written while a tester's pin is honoured
  (§ 10): a pinned visit's `reset` puts the stored, pre-pin count back.
- **Break due** when `cardsSinceBreak % BREAK_INTERVAL === BREAK_INTERVAL − 1`
  (`BREAK_INTERVAL = 15`), **and** there is a candidate game (§ 3), **and** the loop
  holds ≥ 2 cards (a 1-card loop is about to run dry), **and** the card editor is
  closed. The modulo means a break missed for one of those reasons comes round a full
  interval later rather than never. While due:
  - the page passes `nextEntry: null`, `gameBreak="due"` and `breakCard` to
    `FlashCardSection`, so the break's card sits behind card 15, and the card that flies
    out keeps its own content (`outgoingEntry` — its back slot is empty, so it would
    otherwise vanish on release);
  - the game is **picked**, and its opening board **prefetched** with the loop as the
    seed (§ 4), so Play has no spinner.
- **The break is virtual** — a position in the sequence, never an element of
  `workingLoop`. The loop stays `VocabEntry[]`, and its refill, `excludeIds`, dedupe
  guard and `removeCardAndReanchor` never see it. `currentIndex` advances past card 15
  as usual, so when the break ends the front card is simply `workingLoop[currentIndex]`.

Code: `src/features/flashcards/FlashcardsLearnPage/gameBreak/useGameBreak.ts` →
`useGameBreak`, `BREAK_INTERVAL`, `MID_BREAK_PHASES`, `progressToResume`;
`gameBreak/breakProgressStore.ts` → `readBreakProgress` / `writeBreakProgress`; `useWorkingLoop.ts` → `onDismissed` / `onUndone`;
`FlashCardSection.tsx` → `gameBreak` prop, `outgoingEntry`; `FlashcardsLearnPage.tsx`
(the wiring, `breakCountersRef`).

## 2. Phases & choreography

`useGameBreak` phases: `cards → title → growing → playing → shrinking → results → skipping →
cards`. Skip goes `title → skipping → cards`. A game with no run to report (a failed load,
Leave before a deal) goes `playing → leaving → cards`.

| Moment | What moves |
|---|---|
| **card 15 dismissed** | Card 15 flies out as usual (`CARD_FLY_OUT_MS`), revealing the break's card under it. In parallel the **More Info pill fades out** (and disables): the break's card has no word for them. The flp header's buttons (the pencil, undo, the audio chip) go for the same reason; its flame stays (`TowerStudyHeader` `buttonsHidden={breakUp}`, owner 2026-12-21). |
| **title** | The break's card is on top (§ 5). The next word card is already the front slot under it, unseen and not narrated. The board and the game's code chunk have been loading since the break fell due (`useGameBreak` → `startPlan`: `adapter.prefetch` + `adapter.Stage.preload()`, `src/games/runtime/lazyWithPreload.ts`). Play waits for the prefetch to settle: the button keeps its label, disabled and greyed like every disabled tower plate (opacity 0.32, default cursor — `GameBreakCard`), and the page shows the `PawnLoader` (`FlashcardsLearnPage` → `breakPlayPending`; DECK_TOWER.md § "Loading feedback"). The wait is capped at `PLAY_WAIT_TIMEOUT_MS` (8 s, timed from the tap): an unsettled prefetch is then given up — settled with no board, as a failed one is, so the Stage deals its own — and Play is re-enabled; the next tap opens the game. A late result for a given-up plan is dropped (`prefetchGaveUpRef`). If the game's code chunk is still loading when the game opens, `GameBreakArea`'s Suspense fallback is the `PawnLoader` too. |
| **skipping** | Skip: the break's card flies off to the right, uncovering the next word card, while More Info comes back (`playBreakToolsReturn`). No swap, no rise, no mark. |
| **growing** | Play: `GameBreakArea` portals to the phone frame (`useScreenOverlayHost`), above the flp header and the footer, below a game's own popups. A white circle grows out of the screen's middle (`BREAK_AREA_MOTION.growMs`, a `transform` so the compositor runs it) until it passes the corners. The break's card holds still under it (`stackHold: "growing"`), so it goes when it is covered, not at the tap. The break's **header row** (`GameBreakChrome`: Leave, the game's name, the audio chip, the flame) is up from the first frame, at the study header's spots, and the study header steps aside (`TowerStudyHeader` `hidden={gameBreak.areaMounted}`). Its ink turns from the sky's white to the ground's dark exactly where the circle passes under each control (§ 6 "the header row"). Leave here cancels the break: the circle freezes part-way and falls away with the area (`leaving`). |
| **playing** | The Stage mounts on the finished circle: the area is white from here on, and the game IS the screen (`GameBreakFrame`). The header row is already there; only the game's content arrives, fading in (`GameFrame` / `GameCentered` under a host, `GAME_FRAME_HOST_FADE_IN_MS`; Word Search's letters at random delays, `staggerFadeIn`; Match Speed's cards at their own random delays). There is no header bar: the game sits straight on the white ground under the row. Leave on a live run ENDS it (the run reports what it managed, as a natural end does; Writing Grid left during Phase 1 keeps showing Phase 1 on the way out — `WritingGridStage` → `leftDuringArrange`); with the lent-card offer up, Leave answers "not now"; from any other phase it closes the break. The word cards behind are hidden by opacity (`FlashCardSection` → `hiddenForBreak`). |
| **shrinking** | The run ended (`FlpBreakStageProps.onRunEnded` → `finishRun`). The grow in reverse: the board holds `shrinkHoldMs`, fades to the white circle at full size (`shrinkFadeMs`), and the circle closes to the screen's middle over `growMs`. The break's card is back under it, now showing the results (§ 5b), over the next word card. Input is dead throughout: the area stops taking touches as the shrink starts, and the break's card swallows them until **results**, so a tap or swipe aimed at the card as it appears can't reach the word card under it (`BreakCardLayer.tsx` → `pointerEvents`). A lent-card offer holds this until it is answered, because the offer lives over the board. |
| **results** | The results card is on top, where the learner left off; More Info stays away. A tap or a swipe either way moves on (the header's buttons are still away; the corner plate still leaves). No mark. |
| **skipping** (after results) | A swiped card flies on from where the finger let go, a tapped one plays the writing flp's throw, and More Info comes back. Same phase as Skip, so nothing rises. |
| **leaving** | No run to report. The whole game falls away through the bottom; then the stack comes back and the page plays `playBreakReturn`: the next card rises, More Info fades up. |

- **The way out** (the flp's corner plate, `FloatingCornerPlate`) leaves the whole session, up to Play. From the grow on, the break's own header row replaces the study header (Leave, the game's name, its own audio chip and flame — § 6), so Leave is the only way out, and the narration can be changed and the minutes watched mid-game.
- **Undo:** none while a break is up. The study header draws no buttons (pencil, undo,
  audio chip) from the title card to the result card's exit (`TowerStudyHeader`
  `buttonsHidden`, keyed on `breakUp` = `phase !== "cards"`; owner 2026-12-21), so a break
  can no longer be undone back to card 15: Skip is the title card's way past it. The wflp
  has no undo.
- **Mechanism:** the flp's Web Animations API choreography in
  `src/features/flashcards/FlashcardsLearnPage/gameBreak/breakMotion.ts` — selector tables animating the CSS
  `translate` property, plus a `fade` step (opacity, to/from the element's own resting
  opacity — MoreInfoPill rests at 0.32 before the flip). An `in` step cancels any
  animation still holding its element (the break's `out` holds with fill forwards).
  No animation library.

Code: `gameBreak/breakMotion.ts` → `BREAK_AWAY`, `BREAK_RETURN`, `BREAK_TOOLS_RETURN`, `playBreakAway`,
`playBreakReturn`, `playBreakToolsReturn`, `BREAK_AREA_MOTION` (its circle's grow / shrink length and easings come from `src/utils/pageTransition.ts` → `CIRCLE_MOTION`, shared with the page-level circle transition — LEAF_NODE_PAGES.md § The circle transition), `playChoreography`;
`gameBreak/GameBreakArea.tsx`, `BreakCardLayer.tsx`; `FlashcardsLearnPage.tsx`
(`breakCardOnTop`, the `returnNonce` layout effect, `breakUp`).

## 3. Which game

The candidate set is **derived from `GAME_REGISTRY`**, never hand-listed:

1. **Has a break adapter** (`FLP_BREAK_GAMES`, § 6).
2. **Enabled** — `GAME_REGISTRY` is already filtered by `isGameEnabled`.
3. **Language** — `GameDef.languages`.
4. **Track on the flp's world** — `worldForMarkType(track) === world`, where the track is:
   - a moded game's per-mode `markType`, one candidate per matching mode;
   - otherwise `GameDef.markType`, **except** a game with `noPinyinMarkType` on a zh
     board with pinyin hidden (the reading flp) — Match Speed, which then marks `reading`. (Not expressed as `modes`, because a challenge stores both as
     `(gameId, mode: null)` in `CHALLENGE_GAMES`.) Match Speed honours it **only as a
     break**: the candidate's `markType` rides the prefetch and `MatchSpeedStage`'s
     `markType` prop; its route's pinyin chip is display-only and always marks
     `recognition` (`MATCH_SPEED_BREAK`, `MatchSpeedBreakStage`, `matchSpeedPoolRequest`).

5. **Focus mode** — in a focused world, every game except one flagged
   `FlpBreakGame.skipWhenFocused` (Memory Map). A focused break draws from everything outside
   today's set and then what remains of it (§ 4), so no game is skipped for a card count
   (`useGameBreak` → `breakFocused`, from `GET /api/focus`, read once per due break).
   [FOCUS_MODE.md](./FOCUS_MODE.md) § 5.

Routed and **break-only** games alike are candidates — Speed Reading, Memory Map, Writing
Grid and Superposition have no route at all (`isRoutedGame`, `src/games/registry.ts`) and
are exactly the rflp / wflp games. The full set:

| flp bar | Games |
|---|---|
| core | Match Speed ✓, Word Search (Pinyin) ✓ |
| reading | Match Speed (No Pinyin, zh) ✓, Word Search (No Pinyin) ✓, Speed Reading (zh) ✓, Memory Map (zh) ✓ |
| writing | Writing Grid (zh) ✓ — switched OFF since 2026-12-18 (`GAME_FLAGS['writing-grid']`), [Superposition](./SUPERPOSITION_GAME.md) (zh) ✓ |

**Pinyin follows the bar**: core shown, reading hidden (`breakShowsPinyin`).

**Pick:** uniform random, never the same (gameId, mode) as the previous break unless it
is the only option (`pickBreakCandidate`). Long and endless games are included as is;
Leave is the way out.

Code: `src/games/flpBreak/candidates.ts` → `flpBreakCandidates`, `pickBreakCandidate`,
`breakShowsPinyin`; `src/games/flpBreak/index.ts` → `flpBreakCandidatesFor`;
`src/games/types.ts` → `GameDef.noPinyinMarkType`. Tests:
`src/games/flpBreak/__tests__/candidates.test.ts`.

## 4. Which cards

- **Seed:** the ids in `workingLoop` at the moment the break falls due
  (`FlpBreakContext.seedIds`).
- **Focus mode:** the seed does not apply. A focused break sends `?flpBreak=1`
  on every pool request, and the server deals cards from outside today's set, falling back
  to the set when those run out ([FOCUS_MODE.md](./FOCUS_MODE.md) § 4a). The rest of this
  section describes an unfocused session.
- **The seed rule (2026-11-03): the game plays every loop card it can clear.** A loop
  card is dealt only when the game's mark on it COUNTS, so a correct one takes it out of
  the loop (§ 4a). `isBreakSeedPlayable` tests three things:
  - the card is not **cooling** on the game's bar (`isMarkOnCooldown`;
    FLASHCARD_REVIEW_HISTORY_IMPLEMENTATION.md § "Cooldown is a hard next-markable-at" —
    the mark gate would drop the mark);
  - the mark is not **flp-only** (`isFlpOnlyMark`, core pbh ≥ 6 — same);
  - the card is **under pbh 6 on the bar the game's mark lands in**
    (`BREAK_SEED_PBH_LIMIT` = `FLP_ONLY_CORE_PBH`). On core this is the flp-only line
    again. On reading and writing it is a product rule: a game mark there would still
    count, but a loop card at Comfortable or above is left for the flp to finish.

  The board fills in this order:
  1. playable seeds (each charged to its bucket's quota);
  2. fresh cards for the remaining quotas, then fresh fallback buckets;
  3. cooled cards, avoided cards, then lending (the existing ladder).

  A seed that fails the rule is **never** on the board. It is kept out of the candidate
  query too, so it cannot ride in on the cooled tier. (Until 2026-11-03 it was a
  last-resort filler, which played but recorded nothing.) Seeds go through the same
  dd / meaning-group guard as every card. The split is `partitionBreakSeeds`, shared by
  the game pool and the Word Search grid; a focused break keeps its own two-tier split
  (FOCUS_MODE.md § 4a).
- **Expected effect:** a loop card is normally off cooldown on the flp's bar (a correct
  swipe replaces it), so the board leads with the loop's Unfamiliar and Target cards and
  tops up from outside it.
- **Context:** `FlpBreakContext` is `{ language, world, seedIds }` — no study mode (every
  break deals the game's own Mix distribution) and no collection.
- **Board size:** Word Search always deals its compact board in a break
  (`WORD_SEARCH_BREAK_BOARD`, 7 words on 6×5 rather than 9 on 7×6 —
  [WORD_SEARCH_GAME.md](./WORD_SEARCH_GAME.md) § 5c). Writing Grid keeps its full 8 cells:
  each position is a level, so a smaller board would drop levels.
- **Writing Grid deals characters, not cards.** Its seeds are words, so a seed reaches the
  board as its characters, each marked on its own single-character row. The seed WORDS
  pass the seed rule first, on the writing bar (`parseWritingDealOptions` →
  `OnDeckVocabService.filterBreakSeedIds`); Superposition shares that filter. The ladder is
  `sampleWritingGridCharacters`: fresh seed characters, other fresh characters, cooled seed
  characters, other cooled characters, then lending when the candidates fall short of 8. A
  word's result never starts a character's own clock (WRITING_PRACTICE_REWORK.md § 3a), so a
  just-studied word's characters usually stay markable; a just-studied single-character card
  is cooling and falls to the third tier. On a focused break the seed is ignored, characters
  of the set's words take the fallback tier, and there is no lending.
- **Lending** still runs through `ensureBaseline` on the opening (full-board) request.
- **A board that cannot be dealt:** a card count can pass while the board fails (a Word Search
  grid needs short words, none inside another). An adapter's `isPlayable` reports that
  off the prefetch, and `useGameBreak` → `startPlan` picks another candidate. With none left,
  the break is off until the next card (`abandoned`); if the break's card is already up, it
  leaves as Skip does. A prefetch that FAILED is different: the Stage fetches its own board.

| Endpoint | `seedIds` |
|---|---|
| `GET /api/onDeck/gamePool` (Match Speed, Speed Reading) | **built** — capped at 40 ids (`MAX_SEED_IDS`); replaced by the remaining focus set on a focused break |
| `GET /api/onDeck/wordSearchGrid` | **built** — same cap and tiers; seeds over 4 characters are dropped (the grid cannot place them). Every break adds `board=compact` |
| `GET /api/memoryMap` (Memory Map) | **never** — the break opens the learner's own map and its saved run, not a dealt board (§ 4b) |
| `GET /api/writingGrid/deal`, `GET /api/superposition/deal` | **built** — same cap; the seed words pass the seed rule, then reach the board as their characters. `?flpBreak=1` is sent on every break |

Code: `server/controllers/OnDeckVocabController.ts` → `getGamePool` (`seedIds`,
`MAX_SEED_IDS`); `server/services/OnDeckVocabService.ts` → `getGameVocabPool`
(`opts.seedIds`, tier 0; tier 2b on a focused break only), `partitionBreakSeeds`,
`isBreakSeedPlayable`, `BREAK_SEED_PBH_LIMIT`, `filterBreakSeedIds`, `fetchRowsByIds`,
`isCardGameEligible`;
`src/api/gamePool.ts` → `GamePoolRequest.seedIds`, `gamePoolParams`;
`OnDeckVocabController.getWordSearchGrid`, `OnDeckVocabService.getWordSearchGrid` (`seedIds`);
`src/api/wordSearchGrid.ts` → `wordSearchGridParams`;
`server/controllers/WritingGridController.ts` → `deal`; `server/services/WritingGridService.ts` →
`deal`, `WritingGridDealOptions`; `server/contracts/writingGrid.ts` →
`sampleWritingGridCharacters`; `server/utils/controllerUtils.ts` → `MAX_SEED_IDS`, `parseIdCsv`.

## 4b. Memory Map plays the learner's own map

Memory Map is the one break game that is not dealt from the session. Its map is a durable
per-user slot tree with a saved run (MEMORY_MAP_GAME.md § 1, § 4), and a break opens **that
run, in whatever state it was left** (owner, 2026-11-04). So `seedIds` does not reach it: the prefetch is `GET /api/memoryMap` as is. Chinese only
(`GameDef.languages`).

- **Never on a focused break.** A focused break plays cards from outside today's set
  (§ 4), which the map cannot do. Its adapter sets `skipWhenFocused`, so the § 3 focus filter
  always drops it, a tester's pin included.

- **Five words, then out.** The break closes once `BREAK_PROMPTS` (5) prompts have resolved,
  green, orange or red alike. A skip does not count.
- **Fewer left → finish the map.** With fewer than five words uncoloured the break asks only
  those, which completes the map.
- **The next break starts again.** A break that opens on a complete saved run reshuffles it
  first (`useMemoryMapRun`). The game has no route of its own.
- **Leave** with words found reports them (results card, "Run ended"); with none it closes.
  Either way nothing is lost: every answer is already in the save, which is flushed on
  unmount.
- **Clears (§ 4a):** a recorded green on the learner's own card (`starterPackBucket` is not
  `'provisional'`; the map's words now carry it) calls `onCardCleared`.
- **Results card:** "Done!" / "Map complete!" / "Run ended", "N words found", the
  break's green / orange / red split and how much of the map is coloured. No personal best.

Code: `src/games/flpBreak/memoryMapBreak.ts` → `MEMORY_MAP_BREAK`; `MemoryMapBreakStage.tsx`;
`src/games/memory-map/MemoryMapStage.tsx` (the break's quota, `leaveBreak`, the results);
`useMemoryMapRun.ts` → `MemoryMapRunOptions`; `constants.ts` → `BREAK_PROMPTS`,
`BREAK_END_HOLD_MS`.

## 4a. Cleared cards leave the loop

A correct, recorded game mark on a loop card is the game's version of a right swipe: the
card leaves the working loop and its slot is refilled. Without it the flp dealt the same
cards straight after the game (2026-11-03).

- **Report.** Every Stage calls `onCardCleared(cardId)` off a correct, unsuppressed mark on
  a card the learner owns (§ 6). A character game passes the character's card id, so only
  a loop card that IS that single character leaves; a multi-character word stays until
  its own card is studied.
- **Hold, then settle.** `useBreakClears` reports each id to the Deck Tower at once
  (`FlpTowerHost.onGameCardCleared`, which tallies) and holds it for the loop until the
  game closes (`growing` / `playing` ends). A mark that answers after that is passed
  straight through.
- **Remove, then refill.** `useWorkingLoop` → `replaceGameCleared` drops the cleared loop
  cards at once (`removeFromLoop`: the front card stays on front, or the next survivor
  takes it), clears the undo snapshot, and asks `GET /api/onDeck/loopRefill` for that many
  replacements. They are spliced in **behind** the front card (`insertBehindFront`), so
  the cards on screen do not change under the learner. Ids not in the loop (top-up cards)
  are ignored.
- **The refill** (`OnDeckVocabController.getLoopRefill` → `OnDeckVocabService.refillWorkingLoop`)
  is the swipe refill run once per cleared card: same `getNextLibraryCardWithFallback`,
  same world / focus resolution as the loop fetch, lending on its own
  when the pool is spent — only once the session's lend switch is on (`?lend=1`,
  DECK_TOWER.md § Running out of ready cards). The one difference: the preferred band is the cleared card's
  band on the session bar *after* the game's mark, since the pre-mark band is gone by then.
  A short answer winds those slots down, as a swipe refill that came back empty does.
- **An emptied loop.** If the game cleared every loop card, `useWorkingLoop` reports
  `loading` until the refill lands, so the flp's out-of-ready-cards card does not fire in
  between (it also waits for the break to be over: `loopDry` requires the `cards` phase).

| Endpoint | Params |
|---|---|
| `GET /api/onDeck/loopRefill` | `replace` (cleared ids), `exclude` (the loop's ids), both capped at `MAX_SEED_IDS`; plus the loop's own `world` and lend switch (`workingLoopParams`) |

Code: `src/features/flashcards/FlashcardsLearnPage/gameBreak/useBreakClears.ts` →
`useBreakClears`; `useWorkingLoop.ts` → `replaceGameCleared`; `loopSplice.ts` →
`removeFromLoop`, `insertBehindFront` (tests: `__tests__/loopSplice.test.ts`);
`src/api/workingLoop.ts` → `fetchLoopRefill`; `server/controllers/OnDeckVocabController.ts`
→ `getLoopRefill`; `server/services/OnDeckVocabService.ts` → `refillWorkingLoop`;
`server/routes/onDeckRoutes.ts`.

## 5. The break's card

The break's opening is **a card in the stack**, one-sided and never swiped. It only becomes
a game when the learner taps Play.

`BreakCardLayer` holds it over the two card slots in the card frame, in the session's own
stock (`CardFaceSide`: every face is the tower card stock, cream rim and beige panel). It is a layer, not a third slot, because the slots hold `VocabEntry`s and the break
is never one (§ 1). `GameBreakCard` is its face. The game's colour is held back to two
raised objects, so the card still reads as one of the deck's:

- the **glyph token** (`GameDef.glyph`): a thick slab built like a tower plate, its face
  `RAMP[hue].mid`, its wall that colour shaded down;
- the game's name (`GameDef.title`);
- the adapter's **one-line rule** (`FlpBreakGame.rulesLine`) — on the adapter rather
  than `GameDef`, so copy exists only for games that can actually be offered;
- **Skip** (a cream plate) and **Play** (a plate in the game's hue): `towerPlateSx`, so
  their edge is their wall, with no `COLORS.border` outline (TOWER_STYLE_SHIFT.md).

The hint pawn speaks for the front word card, which is the card under the break's, so
over the break's card it stays in its corner with no bubble. **Play** throws it off the
left edge (`HintPawn` → `away`, `FlashcardsLearnPage.tsx` → `PAWN_AWAY_PHASES`), and it
slides back in once the cards return. Skip leaves it where it is (HINT_PAWN.md § Game
breaks).

It behaves as a card in the session too: undo works on it (`stackIsCards`), and the back
arrow leaves the session from it as from any card. Leaving that way drops the break, and the next visit counts its own interval.

While a flip leaves the front card edge-on, the card's content blanks as a back word card's
does, so the game isn't given away early.

**A sideways game turns the title card** (not the results card, § 5b). An adapter with `sideways: true` (Speed Reading, the
one landscape game) turns the whole face 90°, Skip and Play included, the same way the
game's own `useSidewaysStage` does. The learner turns the phone before Play, so they are
already holding it the game's way when it opens. `SidewaysCardFace` wraps the face and
reuses that hook, so the card follows the game's rule: rotate while the box is taller than
wide. Turned, the Skip / Play row is capped (`SIDEWAYS_ACTIONS_MAX_PX`) so the plates
don't stretch along the card's long side. The swipe and tap handling in `BreakCardLayer`
sit outside the turned box and are unchanged.

Code: `gameBreak/BreakCardLayer.tsx`, `gameBreak/GameBreakCard.tsx`,
`gameBreak/SidewaysCardFace.tsx`; `FlashCardSection.tsx` → `breakCard`, `onBreakCardGone`;
`src/games/flpBreak/types.ts` → `FlpBreakGame.sideways`.

### 5b. The results card

After a run the same layer returns as `GameBreakResultCard`. From top to bottom:

- **Header**: the game's token (`GameBreakToken`, the title card's slab cut small), its name
  and the run's heading ("Done!", `FINISHED_RUN_TITLE`), so the two cards read as a pair.
- **Finished run** (`tiers` set): the time as the headline, the personal best line, the game's
  optional `note` (Memory Map's whole-map clear) and the rank meters (`RunTierMeters`,
  [GAMES_FEATURE.md](./GAMES_FEATURE.md) § Run tiers). `score` and `details` are not shown.
- **Unfinished run** (`tiers` null: left early, out of cards): "Run ended" / "Out of cards",
  then `score` and `details`. Never a personal best, in any game.
- **"Worth another look"** (`ReviewWordList`, up to four words then "+N more"), hidden when
  `reviewWords` is empty. What each game reports:

| Game | `reviewWords` |
|---|---|
| Match Speed, Speed Reading | words answered wrong |
| Memory Map | this break's orange and red words |
| Writing Grid | characters that were ever ✗ |
| Word Search | words hinted, or not found when left early |
| Superposition | words hinted, or not built when left early |

- **Cards-seen milestone**: "50 cards seen today!" on its own line above Continue, finished
  run or not. The row is always reserved, since `useCardsSeenMilestone` re-reads the count as
  the card lands. It is not the stack's `CardsSeenMilestoneBurst`, whose centred label would
  cover the results. A milestone reached on the card that OPENED the break celebrates over
  the stack first instead. See [DECK_TOWER.md](./DECK_TOWER.md) § "Cards seen today".
- **Continue**: a plate in the game's hue. It has no handler; the tap bubbles to
  `BreakCardLayer`, so a tap or a swipe anywhere on the card works too.

**The personal best line** never repeats the run's time: "Personal best 0:42", or a "New
best!" pill with "12s faster than 0:54", or "First finish: the one to beat" (no pill). Its
row keeps its height until the server's verdict arrives, so nothing moves.

**Confetti** is one burst, once the card has landed (`landed`, `gameBreak.phase ===
"results"`), and only for a strong run (`isStrongRun`: every graded axis at Great or better),
a beaten personal best, a game's own `celebrate` (Memory Map's "Map complete!") or a
cards-seen milestone.

Code: `GameBreakResultCard.tsx`, `GameBreakToken.tsx`, `FlashcardsLearnPage.tsx` →
`breakCardLanded`, `cardsSeen.breakMilestone`; `src/games/shared/` → `RunTierMeters.tsx`,
`PersonalBestLine.tsx`, `personalBestVerdict.ts`, `ReviewWordList.tsx`, `useReviewWords.ts`.

There is no game end popup in a break, so no Play Again and no cleanup board.

`FlpBreakResults` is display strings, the `tiers` value (`RunTiers | null`) and the review
words, so the card needs no change per game. The results
card is always upright, in one column, including after a sideways game (Speed Reading) whose
title card was turned: the run is over and the cards that follow are upright. Its
`personalBest` is a promise because the server's verdict can land after the Stage has
unmounted; the line appears when it settles.

`BreakCardLayer` takes the swipe through `useSwipeCommit` (`CARD_DISMISS_THRESHOLD_VW`, or a
flick), in `paint` mode so a drag re-renders nothing. A tap (`wasDrag()` false) plays the
writing flp's "grab and throw" to the right, the same motion through the Web Animations API
(`cardThrow.ts` → `cardThrowSteps`). Neither carries a wash or records a mark.

A Stage reports from its run-ended path, not from each way a run can end, so a natural end,
Leave and running out of cards all land here.

Code: `gameBreak/GameBreakResultCard.tsx`, `src/games/shared/RunTierMeters.tsx`, `BreakCardLayer.tsx`, `GameBreakArea.tsx` (the shrink);
`cardThrow.ts` → `cardThrowSteps`;
`useGameBreak.ts` → `finishRun`, `finishShrink`, `results`; `src/games/flpBreak/types.ts` →
`FlpBreakResults`; `MatchSpeedStage.tsx` → `onRunEnded`, `sortOfferPending`;
`src/components/ProvisionalSortOffer.tsx` → `onNothingToOffer`.

### 5a. Per-game settings during a break

Not read from the learner's standalone settings:

| Setting | Value |
|---|---|
| **Pinyin** | Follows the flp bar (§ 3), passed as `FlpBreakCandidate.showPinyin`. |
| **Other games** | The game's defaults. |

## 6. Embedding games: page + Stage

A break-capable game is split into:

- **its page** (the route, routed games only; not mounted while the `standaloneGames` flag is off, which since 2026-11-06 makes the break the only live host) — `GameLeafPage` (header, accent ground,
  `useThemeColor`), `usePageTitle`, `useBlockEdgeSwipe(true)`, the hub's launch `state`,
  header controls, and where "Back to Games" goes.
- **its Stage** — the run: phase machine, card supply (it keeps its own fetching and
  top-ups), marks, timers, `useBackgroundPause` (auto-resuming, no resume screen), the challenge
  round, sense and dd rules, and its results card. It renders inside a **host-injected
  `Frame`** (`GameStageFrameProps`). A routed game's Stage (Match Speed, Word Search)
  branches on `host: GameStageHost` only for: the opening board (a break seeds
  it and may hand over the prefetched pool), the way out (page Back = `useGameBack` with the
  challenge confirm; break Leave = end the live run, else close), and the results actions
  (Play Again on the page only). A **break-only** game's Stage (Speed Reading, Memory Map,
  Writing Grid, Superposition) has no page and no `host` prop: the break is its one host.

The flp side is an **adapter** per game (`FlpBreakGame`, `src/games/flpBreak/`):
`rulesLine`, `prefetch(candidate, context)`, an optional `isPlayable(prefetched)` (§ 4), an optional
`skipWhenFocused` for a game that cannot keep to a focused break's cards (§ 3), and a lazy
`Stage` taking `FlpBreakStageProps` (`candidate`, `context`, `prefetched`, `Frame`,
`onDone`, `onRunEnded`, `onCardCleared`). `onRunEnded` replaces the game's end card in a
break (§ 5b). `onCardCleared(cardId)` fires off a mark's response for a correct,
recorded mark on an owned card; a tower-hosted flp tallies them and the tower drops by the
lot in one zoom when the game ends (DECK_TOWER.md § "Studying the tower"), and every flp
takes the card out of its working loop (§ 4a). A new Stage must call it from its mark path,
or its cards stay on the tower until the climb-out and come straight back in the flp. It must
also skip a card stamped `outsideFocus` (a focused break's off-set card, which was never on
the tower), and send `flpBreak` on every pool request (FOCUS_MODE.md § 4a). Writing Grid's and
Superposition's marks land on character rows, so only a character in the learner's
writing deck (`WritingGridCharacter.ownCard`: a character of one of their sorted words,
whether its own row is sorted or hidden — `WritingGridDAL.findCandidateCharacters`)
calls it. That is the same set the writing tower counts and the writing flp deals
(`server/dal/shared/writingDeck.ts`). A character reached only through a lent word does
not. (Until 2026-11-22 `ownCard` meant "the row is sorted", so a break marked hidden deck
characters without clearing them, and they repeated in the loop on cooldown —
WRITING_PRACTICE_REWORK.md § 4.) A game joins the rotation by getting an entry in `FLP_BREAK_GAMES`.

The break's screen is split between the AREA and the game:

- **the header row belongs to the area** (`GameBreakChrome`, rendered by `GameBreakArea`
  over the body, z 6). It is the study header's row redrawn at the same spots
  (`src/components/pageHeaderSizing.ts`: `TOWER_STUDY_BACK_ARROW_TOP_PX`,
  `DENSE_HEADER_PAD_TOP_PX` + `TOWER_STUDY_ROW_PX`, `DENSE_HEADER_PAD_X_PX`,
  `DENSE_HEADER_RIGHT_GAP_PX`): **Leave** (the back arrow, an invisible 8px tap margin), the
  game's name beside it in the `dense` header's type (`candidate.game.title`; not part of the
  button, so a mis-tap cannot end a run), then on the right the game's own controls (a slot),
  the **audio chip** and the **flame** in the corner. It mounts with the area, so it is on
  screen from the grow's first frame, before any Stage exists; the study header is hidden
  meanwhile (`TowerStudyHeader` `hidden={gameBreak.areaMounted}` — `visibility`, so nothing
  under it moves). For a sideways game the row turns with it (`useSidewaysStage`).
  - **The ink swap.** Through the grow the row sits on the sky and the circle reaches the top
    corners last, so the arrow, the title and the chip are drawn twice in one grid cell: a
    white copy, and a dark copy clipped to the circle (`clip-path: circle()` centred on the
    area's centre, converted into each copy's own box, animated with the circle's duration and
    easing — `circleCoverDiameter`, `BREAK_AREA_MOTION`). Each control turns dark where the
    white arrives under it; the shrink plays it backwards; a Leave mid-grow freezes it with the
    circle. Clip-path clips hit-testing too, so a tap lands on whichever copy is showing.
  - **The flame is drawn once** (one indicator on screen; the minute clock itself runs once in
    `MinutePointsProvider`, so a copy would no longer double-count). It reads the same on sky and on white, so it needs no swap; and the study header (with its
    flame) is hidden for exactly the phases the row is mounted, switched in one render.
  - **What Leave does** (`gameBreakHost.ts`): while a Stage is mounted, the Stage's own
    `onExitRequest`, handed up by `GameBreakFrame` (`registerExit`); with none mounted (the
    grow, the Stage's lazy load) it ends the break (`beginLeave`, which takes `growing` to
    `leaving`).
  - **The audio chip** shows unless the adapter hides it (`FlpBreakGame.hidesAudioChip`): an
    adapter call, because the row exists before the Stage does. Every break game's countdown
    beeps, so Writing Grid shows it too (2026-11-10). It wears the default `outlined` pill
    (`outlinedChipSx`), not the study header's taller `boxed` skin (2026-12-21).
  - **A game control that belongs in the row** goes in `GameFrame`'s `exitRowTrailing`, which
    portals into the row's slot just left of the chip (`GameFrameHost.trailingSlot`) and fades in
    with the game, at the boxed height (`boxedChipSx`, `HEADER_OUTLINED_BTN_PX`): Writing Grid's
    phase label. (Superposition's hint button was here until 2026-12-21; it now sits in the
    game's tray.)
  - The row passes presses through; only its controls take them. It paints above the game, so
    the countdown's z 5 input shield (`GameCountdown`) stays under Leave and the chip, while the
    count's dim (portaled above the area) covers the row too.
- **the game is almost nothing else.** Its `Frame` is `GameBreakFrame` (`gameBreakFrameFor(hue)`,
  memoized per hue so a re-render never remounts the Stage), which provides
  `GameFrameHostContext` (`src/games/shared/gameFrameExit.ts`) to every `GameFrame` inside:
  - **no panel** — a hosted `GameFrame` drops its inset, corner and line, and the area's white
    is the ground; a new game's Stage needs no change for this;
  - **no header bar** — a hosted `GameTimer` / `GameHud` drops its tint and hairline, so the
    clock sits straight on the ground. The area's own spacer clears the status bar
    (`.flp-game-break__status-spacer`), so the row and everything pinned to the body's corners
    (the end popup's puck) clear it. `title` and `headerRight` are ignored (the row is the area's);
  - **the content fades in** — a hosted `GameFrame`, its row controls and `GameCentered` arrive
    over `GAME_FRAME_HOST_FADE_IN_MS` (250ms), since the row was already up. Word Search's letters
    each arrive at a random delay (`src/games/shared/staggerFadeIn.ts`, within 400ms, 200ms each);
    Match Speed's cards already did (`MatchSpeedCard` → `match-speed-fade-in`, within
    `FADE_IN_MAX_DELAY_MS`);
  - **clearance** — Match Speed, Word Search and Writing Grid have no top strip: each keeps
    `GAME_FRAME_EXIT_CLEARANCE_PX` (the row's bottom edge) clear above its content.
    ⚠️ A strip with its own content at the left edge (a HUD's first label, `GameTimer`'s eye)
    collides with Leave; such a game must make room before it gets an adapter;
  - the game's **hue** reaches the game's own parts through `GameSurfaceContext` provided
    directly — never `GameSurfaceProvider`, whose `useThemeColor` would repaint the browser
    chrome.

The area holds `useBlockEdgeSwipe(true)` from the grow on.

This is not a generic game shell (GAMES_FEATURE.md still holds: each game owns its
page and its Stage).

| # | Game | Stage | Adapter |
|---|---|---|---|
| 1 | Match Speed | ✓ `MatchSpeedStage` | ✓ `MATCH_SPEED_BREAK` |
| 2 | Word Search | ✓ `WordSearchStage` | ✓ `WORD_SEARCH_BREAK` |
| 3 | Speed Reading | ✓ `SpeedReadingStage` | ✓ `SPEED_READING_BREAK` (`sideways`) |
| 4 | Writing Grid | ✓ `WritingGridStage` | ✓ `WRITING_GRID_BREAK` |
| 5 | Memory Map | ✓ `MemoryMapStage` | ✓ `MEMORY_MAP_BREAK` (own map, no seed — § 4b) |
| 6 | Superposition | ✓ `SuperpositionStage` | ✓ `SUPERPOSITION_BREAK` |

Code: `src/games/types.ts` → `GameStageHost`, `GameStageFrameProps`;
`src/games/flpBreak/types.ts` → `FlpBreakGame`, `FlpBreakContext`,
`FlpBreakCandidate`, `FlpBreakStageProps`; `src/games/flpBreak/index.ts` →
`FLP_BREAK_GAMES`, `flpBreakGameFor`; `src/games/flpBreak/matchSpeedBreak.ts`,
`MatchSpeedBreakStage.tsx`; `src/games/match-speed/MatchSpeedStage.tsx`,
`MatchSpeedPage.tsx`, `poolRequest.ts` → `matchSpeedPoolRequest`;
`src/games/flpBreak/wordSearchBreak.ts`, `WordSearchBreakStage.tsx`;
`src/games/word-search/WordSearchStage.tsx`, `WordSearchPage.tsx`, `gridRequest.ts`;
`src/games/flpBreak/writingGridBreak.ts`, `WritingGridBreakStage.tsx`;
`src/games/flpBreak/speedReadingBreak.ts`, `SpeedReadingBreakStage.tsx`;
`src/games/speed-reading/SpeedReadingStage.tsx`, `poolRequest.ts`;
`src/games/flpBreak/memoryMapBreak.ts`, `MemoryMapBreakStage.tsx`;
`src/games/memory-map/MemoryMapStage.tsx`;
`src/games/writing-grid/WritingGridStage.tsx`;
`src/features/flashcards/FlashcardsLearnPage/gameBreak/GameBreakFrame.tsx`, `GameBreakChrome.tsx`,
`gameBreakHost.ts`, `GameBreakArea.tsx`;
`src/games/shared/gameFrameExit.ts` → `GameFrameHostContext`; `GameFrame.tsx` →
`GameFrame` (`exitRowTrailing`, the host fade); `src/games/shared/staggerFadeIn.ts`;
`src/games/runtime/lazyWithPreload.ts`.

## 7. Timer eye on the left (all games)

`TimerEyeToggle` (inside `GameTimer`, `src/games/shared/GameFrame.tsx`) is always pinned
to the **left** edge of the timer strip, in both states, so it never moves under the
thumb. That is the edge a break's Leave arrow takes (§ 6), so a game with the eye needs
room made before it can be a break. `GameTimer`'s corner
slot moved to the right to make room: it is `trailing` (top-right). No game draws
`GameTimer` today: Writing Grid dropped its visible clock on 2026-11-01, and Word Search shows
no clock (WORD_SEARCH_GAME.md § 5).

Code: `src/games/shared/TimerEyeToggle.tsx`, `GameFrame.tsx` → `GameTimer`
(`trailing`). Docs: WRITING_PRACTICE_REWORK.md § 2.

## 8. Layering

| Layer | Piece | Location |
|---|---|---|
| Client feature (flp) | `useGameBreak` — counter, due flag, pick, prefetch, phases | `src/features/flashcards/FlashcardsLearnPage/gameBreak/useGameBreak.ts` |
| Client feature (flp) | `BreakCardLayer` + `GameBreakCard` — the break's card in the stack | `…/gameBreak/BreakCardLayer.tsx`, `GameBreakCard.tsx` |
| Client feature (flp) | `GameBreakArea` — the full-screen layer; grow and shrink circle, status-bar spacer, Stage host, Leave's handler (`GameBreakHostContext`) | `…/gameBreak/GameBreakArea.tsx`, `gameBreakHost.ts` |
| Client feature (flp) | `GameBreakChrome` — the header row (Leave, title, audio chip, flame, game-control slot) and its ink swap | `…/gameBreak/GameBreakChrome.tsx` |
| Client feature (flp) | `GameBreakResultCard` — the results face of the break's card | `…/gameBreak/GameBreakResultCard.tsx` |
| Client feature (flp) | `GameBreakFrame` — hue + host contexts for the Stage; hands the Stage's `onExitRequest` up to the row | `…/gameBreak/GameBreakFrame.tsx` |
| Games engine | `GameFrame` under a host: no panel, content fade-in, `exitRowTrailing` portal; `GameFrameHostContext` | `src/games/shared/GameFrame.tsx`, `gameFrameExit.ts` |
| Games engine | `lazyWithPreload` (Stage chunk preload), `staggerFadeIn` (cell arrival) | `src/games/runtime/lazyWithPreload.ts`, `src/games/shared/staggerFadeIn.ts` |
| Client feature (flp) | Break choreography tables | `src/features/flashcards/FlashcardsLearnPage/gameBreak/breakMotion.ts` |
| Games engine | Stage host contract, `noPinyinMarkType` | `src/games/types.ts`, `src/games/registry.ts` |
| Games engine | Adapters, candidate derivation, pick | `src/games/flpBreak/` |
| Games engine | `<X>Stage` per game | `src/games/<game>/` |
| API client | `seedIds` on the pool, grid and deal requests | `src/api/gamePool.ts`, `src/api/wordSearchGrid.ts`, `src/api/writingGrid.ts` |
| Server | `seedIds` partition + fill tiers | `OnDeckVocabController.getGamePool` / `getWordSearchGrid`, `OnDeckVocabService.getGameVocabPool` / `getWordSearchGrid`, `WritingGridController.deal`, `WritingGridService.deal` |

Direction: `features/flashcards` imports `src/games` (engine), never the reverse
(docs/FRONTEND_LAYERING.md). No new tables or columns.

## 9. Decision log (2026-10-18)

- The break is a virtual position, not a loop element (§ 1).
- Back leaves the whole session, even mid-break (§ 2).
- No browser-chrome repaint during a break (§ 6).
- One game-markable rule (cooling OR pbh ≥ 6): swapped out server-side, used only as
  a fallback (§ 4).
- The top-up honoured the flp study mode (§ 4) — moot since the study modes were removed
  (2026-11-04); every break deals the game's own Mix distribution.
- Play waits for the board prefetched while card 15 was up. That prefetch belongs to its
  plan (`PlannedBreak.id`), not to the `due` effect's lifetime — the swipe that opens the
  break is what ends `due`. The wait is capped at `PLAY_WAIT_TIMEOUT_MS` (2026-11-23):
  past it Play is re-enabled and the plan proceeds without the prefetched board, so a hung
  request can no longer leave Play disabled for good.
- Pinyin follows the bar (§ 5a).
- The break's card names the game only; it has no "Game break" label, medal targets or
  personal best, so it fits a smaller space (§ 5, changed 2026-10-31).
- Long / endless games are included as is; Leave ends them (§ 3).
- The timer eye sits on the left in every game (§ 7).
- **2026-10-31:** the break opens as a normal flashcard behind card 10, in the Deck Tower
  style, one-sided, with Skip / Play buttons and no swipe (§ 2, § 5).
- **2026-10-31:** on Play a white circle grows from the screen's middle into the game, which
  takes the whole screen: no game area, the flp header covered, and the clock straight on the
  ground with no header of its own (§ 2, § 6). This replaced the card-shaped play panel on the flp's ground. Match Speed
  went back to its bento look (white cards, ink clock, dark countdown scrim), on its route too.

- **2026-11-01:** a tower session's Word Search break plays a 6×5, 7-word board (§ 4); every
  break since 2026-11-04, when the flp became tower-only.

- **2026-11-03:** the seed rule: a break deals every loop card whose game mark would count
  and that is under pbh 6 on the game's bar, on every bar; a loop card that fails is never
  on the board (it used to be a last-resort filler). A correct game mark takes the card
  out of the loop, refilled in one request when the game closes (§ 4, § 4a).

- **2026-11-04:** Speed Reading joined the reading flp's rotation on its full 20-round run.
  Its break card and results card turn 90° with the game, buttons included (§ 5, § 5b). Its
  live clock was dropped on both hosts to match the other games; the time shows on the
  results only (SPEED_READING_GAME.md § Screen layout).

- **2026-11-04:** Memory Map joined the reading flp's rotation. It opens the learner's own
  map and saved run, asks for 5 words (or what is left, finishing the map), and the next
  break after a finish starts the map again (§ 4b).

- **2026-11-01:** Bucket Drop's adapter was built on its full 20-word board, then taken out of
  the rotation the same day. (The game was archived 2026-11-23.)

- **2026-11-01:** Writing Grid joined the rotation as the writing flp's game, on its full
  8-cell board. A break's Leave ends the run with no confirm, as in every other game, and
  only a learner's own single-character card comes off the tower (§ 4, § 6).

- **2026-11-10:** `BREAK_INTERVAL` went from 10 to 15: breaks came round too often (§ 1).

- **2026-11-22:** the count toward the next break persists per (user, language, world) in
  localStorage instead of starting over each visit; a session left mid-break resumes one
  card before it (§ 1 "The count persists").

- **2026-10-31:** a run's end card became the reverse of the grow: the game closes back onto
  the break's card, which shows the results and is swiped away (§ 2, § 5b). The fall remains
  only for a game with no run to report.

## 10. Forced breaks (feature testers)

The Deck Tower's `ForcedBreakPicker` ([DECK_TOWER.md](./DECK_TOWER.md) § "Forced game
breaks") pins one candidate per world. While a studied tower session of that world has a
pin, `useGameBreak` (`forcedKey`):

- **opens the visit on the break's card**, with no card swiped: a tap on the tower lands on
  the game card (`forcedOpeningSpentRef`). The break's card is up once the plan is, before
  the board has landed, and Play waits for the board as usual. Once per visit: the opening is
  spent when it shows or when a card is swiped first, and it comes back on the next visit
  (`reset`), whatever the persisted count (§ 1). The first word card is under it, so Skip lands there;
- falls **due on every card** after that, not every `BREAK_INTERVAL` cards. The other due
  gates still apply: no card editor, and at least 2 cards in the loop;
- **plans the pinned game** instead of a random pick. The focus rule of § 3 still applies,
  so a pinned game the break's cards cannot fill is skipped;
- ignores a pin that is not a candidate here (no adapter, or set in another language).

A parked session reads no pin, so nothing plans or prefetches a break for a session
nobody is looking at.

Code: `gameBreak/forcedBreak.ts` → `setForcedBreak`, `useForcedBreak`;
`gameBreak/useGameBreak.ts` → `forcedKey`; `FlashcardsLearnPage.tsx` → `forcedBreakKey`.
