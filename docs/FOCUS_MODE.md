# Focus Mode — a daily card cap per world (30; Writing 15)

**Status:** deployed to PPE. Migration 176 applied (expand-only; shipped with a
plain `/deploy`).

Parent: [DECK_TOWER.md](./DECK_TOWER.md) (the lever lives on its platform). Related:
[PROVISIONAL_CARDS.md](./PROVISIONAL_CARDS.md) (a focused round never lends),
[FLP_GAME_BREAKS.md](./FLP_GAME_BREAKS.md) (a break draws from outside the set, § 4a).

---

## 1. What it is

When a learner's pile of off-cooldown cards in one **world** (Main / Reading / Writing —
docs/CONSTRUCTS.md § "Worlds and bars") has grown overwhelming, a lever appears on that
world's Deck Tower platform. Pulling it turns on **focus mode** for that world:

* each streak day (04:00 local) the world serves **at most 30 cards** (Writing: **15**), a set pinned the first
  time the day's cards are needed;
* a card leaves the set for the rest of the day once it is **marked correct**. A wrong mark
  leaves it in play, so a missed card can be retried.

| Rule | Value | Code |
|---|---|---|
| Lever appears | the world has **80** off-cooldown cards across **all four** utcm bands (U+T+C+M), or focus is already on | `FOCUS_LEVER_THRESHOLD`, `useFocusLever` |
| Daily cap | **30** Main / Reading, **15** Writing (a writing rep — drawing every stroke — costs far more time) | `FOCUS_DAILY_CARDS[world]` |
| Auto-off | the day's snapshot finds **fewer off-cooldown cards than the world's cap** (30, or 15 on Writing) | `FocusModeService.resolveWorld` |
| Scope | per **(user, language, world)** | `user_languages."focusWorlds"` |

**Why 80 counts all four bands:** U+T+C+M is what the learner sees as assigned to them, the
pile the feature exists to keep from overwhelming them.

*Code: `server/contracts/focusMode.ts` (numbers + wire shapes).*

### 1a. Auto-on when a Reading / Writing goal is switched on

Switching on a goal opens its world with every sorted card ready at once, because none has
a mark on that bar yet. That is a giant tower to meet on a first visit. So when a goal goes
**off → on** and the new world is already **lever-eligible** (`FOCUS_LEVER_THRESHOLD`,
counted with the lever's own rule), the server switches that world's focus on in the
account's selected language. The main world has no goal toggle, so it is never auto-enabled.

| Step | Layer | Code |
|---|---|---|
| Detect the flip (a re-send of an already-on goal is not one) | service | `UserService.updateGoals` → `enabledWorlds` |
| Check eligibility, switch on, clear any owed "ended" notice | service | `FocusModeService.autoEnableIfCrowded` (`listWorldCards` + `selectFocusSet` → `offCooldownTotal`, the same filters as `getFlpReadyCounts`) |
| Orchestrate; best-effort (a failure does not fail the goal write) | controller | `UserController.updateGoals` → response `focusAutoEnabled` (`GoalsFocusAutoEnabled`) |
| Owe the popup / forgive it when the goal goes back off | client page | `AccountPane` → `handleToggleGoal`; `src/features/focusMode/autoFocusNotice.ts` |
| Re-read the world's counts when its goal turns on (td stays mounted under the AccountSheet) | client page | `DeckTowerPage` → `goalsBefore` effect |
| Show the "auto-on" popup on the first settled visit with focus on | client page logic | `useFocusLever` (`onScreen`), `FocusDialog` kind `auto-on` |

Rules:
* **Every** off → on flip re-arms it: a goal turned off and on again auto-enables again
  (if eligible and focus is off) and owes the popup again.
* A world already focused is left alone and owes nothing.
* The popup debt is in **localStorage on the device that flipped the goal**
  (`focusAutoOnNotice:<userId>:<language>`), not a column: another device never shows it.
* The popup ("Focus mode is on", one "Got it" button) waits for a settled visit: the world on
  screen, no swap / pan / resize / study running, and the counts reporting `focusOn`. A debt
  that never meets focus on (e.g. auto-off before the visit) stays dormant and is forgiven
  the next time the lever is flipped by hand.

## 2. Data model (migration 176)

| Object | Holds |
|---|---|
| `user_languages."focusWorlds"` `text[]` | worlds focus mode is on in. `'{}'` = off everywhere |
| `user_languages."focusEndedNotices"` `text[]` | worlds the server switched off by itself whose popup has not been shown yet |
| `focus_daily_snapshots` | ONE row per (user, language, world): `streakDate` + `vetIds int[]`, overwritten by the first request of each new streak day |

The snapshot is **pinned** because a live recompute would let a new card in every time one was
marked out, and the cap would never run out. `vetIds` has no FK (vet ids span two physical
tables); a deleted card simply stops matching.

The notice is a column, not a response field, because a snapshot (and so an auto-off) can be
taken by a background request no page is watching: Home's flp preload (`preloadFlpSessions`).

*Code: `server/dal/interfaces/IFocusModeDAL.ts`, `server/dal/implementations/FocusModeDAL.ts`.*

## 3. Picking the daily set

`FocusModeService` → `selectFocusSet` — the flp working loop's own logic, scaled from 10 to the world's cap (30, or 15 on Writing):

1. The world's sorted cards (writing world: the writing deck — single characters of the
   learner's sorted words, hidden and virtual character rows included; a virtual one gets
   its hidden row before the snapshot stores its id — `FocusModeDAL` → `worldSource`,
   `materializeWritingIds`; WRITING_PRACTICE_REWORK.md § 3d),
   off cooldown on that world's bar, ranked as the flp's two-tier queue (`rankCardQueue`):
   marked in the last 30 days → longest-waiting first; the rest → easiest first (det
   `difficulty`, or `maxCharStrokeCount` on the writing world). The ease keys come from
   `DICT_JOIN` in `FocusModeDAL.listWorldCards`. See MASTERY_REWORK.md § 6 "Ordering".
