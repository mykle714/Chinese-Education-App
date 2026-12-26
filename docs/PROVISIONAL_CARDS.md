# Provisional Cards — nothing blocks on card count

**Status:** implemented and on PPE (migration 140, shipped 2026-08-08).

---

## 1. The philosophy

> **No game and no flashcards learn page may ever refuse to start because the learner
> does not have enough cards.**

This is a hard rule, not a goal. Every surface that used to say *"You need 20 Learning
cards to play — you have 3"* now says nothing at all: the server quietly **lends** the
learner the cards they are missing and the round starts.

Five separate minimums used to enforce this the other way. Each was a dead end that
punished exactly the learner who most needed to practise — the new one:

| Surface | Old block | File it lived in |
|---|---|---|
| Bubble Match (archived 2026-11-23) | 20 (distribution sum) | `src/games/bubble-match/constants.ts` |
| Match Speed | 20 (`ENTRY_GATE_CARDS`) + "no on-mode cards" | `src/games/match-speed/constants.ts` |
| Speed Reading | 20 (`ENTRY_GATE_CARDS`) | `src/games/speed-reading/constants.ts` |
| Word Search | 9 distinct-character words | `src/games/word-search/constants.ts` |
| flp | 20 (`MIN_LIBRARY_CARDS`) | the old Home page (`FlashcardsDecksPage.tsx`, since deleted) |

They are now **baselines** — how many cards the surface *wants*, not a bar the learner
must clear — and they live in exactly one place:
`CARD_BASELINES` in **`server/contracts/wire.ts`**, shared by both sides.

The only entry conditions that remain anywhere are the ones no amount of lending can
fix: **being signed out**, and **Word Search being Chinese-only**.

**One deliberate exception: focus mode** ([FOCUS_MODE.md](./FOCUS_MODE.md) § 4). A world the
learner has put in focus mode serves only that day's remaining focus cards, below the
baseline if need be, and never lends: the focused round rides the collection slot
(`CollectionFilter` `{ kind: 'focus' }`), so every lend tier's `!collection` gate skips it.
An flp break in a focused world draws from outside the set instead (`{ kind: 'outside-focus' }`,
FOCUS_MODE.md § 4a) and never lends either.
A focused break pads from the learner's own cards outside the set, so it never needs to lend (FOCUS_MODE.md § 5).

---

## 2. What a provisional card is

A **provisional card** is a real vet row (`vocabentries_zh` / `vocabentries_es`) in
bucket `'provisional'`, created by the server so a surface could reach its baseline.

It is a real row on purpose. The alternative — an ephemeral in-memory list — cannot
record a mark, and a learner who spends a whole game on a word must not lose that
progress. So:

* it has a real `id`, so `POST /api/flashcards/mark` works against it unchanged;
* it has a real `typedMarkHistory`, so utcm banding and cooldowns work unchanged;
* it is **hidden from every "my cards" surface** until the learner sorts it;
* it **persists** after the round. It is never garbage-collected, because deleting it
  would throw away the marks earned on it.

### Tracked rows (migration 203)

`'provisional'` means **lent by the server**, and only the lend path writes it
(`ProvisionalCardDAL.insertProvisional`). Every other path that needs a hidden row, one
that holds progress without being in the learner's deck, writes **`'tracked'`**
(`VET_TRACKED_BUCKET`, `server/dal/shared/vetTable.ts`):

| Writer | Why it needs a hidden row |
|---|---|
| `VocabEntryDAL.ensureCharacterMarkStates` | a word's writing mark fans out to its characters (WRITING_PRACTICE_REWORK.md § 3a) |
| `server/dal/shared/writingDeck.ts` → `ensureCharacterRows` | Writing Grid / Superposition deals, and the writing deck's materialization (§ 3d there) |
| `LaunchDuelDAL.ensureWordCard` → `server/dal/shared/trackedRows.ts` → `ensureTrackedRows` | a word matched in a Launch duel that the learner has no card for ([LAUNCH_GAME.md](./LAUNCH_GAME.md) § 5) |
| `VocabEntryDAL.undoSortedRow` | an undone sort whose card already carries marks (§ 7) |
| `VocabEntryDAL.demoteLibraryRowToTracked` | "Remove from Learning" (§ 7) |

A tracked row behaves like a lent one everywhere **except lending**: every sorted read
hides it, it accepts marks, sorting promotes it in place (`isHiddenBucket`,
`server/contracts/wire.ts`), and discover still offers it. But `findHeldProvisional` (the
re-lend source) and `listProvisionalKeys` (the post-round sort offer) read
`'provisional'` alone, and the client's `isProvisional` (lent badge, marked-lent tally) is
`'provisional'` alone. Lending targets new users, so it must never hand back a bare
character row or a word the learner removed on purpose.

**No backfill.** Nothing on a row records which path created it, so rows made before
migration 203 by the four tracked writers are still `'provisional'` and can still be
re-lent. Only rows written since then are tracked.

### The bucket rule

Every vet read must decide which bucket it means. Getting this wrong fails *silently*
in both directions, so the two predicates are centralized in
**`server/dal/shared/vetTable.ts`**:

```ts
vetSortedClause(alias?)      // "starterPackBucket" = 'library'
vetPlayableClause(alias?)    // "starterPackBucket" IN ('library','provisional','tracked')
vetProvisionalClause(alias?) // "starterPackBucket" = 'provisional'   (lent only)
vetHiddenClause(alias?)      // "starterPackBucket" IN ('provisional','tracked')
```

**The rule of thumb (revised 2026-08-20):**

* Does the query **select cards**, for any purpose at all? → **SORTED**. That now
  includes the game pools and the flp working loop, which used to be the whole of
  PLAYABLE. A lent card reaches a round by being **named** (`lentIds` / `fetchRowsByIds`),
  never by satisfying a bucket predicate — see § 4b.
* Is it supply that is **not** card selection? → PLAYABLE. Exactly one read qualifies:
  Speed Reading's distractor *characters*, which decorate a round rather than being
  studied in it, and which a near-empty deck must still be able to produce.

Current classification (all call sites):

