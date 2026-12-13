-- Migration 216: Imposter queue usage history — imposter_queue_usage
--
-- Renumbered 215 → 216 on 2026-12-12: Calendar Stickers (docs/CALENDAR_STICKERS.md) had already
-- claimed 215 and applied it on dev. Nothing ever applied this file as 215.
--
-- The ONE table the Imposter game owns (docs/IMPOSTER_GAME.md § 3a; name and columns approved by
-- the owner 2026-12-09). It is queue STATISTICS, not game state: rooms live in server memory only
-- (§ 8) and game metrics go to `[ImposterEvent]` log lines (§ 9).
--
-- One row per (language, UTC hour slot of the week): the smoothed (EWMA) rate at which players
-- join that language's queue in that slot. The matchmaker reads it to decide how fast to widen
-- the allowed level gap (busy slot → hold the gap tight; thin slot → widen early). It counts
-- joins in memory and folds each finished hour into its slot, so a restart loses at most part of
-- one hour.
--
-- Expand-only (a new table nothing else reads): safe to auto-run by migrate.sh ahead of the code.
-- Rollback: DROP TABLE imposter_queue_usage; (the matchmaker treats a missing row as rate 0).
-- Code: server/dal/implementations/ImposterQueueUsageDAL.ts, server/services/imposter/ImposterMatchmaker.ts.

CREATE TABLE IF NOT EXISTS imposter_queue_usage (
    language            text        NOT NULL,
    "hourOfWeek"        smallint    NOT NULL CHECK ("hourOfWeek" BETWEEN 0 AND 167),
    "arrivalsPerMinute" real        NOT NULL DEFAULT 0 CHECK ("arrivalsPerMinute" >= 0),
    "updatedAt"         timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (language, "hourOfWeek")
);

COMMENT ON TABLE imposter_queue_usage IS
    'Imposter matchmaking: smoothed queue-join rate per (language, UTC hour of week). Queue statistics only; no game state (docs/IMPOSTER_GAME.md § 3a).';
COMMENT ON COLUMN imposter_queue_usage."hourOfWeek" IS
    'UTC hour slot of the week, 0-167 (Monday 00:00 UTC = 0).';
COMMENT ON COLUMN imposter_queue_usage."arrivalsPerMinute" IS
    'EWMA of queue joins per minute in this slot, folded in once per finished hour.';
