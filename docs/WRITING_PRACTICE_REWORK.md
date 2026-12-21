# Writing Practice Rework (8 levels, Writing Grid game, writing flp, personal bests)

**STATUS: DEPLOYED TO PPE (2026-10-04).** Migrations **170**
(per-character writing mastery + a one-off reset of every writing mark), **171**
(`game_personal_bests`) and **172** (stars keyed by level number + a wipe of every star)
are applied on dev and PPE, in one `migrate.sh` pass **before** the container rebuild:
every vet read calls `compute_writing_mastery`, so new code on the old schema would 500
every card read. The pre-wipe data (writing tracks + stars) is kept on PPE in
`~/backups/pre170-*`. Not yet verified in a browser.

Parent doc: [PRACTICE_WRITING.md](./PRACTICE_WRITING.md) (the drill's UX). Related:
[HANDWRITING_RECOGNITION.md](./HANDWRITING_RECOGNITION.md) (top-1 grading, Hanzi Writer
guide), [DECK_TOWER.md](./DECK_TOWER.md) (the writing world hosts the writing flp, whose
game breaks are the Writing Grid and Superposition), [MASTERY_REWORK.md](./MASTERY_REWORK.md) (the
writing bar), [PROVISIONAL_CARDS.md](./PROVISIONAL_CARDS.md) (hidden character rows).

| § | Piece | Where |
|---|---|---|
| 1 | Eight levels | `src/components/handwriting/` |
| 2 | Writing Grid game | `src/games/writing-grid/`, `server/services/WritingGridService.ts` |
| 2a | Personal bests (every game but Memory Map) | `game_personal_bests`, `src/games/shared/usePersonalBest.ts` |
| 3 | Writing flp (single characters) | `?world=writing`, `FlashcardsLearnPage/useWritingFlashcard.tsx` + `WritingCardFace.tsx` |
| 3a | Writing mastery lives on characters | migration 170, `FlashcardMarkService.applyWritingResult` |
| 3b | Source words | `FlashcardsLearnPage/WritingSourceWords.tsx`, `VocabEntryDAL.findWritingSourceWordsForCharacters` |
| 3d | The writing deck (what the flp deals and counts) | `server/dal/shared/writingDeck.ts` |

---

## 1. Eight levels

The level list is the shared contract `server/contracts/writingLevels.ts` → `WRITING_LEVELS`
(number, `mode`, name). `mode` is the identifier the client's behaviour table keys on.

**Stars are keyed by level NUMBER** (migration **172**): `writing_practice_completions.level`
is `SMALLINT` with `CHECK (level BETWEEN 1 AND 8)`, so a star belongs to the position the
learner sees and a reshuffle of modes can never strand one. Until 172 it stored the mode
name (`VARCHAR(16)`, migration 81), which had already left rows for long-gone modes
(`flash`, `peek`, `solo`) on dev. 172 **erased every star** rather than translating them,
so everyone restarts on the current list. The stars badge counts up to 8.

**2026-10-04 reshuffle:** `watch` (old Level 2, the stroke order played once + Replay) was
removed, **Trace moved from 1 to 2**, and **Snap** became Level 1.

| Level | `mode` | Guide | Button | Drawing |
|---|---|---|---|---|
| 1 | `snap` | persistent outline; only the **next** stroke animates, on repeat (`--faint`) | — | always — a stroke that matches the next expected stroke **snaps** into the printed stroke shape (in ink); a miss turns red and fades out ([PRACTICE_WRITING.md § Snap](./PRACTICE_WRITING.md)) |
| 2 | `trace` | persistent outline + looped stroke order | — | always |
| 3 | `walkthrough` | outline flashes 1.5s on entry | **Show** — 1.5s flash, 6s cooldown from press | locked while visible — except a stroke during the **entry** flash ends it early and draws |
| 4 | `sections` ("Sections") | a **⅓ window** (a wedge meeting at the centre covering ⅓ of the square), first shown on entry starting at the top-left corner, stays up; each Next slides it **⅙** clockwise, so there are 6 windows and consecutive ones overlap by half (`regions: { positions: 6, span: 2 }`; was `thirds` / 3 disjoint wedges until 2026-11-22, `quarters` / 田 squares until 2026-11-08) | **Next** — slide the window ⅙, no cooldown | always |
| 5 | `memorize` | persistent outline, no timer | — | locked until the first stroke (which unlocks + hides) |
| 6 | `flash` ("Flash") | none on entry — the canvas opens **blank**; a Flash press shows the **whole** outline for **0.5s** (`flashMs: 500`), cut in and out (no fade) (was `quarters` / 4 X triangles cycled by Next until 2026-11-22, `sixths` / 6 centre wedges until 2026-11-08, `eighths` / 8 米 triangles until 2026-10-06) | **Flash** — **one press per panel open** (`button.uses: 1`), then disabled and reading **Used**; reopening a slot / the editor re-arms it (decided 2026-11-22) | always — not locked during the flash |
| 7 | `test` | none | — | always |
| 8 | `timed` | none; **`TIMED_MS_PER_STROKE` (500) × strokes**, one clock per character, started by its first stroke; Clear / Undo do not reset it | **Retry** (popup, after time-out) | until time runs out → canvas locks, what was drawn is graded |

Regions cycle clockwise from the top-left corner. 500 ms/stroke is a starting value to tune.

### Code
- `server/contracts/writingLevels.ts` — `WRITING_LEVELS`, `isWritingLevelNumber` (the
  completions allow-list, re-exported by `server/utils/writingPracticeStore.ts`),
  `modeOfLevel` / `levelOfMode`, `writingLevelForMastery`, `writingMarkCounts`,
  `TIMED_MS_PER_STROKE`.
- `src/components/handwriting/levelBehavior.ts` → `LEVEL_BEHAVIOR` (what each mode does),
  `regionClipPath` (N equal-area centre wedges, built from perimeter cut points), `WRITING_FOCUS_SIZE` (the 300px capture space).
- `src/components/handwriting/useLevelGuide.ts` → `useLevelGuide` — the guide / lock /
  assist-button state machine (`enter`, `leave`, `press`, `blockedAttempt`). It also owns the
  assist button's text and disabled state (`assistLabel`, `assistDisabled`: label, live `Ns`
  cooldown, or `USED_LABEL` once a `button.uses` cap is spent), so the hosts render it as-is.
- `levelBehavior.ts` → `levelHasGuide` — whether an editor must mount the outline at all
  (every level except Blank / Timed; true for Flash, which opens blank but flashes on press). One
  interpreter shared by the popup, the Writing Grid and the writing flp.
- `src/components/handwriting/useStrokeClock.ts` → `useStrokeClock`, `getStrokeCount`
  (stroke counts from the bundled Hanzi Writer data). Clocks are wall-clock deadlines.