| Read | Clause | Where |
|---|---|---|
| `fetchGameCandidates` (all game pools) | SORTED **+ `lentIds`** | `OnDeckVocabService.ts` |
| `fetchFlpCandidates` (flp loop **and** refill — one shared source) | SORTED **+ `lentIds`** | `OnDeckVocabService.ts` |
| `fetchRowsByIds` (the lend tier's own read) | BY ID | `OnDeckVocabService.ts` |
| `countSorted` (what the baseline is compared against) | SORTED | `ProvisionalCardDAL.ts` |
| `findHeldProvisional` (the re-lend source) | PROVISIONAL | `ProvisionalCardDAL.ts` |
| `getLibraryDistractors` (Speed Reading filler characters) | PLAYABLE | `SpeedReadingDAL.ts` |
| `listProvisionalKeys` (the post-round sort offer) | PROVISIONAL | `ProvisionalCardDAL.ts` |
| `getRecentUsers` (tdp usage stats: "sorted" = not hidden) | NOT HIDDEN | `UsageStatsDAL.ts` |
| `getLibraryCards` / `getMastered…` / `getNonMastered…` | SORTED | `OnDeckVocabService.ts` |
| `getCategoryCounts` (band figures: td's cards page filter keys, Account) | SORTED | `OnDeckVocabService.ts` |
| `bulkFindByKeys`, `findByTokens`, `findRelatedBySharedCharacters`, `findUsedInForCharacter` | SORTED | `VocabEntryDAL.ts` |
| community feed | SORTED | `CommunityLayoutDAL.ts` |
| `estimateLevel`, discover supply, quick-mark supply, `_hydrateCards.sorted`, `getProgress` | SORTED | `StarterPacksService.ts` |

The **writing flp** reads neither bucket rule: it reads the writing deck
(`server/dal/shared/writingDeck.ts` → `writingDeckFrom`) — single characters of the
learner's SORTED words, backed by their character rows in any bucket, plus virtual rows
for characters with no row yet. A virtual character that is dealt (or picked into a focus
snapshot) gets a hidden `tracked` row then, by the same insert the Writing Grid uses
(`ensureCharacterRows`), so its marks land on a vet row and it is never re-lent
(WRITING_PRACTICE_REWORK.md § 3d). The writing world itself never lends.

Two by-id reads are **deliberately unfiltered** — `findByIdAndLanguage` and
`findByUserAndKey`. Bucket visibility is a property of *list* reads; "give me the row
whose id I already hold" must find a provisional card, or marks and the sort promotion
would break.

---

## 3. Which words get lent

`ProvisionalCardService.ensureBaseline` (policy) over `ProvisionalCardDAL.findCandidates`
(SQL). Selection order:

1. **Nearest level first** — `ABS(difficulty - level) ASC`, so in-level words come first
   and the search widens outward only as far as the data forces.
2. **Then commonality** — `frequencyScore DESC NULLS LAST`, so the most useful everyday
   word at that level is lent first.
3. **Then `id ASC`**, a stable tiebreak so repeat calls are deterministic.

Excluded by construction:

* any word the learner already holds a vet row for, **in either bucket** — so a word is
  never lent twice, and never lent when it is already in their deck;
* words they explicitly **skipped** in discover — unless fresh supply is exhausted, at
  which point a second pass recycles them (a skipped word beats not playing);
* words failing the supply gate (`discoverable = TRUE`, every language) —
  kept in step with the discover supply query so a lent word is always a word the sort
  flow can later offer.

The level comes from `StarterPacksService.estimateLevel` — the same cold-start seed
discover uses — so a lent card sits at the difficulty the learner would have been
offered to sort anyway. A brand-new learner estimates level 1 and is lent the most
common level-1 words (一, 一下, 一点, 三, 上, …), which is the right first experience.

**Supply exhaustion is not an error.** A learner who has sorted or been lent every
discoverable word gets `shortfall > 0` and a smaller round. Never a block screen.

---

### 3b. Re-lend before minting (unconditional since 2026-08-20)

*Code: `ProvisionalCardService.acquireLentCards` (policy),
`ProvisionalCardDAL.findHeldProvisional` (the re-lend query),
`ProvisionalCardDAL.findCandidates` (the mint query),
`OnDeckVocabService.fetchRowsByIds` (turning ids back into rows).*

`findCandidates` refuses any word the learner already holds **in either bucket** —
`'library'` means it is in their deck, `'provisional'` means it is already lent. That
is correct for *minting* a new row, but it made minting the **only** thing lending
ever did, so every unfilled slot grew the provisional holding by one row forever.

`findCandidates` also never mints a word on `ACP_EXCLUDED_WORDS`
(`server/utils/sortPackRules.ts`): a lent card is promoted by sorting it in acp, and acp
never offers those grammatical words (docs/DISCOVER_FLOW.md § "Card supply gate").

Every lend is now two steps, in order:

1. **Re-lend** — hand back provisional rows the learner **already holds**, nearest the
   target difficulty first. Costs nothing, mints nothing, and the row carries whatever
   marks it collected the last time it was out.
2. **Mint** — only what step 1 could not cover, via `findCandidates` as before.

`acquireLentCards` returns `lentIds` (both steps) plus `granted`/`grantedWords` for the
**minted** half alone — the "we lent you these cards" notice is about words the learner
is seeing for the first time; a re-lent row was announced when it was first minted.

**Why it became unconditional.** Until 2026-08-20 re-lending ran only for a
*tier-targeted* draw (the now-archived Hydra Bubbles asking for a colour), on the reasoning that every other
caller could already reach its held provisional rows through the ordinary pool query,
which was `vetPlayableClause`. That reasoning died with § 4b: selection is sorted-only
now, so a held row is invisible to every ordinary query, and mint-only lending would
have grown the bucket by a fresh batch on **every** round. Re-lending is what caps the
bucket at the learner's true deficit.

It is also what makes `countSorted` safe as the baseline's measure (§ 4b): a learner
who is 16 cards short is topped up from the 16 they already hold, not with 16 new ones,
however many times they enter.

**Cooldown.** Re-lending is a cheaper way to fill a slot, not a licence to re-serve a
resting card. `findHeldProvisional` does not filter on cooldown — that is per-surface,
since each cools on the mark type it emits — so the filtering happens where the rows
are turned back into cards: `fetchRowsByIds` drops any that are still resting (unless the
caller says the ids are an obligation — see its `ignoreCooldown`, which only a Study
Challenge board passes), exactly
as `fetchGameCandidates` splits fresh from cooled.

**Status: BUILT.** Unconditional since 2026-08-20. `OnDeckVocabService.fetchRelendable` is gone — its SQL moved to the
DAL as `findHeldProvisional`, which is where a query belongs.

### 3c. (Removed) Tier-targeted lending

Lending by difficulty **tier** relative to the learner's level (`?lendLevelOffset=`,
`ProvisionalCardService.resolveLendLevel`, and the "a lent card keeps its lend tier"
serving rule) existed only for Hydra Bubbles and was removed when it was archived on
2026-11-23 ([ARCHIVED_FEATURES.md](./ARCHIVED_FEATURES.md)). Every lend now centres on the
learner's own estimated level; `acquireLentCards` / `lendCards` still accept an optional
`level` pin, which no caller passes today.

---

## 4. Where provisioning happens

Always server-side, implicitly, when a surface fetches its card set. The client never
asks for cards to be lent.

There are **two triggers**, and they answer different questions:

| Entry point | Question | Caller |
|---|---|---|
| `ensureBaseline(userId, language, N)` | "has this learner SORTED at least N cards?" | `OnDeckVocabController`, before assembling any set |
| `acquireLentCards(userId, language, n, mode, { level?, excludeIds? })` | "put n lent cards at this round's disposal" — re-lend first, mint the rest, return their ids | `OnDeckVocabService`, at the BOTTOM of every fill ladder (§ 4b); `getFillerPool`'s last rung |
| `lendCards(userId, language, n, mode, { level? })` | "mint exactly n, whatever they hold" — the minting half, called only by `acquireLentCards` | `ProvisionalCardService`, internal |
| `getFillerPool(userId, language, n, excludeWords)` | "n cards to PAD a board with, easiest first" — the `mastered-first` ladder: Mastered (most recently mastered first) → Comfortable → Target → Unfamiliar → lend. Returns vet ids in ladder order | `OnDeckVocabService.getChallengeGamePool` and `getWordSearchGrid`'s challenge branch, i.e. every Study Challenge board (docs/STUDY_CHALLENGE.md § 5.2) |

⚠️ **`getFillerPool` is the odd one out: it lends LAST but it is not really about
lending.** The other two answer "does this learner have enough cards"; this one answers
"which of their own cards should pad a board that is measuring something ELSE" — a
challenge round measures its nine contested words, so its filler must not be a source
of difficulty. Lending is merely its final rung, reached by a brand-new player and by
nobody else.

`level` is a **centre, not a filter**. `findCandidates` orders by
`ABS(difficulty - level)`, so an exhausted level widens outward instead of returning
nothing — which is the reason a nonsense level can never starve a round.

**The cooldown-exhaustion case no longer lends** (2026-08-20). A learner with 400 sorted
cards is far past the 20-card flp baseline, so `ensureBaseline` no-ops — and if every one
of those cards is resting, the loop now **re-serves the cooling ones** rather than asking
for the difference in lent cards. See § 4b; this was the single largest source of
unexpected lending.

Consequence worth knowing: **lending is a cold-start event again**, not a routine one.
There is still no hard cap on outstanding lent cards, but the two mechanisms in § 3b and
§ 4b bound it in practice — re-lending covers a repeat deficit from rows the learner
already holds, and a learner with cards of their own never reaches the lend tier at all.
The end-of-session "sort these cards" CTA remains the pressure valve.

`OnDeckVocabController` calls `ensureBaseline` **before** assembling any set:

| Endpoint | Surface | Notes |
|---|---|---|
| `GET /api/onDeck/gamePool?surface=…` | Match Speed, Speed Reading | Skipped when `need` is set (a partial refill — see below) |
| `GET /api/onDeck/wordSearchGrid?surface=word-search` | Word Search | Escalating retry, see §6 |
| `GET /api/onDeck/distributedWorkingLoop` | flp | Always `'flp'`, and **only with `?lend=1`** — the session's lend switch, on once the learner's own off-cooldown cards are spent (DECK_TOWER.md § Running out of ready cards). Called when a Deck Tower study session deals its loop (`useWorkingLoop`); an unplayed lent card is re-lent next time (§ 3b), not re-minted |

**Partial refills never provision.** A request with `need=N` (a mid-run top-up) is
skipped by the baseline check: the player is mid-session with a board already in hand.
(A per-game opt-out, `ROLLING_SUPPLY_SURFACES` / `lendOnRefill`, existed for Hydra
Bubbles and was removed with it on 2026-11-23.) Note that Match Speed's buffer top-ups
send no `need`, so they do run the baseline check (docs/GAMES_FEATURE.md § "Game pool
request").

An unrecognized or missing `surface` param (an older client) falls back to the requested
distribution's own total, so it still never blocks.

### 4b. Lend LAST — where lending sits in the selection order

*Code: `OnDeckVocabService` → `getDistributedWorkingLoop`, `getNextLibraryCardWithFallback`,
`getGameVocabPool`, `getWordSearchGrid`, `lendGameCandidates`, `lendIntoLoop`,
`fetchRowsByIds`; `ProvisionalCardService` → `ensureBaseline`, `acquireLentCards`.*

**The rule (2026-08-20).** Lending exists for a learner who **has not sorted enough
cards**, and for nothing else. A learner with a real deck whose cards are merely
*resting* is not short of cards: the surfaces **re-serve their cooling cards** instead.

So lending is the **bottom** of every fill ladder:

| Tier | flp working loop | Game pool / Word Search grid |
|---|---|---|
| 1 | each quota, from its own category (`rankCardQueue`: recent longest-waiting first, then stale own-before-lent easiest first) | each requested bucket, FRESH cards only |
| 2 | borrow across categories in the mode's `fillOrder` | borrow FRESH cards in `GAME_FALLBACK_ORDER` |
| 3 | — (no cooled tier since 2026-11-11, below) | COOLED cards (requested buckets → fallback) |
| 4 | — | soft-`avoid`ed cards (just cleared) |
| **5** | **lend** (re-lend, then mint — § 3b), **only with the session's lend switch on** | **lend** (re-lend, then mint — § 3b) |

Two things moved on 2026-08-20:

* **lending fell from tier 2 to tier 5**, replacing the 2026-08-17 "lend before you
  borrow" rule and its 2026-08-19 narrowing (which capped the games' tier-2 lend by
  what the borrow pass still held — a patch on the ordering rather than a fix to it);
* **the flp gained a cooled tier**, which it never had. A loop that could not be filled
  from rested cards previously either minted new words or came back short.

**The flp's cooled tier was removed again on 2026-11-11**, and its lend tier put behind a
switch. Cooling cards on the flp played but earned nothing, cycled forever, and made the
Deck Tower — which counts only off-cooldown cards — count down cards it never counted. The
flp now deals the learner's own off-cooldown cards and nothing else; when they are spent it
shows an out-of-ready-cards card and turns on the session's **lend switch** (`?lend=1` on the
deal and break refill, `lend: true` on the mark), and only then lends
([DECK_TOWER.md](./DECK_TOWER.md) § Running out of ready cards). The original problem the
cooled tier solved — minting on every load — stays solved: the flp lends only after the
learner has run out and seen the card, not to fill an underfilled quota. The games keep
their cooled tier.

