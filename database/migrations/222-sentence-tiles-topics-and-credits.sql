-- Migration 222: Sentence Tiles without racks — a topic per turn, credits, and a topic judge.
--
-- Design: docs/SENTENCE_TILES_GAME.md (approved by the owner 2026-12-19).
-- Code: SentenceTilesService.playTiles, sentenceTiles/wordPrices.ts, topics.ts, topicJudge.ts.
--
--   sentence_tile_games."creditsA" / "creditsB"  what each player can spend on their next (or
--       current) turn. The default is one turn's credits (SENTENCE_TILES_CREDITS_PER_TURN).
--   sentence_tile_games."currentTopicId"   the topic of the turn being played (topics.ts).
--   sentence_tile_moves."topicId"          play / rejected / pass: the topic that turn had.
--   sentence_tile_moves."creditsSpent"     play: what its words cost. 0 otherwise.
--   sentence_tile_moves."topicVerdictId"   play: the topic rating it got.
--   sentence_tile_topic_verdicts           one cached rating per (language, line, topic, judge version).
--
-- Unfinished games cannot continue under the new rules (they were dealt racks), so they end here:
-- drafts are deleted (a draft is not a game), the rest become 'cancelled' with no winner.
--
-- Run BEFORE the new code: it reads these columns. The old code ignores them. Idempotent, except
-- that a re-run would cancel games in progress; schema_migrations guards against that.
-- "rackA", "rackB", bag and "scorelessTurns" are no longer read or written; a later contract
-- migration drops them (docs/DEFERRED_WORK.md item 67).

ALTER TABLE sentence_tile_games
    ADD COLUMN IF NOT EXISTS "creditsA"       integer NOT NULL DEFAULT 500 CHECK ("creditsA" >= 0),
    ADD COLUMN IF NOT EXISTS "creditsB"       integer NOT NULL DEFAULT 500 CHECK ("creditsB" >= 0),
    ADD COLUMN IF NOT EXISTS "currentTopicId" varchar(64);

CREATE TABLE IF NOT EXISTS sentence_tile_topic_verdicts (
    id             bigserial   PRIMARY KEY,
    language       varchar(10) NOT NULL,
    -- The line's words joined with '|', as in sentence_tile_verdicts.
    line           text        NOT NULL,
    "topicId"      varchar(64) NOT NULL,
    -- topicJudge.ts → TOPIC_JUDGE_VERSION.
    "judgeVersion" integer     NOT NULL,
    -- 1 (off topic) to 5 (right on topic); the multiplier is (rating - 1) / 4.
    rating         smallint    NOT NULL CHECK (rating BETWEEN 1 AND 5),
    reason         text,
    model          varchar(64) NOT NULL,
    "requestedBy"  uuid        REFERENCES users(id) ON DELETE SET NULL,
    "createdAt"    timestamptz NOT NULL DEFAULT now(),
    UNIQUE (language, line, "topicId", "judgeVersion")
);

-- The global 24-hour call ceiling counts recent verdicts of both judges.
CREATE INDEX IF NOT EXISTS sentence_tile_topic_verdicts_created_idx ON sentence_tile_topic_verdicts ("createdAt");

ALTER TABLE sentence_tile_moves
    ADD COLUMN IF NOT EXISTS "topicId"        varchar(64),
    ADD COLUMN IF NOT EXISTS "creditsSpent"   integer NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS "topicVerdictId" bigint REFERENCES sentence_tile_topic_verdicts(id) ON DELETE SET NULL;

DELETE FROM sentence_tile_games WHERE status = 'draft';
UPDATE sentence_tile_games SET
    status = 'cancelled', "turnUserId" = NULL, "winnerId" = NULL, "finishedAt" = now(),
    version = version + 1, "judgeStartedAt" = NULL, "updatedAt" = now()
 WHERE status IN ('pending', 'active');

COMMENT ON TABLE sentence_tile_topic_verdicts IS
    'Sentence Tiles: how on-topic a line is (1-5), cached per topic and judge version. Migration 222, docs/SENTENCE_TILES_GAME.md.';