2. Band quotas: Study Mix's 1-2-2-5 scaled to the cap → at 30, **3 Mastered / 6 Comfortable /
   6 Unfamiliar / 15 Target**; at 15 (Writing), **1 / 3 / 3 / 8** (`FOCUS_QUOTAS[world]`,
   derived from `STUDY_MIX_QUOTAS` by `scaledQuotas`). Each scaled share is
   floored and the leftover slot(s) go to bands in `STUDY_MIX_FILL_ORDER` (Target first),
   so the quotas always sum to `FOCUS_DAILY_CARDS[world]`.
3. A short band's shortfall is borrowed in Mix's fill order, Target → Comfortable → Unfamiliar →
   Mastered (`STUDY_MIX_FILL_ORDER`, shared with the flp's `DEFAULT_LOOP_CONFIG`).

No cooling cards and no lent cards: if fewer cards than the world's cap are off cooldown, focus switches
itself off (§ 1) instead.

**When:** lazily, by whichever focus-aware request comes first on a new streak day (§ 4) —
the Deck Tower's counts, the flp, a game, `GET /api/focus`. There is no cron. Two concurrent
first-of-day requests agree on one set: `claimSnapshot` only replaces an older day's row.

## 4. Where focus narrows a round

*Code: `OnDeckVocabController.applyFocus`; `routes/flashcardRoutes.ts` (mark refill);
`server/dal/interfaces/IOnDeckVocabDAL.ts` → `CollectionFilter` `{ kind: 'focus', ids }` (re-exported by
`OnDeckVocabService`); `server/dal/implementations/OnDeckVocabDAL.ts` → `focusScopeClause`.*

On every **unrestricted** launch whose world is focused, the controller substitutes a `focus`
collection holding today's remaining ids (snapshot minus cards marked correct today, re-read on
every request). Riding the collection slot is what makes a focused round behave like a named
set everywhere at once: every candidate query narrows to the ids, and every lend tier is skipped.