#### Why lend-first was wrong

A quota underfills far more often than "its category is spent". It underfills whenever
the learner's deck is **shaped** differently from the quota:

* the flp Mix loop asks for 1 `Mastered` + 2 `Comfortable`, which a young deck simply
  does not have — so every load minted cards, and every correct mark minted another
  (`getNextLibraryCardWithFallback` lent one card per refill: 14 lends in a single dev
  session);
* a game buckets by the track it **emits** (§ *Games select by their own mark type*,
  [MASTERY_REWORK.md](./MASTERY_REWORK.md)). Speed Reading emits READING marks, and a
  typical learner has almost no reading history, so *every* card bands `Unfamiliar` on
  that track and 18 of its 20 quota slots are unfillable **on a library of any size**.
  A minted row is itself `Unfamiliar`, so lending could never close them: every load lent
  ~18 more, permanently. A dev account with a 20-card library accumulated **450**
  provisional rows; another, holding 185 real cards, had been lent **184**.

The replacement is not a cap or a subtraction — it is the ordering. A cooling card of
the learner's own is a better answer to "I have nothing fresh to show" than a word they
have never chosen, and it is always available to a learner who has cards at all.

#### What the cooled tier costs (games)

A mark fired at a still-cooling track is **dropped** at `POST /api/flashcards/mark`
(the hard "next markable at" guard — [FLASHCARD_REVIEW_HISTORY_IMPLEMENTATION.md](./FLASHCARD_REVIEW_HISTORY_IMPLEMENTATION.md) § "Cooldown is a hard next-markable-at"). So
tier-3 cards **play but earn nothing**. (This cost is why the flp no longer has the tier —
see above.)

