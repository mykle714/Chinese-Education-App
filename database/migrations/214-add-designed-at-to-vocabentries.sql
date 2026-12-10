-- Migration 214: "designedAt" — when a card's advanced icon layout was last designed
--
-- Owner, 2026-12-10: the Community page gets a "New this week" row of designs made this week.
-- Nothing recorded that: a vet row's "createdAt" is when the CARD was added, not when its
-- layout was drawn. The editor's Save (VocabEntryDAL.updateIconLayout) stamps now() whenever it
-- writes an "iconLayout" different from the stored one, and clears it with the layout. Re-saving
-- an untouched layout keeps the old stamp (the same rule as the `author` column, migration 119).
--
-- No backfill: every existing design stays NULL ("made before we kept dates") and simply never
-- appears in the New row until its owner edits it. Nothing else reads the column.
--
-- Expand-only (two nullable columns, no default): safe to auto-run by migrate.sh ahead of the
-- new code. Rollback: drop the columns; the old code never reads them.
-- Docs: docs/COMMUNITY_PAGE.md § Feeds.

ALTER TABLE vocabentries_zh ADD COLUMN IF NOT EXISTS "designedAt" timestamptz;
ALTER TABLE vocabentries_es ADD COLUMN IF NOT EXISTS "designedAt" timestamptz;

COMMENT ON COLUMN vocabentries_zh."designedAt" IS
    'When the iconLayout was last changed by an editor save (migration 214). NULL = no layout, or designed before 2026-12-10. Feeds the Community "New this week" row.';
COMMENT ON COLUMN vocabentries_es."designedAt" IS
    'When the iconLayout was last changed by an editor save (migration 214). NULL = no layout, or designed before 2026-12-10. Feeds the Community "New this week" row.';
