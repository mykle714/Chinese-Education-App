-- Migration 212: Sentence Tiles free swap — a new move kind, 'swap'
--
-- Owner, 2026-12-09: every player gets ONE FREE SWAP per turn. It trades any rack tiles for fresh
-- draws WITHOUT using the turn (the player still plays or passes afterwards), and Swap is then
-- disabled until their next turn.
--
-- A free swap is logged as kind 'swap', which — like 'rejected' — is NOT a completed turn: the
-- turn number stays "completed moves (other than rejected / swap) + 1"
-- (SentenceTilesDAL.countCompletedTurns, SentenceTilesService.buildView). The old turn-ending
-- 'exchange' kind stays allowed and keeps counting, so games with exchange rows from before this
-- change keep their turn numbers; the new code never writes 'exchange'.
--
-- Expand-only (widens a CHECK): safe to auto-run by migrate.sh ahead of the new code, which is the
-- only writer of 'swap'. Rollback: the old code never writes 'swap'; re-narrowing the CHECK would
-- need any 'swap' rows deleted first.
-- Docs: docs/SENTENCE_TILES_GAME.md § 3 (Moves), § 7 (Tables).

ALTER TABLE sentence_tile_moves DROP CONSTRAINT IF EXISTS sentence_tile_moves_kind_check;
ALTER TABLE sentence_tile_moves
    ADD CONSTRAINT sentence_tile_moves_kind_check
    CHECK (kind IN ('play', 'exchange', 'swap', 'pass', 'resign', 'rejected'));

COMMENT ON COLUMN sentence_tile_moves.kind IS
    'play | exchange (turn-ending swap, before 2026-12-09) | swap (the free swap: not a turn, migration 212) | pass | resign | rejected (not a turn).';