That is the intended shape: the cooldown exists precisely so that re-answering a card
inside its window earns nothing, and a learner who has reviewed their whole deck today
should reach the end of the session rather than be handed an endless supply of borrowed
words. It is tracked, not silent — the `[MarkSuppressed]` log carries the serving
surface so tier-3 suppression can be told apart from the focus-mode suppression
that is intended.

#### Provisional rows are not ordinary candidates

The ordering alone would not have been enough. Lent rows are **never on cooldown** and
**always band `Unfamiliar`**, so once a few had accumulated they out-competed the
learner's own cards in every round, forever — which is why the dev accounts above were
playing almost entirely on borrowed words even on loads that lent nothing new.

So every selection query is now **sorted-only** (`vetSortedClause`), and a lent card
enters a round only by being **named**:

```
ensureBaseline / acquireLentCards  →  lentIds: number[]
                                   ↓
  candidate queries admit them:  (vetSortedClause() OR ve.id = ANY($n))
  or address them directly:      fetchRowsByIds(ids)
```

`lentIds` threads from the controller's baseline top-up into `getGameVocabPool`,
`getWordSearchGrid` and `getDistributedWorkingLoop`; the tier-5 lend inside those
methods gets its own ids back from `acquireLentCards`. **A surface that forgets to pass
them will not see the cards it was just lent.**

#### The baseline counts SORTED cards

`ProvisionalCardService.ensureBaseline` compares the baseline against
`countSorted` — the learner's `'library'` rows alone. It used to count outstanding
provisional rows too, which made the baseline unfalsifiable: the account with 4 sorted
and 184 lent rows read as "well past baseline", so it was never topped up and every
round was played on borrowed words.

Counting sorted cards only is safe **because of § 3b**: the lend path re-lends rows the
learner already holds before it mints anything, so the deficit is covered from the
existing bucket rather than by a fresh batch each time. Measured on a 4-sorted-card
account, four consecutive Speed Reading entries minted **16 rows once** and re-lent the
same 16 on every subsequent entry.

#### Who still reaches tier 5

* a genuinely **under-supplied** learner whose baseline top-up could not cover the board
  (dictionary supply exhausted);
* **Word Search**, via the controller's `PROVISION_RETRY_FACTOR` escalation — the one
  surface where meeting the baseline does not guarantee a playable round (§ 6).

Two sessions never reach it:

* **focused rounds** (`CollectionFilter` `{ kind: 'focus' }`, [FOCUS_MODE.md](./FOCUS_MODE.md)) —
  a round padded with words outside the day's set is not that day's set;
* **partial game refills** (`need` is set).

Since § 3b a lent card is **not** always `Unfamiliar`: a re-lent card carries whatever
history it earned the last time it was out. Any code that assumes "lent ⇒ Unfamiliar"
(the `canLendProvisional` rationale in `OnDeckVocabService`) holds only for the minting
half.

---

## 5. What the learner sees

### Before the round — `src/components/ProvisionalCardsNotice.tsx`

Any round that uses lent cards says so first. Not saying it would be worse than the
block: the learner would meet words they never sorted and assume the app was confused.

Whether the notice can **name** the words is a per-surface property, shared as
`CARD_BASELINE_ITEMIZED` in `server/contracts/wire.ts`:

| Surface | Itemized? | Why |
|---|---|---|
| Speed Reading, Word Search | **yes** — tabulates the exact cards | fixed, known set |
| Match Speed | no — generic message | deals from a rolling buffer |
| flp | no notice — the flp's out-of-ready-cards card announces lent cards (DECK_TOWER.md § Running out of ready cards) | working loop refills as you go |

