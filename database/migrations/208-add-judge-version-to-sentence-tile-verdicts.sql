-- Migration 208: Version the Sentence Tiles verdict cache (`sentence_tile_verdicts."judgeVersion"`)
--
-- Verdicts are cached per line, so a change to the judge (prompt, model or effort) never
-- reached a line already judged: the cache kept serving the old ruling. `judgeVersion` names
-- the judge setup that produced a verdict, and the cache matches only rows from the CURRENT
-- version (server/services/sentenceTiles/sentenceJudge.ts → SENTENCE_JUDGE_VERSION). Bumping
-- that constant sends every line back to the judge once; older rows stay as training data.
--
--   1 — every verdict made before this migration (the original prompt)
--   2 — the "some ordinary situation" prompt (2026-12-02)
--
-- The unique key widens from (language, line) to (language, line, "judgeVersion") so the
-- same line can hold one ruling per judge version.
--
-- The default is dropped after the backfill: every insert must name its version explicitly.
--
-- Deploy window: old code inserts with ON CONFLICT (language, line), which no longer has a
-- matching constraint, so a NEW line judged between this migration and the container rebuild
-- fails with a 500 (cached lines still work). Nothing is written wrongly; the game's
-- in-flight judge marker goes stale after 60 s. Acceptable for a testers-only game.
--
-- Docs: docs/SENTENCE_TILES_GAME.md § 4 and § 7.

ALTER TABLE sentence_tile_verdicts
    ADD COLUMN IF NOT EXISTS "judgeVersion" integer NOT NULL DEFAULT 1;
ALTER TABLE sentence_tile_verdicts ALTER COLUMN "judgeVersion" DROP DEFAULT;

ALTER TABLE sentence_tile_verdicts DROP CONSTRAINT IF EXISTS sentence_tile_verdicts_language_line_key;
ALTER TABLE sentence_tile_verdicts
    ADD CONSTRAINT sentence_tile_verdicts_language_line_version_key UNIQUE (language, line, "judgeVersion");

COMMENT ON COLUMN sentence_tile_verdicts."judgeVersion" IS
    'The judge setup (prompt/model/effort) that made this verdict; the cache reads only the current one (SENTENCE_JUDGE_VERSION). Migration 208.';