| Request | World | Notes |
|---|---|---|
| `GET /api/onDeck/distributedWorkingLoop` | `?world=` | baseline top-up skipped, and no lending even with the flp's `?lend=1` switch on — when the set is spent the flp shows its "done for the day" card (DECK_TOWER.md § Running out of ready cards) |
| `POST /api/flashcards/mark` (refill) | body `world` | resolved after the mark commits, so the card just marked correct is already out |
| `GET /api/onDeck/gamePool` | `worldForMarkType(markType)` | baseline top-up skipped; a short pool is a smaller board. With `?flpBreak=1` the round is inverted instead (§ 4a) |
| `GET /api/onDeck/wordSearchGrid` | its mark type's world | no lending escalation. With `?flpBreak=1` the round is inverted instead (§ 4a) |
| `GET /api/onDeck/flpReadyCounts` | `?world=` | counts only the remaining set; response adds `focusOn`. `&ignoreFocus=1` skips focus entirely (whole deck, `focusOn: false`, no focus-ended header) — acp's deck-fill notices ([SORT_CARDS_REQUIREMENTS.md](./SORT_CARDS_REQUIREMENTS.md) § 5.4) |

**Not narrowed:** Study Challenge boards, Memory Map (its own `MemoryMapService` pool) and a Writing Grid deal
without `?flpBreak=1` (its own DAL). Writing Grid is break-only, so in practice its deals do apply § 4a: `WritingGridController.deal`
resolves the writing world itself and passes `focusBreak` to `WritingGridService.deal`, which
treats the characters of the set's words as the fallback.

**Never-block exception.** A focused world deliberately serves fewer cards than a surface's
baseline (`CARD_BASELINES`, PROVISIONAL_CARDS.md § 1). Focus is the learner's own choice to see
less.

### 4a. flp game breaks draw from outside the set

A break is a change of scene from the day's cards, so a pool request marked `?flpBreak=1`
in a focused world substitutes `{ kind: 'outside-focus', setIds, remainingIds }` for the
`focus` collection, on the opening board and on every top-up. `applyFocus` is the only place
that chooses between the two; the games menu's rounds stay narrowed to the set.

Fill order (`getGameVocabPool`):

1. fresh cards **outside** the snapshot, requested bands then fallback bands;
2. the day's **remaining** cards that can take the game's marks, as tier 2a;
3. the remaining cards that cannot (tier 2b), then cooling and avoided outside cards;
4. never a lent card: the collection slot skips every lend tier, and the baseline top-up is
   skipped too. A pool short after all that is a smaller board.

- `setIds` is the **whole** snapshot, so a card marked correct today is neither outside nor
  remaining and is not dealt.
- The client's `seedIds` (the working loop) are ignored: the loop is the set, and `remainingIds`
  replaces them.
- Remaining cards rank ahead of cooling outside cards because a mark on a cooling card is
  dropped.
- Each outside card is stamped `outsideFocus`. It is not on the tower, so a Stage must not
  report it through `onCardCleared` (FLP_GAME_BREAKS.md § 6).
- A correct mark on an outside card leaves today's set alone, and the card simply cools.

`wordSearchGrid` does the same. A grid is placed whole, so instead of stamping each card it
lists the outside words as `outsideFocusWords`.

*Code: `OnDeckVocabController` → `applyFocus`, `getGamePool`, `getWordSearchGrid`; `OnDeckVocabService` →
`getGameVocabPool`, `getWordSearchGrid` (`focusBreak`); `IOnDeckVocabDAL.ts` → `CollectionFilter`;
`OnDeckVocabDAL.ts` → `focusScopeClause`;
`FocusModeService` → `resolveWorld` (`setIds`); `src/api/gamePool.ts` → `GamePoolRequest.flpBreak`;
`src/games/match-speed/poolRequest.ts`.*