- `HanziGuide` gained `loopStrokeIndex` (Snap's repeating next-stroke cue) and
  `regionClip` (a CSS `clip-path`, Sections); `WritingCanvas` gained
  `onStrokeStart` (level 8's clock starts on pointerdown), `onStrokeEnd` (a per-stroke
  keep / replace / reject verdict) and `hideCommittedInk`; `WritingStage` gained `clock`
  (the draining bar + seconds overlay, `StageClock`) and `snap` (owns the whole Snap
  mechanic). The matcher is `src/components/handwriting/strokeSnap.ts`.
- `LevelStepper.tsx` — ‹ Level N › with the name under it, a gold ★ when cleared and
  eight dots (gold = cleared, ink ring = current); replaced the four-tab bar. `embedded`
  drops its pill chrome for use as a `WritingPanel` header.
- `WritingPanel.tsx` — the one rectangle every focused surface draws in (level header,
  canvas, Clear / Undo + actions footer); its grow-from-cell / shrink-back morph is
  `useProjectionMorph.ts`, shared with `WritingSelectorPanel.tsx` (the popup's
  multi-character selector — same shell, slot grid in place of the canvas)
  ([PRACTICE_WRITING.md § The writing panel](./PRACTICE_WRITING.md#the-writing-panel-writingpanel)).
- `WritingFocusEditor.tsx` — a focused one-character `WritingPanel` (level label, guide,
  canvas, Clear / Undo, assist button, level 8 clock) over a scrim that fills its
  positioned parent; it grows out of the tapped cell (`origin` — in the Writing Grid, the cell's
  drawing area above the pinyin, `WritingGridBoard.tsx` → `cellAreaOf`, so the canvas lands on
  the cell's shadow / ink), and "tap out" shrinks it
  back, then hands the ink back with `{ clockStarted }`. Used by the Writing Grid (the
  writing flp used it too until 2026-12-21; its card cell is now written in directly, § 3).

---

## 2. Writing Grid game

> **Switched OFF since 2026-12-18** (`GAME_FLAGS['writing-grid']` in
> `server/contracts/featureFlags.ts`). The code below is intact but unreachable: the writing
> flp's breaks offer Superposition only, and `/api/writingGrid/*` is not mounted.

8 single characters in a grid of 4 rows × 2 columns (3 columns on a vertically tight frame — see Flow step 2); grid **position i is Level i + 1**, and each slot has its level name written beneath it. **Break-only**: played only as the writing
flp's game break ([FLP_GAME_BREAKS.md](./FLP_GAME_BREAKS.md)) — the registry entry has no route
or hub tile (`src/games/registry.ts`; `languages: ["zh"]`, game flag `writing-grid`).

`WritingGridStage` owns the run; `WRITING_GRID_BREAK` and `WritingGridBreakStage`
(`src/games/flpBreak/`) are its one host. The deal is seeded with the working loop and may
arrive prefetched; the run reports to the flp's results card (`onRunEnded`) — there is no
end popup and no Play Again. The personal best records on a finished run, and so does a win
(every finished board; wins are not gated on a tier).

### Flow (`src/games/writing-grid/WritingGridStage.tsx`)
`loading → (empty) → countdown → arrange → write → ended`
1. **Countdown** — 3·2·1 over the readable board (the shared countdown, GAMES_FEATURE.md § "The countdown"); no time billed.
2. **Phase 1, arrange** — the stopwatch runs (accumulated active time; backgrounding
   pauses it, `useBackgroundPause`). It is never on screen during a run: it exists for the
   finish time, speed tier and personal best, which the end of the run reports. The current phase
   ("Phase 1" / "Phase 2") is a `GameHudLabel` (`writing-grid__phase`) on Leave's row, just
   left of the audio chip and the minute-points flame (`GameFrame` → `exitRowTrailing`). Drag a character to another slot: the 8 cells are one
   list, so it **moves** (`gridOrder.ts` → `moveItem`), everything between shifts. Each
   cell (also on the countdown's board) shows its character as the full, still **shadow**
   outline — every slot, regardless of level, since arranging needs to see them all — with
   tone-coloured pinyin pinned to the cell's bottom centre (`PinyinCell`, `SHADOW_SCALE`). The
   real glyphs return only at **End**. Levels
   belong to slots (named in the band under each slot; there is no per-cell "L1"…"L8"
   badge), so arranging = choosing which character gets which help.
   **Start writing** ends the phase. Its bar is mounted from the countdown's first frame
   (disabled under the scrim) and only *hidden* after Phase 1, never unmounted: the board
   sizes its cells from the space left over (`WritingGridBoard`), so a bar that came and
   went would resize the whole grid mid-game. It shares ONE grid cell
   (`writing-grid__bottom-bar`) with Phase 2's hint row (§ "Hints" below): both are always
   mounted, stacked, and swap by `visibility`, so the bottom bar is the taller of the two
   in every phase. Cells are square. Only one axis binds the
   fit; the other axis's leftover space widens the gaps on that axis, from `CELL_GAP` up to
   `CELL_GAP_MAX` (`constants.ts`; `WritingGridBoard` → `spreadGap`), so a tall phone spaces
   the rows out and a short/wide frame spaces the two columns apart. The side columns carry
   **Hardest word** (red, `redMk`) beside L1 and **Easiest word** (green, `grnMk`) beside L8, each
   centred in its column (the free space either side of the centred grid); a minimum
   column is reserved in the cell-size fit (`WritingGridBoard` → `DIFFICULTY_GUTTER`).
   **Compact layout** — a vertically tight frame (short phone, landscape) switches to
   3 columns (3 + 3 + 2 rows) whenever that gives a strictly bigger cell than 4 × 2
   (`WritingGridBoard` → `GRID_LAYOUTS`, `pickLayout`, `cellSizeFor`). It has no side
   columns (16px edge padding only): **Hardest word** sits in a band above L1 (`topBand`), and
   **Easiest word** in a band above L8 (`lastRowBand`, its own band because the space directly
   above L8 holds L5's level name). Dragging over the empty ninth slot targets L8.
   The two labels show on the countdown, in Phase 1 and at End, but **not in Phase 2**
   (write); their space stays reserved so the grid never resizes between phases.
   **Arrange instruction** — "Drag cells to rearrange" (`WritingGridBoard` → `ARRANGE_HINT`)
   shows on the countdown and in Phase 1: in a band under the grid in the tall layout
   (`bottomBand`, reserved in the fit and kept in Phase 2 so the cells never resize), and in
   the empty ninth slot in the compact layout. It is the board's largest text: `SIZE.title`
   on one line in the tall layout (overflowing the board evenly into the side columns), and
   `SIZE.subtitle` wrapped inside the slot in the compact one. Phase 2 has no hint line (its "Tap a square to
   write it from memory" was removed 2026-10-04).
3. **Phase 2, write** — glyphs hide (the arrangement is now from memory). What a cell
   shows depends on its slot (`WritingGridBoard`, `constants.ts` → `SHADOW_PREVIEW_MAX_LEVEL`):
   - **L1–L3** (Snap, Trace, Step Through) — the level's **shadow preview**
     (`levelPreview`, the same first-look rule as the writing flp card, but always
     still — Trace's stroke-order loop is dropped on the board), with the learner's ink drawn over it once written, and the pinyin kept at the bottom
     centre exactly as in Phase 1.
   - **L4–L8** — no shadow: the character's **dd** (`SIZE.body`, 4-line clamp,
     `CellDefinition`) sits centred where the shadow would be, and the learner's ink
     replaces it once written. The pinyin is at the bottom centre, as on L1–L3.

   Every cell, in both phases, shares one layout (`PinyinCell`): an upper square of
   `SHADOW_SCALE` × the cell (shadow / ink / dd) and the tone-coloured pinyin pinned to
   the cell's bottom centre.

   Tap a cell → `WritingFocusEditor` at its level (the slot's, or a hint's — § "Hints");
   tap out → top-1 Verify → ✓ / ✗ (the verdict stamp below), and a writing mark on the character's own card
   (`surface: "writing-grid"`). A ✗ cell reopens as a fresh attempt (new ink, new clock).
   A Verify that **could not run** (`recognizeHandwriting` threw: network error, the proxy's
   502) records nothing — no ✓/✗, no hint point, no mark (`WritingGridStage` →
   `handleCellDone`). The cell goes back to `idle` with its ink kept; an idle cell reopens
   with its ink, so tapping it and tapping out again retries (after the run too: the
   practice "unchanged drawing" skip applies only to a cell that has a verdict). No message
   of its own: the request was retried quietly first, and a lost connection is said by the
   shared notice (NOTIFICATIONS.md § 3a). Until 2026-11-23 a failed check was graded ✗ and marked wrong.
4. **End** — every cell ✓ stops the stopwatch. Time, speed tier (`SPEED_TIERS` via
   `speedTierFor`), personal best; a win (`writingGrid` key) is logged per finished board. The board shows every
   cell's **own canvas** — the learner's ink over the character's **full still shadow**
   on every slot regardless of level (L4–L8 included, though they never showed one while
   writing; Snap keeps its snapped strokes), pinyin at the bottom centre
   (`WritingGridBoard`, the `phase === "ended"` branch), while the break shrinks back onto
   its results card. **Practice redraw** — a cell tapped on the End board in that moment
   reopens
   `WritingFocusEditor` at the slot's level with the cell's ink **as drawn** (unlike a
   Phase 2 ✗ reopen, which wipes it). Clear / Undo and redraw; on tap-out a **changed**
   drawing is verified (top-1) and the cell's ✓ / ✗ updates, but **no mark is sent** —
   the run's marks were already emitted while it was timed (`WritingGridStage` →
   `handleCellDone`, its `practice` branch). Closing unchanged, or cleared and left empty,
   keeps the cell's drawing and verdict (`sameInk`). The time, tier and personal best are
   final and never change.
5. **Leave** — the break's Leave ends a live run early, with no confirm
   (`WritingGridStage` → `endRunEarly`): the stopwatch stops, any open canvas is discarded
   unchecked, and the results card reads "*N* of 8 written" (the ✓ count frozen at that
   moment, `gaveUpCorrect`) instead of the time — **"Run ended", no tiers, no personal best, no win,
   and no marks** beyond the cells already checked. Left during Phase 1, the screen keeps
   showing Phase 1 on the way out (`leftDuringArrange`). Before the run has started, Leave
   simply closes the break.

### Hints (Phase 2)
Client-only — no server or schema change. Built 2026-11-17.

| | |
|---|---|
| earning | each cell's **first ✓** of the run banks **1 point** (`pointPaidRef`, so a ✗ → ✓ retry pays once). Phase 2 only; post-run practice redraws earn nothing. The run starts at 0. |
| meter | 8 charge bars under the Hint button (`WRITING_GRID_HINT_METER_UNITS`), matching Word Search's. Only 7 can ever fill: the 8th ✓ ends the run. |
| button | the shared `GameHintBar` (`src/games/shared/GameHintBar.tsx`) — the same control, bottom right, as Word Search's. It sits in the bottom bar's shared cell, visible from Phase 2 on (disarmed at End). Armed when some offering is affordable **and** has a target cell (below) — or while its menu is open, so it can close it. A press **toggles** the menu; while open the button wears the selected ink ring (`expanded`). |
| offerings | `WRITING_GRID_HINTS`: **Trace (L2) · 4 points**, **Memorize (L5) · 2 points**, as outlined tiles that slide out LEFTWARD from the button (`WritingGridHintMenu`). Each shows the level name, and under it the cost as charge bars plus the number. A tile is disarmed (opacity), not hidden, when it is unaffordable **or** has no target cell (`hasTarget` ← `WritingGridStage` → `hasHintTarget`). |
| picking | tapping an affordable tile enters pick mode: only that tile stays (ink ring) beside "Tap a square". The board rings only the cells the hint would make **easier** — not ✓, not checking, and currently above the hint's level — and dims the rest, which go inert (`WritingGridBoard` → `pickingLevel`; `WritingGridStage` → `canHintCell`). Slots are L1 → L8, so Trace can target slots 3–8 and Memorize slots 6–8 (fewer once hinted). Tapping a cell applies the hint (points are spent **here**, not on choosing) instead of opening the editor. Tapping the chosen tile again goes back to choosing; the Hint button closes everything; the run ending closes it too. |
| effect | `levelOverrides[char] = hint level`. A hint only ever **lowers** a cell's level — a cell already at or below it is never a target, so points are never spent on a hint that changes nothing. A hint may go on a ✗ cell (its verdict stays until reopened). The cell renders, opens (`WritingFocusEditor`) and is written at the override level (`WritingGridStage` → `levelOf`). Its level-name band shows the override's name after a filled lightbulb. |
| marking | the writing mark goes out at the **override level**, so the server's farming gate (`writingMarkCounts`) judges the help the learner actually had. |
| results | unchanged: a hinted run keeps its speed tier and personal best. |

**Code:** `src/games/writing-grid/WritingGridStage.tsx` → `applyHint`, `canHintCell`, `hasHintTarget`, `levelOf`,
`toggleHintMenu`; `src/games/writing-grid/WritingGridHintMenu.tsx`;
`src/games/writing-grid/WritingGridBoard.tsx` (`levelOverrides`, `pickingLevel`);
`src/games/writing-grid/constants.ts` → `WRITING_GRID_HINTS`;
`src/games/shared/GameHintBar.tsx`.

### Dealing (`GET /api/writingGrid/deal`)
`WritingGridController` → `WritingGridService.deal` → `WritingGridDAL`. An flp break adds
`seedIds` and `flpBreak`, which put the loop's characters first or apply the focus rule
([FLP_GAME_BREAKS.md](./FLP_GAME_BREAKS.md) § 4):
- candidates = every distinct Han character in the learner's **sorted** vet words that has a
  det row (`findCandidateCharacters`), each banded by its **own** single-char writing count;
- sampled in Study Mix proportions, off-cooldown first (`sampleWritingGridCharacters`,
  `server/contracts/writingGrid.ts`);
- fewer than 8 → `ProvisionalCardService.acquireLentCards`, then re-read including the lent
  rows;
- each character's pinyin and dd come from its **most frequent det row** (a LATERAL pick in
  `findCandidateCharacters`) and are resolved by the shared twins `resolveDisplayPronunciation` /
  `resolveDisplayDefinition` (`server/utils/definitions.ts`), honouring the `selectedSense`
  on the character's own vet row — so the cell reads what that card reads;
- every dealt character is given a single-char vet row (`ensureCharacterRows`, a hidden
  `tracked` row when new — never lent, migration 203), whose id is the `cardId` a check marks, and whose `ownCard`
  says whether that row is one of the learner's sorted cards.

Speed tiers (1 = best … 7; placeholders, tune from play data): 1:30 · 2:00 · 2:45 · 3:30 ·
4:45 · 6:00, slower is tier 7 — `src/games/writing-grid/constants.ts` → `SPEED_TIERS`
(client-only; the old `medalForWritingGrid` / `WRITING_GRID_MEDAL_THRESHOLDS_MS` left
`server/contracts/writingGrid.ts` on 2026-11-10). No accuracy tier. Shared model:
[GAMES_FEATURE.md § Run tiers](./GAMES_FEATURE.md).

Code: `src/games/writing-grid/` (`WritingGridStage`, `WritingGridBoard`,
`gridOrder`, `constants`), `src/games/flpBreak/writingGridBreak.ts`, `WritingGridBreakStage.tsx`, `src/api/writingGrid.ts`, `server/contracts/writingGrid.ts`,
`server/{dal/implementations/WritingGridDAL,services/WritingGridService,controllers/WritingGridController,routes/writingGridRoutes}.ts`.
Tests: `server/__tests__/writingGrid.test.ts`, `src/__tests__/writingGridOrder.test.ts`,
`src/games/flpBreak/__tests__/writingGridBreak.test.ts`.

### 2a. Personal bests
One best per **(user, language, game, mode)** in `game_personal_bests` (migration 171).
Direction and unit per game: `server/contracts/personalBests.ts` → `PERSONAL_BEST_GAMES`.

| Game | Value | Mode key |
|---|---|---|
| Word Search | completion ms (lower) | `pinyin` / `no-pinyin` |
| Match Speed (`match-speed-30`) | finish time, ms (lower) | `mixed` (`PERSONAL_BEST_MODE`; the old `review` / `challenge` rows were deleted by migration 182) |
| Speed Reading | raw finish ms (lower) | `default`; finished runs only. Bests recorded before 2026-11-10 include the removed +3 s/wrong penalty |
| Writing Grid | completion ms (lower) | `default` |
| Superposition | completion ms (lower) | `default` |

Memory Map has none. Study Challenge rounds
are never recorded (they are dealt from the round's set).

- API: `GET /api/users/me/personal-bests?language&game`, `POST … { language, game, mode, value }`
  → `PersonalBestController` → `PersonalBestService.submit` (validation + direction) →
  `PersonalBestDAL.upsertIfBetter` (one atomic conditional upsert).
- Client: `src/api/personalBests.ts`; `src/games/shared/usePersonalBest.ts` (`record` once
  per run, resolving to a `PersonalBestVerdict`); `src/games/shared/PersonalBestLine.tsx`
  (the results card's row, "New best!" pill).
- Separate from `wins`, which gets a row per finished run in the games that log wins.

---

## 3. Writing flp (the Deck Tower's writing world)

Studied in place on the Deck Tower's **writing** world (tap its Learning tower —
[DECK_TOWER.md](./DECK_TOWER.md) § "Studying the tower"); always Study Mix. `FlpWorld` includes `writing`
(`server/contracts/studyMode.ts`); the server deals **single characters only** — the
writing deck, every Han character of the learner's sorted words (§ 3d, since 2026-11-22;
until then it dealt whole 1–4-character words) — and bands, rests and refills on the
writing bar. The writing flp **never lends** (§ 3d).

The card is the **ordinary flp card** — `FlashCardSection`'s stack, flip, fly-out and the
More Info pill below it, laid out as on the core flp — with only its CONTENT changed:
`FlashCardSection.writingFace` hands both faces of every card to
`useWritingFlashcard.renderFace`, which draws `WritingCardFace` into the face's full-card
`CardFaceSide.fill` slot (no icons). The card never follows a drag;
the hook flips the card (`setIsFlipped(true)`) and dismisses it (`handleCardDismiss`). In
place of useCardDrag's handlers the page's gesture surface (`useCardGestureSurface`, on the
whole study area — [FLP_CARD_GESTURES.md](./FLP_CARD_GESTURES.md) § "The gesture surface")
dispatches to `useWritingFlashcard.swipeHandlers`, so a press off the card counts too: a press that
travels ≥ `SWIPE_ATTEMPT_PX` (10 px) is read as the tap on the face showing — on the front
it is the submit tap (`submitOrNudge`: grade + flip once every cell is filled, else the
wiggle), on the graded back the dismiss tap (`sendOff`), the card still going right/left by
its **grade**, never by the swipe's direction. Either way the click that would follow is
swallowed, so it cannot submit/dismiss twice or open a cell's editor. The dismissal plays a **grab-and-throw** keyframe (`FlashCardSection` →
`WRITING_THROW_KEYFRAMES`, built from `cardThrow.ts` → `cardThrowSteps`, `CARD_FLY_OUT_MS` long): the card lifts (grows to `LIFT_SCALE` = 1.1 over the first 30%, rises `LIFT_RISE_PX` = 40 px, tilts
toward its exit), then accelerates off along an arc. It is a keyframe animation rather than
the core flp's transition because the flying slot remounts on dismiss (its key changes) and
a tapped card has no drag release point to fly from. The throw is the **correct** dismissal only:
the Deck Tower's correct slide-off (`towerFlyRight`) is gated off the writing card (`!writingFace`)
— it is checked first, so ungated it replaces the throw. An **incorrect** writing card tucks back
into the deck like every tower card (`towerTuck`, starting from its resting pose). The flying slot draws above the
promoted one (`zIndex` 3), since it starts dead centre over it, and the promoted card grows
from its peek pose with its own keyframe (`writingPromote`) for the same remount reason;
`sendOff` resets `shakeNonce` in the dismiss batch so the promoted card's
`slot-${slot}-front-${shakeNonce}` key does not change again mid-animation. The card
flying out keeps its graded back face (`FlashCardSection` holds the outgoing entry; the hook
holds its frozen attempt). The word-tools rail stays hidden (`Write it` is redundant and
`Compare` would show the characters). More Info, unlike on the other flps, is NOT gated on
the flip (owner 2026-12-20): it opens on the question face too, characters included, so the
learner can study the word before writing it (`FlashcardsLearnPage.tsx` → `moreInfoReady`).
- **Level** = `writingLevelForMastery(entry.writingMastery)` = `min(floor(m) + 1, 8)` — the
  character's own writing count.
- **Face** — every line on the card (header, "Used in", the look-alike notice) is set in the app's
  Chinese face, 975 Maru SC (`FC_FONT_CJK` = `FONTS.cjk`), like the reading flp's card; the
  pinyin reaches it through `TonedPronunciation`'s `fontFamily` prop (`WritingCardFace`,
  `LookalikeNotice`). The "Tap the card to submit" prompt on the sky stays in the UI sans.
- **Header** (both faces) — a row: on the left, pinyin over dd, stacked and
  left-aligned, the pinyin **tone-coloured per syllable** (`TonedPronunciation`,
  `src/components/TonedPronunciation.tsx`, shared with Memory Map's prompt); on the right,
  the card's **icon** (`WritingCardFace` → `headerIconId`: the largest-scale icon of a saved
  custom arrangement, else `iconId`; omitted when the card has none).
- **Cell furniture** (both faces, 2026-12-21) — the cell carries the Writing Notebook's
  teal 米字格 guide (`src/components/handwriting/MiGridGuide.tsx`, drawn under the
  `WritingStage`; thin lines, `MI_GRID_LINE_WIDTH` = 0.4 of the guide's 0–100 units against
  its default 1) and, in its **bottom-right corner**, the level label "Level N  ·  name"
  (`Level 3  ·  Step-through`, caption size, faint; `WritingCardFace` → `LEVEL_LABEL_INSET`).
  The label was the header's top line until 2026-12-21. It ignores pointers, so ink can
  cross it. Its two spaces each side of the dot are plain spaces under `white-space: pre`,
  never NBSP (the CJK face draws NBSP ~1em wide on WebKit — `definitionUtils.ts` →
  `DEFINITION_LIST_SEPARATOR`).
- **Source words** (both faces) — the **"Used in"** key on the right of the tool row (below) (a neutral
  half keycap, `theme/halfKeycap.ts`: white face, grey lip; 2026-12-21, was a flat "More" capsule) that opens the
  learner's words containing the character, masked on the front, unmasked on the back (§ 3b).
- **Tap prompt** — one white line on the sky, just under the card (2026-12-19; it was the
  card's bottom row): `useWritingFlashcard` → `prompt`, drawn by `FlashCardSection` →
  `belowCard` inside the card frame. The slot reserves its height above the More Info pill
  (`BELOW_CARD_BAND_PX` → `useCardSlotPadding` `bottomBand`), so a short screen's card gives
  way to it. Hidden under a game break's card and the out-of-ready-cards card. A tap on it
  is a tap on the study area, so it submits / continues like the card.
- **Cell size** — ONE cell, as large as the grid area allows on both axes
  (`WritingCardFace` → `useCellSize`), centred. Beside a look-alike notice (back face only)
  it takes the old 2×2 cell size instead — half the area — and the notice the other half
  (§ 3c). The per-character arrays the attempt carries (`inks`, `locked`, `results`, the
  mark's `perChar`) keep their shape and hold one entry.
- **Tool row** (`WritingCardFace` → `FaceToolRow`, 2026-12-21) — the row between the header
  and the cell: **Clear · Undo** on the left; the **"Used in"** key and the level's
  **assist key** (Show on Step-through, Next on Sections, Flash on Flash) pushed to the right.
  All are neutral half keycaps (`WritingSourceWords.tsx` → `WritingCardKey`). Every front face
  draws the row (the peeking card's keys inert, the assist key at its resting label), so
  nothing moves when a card is promoted; the back face keeps only "Used in", right-aligned.
  Clear / Undo grey out with no ink, a locked cell, a check running or the card animating.
- **Front** — the header, the tool row, then the cell. The learner **writes directly in the
  cell** (2026-12-21; until then a cell tap opened `WritingFocusEditor` in a phone-sized
  Dialog). On the interactive front card the cell is a drawable `WritingStage` scaled into
  the cell (`WritingCanvas` maps screen px back into the `WRITING_FOCUS_SIZE` space, so ink
  and recognition use the same coordinates as everywhere else), running the level exactly
  as the editor did: `useWritingFlashcard` owns `useLevelGuide` (entered once per front card
  in `resetAttempt` — so Memorize's study outline and Step-through's entry flash play when the
  card becomes the front, and Flash's one look is one per card), Level 8's `useStrokeClock`
  and the canvas handle, and passes them to the face as `drawing` (`WritingCardDrawing`).
  They live in the hook because `FlashCardSection` remounts the front face on every wiggle;
  each stroke is copied into `attempt.inks` (`handleInkChange`), which reseeds a remount.
  Every press on the cell stops propagation, so a stroke never reaches the card's tap or its
  swipe-attempt handlers. On level 8 the clock starts on the first stroke; when it runs out
  the cell is **locked** (no strokes, no Clear / Undo) and counts as filled. A card that is
  not the interactive front (the peeking card) PREVIEWS what the level first shows
  (`levelPreview`, `levelBehavior.ts`): the outline (looping on Trace) for Walk-through /
  Trace / Step-through, the first region for Sections, nothing for Memorize / Flash / Blank /
  Timed (Memorize's outline is its study phase, shown only once the card is the front). There is **no
  Submit button**, and no standing instruction for it either: "Tap the card to submit" (with a small
  `TouchApp` tap icon on its right) fades in under the card only after the learner has sat
  `SUBMIT_HINT_IDLE_MS` (5 s) on a filled, unsubmitted front
  (`useWritingFlashcard` → `idleHint`; every stroke restarts the clock). The back's "Tap the card to
  continue" carries the same icon and shows at once. A tap on the card
  body or anywhere else on the study area (`useWritingFlashcard.handleCardClick` via the
  gesture surface's `onTap`) verifies
  the character and flips the card — but only once the cell has ink (a level-8
  locked cell counts as filled, since it can never be reopened). Otherwise the card plays
  the core flp's `cardShake` wiggle (the hook's own `shakeNonce`, passed to
  `FlashCardSection.shakeNonce` in place of `useCardDrag`'s) and the line under the card
  reads "Write the character in the white space" (no tap icon) until the cell is written.
  Every new line under the card fades in (`PROMPT_FADE_S`); the cell itself no longer
  flashes (its orange `orgMk` outline pulse was removed 2026-12-21).
- **A check that could not run** (`useWritingFlashcard` → `handleSubmit`): when the
  recognizer request throws — network error, or the proxy's 502 when Google is down
  (docs/HANDWRITING_RECOGNITION.md: there is no fallback recognizer) — the card is **not
  graded**: no flip, no verdict, so no mark is ever written (marks come only from `sendOff`
  on a graded back). The card stays on its front with the ink kept, and the line under
  the card turns from "Checking…" to "Couldn't check · tap to try again" (`checkFailed` →
  `prompt`), so the same tap retries. The request was already retried quietly
  (`recognize.ts`, `retry: true`; NOTIFICATIONS.md § 3a); the message clears on the next
  submit, an edited cell or a card change. A drawing the proxy refuses (400 `ERR_BAD_INK`)
  is graded ✗ instead, since a retry would fail the same way.
  Until 2026-11-23 a failed check graded the character ✗ and its dismiss saved a wrong mark.
  A recognizer that ran and read nothing (`top1: null`) is still a real ✗.
- **Outline loading**: the cell's outline is Hanzi Writer drawing `hanzi-writer-data`
  stroke data (`loadCharData`: a bundled per-character chunk, the CDN for a character
  outside it), so a cell is blank until it lands. `HanziGuide` reports the load
  (`onLoadingChange` → `WritingStage.onGuideLoadingChange` →
  `WritingCardFace.onGuideLoadingChange`), and the hook keeps the loading card's id
  (`guideLoadingFor`); while it is the FRONT card's, the screen-centred `PawnLoader` shows
  (after its 800 ms delay, so the normal chunk load never flashes it; gated by the page's
  `loaderAllowed`). A failed load settles the cue and leaves the cell blank (no retry).
  Only faces that draw a guide report, so Memorize / Flash / Blank / Timed fronts never
  show it.
- **Back** — the same, with ✓ / ✗ (stamped in once the flip finishes — see below) and the whole outline behind the ink,
  the character's **stroke-order animation looping** on that outline under the ink (every level; only on the
  interactive card, not the flying one). Its first pass waits out the flip (`WritingCardFace` →
  `loopDelayMs={TOWER_CARD_FLIP_MS}` → `HanziGuide.loopDelayMs`), so it does not start while the card is edge-on.
  Tapping **anywhere** — the cell included (`WritingCardFace` → `CellBox` is inert off the live front), the rest
  of the card, or the study area around it (the gesture surface's `onTap`) — sends it off, right iff the
  character was correct. There is no zoomed inspect view (removed 2026-12-21; it was the `inspecting` Dialog).
  The learner never drags. A wrong cell read as a listed look-alike gets the
  **look-alike notice** (§ 3c).
- The dismissal calls `useWorkingLoop` → `handleCardDismiss(direction, { level, perChar })`,
  which sends `writing` on the mark. Writing marks offer **no undo** (the server refuses it).

### 3c. Look-alike notice (graded back)

Grading stays strict top-1 — writing 未 for 末 is wrong. The notice explains *why*: when a
wrong cell's ink was read as a **listed look-alike** of its character, the back face
names the other character and how to tell them apart.

- **Data** — `src/components/handwriting/lookalikes.ts`: a curated, hand-authored table of
  **groups** of mutually confusable characters (人/入/八, 土/士/工, 未/末/木/本, 甲/由/申/田,
  大/太/犬, …). Each member has its pinyin and a `tell` — the feature that sets it apart
  from every other member, written as a predicate that follows the character ("目 is a
  tall box with two bars inside instead of one"); a contrast is used only where it holds
  against every other member, so it reads right whichever partner the ink was read as. A character is in at most one group (the module throws on a duplicate).
  `findLookalike(target, recognized)` → `{ target, recognized }` or null. Only listed
  pairs fire; a miss read as an unrelated character shows no notice.
- **Detection** — `useWritingFlashcard.handleSubmit` keeps each cell's recognizer top-1
  (`Attempt.recognized`) alongside its verdict; `lookalikeFor` returns the FIRST wrong cell
  (reading order) with a look-alike match. (Until 2026-11-22 only 1–2 character words got
  one — `LOOKALIKE_MAX_CHARS`, deleted — since a 3–4 character card had no free space; every
  writing card is one character now.)
- **Pinyin** — the table's pinyin is each character's standalone reading. `lookalikeFor`
  replaces the TARGET's with the card's own syllable for that position
  (`resolveDisplayPronunciation`, split one syllable per character), so a polyphone shows
  its in-word reading (了解 → 了 liǎo, not le). If the syllable count doesn't match the
  character count, it falls back to the table. The RECOGNIZED character has no word
  around it, so it keeps the table's reading.
- **Presentation** — `LookalikeNotice` (`src/features/flashcards/FlashcardsLearnPage/`)
  takes the bottom half of the grid area, bottom-aligned on the card: its slot reaches
  past the grid area's bottom padding to the face's content bottom
  (`WritingCardFace` → `NOTICE_REACH_PX`). Beside it the cell shrinks to the old 2×2 cell
  size (`useCellSize(true)`: half the area on both axes, so the notice — two cells and a gap
  wide, one cell high — keeps the proportions it was designed at). The cell stays centred
  in the grid area unless the notice would reach it; then it moves up only by the overlap
  (`WritingCardFace` → `writing-card-face__block`: equal flex spacers above the cell and
  in `writing-card-face__notice-slot` — the slot's negative margin offset by an equal
  flex-basis — the slot unable to shrink below the notice, so no measuring). The shrink and
  any move happen across the flip, while the card is edge-on, so the cell never visibly
  jumps. The notice shows the two characters side by side as
  printed corpus glyphs (`GlyphSvg`, the stroke shapes Snap paints — so the proportions
  the tell describes are exact), the target in ink (unlabelled), the misread in
  `COLORS.textFaint` labelled "yours looks like", each with tone-coloured pinyin, then the
  target's tell as one sentence, "<char> <tell>", centred in a column ~60% of the card's inner
  width (`WritingCardFace` → `NOTICE_TELL_WIDTH_FRACTION`), clamped to 3 lines. It fades in after the flip (`CARD_FLIP_MS`, as the ✓/✗ stamps do).
  The notice is not tappable:
  a tap on it dismisses the card like the rest of the back.
- Tests: `src/__tests__/lookalikes.test.ts` (lookup contract; every listed character has
  `hanzi-writer-data` strokes).

### 3b. Source words

Every writing card is a single character that is in the deck because it appears in some of
the learner's sorted words (§ 3d). The card's **"Used in"** button (right side of the tool row, § 3) (a neutral half keycap; labelled "More" until 2026-12-21) opens a popover of those words, so
the learner can see WHICH words the character is from (owner, 2026-11-22; popover-only since
2026-12-19, when the three words printed on the card were removed. It replaced the hint
pawn's used-in hint, which the writing world no longer has — [HINT_PAWN.md](./HINT_PAWN.md)).

| question | decision |
|---|---|
| which words | the learner's sorted words containing the character (not its own 1-character card), **up to 2 characters** — the `micro` card's cap. A character whose words are ALL longer shows them on `compact` cards instead (`WritingSourceWords` → `cardsFor`). No dictionary words: they are the deck's reason for the character |
| order | most frequent first: `frequencyScore DESC NULLS LAST`, then shortest, then `entryKey` |
| layout | pages of 3 × 2 mini cards on td's card stock (`STILL_CARD_STOCKS`), swiped sideways (`useSwipePager`; the arrow keys too), with `PageDots` when there is more than one page |
| mask | the character is drawn as `?` (`MiniCard` / `ForeignText` → `maskChar`) except at levels **1–3** (Walk-through / Trace / Step-through), whose card front already previews the whole character — `levelBehavior.ts` → `previewShowsWholeCharacter(mode)`. **Front face only** — the back is the reveal and always shows the character (`WritingCardFace` → `maskChar`; changed 2026-12-07, was both faces) |
| none | a character in the deck only as the learner's own 1-character card has no source words, and no button |
| tap | the word cards are **inert** (the eip is gated until submit on the writing flp). The button and the popover stop every press from reaching the card, whose click submits / dismisses and whose touch handlers read a slipping press as a swipe attempt (`useWritingFlashcard` → `swipeHandlers`) |

**Popover.** A dim, so it portals to the phone frame (`useScreenOverlayHost`; the scrim
dims everything, footer included — `src/components/overlayHost.ts` § "THE RULE FOR A DIM").
It is a white sheet (`COLORS.white`, `SHADOW.popover`) so the cream word cards stand out on it,
under the button and centred in the frame, pulled up when it would not fit
below (its height is arithmetic: `popoverHeight`). Closes on a scrim tap or Escape, and when
the card stops being interactive. React events bubble through a portal to the React parent,
so the portal root stops click / mousedown / touch events.

Data path: the writing bar's loop and refill (`getDistributedWorkingLoop`,
`getNextLibraryCardWithFallback`) pass `bar` into `enrichMultipleWithUsedIn`. On `writing` it
attaches `VocabEntry.writingSourceWords` from
`VocabEntryDAL.findWritingSourceWordsForCharacters` (one query for every single-character
card in the batch, no limit — the whole list travels with the card, so the popover needs no
request), alongside the regular `usedIn` the eip still uses after submit. Every other bar
omits the field.

Code:
- `server/dal/implementations/VocabEntryDAL.ts` → `findWritingSourceWordsForCharacters`,
  `toUsedInItem` (row mapper shared with the used-in reads)
- `server/services/OnDeckVocabService.ts` → `enrichMultipleWithUsedIn`
- `server/contracts/wire.ts` → `VocabEntry.writingSourceWords`
- `src/features/flashcards/FlashcardsLearnPage/WritingSourceWords.tsx` → `WritingSourceWords`
  (the button), `SourceWordsPopover`; mounted by `WritingCardFace.tsx`
- `src/components/miniCardFace.ts` → the `micro` size, `MICRO_CARD_MAX_CHARS`
  ([CARD_LIBRARY.md](./CARD_LIBRARY.md) § "The micro face"); `src/components/PageDots.tsx`
- `src/components/ForeignText.tsx` → `maskChar` prop (row layout only) →
  `src/components/CPCDRow.tsx` → `CPCDRowItem.masked`, `MaskedCharMark`. The mask is a plain
  `?` in `FONTS.sans` in a 1em-wide box (the advance of the CJK glyph it replaces), so the
  row's spacing and pinyin centring don't shift; it takes the glyph colour and copies as `?`
  under `tapToCopy`

### 3d. The writing deck (what the flp deals and counts)

`server/dal/shared/writingDeck.ts` → `writingDeckFrom` (decided 2026-11-22). The writing
world studies **single characters**: every distinct Han character of the learner's
**sorted** words that has a det row. A sorted 1-character card is its own word, so it is
included. Writing mastery already lives on characters (§ 3a), so the deck is the unit the
marks land on.

- **Rows.** A deck character is backed by the learner's single-character vet row when one
  exists, in any bucket: sorted, a hidden `tracked` row, or (rows made before migration
  203) a `provisional` one ([PROVISIONAL_CARDS.md § "Tracked rows"](./PROVISIONAL_CARDS.md)).
  A character with none yet appears as a **virtual row**: a full `vocabentries_zh`-shaped
  record (`jsonb_populate_record`) with no history, `starterPackBucket = 'tracked'`, and
  id = the **negated code point** of the character (`-ascii(ch)`), unique within the deck.
  It bands Unfamiliar and is off cooldown.
- **Reads never write.** The tower's counts (`OnDeckVocabDAL.findReadinessRows`) and the
  deal's candidate read (`findFlpCandidates`) count virtual rows as they are.
- **Selection materializes.** A virtual card that is actually chosen — dealt into a working
  loop or a refill (`OnDeckVocabService` → `materializeWritingCards`), or picked into a
  focus snapshot (`FocusModeService.resolveWorld`) — gets a real hidden row first
  (`materializeWritingIds` → `ensureCharacterRows`, the insert the Writing Grid and
  Superposition deals also use), so every mark lands on a vet row exactly as a lent card's
  would. The client never sees a negative id.
- **Membership is its own rule.** A query over `writingDeckFrom` must NOT add
  `vetSortedClause()`: hidden character rows are members. A character drops out when its
  last sorted word is removed.
- **Never lends.** A lent card is a dictionary word, never a deck character, so
  `OnDeckVocabService.canLendProvisional` refuses on `writing`; running dry ends on
  "Done for the day!" (`FlashcardsLearnPage` → `neverLends`).
- **Counts.** The writing world's **Learning** tower counts off-cooldown deck CHARACTERS;
  its **Mastered** tower still counts sorted WORDS whose averaged writing bar is Mastered
  (`countMasteredByWorld`, unchanged — owner, 2026-11-22). The two towers count different
  units on purpose ([DECK_TOWER.md](./DECK_TOWER.md) § Data).
- **Focus mode** reads the same population (`FocusModeDAL` → `worldSource`).
- **Cost.** ~38 ms for a 426-word deck (355 characters) on dev, the same as the old
  word-based read. The split characters are `MATERIALIZED` and de-duplicated before the det
  check: unfolded, the planner hashed all ~115k det rows (~50 ms more). The virtual rows come
  from a LATERAL `jsonb_populate_record`, never `(f(…)).*`, which Postgres evaluates once
  per column.

The Practice Writing popup, the Writing Grid, Superposition and the Writing Notebook are
unchanged: they still take 1–4-character words (`WRITING_MAX_CHARS`).

### 3a. Writing mastery lives on characters (migration 170)

- A word's **writing mastery** is the AVERAGE of its characters' single-character writing
  positive counts (a missing character counts 0); a single character's is its own count.
  Computed on read, never stored: SQL `compute_writing_mastery(userId, entryKey, history)`,
  selected by every full vet read as `"writingMastery"` (`WRITING_MASTERY_SELECT`,
  `server/dal/shared/vetTable.ts`) and banded by `compute_writing_category` (the writing
  branch of `barCategoryExpr`). TS twin: `writingMasteryFromChars`.
- Every bar helper takes it as an optional last argument (`barProgressBarHeight`,
  `barCategory`, `masteryBar(s)`, `barReadyAt`, `barCooldownRemainingMs`,
  `isBarOnCooldown`, `isMarkOnCooldown`, the flp readiness and queue-ranking helpers); call
  sites pass `entry.writingMastery`. A read that omits it shows a multi-character word's
  writing bar as 0, never as its dummy marks.
- **The word's own writing track is a clock.** Each result writes one `clockOnly` mark on
  the word (correct iff every character was); `positiveCount` and SQL
  `mastery_positive_count` skip `clockOnly` marks. The word's cooldown = its last correct
  clock mark + the window of its AVERAGED band. A word on cooldown writes nothing at all.
- **Characters get the marks.** `FlashcardMarkService.applyWritingResult` locks (creating
  hidden `tracked` rows as needed — `VocabEntryDAL.ensureCharacterMarkStates`, in
  `entryKey` order to avoid deadlocks) every character's row and appends one `viaWord`
  mark per distinct character (a repeated character is correct only if every occurrence
  was). `viaWord` marks count as mastery but `lastCorrectMarkTimestamp` skips them, so they
  never restart the character's own clock — and the character's cooldown does not block them.
- **Anti-farming:** a character mark is written only when `level > that character's
  mastery` (`writingMarkCounts`) — on every writing surface (popup, grid, flp). A single-
  character card applies the same gate to its own mark. **The top level (8) always counts**:
  it has no assistance to farm, and it is where a Mastered character (m = 8) is dealt, so
  without the exception a Mastered character could never be marked — its 180-day clock
  never restarted and a miss never cost it mastery
  (`server/contracts/writingLevels.ts` → `writingMarkCounts`).
- **Every writing mark carries `{ level, perChar }`**; the server rejects a writing mark
  without it, and rejects any writing mark on a word longer than `WRITING_MAX_CHARS` (4,
  `server/contracts/writingLevels.ts`). That constant is the one limit every writing
  surface reads: the popup's eligibility (`usePracticeWriting`)
  and `FlashcardMarkService.applyWritingResult`.
- Hidden character rows are `tracked` rows (migration 203, [PROVISIONAL_CARDS.md § "Tracked rows"](./PROVISIONAL_CARDS.md)):
  never selected as the learner's own card, **never lent** into a round, promoted in place
  (keeping their writing progress) when the learner adds the character for real. Rows made
  before migration 203 are still `provisional` (no backfill) and can still be re-lent.
- `masteredAt.writing` and velocity follow the word's averaged band at the moment of its
  own result; a word whose average moves because a SHARED character was marked elsewhere
  gets no stamp (known gap — the stamp is only observable at a mark).
- The reset dropped every vet row's `writing` track and `masteredAt.writing`; stars
  (`writing_practice_completions`) and velocity rows were kept.

Tests: `server/__tests__/flashcardMark.test.ts` (writing describe block),
`server/__tests__/writingGrid.test.ts` (level + averaging rules).

Det coverage (dev, 2026-10-04): every component character of a learner's word has a
`dictionaryentries_zh` row (0 missing of 406), but 218 are not discoverable — a hidden row
needs only `word1`, so enrichment is not a prerequisite.

---

## 4. Open flags

- **Repeating cards near the end of a writing session: fixed in code 2026-11-22, not yet
  verified on a device.** A card whose mark the server refused (cooling) used to stay in the
  working loop and come back on every pass. Three causes are closed:
  - a word's fan-out marking a loop character: impossible, since the writing flp deals single
    characters only (§ 3d);
  - a Mastered character refused as `farming` at level 8: `writingMarkCounts` always counts the top level;
  - a Writing Grid / Superposition break marking a hidden deck character without clearing it:
    `ownCard` now means "in the writing deck" (FLP_GAME_BREAKS.md § 6).

  The backstop is client-side: a suppressed mark now takes the card out of the loop
  (`useWorkingLoop.ts` → `handleCardDismiss`), so no cause can make a card repeat.
  Delete this entry once it is verified on PPE.

- **Writing Grid Phase 2 prompt.** Settled 2026-10-04: L1–L3 show the shadow preview,
  L4–L8 show tone-coloured pinyin + dd (§ 2, Flow step 3).
- **Speed tier cutoffs and 500 ms/stroke** are estimates to tune from play data.
- **Read cost.** `compute_writing_mastery` is a per-row subquery per character; ~0.1 ms/row
  on dev (a 475-card library ≈ +50 ms). Fine today; a LATERAL join is the next step if it
  shows up in the perf telemetry.

## Verdict stamp (✓ / ✗ on a graded cell)

Every graded writing surface shows its verdict the same way: a green ✓ / red ✗ icon
(`COLORS.grnMk` / `COLORS.redMk` — the ramp's Mark tier, deliberately NOT `successInk` / `dangerInk`, which v2 sets to charcoal ink — on a small white disc so it reads over ink) in the
cell's top-right corner. The icon is the **only** verdict cue — the cell's ground stays white,
it is never tinted green/red. The icon animates on mount with a rubber-stamp motion (drops in
at 2.4× and tilted, slams to 88 %, rebounds, settles; `RESULT_STAMP_MS`), and holds still
under `prefers-reduced-motion`.

| Surface | Rest size | Delay |
|---|---|---|
| Writing Grid board cell | 22 px | none |
| Writing flp back-face cell | 24 px | `CARD_FLIP_MS`, so it lands after the card has turned |
| Practice Writing popup stage (`WritingStage`) | `resultIconSize` (40 px default) | none |

Code: `src/components/handwriting/ResultStamp.tsx` → `ResultStamp`, used by
`src/games/writing-grid/WritingGridBoard.tsx`,
`src/features/flashcards/FlashcardsLearnPage/WritingCardFace.tsx` and
`src/components/handwriting/WritingStage.tsx`.
