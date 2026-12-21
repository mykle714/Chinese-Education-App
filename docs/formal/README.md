# Formal models (TLA+)

TLA+ specifications of protocols where the ordering of events matters (concurrency, retries,
lost messages). TLC, the model checker, tries every interleaving within small bounds and
prints a step-by-step counterexample when a property fails. These models check the
**design**. Keep each one in step with the code it cites, or it proves nothing.

## Running TLC

You need Java 11 or later and `tla2tools.jar` (one file, from the tlaplus/tlaplus GitHub
releases; v1.8.0 was used). Neither is a project dependency. Install them on the machine
that runs the check.

```bash
cd docs/formal
java -XX:+UseParallelGC -cp /path/to/tla2tools.jar tlc2.TLC \
  -workers auto -deadlock -config MarkUndo_replay.cfg MarkUndo.tla
```

`-deadlock` turns off deadlock reporting. The models are deliberately finite (a bounded
number of swipes), so every run ends in a state with nothing left to do, and that is not a
bug. TLC writes `states/` and `*_TTrace_*.tla` here. Both are gitignored.

## MarkUndo.tla: flp mark → retry → undo

**Models:** `server/services/FlashcardMarkService.ts` → `applyMark`, `undoMark` (each a
row-locked transaction, so one atomic step); `server/contracts/mastery.ts` → `marksToWrite`;
`server/contracts/cooldown.ts` → `isMarkOnCooldown`;
`src/features/flashcards/FlashcardsLearnPage/useWorkingLoop.ts` → `markCard` (retries),
`runUndo`, `serverUndoChainRef`; a network that can lose a request, or lose the response
after the server committed.
**Docs:** [FLASHCARD_REVIEW_HISTORY_IMPLEMENTATION.md](../FLASHCARD_REVIEW_HISTORY_IMPLEMENTATION.md)
§ "Retried marks are idempotent".

**Properties:**

* `Faithful`: if the learner was never shown an error, then once everything has settled
  the card's server history equals replaying exactly the swipes they kept (did not undo).
* `NoPromoForRevertedMark`: no velocity row survives for a mark whose undo the server accepted.

**Abstractions:** one card and one typed track. The window is 3, not 8, so evictions
happen within a few steps. Cooldown is modelled as epochs: a correct mark rests the bar for
the rest of its epoch, and `Expire` advances the epoch only while the client is idle.
Every written correct mark counts as a promotion. The learner re-swipes the card only after
the previous swipe has settled.

**Constant `Idempotent`, one config per value:**

| Config | Server behaviour on a retry | Result |
|---|---|---|
| `MarkUndo_none.cfg` | a brand-new mark (behaviour before migration 224) | ❌ `Faithful` fails in 5 steps: a wrong swipe, the response lost, the retry writes a second wrong mark. Restricting swipes to correct ones gives the other trace: the retry comes back suppressed, and the undo is local-only while the server keeps the mark. |
| `MarkUndo_naive.cfg` | the request id finds the stored mark and returns it | ❌ fails in 18 steps: an accelerated mark evicts two old marks, its response is lost, the retry returns `displacedMarks: []`, and the undo cannot restore the evicted marks. |
| `MarkUndo_replay.cfg` | the original **response** is replayed (**what shipped**, `mark_requests`) | ✅ no violation: about 17M distinct states, depth 39, about 3.5 minutes on 16 workers |

**When to re-run:** after any change to mark or undo semantics. That includes the
window, acceleration, the cooldown gate, how undo strips and restores marks, the client's
retry and undo sequencing, and where `requestId` is checked or stored. Update the
corresponding operator first (`ApplyMark`, `UndoTrack`, `Timeout`, `ServeMark`, …).

**Not modelled:** writing marks (no undo exists for them), concurrent marks on one card from
two surfaces (the row lock serializes them, and an undo then fails loudly with
`ERR_UNDO_TARGET_MISMATCH`), and two reviews sharing one millisecond timestamp.
