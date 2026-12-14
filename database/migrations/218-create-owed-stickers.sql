-- Migration 218: owed_stickers — the queue of stickers earned but not yet placed
--
-- Owner, 2026-12-13 (docs/CALENDAR_STICKERS.md § 3b): a sticker earned while the scene is
-- locked (a game break, a keyboard, a sheet…) must not be lost when the learner then leaves
-- the app. It waits in this queue, NEVER lapses, and is offered at the next chance. The
-- queue is generic across sticker kinds, so a future kind earned during a lock waits the
-- same way.
--
-- Replaces migration 215's "what is owed is not stored" design, which derived the flame
-- from the day ledger over a 2-day lookback (older owed flames lapsed).
--
-- Lifecycle:
--   • ENQUEUED by the server when the sticker is earned (the flame: the minute write that
--     moves a day into a new progress bracket — UserMinutePointsService →
--     StickerService.noteMinutesEarned). A flame upgrade earned before the first is placed
--     raises the queued row's tier (the unique key below).
--   • DEQUEUED in the same transaction that writes the placement to calendar_stickers.
--
-- Not backfilled (owner, 2026-12-13): the queue starts empty at deploy.
-- Expand-only (a new table): safe to auto-run by migrate.sh ahead of the new code.
-- Rollback: DROP TABLE owed_stickers; nothing else references it.

CREATE TABLE IF NOT EXISTS owed_stickers (
    id            serial      PRIMARY KEY,
    "userId"      uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    -- The calendar it belongs to (stickers are per language).
    language      text        NOT NULL,
    -- The 04:00-local streak day it was EARNED on: the cell it must be placed in.
    "streakDate"  date        NOT NULL,
    kind          text        NOT NULL,
    -- A tiered kind's tier ('lit' | 'bright' | 'blazing' | 'radiant' for the flame); NULL for a tierless kind.
    tier          text,
    -- Queue order (the scene offers oldest day first, then oldest earned).
    "earnedAt"    timestamptz NOT NULL DEFAULT now()
);

-- One queued sticker per (user, language, day, kind): a later tier of the same day's flame
-- upgrades the row instead of queueing a second sticker. Also serves the pending read.
CREATE UNIQUE INDEX IF NOT EXISTS uq_owed_stickers_user_lang_day_kind
    ON owed_stickers ("userId", language, "streakDate", kind);

COMMENT ON TABLE owed_stickers IS
    'Stickers earned but not yet placed (migration 218, docs/CALENDAR_STICKERS.md § 3b). Never lapse; a row is deleted when its sticker is placed.';