**Auto-off signal.** When resolving switches focus off, the response carries
`X-Focus-Ended: <world>` (`FOCUS_ENDED_HEADER`, exposed through CORS in `server/server.ts`).
`src/api/http.ts` → `noteFocusEnded` turns it into the `focus-mode-ended` window event (Word
Search's raw fetch calls it itself).

## 5. Client

| Piece | File | Role |
|---|---|---|
| Lever art | `src/features/deckTower/iso/IsoLever.tsx`, `iso/IsoHatch.tsx`, `iso/hatchGeometry.ts` | cream base, short thick ink stick, plain ball — red (`redMk`, `towerWorlds.ts` → `leverKnob`, the same in every world) while focus is off, **green** (`grnMk`, `leverKnobFocus`) while it is on (`DeckTowerPlatform` → `knob`, from `useFocusLever` → `lever.focusOn`), on a lift in a two-flap hatch (ISO_ART_FRAMEWORK.md § IsoHatch, § IsoLever) |
| Lever motion | `src/features/deckTower/useLeverMotion.ts`, `usePopUpMotion.ts` | `pull` tween; `sink` / `hatch` / sky fall from `usePopUpMotion`. The sweep's flinch is `IsoLever` → `flinch`, fed by `useTowerResize` → `sweep.landed` (DeckTowerPage → `lever.flinch`) |
| Lever logic | `src/features/deckTower/useFocusLever.tsx` | when it shows, taps, its popups; one per world in `DeckTowerPage`. `onRecount` fires just before a flip's re-read, so the page holds the tower and resizes it when the new figure lands (`useTowerResize`, DECK_TOWER.md § Tower resizes) |
| Placement | `towerPlatforms.ts` → `leverAt` (1.2, 9.85) | the floor's left corner on screen (low x, high y), beside the floor plate's near end; its hatch is a pawn obstacle drawn after the stack |
| Popups | `src/features/focusMode/FocusDialog.tsx` | turn-on / turn-off / auto-on (§ 1a) / ended / game-blocked |
| Auto-on debt | `src/features/focusMode/autoFocusNotice.ts` | per-device localStorage list of worlds owed the auto-on popup (§ 1a) |
| Auto-off popup | `src/features/focusMode/FocusEndedNoticeHost.tsx` (mounted in `App.tsx`) | checks `GET /api/focus` on sign-in and on every `focus-mode-ended` event; dismiss acknowledges |
| Games menu | `src/features/focusMode/FocusGameGuard.tsx`, wrapping every game route in `src/routes/registry.ts` | refuses a launch with the game-blocked popup, then returns to the menu |
| flp breaks | `useGameBreak` | drops break candidates that `breakCards` (outside cards + remaining, § 6) cannot fill; none left → the break is skipped |

**The lever's life:**

* **Appears** (on the Learning deck only): the hatch's flaps swing down, then the lever rises
  on its lift, which stops flush with the floor. The floor under a standing lever is solid, with no seam.
  Sunk and shut, the hatch is not drawn at all: the corner is plain, flush floor, and the flaps
  appear only while they swing (`IsoLever` → `flapsShown`).
  The rise marks the deck **growing past the threshold while the learner is on the page**. Arriving
  at the Deck Tower (it remounts on every return to `/`), the counts' first landing puts a lever
  that should stand up already standing, unanimated (`useFocusLever` → `firstLoad`, passed as
  `useLeverMotion` `instant`; `usePopUpMotion` → `snap` carries a one-render `instant` to the tweens).
* **Deck swaps** (the trap door, [DECK_TOWER_TRANSITIONS.md](./DECK_TOWER_TRANSITIONS.md)): the
  lever never animates on an open door. Leaving Learning, a standing lever stays up and falls
  off the screen with the old tower (`DeckTowerPlatform` wraps it in `fallSx`; its hatch, lift
  top and shadow are hidden while it falls). Once the old tower clears it is put away sunk and
  shut with no animation (`useLeverMotion` `instant`). Arriving at Learning, it does not come up
  through the hatch: it **falls from the sky** on the incoming pawn's entrance animation
  (`fallFromSky`, the same height, gravity, stretch, landing squash and growing shadow),
  its cue shifted `LEVER_LANDS_AFTER_PAWN_MS` (500 ms) later so it lands a beat after the pawn
  (which lands on the trap door's slam) ([DECK_TOWER.md](./DECK_TOWER.md) § Floor fixtures).
  It is mounted from transition t = 0
  and draws nothing until its fall starts (`useLeverMotion` → `skyFall` `"waiting"`), and it
  falls already standing (sink 0, hatch 1, the hatch hidden under its flush lift), so after
  landing it is in the ordinary standing state. The hatch rise remains the entrance for
  every in-place appearance (crossing the threshold, focus switched off). The rule lives in
  `DeckTowerPage` → `leverArgs`.
* **Tap while off** → it pulls toward the viewer and "Turn on focus mode?" opens. *No* → it
  springs back. *Yes* → focus goes on and the lever **stays pulled**; the tower re-reads its
  counts and **shrinks** to today's set (at most the world's cap) with a shrink from the tower-resize
  library — today, the **card sweep** ([DECK_TOWER.md](./DECK_TOWER.md) § Tower resizes): the
  cards set aside slide out of the tower, the tower settles into the gaps, and the cards fly one
  by one into the lever, which flinches as each lands; the cards in the air show the real
  cards being set aside (`setAside`, § 6). It shows the cards being **stored** in
  the lever, not deleted (the ghost collapse it replaced on 2026-12-07 read as half the deck
  vanishing).
* **Tap while on** → "Turn off focus mode?". *Yes* → it springs back and, once the full counts
  are re-read, the tower **grows** back to the pile with a grow from the same library — today,
  the sky drop, with a **launch** first (the card sweep in reverse, [DECK_TOWER.md](./DECK_TOWER.md)
  § Tower resizes): the stored cards shoot back out of the lever one by one, each growing from
  nothing as it curves up off the top of the screen, the lever flinching at each departure;
  then the camera climbs and they come down on the tower as the sky drop. If the full pile still
  holds 80+ cards that is all — the lever stays. Only if it is under 80 does the lever then
  recede into the platform and the flaps swing up to shut the hole — once the whole resize is
  over, never under the launching cards (`useFocusLever` → `keepUp`, the world's resize busy). (While focus is on the
  counts are narrowed to today's set, so `useFocusLever` holds the lever up until the re-read
  full counts arrive, rather than sinking it on the stale narrowed figure.)
* Switching to the Mastered deck sinks it.
* **The knob shows the state:** red while focus is off, green while it is on. It keys on focus
  actually being on (`useFocusLever` → `focusOn`, a just-confirmed flip included), not on the
  lever being pulled, so the turn-on popup holding it down leaves it red until *Yes*. The colour
  switches at once, no fade.

**A game is refused** when, in every world it can mark (a moded game picks its mode in-game),
focus is on and fewer than `focusGameMinimum(gameId)` cards remain: its `CARD_BASELINES` entry,
or 1 for a game with none (Memory Map, Writing Grid). An flp break with a
smaller board than the game's own uses its adapter's `focusMinimum` instead: a Word Search
break in a tower session needs 7 (`src/games/flpBreak/wordSearchBreak.ts`).

## 6. API

| Endpoint | Body | Returns |
|---|---|---|
| `GET /api/focus` | — | `FocusStatusResponse`: per world `{ on, remaining, breakCards }` + `endedNotices` |
| `POST /api/focus` | `{ world, on }` | `FocusSetResponse`: the new `FocusStatusResponse` + `setAside` (below) |
| `POST /api/focus/notices/ack` | `{ worlds }` | 204 |
| `PUT /api/users/goals` (not a focus route) | `{ readingGoal?, writingGoal? }` | the updated user + `focusAutoEnabled: MasteryWorldId[]` (§ 1a) |

The language is always the account's selected one. Turning a world back on clears its owed
notice. Turning focus off does **not** delete the day's snapshot, so switching off and on again
the same day returns the same set rather than a fresh batch.

**`setAside`** — the faces of the cards the switch moved, for the Deck Tower to print on the
cards it sweeps into / launches out of the lever (§ 5): every off-cooldown card in the world
OUTSIDE today's remaining set, in working-loop order, uncapped. Turning on, it is read after
the switch (the new set); turning off, before it (the set being given up). A switch that
changes nothing returns `[]`. Each `FocusCardFace` is `{ word, pinyin, gloss, iconId }`:
the pinyin and gloss resolved with the flp's own sense rules (`server/utils/definitions.ts` →
`resolveDisplayPronunciation`, `resolveDisplayDefinition`), the icon the card's own layout's
first item else the det default (served from our copy, `GET /api/icons8/:iconId/image`).
About 60 bytes a card (Reading's ~1,670 ≈ 100 KB).
*Code: `server/contracts/focusMode.ts` → `FocusCardFace`, `FocusSetResponse`;
`server/services/FocusModeService.ts` → `setFocus`, `cardFacesOutside`;
`server/dal/implementations/FocusModeDAL.ts` → `listCardFaceRows`.*

*Code: `server/controllers/FocusModeController.ts`, `server/routes/focusModeRoutes.ts`,
`src/api/focusMode.ts`. Tests: `server/__tests__/focusMode.test.ts`.*
