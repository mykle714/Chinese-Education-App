# Oracle run — 2026-12-15T23:07Z → 23:14Z (shard 1/2, zh, refresh)

- **Budget**: one window; `weekly_all` 22.9% → 22.9% (five_hour not reported on this plan). Ended at §6c case 1: planner over the batch's own words printed `0 prompt(s) total across 0 script(s)`.
- **Backup**: `server/backups/det-20261215T230715Z-shard1-2.sql.gz` — restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.
- **Words**: 100 already-discoverable rows (差失 … 布吉河), refreshed because `backfill-icons` v5 is an "always" step. No new words, no promotions.
- **Per script**: `backfill-icons` judge prompts 77 → 52 → 12 → 4 → 1 → 1 → 0 (147 authored); 77 linked, 0 null, Errors 0, no validator rejections.
- **Guardrails**: `discoverable_without_level` = 0; reviewed-field check = 0. No content-policy drops.
- **Sample decisions**: 巴勒斯坦 → Palestine flag (5); 巴松 → Bassoon (5); 巴祖卡 → RPG launcher (4); 差异化 → "Different" attribute icon (4, after Kiwi / Brilliant Idea / Workspace One rejected); 巴前算后 → Thinking figure (5); 市场划分 → Pie chart (4); 巴登 → Baden-Württemberg flag (5); 巴氏试验 Pap test → women's-health "Periods" icon (3 — a human may prefer something else).
- **Low confidence**: 巴贝虫病 ended on a generic blood-sample icon (3); 巴豆 croton → generic leaves (3); 差点没 "almost" → progress bar (3).
