# Oracle run — 2026-12-15T12:47Z → 12:55Z (shard 1/2, zh, unset role → REFRESH)

**Ended by:** §6c case 1 — batch converged (`oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `0 prompt(s) total across 0 script(s)`).

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 12:47Z → 12:55Z | 20.2% → 20.2% | null (no session cap reported) | 1 |

Flat weekly reading: expected — one small icon-judge round sits well inside a 0.1-point step (prior rounds today moved 0.0–0.1 each). All prompts were exported to `oracle-prompts.shard-1-2.jsonl` and answered from `oracle-answers.shard-1-2.jsonl`.

## Backup
`server/backups/det-20261215T124709Z-shard1-2.sql.gz`
Restore: `gunzip -c <path> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable rows refreshed (味精 … 哈比人), `backfill-icons` v5 (an "always" step that had never run on these rows). No new words; nothing promoted.

## Per script
`backfill-icons` (zh): judge chain 88 → 55 → 23 → 6 → 1 → 2 → 0 prompts. Errors 0. 100 rows stamped (verified via `enrichmentLog.backfill-icons.ranAt`).
No icon (below score floor, stamped `iconId` NULL): 品服, 品行, 哈利路亚, 哈尼族.
Recurring icons8 mis-keys this batch: 哈- words → Harry Potter; 县 → Sheriff; 和田 → Niall Horan; 品 → shop/product glyphs.

## Sample judgments
- 味精: rejected "Master Sergeant MSG" (military chevron) → accepted Seasoning.
- 命中: rejected cinema genre "Hit" → accepted Target.
- 哈姆雷特: rejected Harry Potter → accepted Skull.
- 和田玉: rejected Niall Horan, Corn → accepted Gemstone.
- 呼应: chain restarted twice (icons8 re-search dropped earlier tried terms); accepted Mountain (echo).

## Guardrails
- Approved/flagged validation fields written since run start: 0.
- Discoverable rows without level 1–6: 0.
- No clusterer ran; breakdown-sense drift not affected.

## Uncertain
- 哈利路亚 ended null after one judged candidate (the script stopped its search); may deserve a retry if icons8 adds a "praise" icon.
- Place-name counties fell back to the generic Map Pin (呼图壁县, 和政县, 和静县, 和顺县, 哈巴河县, 和田, 和田市, 品川区).

## Content-policy drops
None.
