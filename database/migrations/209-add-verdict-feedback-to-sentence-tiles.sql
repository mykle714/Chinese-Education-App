-- Migration 209: Sentence Tiles verdict feedback + the move → verdict link
--
-- Judge v4 (server/services/sentenceTiles/sentenceJudge.ts → SENTENCE_JUDGE_VERSION) returns
-- its feedback as separate fields instead of folding everything into `reason`:
--
--   sentence_tile_verdicts."naturalPhrasing" — how a native speaker would most naturally say
--       what the line means, using ANY words (not limited to the player's tiles). NULL when the
--       line is already natural, and on every verdict made before v4.
--   sentence_tile_verdicts."grammarTip"      — one free-grammar-particle tip (了 的 吗 …), the
--       one change the player can always make. NULL when there is none / before v4.
--
--   sentence_tile_moves."verdictId"          — the exact verdict a play or rejected attempt got,
--       so the moves log can reopen that ruling's popup. NULL for every other move kind, and for
--       moves made before this migration (the service then falls back to the newest verdict
--       for the same line).
--
-- ON DELETE SET NULL: verdicts are a cache + training log and are never deleted today, but a
-- future prune must not cascade into game history.
--
-- Additive: safe to auto-run by migrate.sh ahead of the new code (old code never reads these).
-- Docs: docs/SENTENCE_TILES_GAME.md § 4, § 7, § 9 ("The verdict popup").

ALTER TABLE sentence_tile_verdicts
    ADD COLUMN IF NOT EXISTS "naturalPhrasing" text,
    ADD COLUMN IF NOT EXISTS "grammarTip"      text;

ALTER TABLE sentence_tile_moves
    ADD COLUMN IF NOT EXISTS "verdictId" bigint REFERENCES sentence_tile_verdicts(id) ON DELETE SET NULL;

COMMENT ON COLUMN sentence_tile_verdicts."naturalPhrasing" IS
    'Judge v4+: the most natural way to say the line''s meaning, with any words (not limited to the player''s tiles); NULL when already natural. Migration 209.';
COMMENT ON COLUMN sentence_tile_verdicts."grammarTip" IS
    'Judge v4+: one tip using a free grammar particle (SENTENCE_TILES_FREE_WORDS); NULL when none. Migration 209.';
COMMENT ON COLUMN sentence_tile_moves."verdictId" IS
    'play / rejected: the verdict this move got (the moves log reopens it). NULL for other kinds and pre-209 moves. Migration 209.';
