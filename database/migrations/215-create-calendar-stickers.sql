-- Migration 215: calendar_stickers — stickers the learner places on their calendar
--
-- Owner, 2026-12-12 (docs/CALENDAR_STICKERS.md): accomplishments earn stickers, and the
-- learner places each one by touch on the calendar cell of the streak day it was EARNED on.
-- The calendar is a free canvas: a sticker is stored at a point, not in a slot. The point is
-- relative to its day's cell (x, y in 0–1 of the cell's width/height), so it survives every
-- board resize; the rendered sticker may overflow into neighbouring cells.
--
-- Placements are IMMUTABLE (position, angle, size): the service only ever inserts, except
-- for a tiered kind's UPGRADE (the flame: lit → bright → blazing → radiant), which rewrites its day's
-- row in place and lets the learner choose a new spot.
--
-- What is OWED is not stored: for the flame it is derived from the day ledger
-- (userminutepoints."minutesEarned" → progress bracket) against this table's placed tier.
--
-- Expand-only (a new table): safe to auto-run by migrate.sh ahead of the new code.
-- Rollback: DROP TABLE calendar_stickers; nothing else references it.

CREATE TABLE IF NOT EXISTS calendar_stickers (
    id            serial      PRIMARY KEY,
    "userId"      uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    language      text        NOT NULL,
    -- The 04:00-local streak day whose cell holds the sticker (named after
    -- userminutepoints."streakDate", the day ledger it is earned from).
    "streakDate"  date        NOT NULL,
    kind          text        NOT NULL,
    -- A tiered kind's tier ('lit' | 'bright' | 'blazing' | 'radiant' for the flame); NULL for a tierless kind.
    tier          text,
    -- Centre, as a fraction of the day cell's width / height. Inside [0, 1] at placement
    -- (the client ignores a touch outside the cell; the service re-checks).
    x             real        NOT NULL CHECK (x >= 0 AND x <= 1),
    y             real        NOT NULL CHECK (y >= 0 AND y <= 1),
    -- Clockwise rotation, degrees.
    angle         real        NOT NULL,
    -- Rendered width as a fraction of the cell's width (one-finger default 0.4; a
    -- two-finger placement sizes it from the fingers' spread).
    size          real        NOT NULL CHECK (size > 0),
    -- Stacking order: the newest placement draws on top, across the whole month.
    "placedAt"    timestamptz NOT NULL DEFAULT now()
);

-- The month read (every calendar render): one user's stickers in one language over a date range.
CREATE INDEX IF NOT EXISTS idx_calendar_stickers_user_lang_date
    ON calendar_stickers ("userId", language, "streakDate");

-- The flame is one sticker per day (an upgrade rewrites it). Partial, so a later kind may
-- allow several per day without a schema change.
CREATE UNIQUE INDEX IF NOT EXISTS uq_calendar_stickers_flame_per_day
    ON calendar_stickers ("userId", language, "streakDate")
    WHERE kind = 'flame';

COMMENT ON TABLE calendar_stickers IS
    'Stickers placed on the learner''s calendar (migration 215, docs/CALENDAR_STICKERS.md). Immutable placements; the flame row is rewritten only by a tier upgrade.';
