-- Migration 223: Sentence Tiles solo mode — a game with one player.
--
-- Design: docs/SENTENCE_TILES_GAME.md § "Solo" (owner, 2026-12-19).
-- Code: SentenceTilesService.startSolo / finishSolo, sentenceTiles/rules.ts → isSoloGame.
--
-- A solo game has neither an opponent nor a match level:
--   "playerBId" NULL, "matchLevel" set    an open "vs Strangers" seat (migration 221)
--   "playerBId" NULL, "matchLevel" NULL   a solo game: draft → active → finished, never pending
-- Migration 221's constraint refused the second shape; this replaces it. No new columns.
--
-- Expand-only: run before the new code, which is the only writer of solo games. Idempotent.

ALTER TABLE sentence_tile_games DROP CONSTRAINT IF EXISTS sentence_tile_games_open_seat;
ALTER TABLE sentence_tile_games ADD CONSTRAINT sentence_tile_games_open_seat
  CHECK ("playerBId" IS NOT NULL
         OR ("matchLevel" IS NOT NULL AND status IN ('draft', 'pending', 'cancelled'))
         OR ("matchLevel" IS NULL AND status IN ('draft', 'active', 'finished')));