The copy (title "Borrowed cards", one "Let's play" button): itemized — "You don't have
enough cards to play \<game\>. We're lending you these cards:" over the grid; generic —
"You don't have enough cards to play \<game\>. We're lending you some!". Nothing under it
explains the hourglass: the heading wears it large, and the in-round mark does the rest
(until 2026-12-22 a footnote read "The [hourglass] marks them. Keep any you like at the
end.").

An itemized notice shows a **grid of the app's real mini vocab cards, two per row**,
one per lent card (`src/components/ProvisionalCardGrid.tsx`). The cards are
`MiniVocabCard` itself — the same 92×132 thumbnail the Deck Tower's cards page,
Quick Mark and the flashcard back render — not a preview-only card design. A bare word
list was the first version and was not enough: a learner handed words they never sorted
cannot judge them without the meaning, and cannot recognise them later if the preview
looks nothing like the card they end up with. Because the card resolves everything from
the entry it is given (sense-aware dd + pinyin, icon or icon layout, per-card color and
text-color overrides), the preview agrees with the card face the learner
is about to meet by construction rather than by re-implementing it.
The cards are printed on the Deck Tower's card stock in its **still** variant
(`src/components/miniCardStock.ts` → `STILL_CARD_STOCKS`: the two-sided thick panel, no
press, since the preview is read-only). `ProvisionalCardGrid` takes the host's surface as
`ground` and sets the cast shadow from it: `COLORS.infoCard` on the notice, the theme's
`flashcard.flashCard` on the sort offer's popup. Its scroll area pads right/below by
`CARD_STOCK_OVERHANG_PX` so the wall and shadow are not clipped.

The **mastery strip is suppressed** here (`showMasteryStrip={false}`, a prop added to
`MiniVocabCard` for this): a borrowed card's bars are empty before the round and a
partial round's marks after it, and the dialog is asking whether the learner wants the
word, not how well they know it. Suppressing it also drops the strip's reserved height,
so the definition sits lower on the card.

Layout history, all of it driven by the same ~276–340px-wide popup: a three-column
`word1 · pinyin · dd` table → one full-width pill per card → the 2-column
`MiniVocabCard` grid (all three on 2026-08-18). The table spent two nowrap columns before
the definition got any width, so long dds clipped. The pills fixed the clipping but were
still a bespoke shape describing a card rather than showing one. Two per row is
arithmetic, not taste: the card's width is fixed at 92px, so a row is 2 × 92 + 16 = 200px
— three per row (what `MiniVocabCardGrid` does at 364px) does not fit the popup, two does
comfortably, and it halves the vertical run so a typical lent set (4–8 cards) is fully
visible inside the popup's `maxHeight` instead of scrolling. The grid is deliberately
NOT `MiniVocabCardGrid`: that component owns a 3-per-row track plus paced incremental
reveal for decks of hundreds, where a lent set is a handful of cards in a dialog. There
is deliberately **no container box** behind the cards — the beige panel the original
table sat in read as a mis-drawn frame on the notice's equally-beige card.

The preview is READ-ONLY: no `onClick` is passed, so the card renders with a default
cursor and no hover highlight. Tapping a lent card does nothing; the dialog's own buttons are
the decision.

**Known gap — CLOSED.** A card previewed from the fetched path (below) is adapted from a
`DiscoverCard` by `discoverCardToProvisionalEntry`, which cannot supply `category`, so
those previews used to carry no utcm badge where the surfaces holding real vet rows
(Speed Reading) did. The **corner badge no longer exists** on any mini card
(see [MASTERY_REWORK.md](./MASTERY_REWORK.md) § "Mini cards — the mastery strip"), so the two
paths now agree by construction. The matching `typedMarkHistory` gap likewise does not
show, since the strip is off on both paths.

There is no way to decline. Declining would mean not playing, which is the outcome this
whole rework removed.

Because the notice opens the moment a round is primed, **every game freezes while it is
up** — its clock and anything else that advances on its own. Reading
which cards were lent to you is not playing, so it isn't charged to the run. See
[GAMES_FEATURE.md](./GAMES_FEATURE.md) § Popups pause the clock for the per-game table.

The client derives the notice from the served cards themselves
(`card.starterPackBucket === 'provisional'`, via `provisionalEntries` in
`src/utils/provisionalCards.ts`), so nothing extra rides on the wire. Word Search is the
one exception: its grid payload carries `PlacedWord`s rather than vet rows, so the server
reports a flat `provisionalWords: string[]` instead of threading a flag through the grid
generator — and the notice turns those words into cards by fetching them
(`useProvisionalEntries`, `src/hooks/useProvisionalEntries.ts`).

### During the round — the lent badge (`src/components/LentCardBadge.tsx`)

The notice is a one-shot: once dismissed, a learner mid-round has no way to tell a
borrowed word from one of their own. That gap is widest on exactly the surfaces whose
notice is generic — Match Speed and flp cannot even name the set, and a streaming
supply keeps adding to it after the notice is gone.

`LentCardBadge` is the in-round tell: **one icon**, shown large on the notice and small
on every lent word in play, so the learner meets the mark before they have to read it.
The icon is currently the **icons8 "Hourglass" (id `15850`)**, held in one constant
(`LENT_ICON_ID`) — a deliberate placeholder, and the reason both sites go through this
module rather than naming an id each.

| Site | Form |
|---|---|
| `ProvisionalCardsNotice` heading | 30px icon beside the title |
| `MatchSpeedCard` | 13px `LentCardBadge` on a translucent disc, **top-left** corner (`left={3}`, since 2026-12-22), **foreign face only** |
| flp card (`FlashCardSection` → `CardFaceSide.cornerBadge`) | 16px `LentCardBadge`, top-right of the printed panel, **both faces** (the writing flp's faces too); dropped on the back face while the fie canvas is up |
| `WordSearchWordList` | 14px `LentCardIcon` right after the lent word's gloss — never on the grid |
| `SpeedReadingPrompt` | 18px `LentCardIcon` (14px on a sentence round) after the pinyin — never on an option |
| `MemoryMapPrompt` | 16px `LentCardIcon` leading the controls row when the target is lent — never on a map word |
| `SuperpositionHints` | 16px `LentCardIcon` beside a lent word's audio button, in its word-info column — never on a tile. The deal says which words are lent: `SuperpositionWord.lent` (`server/contracts/superposition.ts`), from the candidate row's `starterPackBucket` (`WritingGridDAL.findCandidateWords` → `lent`) |

Writing Grid lends (§ 4) but shows **no mark**, by decision. Superposition and Writing Grid
show no arrival notice and no keep offer.

**Memory Map's notice and offer** (`MemoryMapStage`): the notice opens only when the
break's own load lent NEW words onto the map (the lent ids in `MemoryMapResponse.newlyPlaced`),
lists them, and uses its own body sentence (`itemizedBody`: "You don't have enough cards to
fill your map. We're lending you these cards:"); the 3·2·1 waits for it. Lent words left on the map by
an earlier break are not announced again. The keep offer lists only the lent words the
player **answered** this break, any colour (`useMarkedLentWords`, fed by
`useMemoryMapRun`'s `onWordResolved`) — a lent word that only sits on the map is never
offered — and holds the break's report until it is answered.

**The placement rule: the mark never sits on anything that could point at the answer.**
Each site above puts it on the QUESTION (a prompt, a gloss) or on a card that is the whole
question, never on a candidate answer. Speed Reading's two options differ by one
character, so a marked option would be the answer; a marked Memory Map word or Word Search
letter would be a word to find without reading it.
**Match Speed's badge goes on the FOREIGN side only, and that is correctness rather than layout.**
Badging both faces of a lent pair would mark two board cards as belonging together, so a
player could match by badge instead of by reading — the same leak Match Speed's fixed
card size exists to prevent ([MATCH_SPEED_GAME.md](./MATCH_SPEED_GAME.md)). One badged
column leaks nothing: every English card is unbadged whatever its partner is.

⚠️ **Deploy caveat.** `GET /api/icons8/:id/image` does **not** lazily download — it 404s
on a missing row, unlike `POST /api/icons8/:id/ensure` (`Icons8Controller`). The `icons8`
table syncs PPE → dev only (`/data-ppe-to-dev`), so a row present on a dev box is not
evidence it is on PPE. `LentCardIcon` therefore hides itself on image error: a missing
icon degrades to no badge rather than a broken-image glyph on every card. Before this
ships, confirm the id exists on PPE (`SELECT 1 FROM icons8 WHERE "icons8Id" = '15850'`)
and `POST /api/icons8/15850/ensure` there if it does not.

### After the round — `src/components/ProvisionalSortOffer.tsx`

The same table comes back as a **popup** asking *"Keep these cards?"* — "We lent you these
cards, do you want to continue studying them?" — with **Add the cards** / **No thanks**
(singular: "Keep this card?" / "…this card, do you want to continue studying it?" / **Add
the card**). The title carries no count: the grid shows it. This is the best possible moment to ask: the learner
just spent a whole round with those words. Accepting opens the sort flow in set mode
(§ 7) on exactly those words, which ends on its own completion popup (§ 7).

#### The offer lists what was REVIEWED, not what was served

A surface with a **fixed board** (Speed Reading, Word Search) can list the
cards it was handed, because dealt *is* played. A surface whose supply **streams** cannot:
the served set is strictly larger than the played one, and each streaming surface used
to accumulate it at a different — and progressively earlier — moment.

| Surface | Used to record | What that over-offered |
|---|---|---|
| Match Speed | on **fetch**, every buffer top-up | cards that never reached the board |
| flp | on **entry to the working loop** | the loop holds ~10, so a session ended after 3 offered all 10 |

Both now record at the **mark call site** instead, through the shared
`useMarkedLentWords` (`src/hooks/useMarkedLentWords.ts`). (flp's arrival notice, which
read `provisionalSeen`, was replaced on 2026-11-11 by the out-of-ready-cards card, and
`provisionalSeen` was deleted with it.) The *offers* moved to the reviewed set, including flp's exit offer, which no longer asks a
learner leaving about words they never saw.

**Any attempt counts — a hit, a miss, or a mark the server drops on cooldown.** This is
why recording happens at the call site rather than off the mark response:

* a **miss** is the best possible reason to keep a card, so correctness-only would
  systematically drop the word the player just failed;
* a **suppressed** mark writes nothing (§ 4b, the hard "next markable at" guard). For lent
  cards that is routine rather than exotic: the server **re-lends** rows the learner
  already holds before minting new ones (§ 3b), and the cooldown clock keys off the last
  *correct* mark on the track — so a learner returning inside the window replays the same
  borrowed cards with every mark dropped. Keying the offer on what the server recorded
  would hand that session an **empty** offer, which is a quieter failure than the
  over-offer it replaced. (A freshly minted card has no history, so its first mark can
  never be suppressed — this case is re-lent cards only.)
* the mark request is **fire-and-forget** and races the round ending, so its response may
  not have landed when the offer is built.

A server-side `typedMarkHistory <> '{}'` filter was considered and rejected for the same
reason in reverse: a re-lent card arrives already carrying marks, so the server cannot
tell "reviewed this run" from "reviewed last month".

**On a game** the offer stacks over the run's own result and opens **immediately** when
the round ends — there is no delay (there used to be a 1.4 s `SORT_OFFER_DELAY_MS` beat;
it was removed). `useProvisionalSortOffer` (`src/hooks/useProvisionalSortOffer.ts`) owns
the open/minimized/dismissed state and resets the whole thing on a replay so a second run
is judged on its own.

The offer collapses to a **top-left** corner puck in ink (`COLORS.infoInk`, white icon).
(The shared end-of-run popup, `GameEndPopup`, collapsed top-right; it was archived with
its last caller on 2026-11-23.)

Minimizing the offer is the "not right now, but don't take it away" answer — it lives on
as the corner puck for the rest of the round; **No thanks** dismisses it for good. The
collapse/restore mechanics live in `src/components/MinimizablePopup.tsx`. The scrim covers
the **entire screen**, the game's header included: `MinimizablePopup` portals it to the
phone frame (`useScreenOverlayHost`), while the puck docks into the game panel's corner
(`puckAnchorSelector=".game-frame"`). `inPlace` (`ProvisionalSortOffer`'s prop) keeps it
inside its parent instead (docs/UX_AND_NAVIGATION.md § Dimming the background).

**On flp** there is no scoreboard to attach the offer to — a study session ends when the
learner LEAVES — so the offer is made **on the way out, but never in the way**. The back
arrow always leaves at once (the tower climbs out as usual); if the visit REVIEWED any
borrowed card (`provisionalReviewed`, not the loop's untouched tail — see the subsection
above), the tap also queues the offer with those words snapshot, and it opens on the Deck
Tower the moment the climb-out lands — the session's `parked` edge, since a climbed-out
session stays mounted, parked, under the tower and the popup portals to the phone frame.
A visit that reviewed no lent card queues nothing. **Add the cards** goes to the sort
flow; **No thanks** just closes it. Before 2026-12-07 the offer instead *intercepted* the
first Back tap (a one-shot `exitOfferShown` gate with a **Leave anyway** button, and a
`PawnLoader` while the lookup ran); stopping the exit to ask felt wrong, so it moved to
the landing page. There is no loader now — nobody is waiting on the lookup — and an empty
or failed lookup (`useProvisionalEntries` maps a failure to an empty list) simply never
shows (`onNothingToOffer` closes it). Tapping the tower again un-parks the session and
closes any offer still up or loading, so a dive never lands under the popup. It is not
minimizable — the session is gone, so a corner puck would have nothing to sit over. The
loop-empty state shows nothing extra.

*Code: `src/features/flashcards/FlashcardsLearnPage/FlashcardsLearnPage.tsx` →
`handleBack`, `exitOfferPending`, the "A visit ends (parked again)" effect;
`src/features/deckTower/useTowerStudy.ts` → the climb clock (`setWorld(null)` is what parks
the session).*

Ignoring the offer costs nothing — the cards stay, the marks stay, and it returns after
the next round. The non-itemized surfaces accumulate the lent words **as they are marked**
(`useMarkedLentWords`), so by the end of the run they can name them even though the
opening notice could not.

The offer's table is fetched through the sort-set endpoint (§ 7), which intersects the
asked-for words with what the learner genuinely still holds. Two consequences worth
knowing: a card sorted in another tab drops out of the table by itself, and an offer with
nothing left to give **does not appear at all**.

---

## 6. Word Search is the awkward one

Word Search needs nine words with **mutually distinct characters**. A row count cannot
express that, so meeting the baseline does *not* guarantee a buildable grid.

`OnDeckVocabController.getWordSearchGrid` therefore escalates: build the grid, and while
it comes back insufficient, provision at `1×`, `2×`, `3×` the baseline
(`PROVISION_RETRY_FACTOR`) and retry, accumulating the `lentIds` across attempts (§ 4b —
an id dropped from that list is a card the grid can no longer see). It stops early when
the reason is `'language'` (zh-only, unfixable).

An escalation that yields no new ids **continues to the next multiplier** rather than
breaking out. This matters since the baseline started counting SORTED cards: a learner
already past the flat baseline gets nothing at `1×`, and it is the escalation that
unblocks them — breaking early left them with an empty grid. The loop still ends after
`PROVISION_RETRY_FACTOR` attempts, and a top-up that yields nothing at the highest
multiplier means the dictionary is exhausted.

Reaching the end of that ladder is a genuine dead end, so the copy says so plainly
("there aren't enough words with distinct characters left — try another game") rather
than the old, now-false "study more cards to unlock it".

Match Speed and the flp both play **Study Mix** only — all four utcm bands — so a lent
card (empty history, Unfamiliar) is always on-mode. (The Review / Challenge band subsets
that once made lending unable to fill a round were removed with
[DEFERRED_WORK.md](./DEFERRED_WORK.md) § 31.)

### Which flp sessions may be topped up with lent cards

One rule — `canLendProvisional(lend, collection, world)` (`OnDeckVocabService.ts`) — decides whether
the initial loop, the per-swipe refill (`getNextLibraryCardWithFallback`) and the break
refill (`refillWorkingLoop`) may lend:

> Lend only when the session's **lend switch** is on (`lend`) **and** the round is
> **unrestricted** (`collection` unset) **and** it is not the writing world. A focused
> world's round (`CollectionFilter` `{ kind: 'focus' }`) never lends; nor does the writing
> world, whose deck is the characters of the learner's own words — a lent dictionary word
> is never in it ([WRITING_PRACTICE_REWORK.md](./WRITING_PRACTICE_REWORK.md) § 3d).

| Session | Off-cooldown cards spent ⇒ |
|---|---|
| Study Mix, switch off (every visit starts here) | **short / empty** → the flp's out-of-ready-cards card turns the switch on |
| Study Mix, switch on | lend to fill the 10-card loop |
| Focused world | **short / empty**; a lent card is outside the day's set → the flp's "done for the day" card |
| Writing world | **short / empty** → "done for the day" (no lent card is a deck character) |

`POST /api/flashcards/mark` returns **200 with `newCard: null`** rather than a 404 so
`useWorkingLoop` winds the loop down cleanly; an empty loop is what raises the flp's card.
The *baseline* top-up (`OnDeckVocabController.getDistributedWorkingLoop` →
`ensureBaselineForSurface`) runs only with the switch on, outside a focused world and off the writing world, so a
brand-new learner studies the cards they have before any are lent. The switch is the
flp's client state (`useWorkingLoop` → `lendMode`) and resets when the Deck Tower visit ends
([DECK_TOWER.md](./DECK_TOWER.md) § Running out of ready cards).

---

## 7. Sorting what you played

Provisional cards stay **unsorted** as far as discover is concerned. The supply query
(`StarterPacksDAL.findSupplyRows`) excludes only rows with a *sorted* bucket, so
lent words keep appearing in the normal sort flow — that is how a temporary card gets
promoted into the real deck.

### Set mode

`/discover/sort/:language?set=provisional&words=a,b,c` hands `AddCardsPage` a **fixed
set** instead of the open-ended level-based supply. Each card becomes its own pack-of-1,
so all the existing pack machinery (drag, undo, resolved markers) works unchanged.

Two differences: the queue is **never replenished**, and the page **ends itself** as
soon as the queue empties. The ending is an effect on `queue.length` (AddCardsPage's
set-mode exit effect), not a call inside the sorting handler, so *every* way of
emptying the set is covered: the last card sorted, the last card skipped, a failed sort
POST, or a set that came back already empty because the cards were sorted in another tab.
Without this the empty queue renders as a permanent spinner — the empty-state branch only
shows a message when `exhausted`, and a fixed set never is.

### Ending the set — the completion popup

How it ends depends on whether the learner resolved anything (`resolvedCount`, summed off
`done`):

| Case | Behaviour |
|---|---|
| At least one card sorted/skipped | The page holds still on **`ProvisionalSortDonePopup`** (`src/components/ProvisionalSortDonePopup.tsx`) — a non-minimizable popup over an otherwise empty board: **All added!**, no body, one **Exit** button to the Deck Tower (`/`, main world; `onExit`), wherever the offer was accepted. |
| Nothing resolved (the set was already empty) | Silent exit, exactly as before — there is nothing to confirm. |

The popup exists because the old unconditional `navigate(-1)` fired on the same beat as
the last card leaving the board: the learner's final sort read as the card vanishing under
an instant route change, with no acknowledgement that anything landed.

The NodePage back arrow in this state still runs `exitToOrigin`: `navigate(-1)` normally,
falling back to the recorded origin (`ProvisionalSortOffer` appends `&from=<pathname>`) and
then `/` when this page is the first history entry (deep-link or reload). Until 2026-12-22
the popup named its button after that origin ("Back to Word Search", via the deleted
`src/utils/originLabel.ts`) and added **Go to Deck Tower**; the three variants were merged
into the one Exit.

`words` narrows the set to one round's cards; omitting it offers every outstanding
provisional card. The server **intersects** whatever is asked for with what the learner
genuinely still holds (`ProvisionalCardService.getSortSet`), so a stale client list can
only ever return fewer cards, never smuggle in extra ones.

### Promotion preserves progress

`StarterPacksService.sortCard` **promotes in place**: if the row already exists and is
hidden (`'provisional'` or `'tracked'`, `isHiddenBucket`), it flips the bucket to `'library'` and **touches nothing else**. Every
mark earned while the card was temporary survives — including marks earned on it during a
run where it was serving under a difficulty tier (§ 3c). The tier was only ever a serving
label; promotion drops it and the card bands off its real history from then on.

An already-`'library'` row is left completely alone (re-sorting must not reset anything).

### Undo demotes rather than deletes

`undoSort` used to `DELETE` the row unconditionally, which would silently destroy marks
earned in a game. It now branches, atomically, in one CTE:

* the row **has marks** → set the bucket to `'tracked'` (since migration 203; it was
  `'provisional'` before). The card leaves the deck, keeps its history, is never lent
  back, and discover keeps offering it, so it can be re-sorted later
  with the progress intact. The response carries `demoted: true`.
* the row **has no marks** → delete it, as before, so a mis-tap leaves no trace and the
  word returns to the normal fresh supply.

"Has marks" is *any* `typedMarkHistory` track being non-empty.

### Removing from Learning demotes (dictionary eip toggle + td card view's remove button)

Both the eip's "Added!" key (`useLearningToggle`, drawn as `EipAddKey` in the eip trail on the
Dictionary page and on words drilled into from td's card view — LEAF_NODE_PAGES.md § "The Learning control")
and td's card view's outlined trash button (`features/deckTower/cardView/TowerCardView` →
`handleDelete`, top-right of the view's header, one tap, no confirmation; it replaced the
routed cdp's delete on 2026-11-23 — DECK_TOWER.md § "The card view") remove a word from Learning by setting a `'library'` row's bucket to `'tracked'` —
**always** a demotion, marks or not (unlike undo above, it never deletes). The row keeps
its history (and any legacy `deck_cards` rows); `vetSortedClause()` reads stop seeing it, and a re-add
via `addToLibrary` promotes it back in place. It is **never re-lent**: the learner removed
it on purpose (migration 203; before that it became `'provisional'` and could be lent back).
Code: `VocabEntryService.removeFromLibrary` → `VocabEntryDAL.demoteLibraryRowToTracked`;
re-add: `VocabEntryService.addToLibrary` → `VocabEntryDAL.findBucketRowByUserAndKey` /
`insertLibraryRow` / `promoteRowToLibrary`.

---

## 7c. Memory Map lends to stay full — without a `CARD_BASELINES` entry

**Since 2026-10-06** [MEMORY_MAP_GAME.md](./MEMORY_MAP_GAME.md) fills every map to
`MEMORY_MAP_CAPACITY` (50) and lends whatever the learner's own cards cannot cover
(§ 2.1 there). Its ladder is the § 4b shape: rested sorted cards → cooling sorted cards
→ lent cards, the last via `ProvisionalCardService.acquireLentCards` and admitted to the
candidate read **by id only** (`MemoryMapDAL.getUnplacedCandidates(…, lentIds)`), in up
to three rounds because a lent word can lose the dd guard. A lent card that the learner
later sorts is promoted in place and keeps its slot.

It still has **no `CARD_BASELINES` entry**, deliberately: a baseline is compared against
the learner's SORTED count (`ensureBaseline`), while the map's deficit is "eligible, not
reading-mastered, not already on the map" after the cooled ladder — a number only
`MemoryMapService.selectOccupants` can compute. An entry would also make
`?surface=memory-map` a legal game-pool surface.

### History: why it originally declared NO baseline (overruled)

Until 2026-10-06 the map was never topped up, for two reasons — the second overruled by
owner decision, recorded here because the reasoning still explains why lent cards enter
only by name:

* **Nothing to block.** The map has no minimum viable size — a learner with four cards
  gets a four-word map and a perfectly playable run. There is no round to fail to build,
  which is what a baseline exists to prevent.
* **A lent card must not homestead a permanent map.** Every other surface's selection is
  transient: a provisional card appears for one round and is gone. Memory Map's
  selection writes a DURABLE placement row — the word takes a permanent spot on a map
  meant to portray the learner's own library. A borrowed word does not belong there.

That second point made Memory Map the **first** game to select on `vetSortedClause()`.
Since 2026-08-20 every game does (§ 4b), and since 2026-10-06 Memory Map, like the
others, admits lent rows by id when it has to borrow.

## 8. Layering map

| Layer | File | Responsibility |
|---|---|---|
| Contract | `server/contracts/wire.ts` | `CARD_BASELINES`, `CARD_BASELINE_ITEMIZED`, `PROVISION_RETRY_FACTOR`, `StarterPackBucket` |
| DAL (shared SQL) | `server/dal/shared/vetTable.ts` | `vetSortedClause` / `vetProvisionalClause` (`vetPlayableClause` survives for Speed Reading's distractor characters only — § 2) |
| DAL | `server/dal/implementations/ProvisionalCardDAL.ts` (+ `interfaces/IProvisionalCardDAL.ts`) | mint candidate query, bulk insert, `countSorted`, `findHeldProvisional` (re-lend source), key list |
| Service | `server/services/ProvisionalCardService.ts` | how many to lend, when, re-lend-then-mint (`acquireLentCards`), the two-pass skip recycle, the sort set |
| Service | `server/services/OnDeckVocabService.ts` | the fill ladders (§ 4b), `fetchRowsByIds` — the only read that surfaces a lent row into a round — and `getChallengeGamePool` (docs/STUDY_CHALLENGE.md § 5.2a) |
| Service (pure) | `server/services/cardQueueRanking.ts` | `rankCardQueue` (rested: marked in 30 days longest-waiting first, then the rest own-before-lent and easiest first) and `rankCardQueueCooled` (resting, nearest-to-ready first — the flp's tier 3) |
| Service | `server/services/StarterPacksService.ts` | `getCardsForWords`, in-place promotion, undo demotion |
| Service | `server/services/VocabEntryService.ts` | `removeFromLibrary` (dictionary eip toggle demotion), `addToLibrary` (promotes a provisional row) |
| Controller | `server/controllers/OnDeckVocabController.ts` | `ensureBaseline` before every set; Word Search retry ladder |
| Controller | `server/controllers/StarterPacksController.ts` | `GET /api/starterPacks/:language/provisionalSet` |
| Client (shared) | `src/api/provisional.ts`, `src/utils/provisionalCards.ts` | typed call; derive lent cards (`provisionalWords` / `provisionalEntries`) from a served set, and adapt a `DiscoverCard` into the mini card's `VocabEntry` |
| Client (shared) | `src/hooks/useProvisionalEntries.ts` | the lent cards as `VocabEntry` rows — local when the caller holds them, fetched when it holds only words |
| Client (shared) | `src/hooks/useProvisionalSortOffer.ts` | a game's offer timing + open/minimized/dismissed state. An flp break's Match Speed waits on `dismissed` before leaving the board; `ProvisionalSortOffer` → `onNothingToOffer` closes an offer whose lookup came back empty, so that wait always ends |
| Client (shared) | `src/components/MinimizablePopup.tsx` | the scrim / card / corner-puck collapse shell |
| Client (shared) | `src/components/ProvisionalCardGrid.tsx` | the lent cards as `MiniVocabCard` thumbnails, 2 per row |
| Client (shared) | `src/components/ProvisionalCardsNotice.tsx`, `src/components/ProvisionalSortOffer.tsx` | the pre-round notice; the end-of-round offer popup (which records `?from=` for the exit) |
| Client (shared) | `src/components/LentCardBadge.tsx` | `LENT_ICON_ID` + the two forms of the borrowed mark (`LentCardIcon`, `LentCardBadge`) — § 5 |
| Client (shared) | `src/hooks/useMarkedLentWords.ts` | which lent words a session actually REVIEWED — the source for every offer on a streaming surface (§ 5) |
| Client (shared) | `src/components/ProvisionalSortDonePopup.tsx` | the set-mode completion popup ("All added!" / Exit) |

---

## 9. Related docs

* [GAMES_FEATURE.md](./GAMES_FEATURE.md) — the game framework and per-game docs
* [DISCOVER_FLOW.md](./DISCOVER_FLOW.md) — the sort flow this hands off to
* [MASTERY_REWORK.md](./MASTERY_REWORK.md) — typed marks, the per-bar (know) cooldown, utcm banding
* [DEFINITION_CLUSTERS.md](./DEFINITION_CLUSTERS.md) — `frequencyScore`, the commonality ordering key
* [INTEGRATION_TESTS.md](./INTEGRATION_TESTS.md) — `server/__tests__/integration/vetVisibility.integration.test.ts` checks sorted vs playable reads, marks on a lent card and in-place promotion against real SQL
