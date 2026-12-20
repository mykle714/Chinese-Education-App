-- Migration 221: Sentence Tiles "vs Strangers" matchmaking — open seats.
--
-- Design: docs/SENTENCE_TILES_GAME.md § "vs Strangers" (approved by the owner 2026-12-19).
-- Code: SentenceTilesService.matchStranger, SentenceTilesDAL.claimOpenSeat.
--
--   "matchLevel"         the creator's level (1-6, StarterPacksService.estimateLevel) when a
--                        stranger game was created. NULL = a challenge to a chosen player.
--                        A searching player joins only a game at exactly their own level.
--   "playerBId" IS NULL  an OPEN SEAT: a stranger game nobody has joined yet. Joining fills it
--                        and turns the game 'active'. A challenge always names its opponent.
--
-- Expand-only: safe to auto-run by migrate.sh before the new code, which is the only writer
-- of a NULL "playerBId". Idempotent.

ALTER TABLE sentence_tile_games ALTER COLUMN "playerBId" DROP NOT NULL;
ALTER TABLE sentence_tile_games ADD COLUMN IF NOT EXISTS "matchLevel" smallint;

ALTER TABLE sentence_tile_games DROP CONSTRAINT IF EXISTS sentence_tile_games_match_level_range;
ALTER TABLE sentence_tile_games ADD CONSTRAINT sentence_tile_games_match_level_range
  CHECK ("matchLevel" IS NULL OR "matchLevel" BETWEEN 1 AND 6);

-- Only a stranger game may have an empty seat, and never once it is being played.
ALTER TABLE sentence_tile_games DROP CONSTRAINT IF EXISTS sentence_tile_games_open_seat;
ALTER TABLE sentence_tile_games ADD CONSTRAINT sentence_tile_games_open_seat
  CHECK ("playerBId" IS NOT NULL
         OR ("matchLevel" IS NOT NULL AND status IN ('draft', 'pending', 'cancelled')));

-- The matchmaking hunt: longest-waiting open seat at one level.
CREATE INDEX IF NOT EXISTS sentence_tile_games_open_seat_idx
  ON sentence_tile_games (language, "matchLevel", "updatedAt")
  WHERE "playerBId" IS NULL AND status = 'pending';
