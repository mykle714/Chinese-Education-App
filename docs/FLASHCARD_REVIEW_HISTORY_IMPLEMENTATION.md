# Flashcard Review History Implementation

## Overview
Per-card tracking of recent flashcard review marks, the input to the whole utcm mastery
computation.

> flp game breaks (a game offered every 15 cards, occupying a virtual slot in the
> working-loop sequence; counted off `useWorkingLoop`'s `onDismissed` / `onUndone`) —
> **phase 1 built**: [FLP_GAME_BREAKS.md](./FLP_GAME_BREAKS.md).

> **This doc describes two eras.** Sections 1–2 record the ORIGINAL shape (migration 15):
> a flat `markHistory` array of the last 16 marks on a single `vocabentries` table. What
> ships today is the **typed** model — the newest `MARK_WINDOW_SIZE` (8) marks **per
> track** in `typedMarkHistory`, on the per-language vet tables, feeding three bars. The
> historical sections are kept because the column and its migration still exist; for the
> current model read [MASTERY_REWORK.md](./MASTERY_REWORK.md) first, then section 3 below
> for the layering.

## Implementation Date
February 10, 2026

## Changes Made

### 1. Database Schema (Migration 15)
**File:** `database/migrations/15-add-flashcard-history.sql`

- Added `markHistory` column to `VocabEntries` table
- Type: `JSONB` (native PostgreSQL JSON storage)
- Default: Empty array `[]`
- Index: GIN index for efficient JSONB queries
- Format: Array of objects with `timestamp` (ISO-8601) and `isCorrect` (boolean)

```sql
ALTER TABLE VocabEntries
ADD COLUMN "markHistory" JSONB DEFAULT '[]';

CREATE INDEX idx_vocabentries_review_history ON VocabEntries USING gin ("markHistory");
```

### 2. TypeScript Type Definitions
**File:** `server/types/index.ts`

Added new type for review marks:
```typescript
export interface ReviewMark {
  timestamp: string;  // ISO-8601 date string
  isCorrect: boolean;
}
```

Updated `VocabEntry` interface to include:
```typescript
markHistory?: ReviewMark[];  // Last 16 flashcard review marks
```

### 3. API Endpoint and its layering
**Files:**
- `server/routes/flashcardRoutes.ts` — the HTTP layer for `/api/flashcards/mark` and
  `/api/flashcards/undoLastMark` (moved from server.ts in the 2026-07 route split).
  Parses the body, delegates, maps a service error to a status code. **No SQL, no
  banding logic.**
- `server/services/FlashcardMarkService.ts` → `applyMark`, `undoMark` — the mark
  POLICY: the cooldown gate, the rolling per-type window, the mastery-crossing stamp
  and the velocity log. These two handlers were the last route handlers in the
  codebase carrying embedded SQL; the extraction closed that out.
- `server/dal/implementations/VocabEntryDAL.ts` → `findMarkState`, `updateMarkHistory`
  — the vet read/write. `findMarkState` is the "probe both physical vet tables for a
  globally-unique id" lookup both paths need, and takes `forUpdate` for the row lock.

`applyMark` deliberately does **not** pick a replacement card. Choosing the next card
the learner sees is `OnDeckVocabService`'s job, and only one of the eight client call
sites wants it; the route composes the two, using the `categoryBeforeMark` (core band)
the service returns — or, for a reading or writing flp (body `world` ≠ `core`), its
`markedBarCategoryBefore` (the band of the bar the mark moved), since that loop is banded
by its own bar ([MASTERY_REWORK.md](./MASTERY_REWORK.md) § "The reading flp"). See "The refill is a second concern on the same URL" below.

The write path is **transactional and takes a row lock** (`findMarkState(…,
forUpdate: true)`). Appending to `typedMarkHistory` is a read-modify-write over a whole
jsonb column, so two concurrent marks on one card would both read the same history and
the second `UPDATE` would erase the first. That is not hypothetical: Word Search fires
its reading and production marks in the same tick without awaiting either
([WORD_SEARCH_GAME.md](./WORD_SEARCH_GAME.md)), so a No-Pinyin find raced with itself
and could silently lose a track. Before the extraction the mark path had no
transaction and no lock, while `undoLastMark` had both.

### Retried marks are idempotent (`requestId`, migration 224)

**Code:** `server/services/FlashcardMarkService.ts` → `applyMark` (replay check and store
around `recordReview`), `server/dal/implementations/MarkRequestDAL.ts`,
`database/migrations/224-create-mark-requests.sql`, `server/routes/flashcardRoutes.ts`
(passes `requestId`), `src/api/flashcards.ts` → `MarkFlashcardRequest.requestId`,
`src/utils/requestId.ts` → `newRequestId`,
`src/features/flashcards/FlashcardsLearnPage/useWorkingLoop.ts` → `markCard`.
**Model:** [formal/README.md](./formal/README.md) (`MarkUndo.tla`).

The flp's `markCard` retries a failed mark up to 3 times. A failure can come **after the
server committed** (the response is lost to a mobile drop or a 502 mid-deploy). A retry
used to be a brand-new mark, which went wrong in two ways:

* **A wrong swipe counted twice.** The retry wrote a second incorrect mark. No error was shown.
* **A right swipe's undo was a no-op on the server.** The retry hit the cooldown the
  original had just started and came back `suppressed`. The loop then treated the swipe as
  unwritten, so its undo restored the card on screen and sent nothing, and the server kept the mark.

The fix: the client mints one `requestId` (UUID) per swipe and sends it on every retry.
Inside the mark transaction, **after** the card's row lock is taken, `applyMark` looks the id
up in `mark_requests`:

| Lookup | What happens |
|---|---|
| no row | The review is recorded as usual, and its whole `ApplyMarkResult` is stored in the **same transaction**, suppressed results included. |
| row for this card | The stored response is returned verbatim. Nothing is written, and no velocity row is logged (the original logged it). Logged as `[MarkReplayed]`. |
| row for another card | `409 ERR_MARK_REQUEST_MISMATCH`. |

Three details are load-bearing:

* **Look up after the lock.** A retry racing its own original blocks on the row lock until
  the original commits, then sees its stored row.
* **Replay the response, not the mark.** Returning the stored mark looks sufficient but is
  wrong. The `displacedMarks` an undo needs are no longer in the history once the original
  committed, so an undo after such a retry would permanently drop them. TLC found this
  (the `naive` variant in the model).
* **Store in the mark's transaction.** A committed mark then always has its response on file.

Cleanup needs no cron: each stored response deletes that user's rows older than
`MARK_REQUEST_RETENTION_HOURS` (24). `requestId` is optional. The games send none, because
they do not retry (`apiPost` does not retry a POST by default). Without an id, a mark
behaves exactly as before.

The same pass made the route's post-commit focus lookup (`focusModeService.resolveWorld`)
degrade to "no refill" instead of a 500, like the replacement picker. A 500 after a
committed mark is exactly the response the flp retries.

### The refill is a second concern on the same URL

`POST /api/flashcards/mark` does two unrelated things: it records the mark (all eight
call sites want this) and it hands back a replacement card (only the flp working loop
wants it). Seven callers send `excludeIds: []` and discard `newCard`, and two request
fields — `world` and `excludeIds` — exist solely to steer a refill the games never
read (the refill's scope is otherwise server-decided: the world's focus set, if focused). (`surface` is the one field every caller sends that the MARK itself reads: above
core pbh 6 a know mark is recorded only from `surface: 'flp'` — MASTERY_REWORK.md § 6.)

Splitting the refill onto its own endpoint is now a **routing change only**, because
`applyMark` returns `categoryBeforeMark` instead of picking the card itself. It has
not been done because it changes the flp's wire contract and needs that call site
(`src/features/flashcards/FlashcardsLearnPage/useWorkingLoop.ts`) migrated with it,
including the decision of who owns "which band does the refill draw from" once the
two calls are separate.

**Request Format:**
```json
POST /api/flashcards/mark
{
  "cardId": 123,
  "isCorrect": true
}
```

**Behavior:**
- On marking correct: returns a replacement card for the flp working loop (`newCard`),
  or `newCard: null` when the pool is exhausted — an expected end-of-pool state for
  every kind of session, never an error.
  The client sends `excludeIds` (the loop's current ids) so the replacement is not
  already in the loop. That exclusion **cannot see a sibling mark still in flight**: two
  quick swipes send the same `excludeIds` and the deterministic ranking returns the same
  card to both. The client therefore owns a dedupe guard
  (`src/features/flashcards/FlashcardsLearnPage/useWorkingLoop.ts` → `handleCardDismiss`
  / `removeCardAndReanchor`): a replacement already in the loop is dropped and the
  dismissed slot is removed, so the loop shrinks by one until the next correct mark
  refills it. Without the guard, the same card sat in two adjacent slots and was shown
  twice in a row, with the second mark suppressed on cooldown.
- On marking incorrect: returns success with no replacement (the card stays in the loop).
- On a mark whose track is still **cooling**: returns `suppressed: true` with
  `markTimestamp: null` and writes nothing. A success, not an error — see
  § "Cooldown is a hard next-markable-at" below.
- Otherwise the review is appended to that type's track in `typedMarkHistory`.

## Data Storage

### Why JSONB?
- ✅ Native PostgreSQL support (no serialization needed)
- ✅ Already used in the project (`OnDeckVocabSets`)
- ✅ Flexible structure for future enhancements
- ✅ Efficient querying with GIN indexes
- ✅ Maintains data in same table (no joins needed)

### Storage Format
```json
[
  { "timestamp": "2026-02-10T20:25:00.000Z", "isCorrect": true },
  { "timestamp": "2026-02-10T20:26:15.000Z", "isCorrect": false },
  { "timestamp": "2026-02-10T20:27:30.000Z", "isCorrect": true }
  // ... up to 16 entries
]
```

## How It Works

1. User marks a flashcard as correct/incorrect
2. The service opens a transaction and reads the row **`FOR UPDATE`**, getting the
   card's `typedMarkHistory`, `masteredAt` and language in one probe
3. **Cooldown gate**: if that track has not finished cooling, nothing is written and
   the call returns `suppressed: true` (logged as `[MarkSuppressed]`)
4. Creates the new review mark: `{ timestamp: new Date().toISOString(), isCorrect }`.
   **Silent acceleration** (`marksToWrite`, [MASTERY_REWORK.md](./MASTERY_REWORK.md) § 6):
   a correct non-writing mark on a track whose newest 2 marks (`ACCELERATION_STREAK`) are correct is written
   **twice**, both copies sharing the timestamp
5. Appends it to **that type's** track, keeping the newest `MARK_WINDOW_SIZE` (8) —
   `appendTypedMark`. Every mark pushed out of a full window (up to 2) is returned as
   `displacedMarks` (oldest first; legacy `displacedMark` = the first) so undo can
   restore them precisely. Undo removes every trailing mark with the undo timestamp
6. Writes the history back, stamping `masteredAt.<bar>` in the same statement if this
   mark carried its bar from un-mastered to Mastered
7. **Logs a velocity promotion** if the mark moved its bar up a utcm band —
   `bandsClimbed(categoryBefore, categoryAfter) > 0` appends a
   `category_promotions` row (best-effort; a failure is logged and never fails the
   mark, and it is written **after** the transaction commits for that reason — a
   failed INSERT inside the transaction would abort the mark too). `undoMark` deletes
   that row inside its own transaction, where it is *not* best-effort. See
   [VELOCITY.md](./VELOCITY.md).
8. Returns the response (with a replacement card if correct — see the refill note above)

## Cooldown is a hard "next markable at"

*Moved here 2026-11-23 from HYDRA_BUBBLES.md § 8 (that doc left `main` with the game —
[ARCHIVED_FEATURES.md](./ARCHIVED_FEATURES.md)). The rule was agreed in that game's design
pass on 2026-08-18 but was never specific to it.*

> A mark on a card whose cooldown has not expired is **not recorded**.

Enforcement is **server-side, at `POST /api/flashcards/mark`**
(`server/services/FlashcardMarkService.ts` → `applyMark`). The endpoint checks the card's
own cooldown on the mark's track and no-ops when it has not expired, returning success.
Every present and future surface inherits the rule without having to know it exists, which
is the point. The cooldown is therefore not an advisory scheduling hint but a hard
**"next markable at"** timestamp.

It needed a wire change, and both parts are contract-level:

* **`markTimestamp` is the undo key.** `markFlashcard` (`src/api/flashcards.ts`) THROWS when
  the response carries no timestamp, and the flp working loop treats a throw as a retryable
  save failure. A silently-suppressed mark would have surfaced as **"Failed to save
  progress."** on a healthy app. The response carries `suppressed: true` with a null
  `markTimestamp`, and the loop leaves its state untouched instead of offering an undo for
  a mark that was never written.
* **The suppressed-mark log needs to know WHICH surface served the card**, and only the
  client knows that. The request carries an optional `surface` string
  (`src/api/flashcards.ts` → `MarkSurface`), sent by every call site. Nothing branches on
  it; it exists so the log can tell cooled-tier suppression apart from focus-scoped
  suppression (intended).

Downstream of a suppressed mark: the game still scores the answer, minute points are
unaffected (they accrue by time), and nothing else changes.

### Known consequence: cooled-tier marks stop counting (accepted, instrumented)

`getGameVocabPool` (`server/services/OnDeckVocabService.ts`) fills a game board in tiers:
fresh cards from the requested buckets, fresh cards from the fallback buckets, **cooled
cards**, avoided cards, then **lend**. The cooled tier fires on ordinary runs whenever the
fresh tiers cannot fill the board — any learner playing two rounds back to back — and
those marks are suppressed by the guard.

**Resolved: ship the guard, and log every suppressed mark server-side.** The log line is
`[MarkSuppressed]` in `FlashcardMarkService.applyMark`, carrying user (truncated), card id,
language, mark type, the cooldown window in force, the serving surface, and whether the
mark was positive. On 2026-08-20 the cooled tier was promoted ABOVE lending
([PROVISIONAL_CARDS.md](./PROVISIONAL_CARDS.md) § 4b), which makes suppression more common
by design: re-showing a resting card that earns nothing is the intended answer, and minting
a word the learner never chose is not. Tracked in [DEFERRED_WORK.md](./DEFERRED_WORK.md).

⚠️ A small-library learner can therefore play a full round and see no movement in their
history, with no error and nothing visibly different in the UI.

**Code:** `server/services/FlashcardMarkService.ts` → `applyMark`;
`server/routes/flashcardRoutes.ts` (the `POST /api/flashcards/mark` handler);
`src/api/flashcards.ts` → `markFlashcard`, `MarkSurface`;
`server/services/OnDeckVocabService.ts` → `getGameVocabPool` (tier 3).

## Who emits marks

Every surface below writes through the same `POST /api/flashcards/mark`; the `type`
field is what decides which track a mark lands in ([MASTERY_REWORK.md](./MASTERY_REWORK.md)).

| Surface | Track(s) |
|---|---|
| flp working loop | `recognition`, `production` (per face shown) |
| Match Speed | `recognition` |
| Word Search | `production` (Pinyin) / `reading` (No Pinyin) |
| Speed Reading | `reading` — positive AND negative |
| Practice Writing | `writing` |
| **Memory Map** | **`reading`** — one mark per word per run ([MEMORY_MAP_GAME.md](./MEMORY_MAP_GAME.md)) |

**Memory Map's mark policy is worth stating explicitly**, because it is the only one
where a correct answer can produce a NEGATIVE mark. A prompt allows three tries, and
only a first-try find is positive: recovering on try 2 or 3 (orange) and running out of
tries (red) both write `isCorrect: false`. The learner did eventually tap the right
word, but they could not read it on sight, which is what the reading track measures.
An individual wrong tap emits nothing — one prompt, one mark.

## Future Use Cases

This review history can be used for:
- **Spaced Repetition Algorithms** (SM-2, Anki-style)
- **Progress Tracking** (accuracy over time)
- **Difficulty Assessment** (cards with many incorrect marks)
- **Study Analytics** (learning curves, retention rates)
- **Adaptive Learning** (adjust review intervals based on history)

## Testing

To test the implementation:

1. Log in with test account: `empty@test.com` / `testing123`
2. Use the flashcard demo to mark cards
3. Check database to verify history is being stored:

```bash
# vet is split per language — query the table for the language you marked in.
docker exec -i cow-postgres psql -U cow_user -d cow_db -c \
  "SELECT id, \"entryKey\", \"typedMarkHistory\", \"masteredAt\" FROM vocabentries_zh \
   WHERE \"typedMarkHistory\" IS NOT NULL AND \"typedMarkHistory\" != '{}'::jsonb LIMIT 5;"
```

The policy itself needs no database: `npm --prefix server test
__tests__/flashcardMark.test.ts` covers the cooldown gate, the displaced-mark window,
the mastery stamp/retract pair, the velocity best-effort rule and the `requestId` retry
replay against stubbed DALs. The mark → retry → undo protocol itself is model-checked with
TLA+: [formal/README.md](./formal/README.md).

## Migration Status

✅ Migration file created: `database/migrations/15-add-flashcard-history.sql`
✅ Migration executed successfully
✅ Column verified in database schema
✅ Backend restarted with updated code

## Files

1. `database/migrations/15-add-flashcard-history.sql` — the original `markHistory` column
2. `server/types/index.ts` — `ReviewMark`, `TypedMarkHistory`, `MarkType`
3. `server/routes/flashcardRoutes.ts` — HTTP layer only (route split, 2026-07)
4. `server/services/FlashcardMarkService.ts` — the mark/undo policy
5. `server/dal/implementations/VocabEntryDAL.ts` → `findMarkState`, `updateMarkHistory`
6. `server/__tests__/flashcardMark.test.ts` — the policy tests (stubbed DALs, fake
   transaction runner, no database)
7. `src/api/flashcards.ts` — the one client entry point every surface marks through
8. `database/migrations/224-create-mark-requests.sql`,
   `server/dal/implementations/MarkRequestDAL.ts` — the retry-replay store
9. `docs/formal/MarkUndo.tla` — the TLA+ model of mark → retry → undo

## Notes

- The per-track window is `MARK_WINDOW_SIZE` (8) in `server/contracts/wire.ts`, applied
  by `appendTypedMark`. The flat 16-entry `markHistory` array this doc originally
  described was replaced by the per-type `typedMarkHistory` object in migration 101
- Each mark is stored with a full ISO-8601 timestamp for precise tracking
- JSONB provides native PostgreSQL querying capabilities if needed later
- The implementation maintains backward compatibility (existing entries default to empty array)
