-- Migration 224: mark_requests — make a retried flashcard mark idempotent.
--
-- Design: docs/FLASHCARD_REVIEW_HISTORY_IMPLEMENTATION.md § "Retried marks are idempotent"
--         (owner approved table + in-transaction cleanup, 2026-12-20).
-- Code:   server/dal/implementations/MarkRequestDAL.ts,
--         server/services/FlashcardMarkService.ts → applyMark,
--         src/features/flashcards/FlashcardsLearnPage/useWorkingLoop.ts → markCard.
-- Model:  docs/formal/MarkUndo.tla (the "replay" variant is the one implemented here).
--
-- WHY. The flp retries a failed POST /api/flashcards/mark. When the server had
-- already COMMITTED the mark and only the response was lost, the retry wrote a
-- second mark (a wrong swipe counted twice), or — for a correct swipe — hit the
-- cooldown the first mark had started, came back "suppressed", and made the
-- learner's undo a local-only no-op while the server kept the mark.
--
-- HOW. The client mints one requestId per swipe and reuses it on every retry. The
-- first attempt stores its whole response here IN THE SAME TRANSACTION as the mark;
-- a retry (which takes the card's row lock first, so it waits for the original to
-- commit) finds the row and replays that response verbatim, including the
-- displacedMarks undo needs. Replaying the stored mark instead of the stored response
-- is NOT enough: the displaced marks are gone from the history by then (TLC
-- counterexample, docs/formal/README.md).
--
-- LIFETIME. A row matters only for the few seconds a retry can arrive. Each mark
-- deletes that user's rows older than 24 hours in its own transaction, so the table
-- holds roughly one day of marks per active user and needs no cron.
--
-- Expand-only: run before the new code, which is the only reader/writer. Idempotent.

CREATE TABLE IF NOT EXISTS mark_requests (
    "userId"       uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    -- Minted by the client once per swipe (crypto.randomUUID), reused across retries.
    "requestId"    uuid        NOT NULL,
    -- The card the first attempt marked; a reused id on another card is refused.
    "vocabEntryId" integer     NOT NULL,
    -- The first attempt's ApplyMarkResult, replayed verbatim to every retry.
    response       jsonb       NOT NULL,
    "createdAt"    timestamptz NOT NULL DEFAULT NOW(),
    PRIMARY KEY ("userId", "requestId")
);

-- Serves the per-user 24-hour prune each mark runs.
CREATE INDEX IF NOT EXISTS idx_mark_requests_user_created
    ON mark_requests ("userId", "createdAt");
