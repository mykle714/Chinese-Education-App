-- Migration 211: make the core and writing band functions cheap per row.
--
-- PERFORMANCE ONLY: every function keeps its name, signature, volatility and exact
-- output (verified on dev 2026-12-07 against every vocabentries_zh row: 0 mismatches).
-- Safe to auto-run before or after the server code; nothing in the code changes.
--
-- ── Why ──────────────────────────────────────────────────────────────────────
-- compute_core_category() (migration 143) was written with a CTE (`WITH t AS … h AS …`)
-- and compute_writing_category() (migration 170) with a `FROM (SELECT …)` subquery.
-- Postgres can only INLINE a SQL function into the calling query when its body is a
-- single SELECT with no FROM/WITH. Neither could be inlined, so each was executed as
-- its own sub-query per row. For a 1,699-card deck (dev's reader-vocab-test user):
--
--   COUNT(*) FILTER (WHERE <band> = 'Mastered')   before      after
--   core    (compute_core_category)               ~800–1000 ms  ~35 ms
--   writing (compute_writing_category)            ~570 ms       ~165 ms  (the rest is the
--                                                                real per-character lookup
--                                                                in compute_writing_mastery)
--
-- That made GET /api/onDeck/masteredCounts take 1.6–1.9 s, which ran past the launch
-- cover's ceiling, so the home screen's Mastered tower appeared long after the home
-- (docs/HOME_SCREEN.md § When it shows). compute_core_category is also the band of
-- every whole-card read (barCategoryExpr('core'), CORE_CATEGORY_EXPR), so those speed
-- up too.
--
-- ── How ──────────────────────────────────────────────────────────────────────
-- The banding moves into two tiny helpers whose bodies are plain expressions:
--   core_band_for_counts(rec, pro)  — the core pbh formula + cut points
--   writing_band_for_mastery(m)     — the writing cut points
-- and the public functions become one-line SELECTs over them. The formula and cut
-- points are unchanged; they still mirror server/contracts/mastery.ts
-- (coreProgressBarHeight / computeCoreCategory / categoryForPbh), pinned by
-- server/__tests__/mastery.test.ts.
--
-- Rollback: re-run the function bodies from migrations 143 (compute_core_category) and
-- 170 (compute_writing_category); the two helpers can stay (nothing else calls them).

-- ── 1. Core ──────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION core_band_for_counts(rec int, pro int)
RETURNS varchar(20)
LANGUAGE sql
IMMUTABLE
AS $$
  -- pbh = LEAST(6, max) + min/3, banded at 3 / 6 / 8.
  SELECT CASE
    WHEN LEAST(6, GREATEST(rec, pro)) + LEAST(rec, pro)::numeric / 3 < 3 THEN 'Unfamiliar'
    WHEN LEAST(6, GREATEST(rec, pro)) + LEAST(rec, pro)::numeric / 3 < 6 THEN 'Target'
    WHEN LEAST(6, GREATEST(rec, pro)) + LEAST(rec, pro)::numeric / 3 < 8 THEN 'Comfortable'
    ELSE 'Mastered'
  END::varchar(20);
$$;

COMMENT ON FUNCTION core_band_for_counts(int, int) IS
  'Core-bar utcm band from the recognition and production positive counts (pbh = LEAST(6,max) + min/3; cut points 3/6/8). Helper of compute_core_category(), split out in migration 211 so that function inlines.';

CREATE OR REPLACE FUNCTION compute_core_category(typed_mark_history jsonb)
RETURNS varchar(20)
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT core_band_for_counts(
    mastery_positive_count(COALESCE(typed_mark_history, '{}'::jsonb) -> 'recognition'),
    mastery_positive_count(COALESCE(typed_mark_history, '{}'::jsonb) -> 'production')
  );
$$;

-- ── 2. Writing ───────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION writing_band_for_mastery(m double precision)
RETURNS varchar(20)
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN m < 3 THEN 'Unfamiliar'
    WHEN m < 6 THEN 'Target'
    WHEN m < 8 THEN 'Comfortable'
    ELSE 'Mastered'
  END::varchar(20);
$$;

COMMENT ON FUNCTION writing_band_for_mastery(double precision) IS
  'Writing-bar utcm band from the (averaged, 0-8) writing mastery; cut points 3/6/8. Helper of compute_writing_category(), split out in migration 211 so that function inlines.';

CREATE OR REPLACE FUNCTION compute_writing_category(p_user uuid, p_word text, p_history jsonb)
RETURNS varchar(20)
LANGUAGE sql
STABLE
AS $$
  SELECT writing_band_for_mastery(compute_writing_mastery(p_user, p_word, p_history));
$$;
