# Oracle run — 2026-12-15T16:07Z → 16:20Z (shard 1/2, zh, refresh)

**Ended by:** §6c case 1 — convergence. `oracle-plan.js --words=<batch> --shard=1/2 --limit=200` → 100 candidate rows, **0 prompt(s) across 0 script(s)**.

## Session budget
| Window | weekly_all before | after | Rounds | Park |
|---|---|---|---|---|
| 16:07–16:20Z | 21.0% | 21.0% | 1 | none |

Flat reading: a single icons-only round of short JSON judge answers (160 prompts). Every prompt was captured to `server/logs/oracle-prompts.shard-1-2.jsonl` and answered from `oracle-answers.shard-1-2.jsonl`; Ultra's per-round cost is below the integer resolution. Not treated as an anomaly.

## Backup
`server/backups/det-20261215T160710Z-shard1-2.sql.gz` — restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U <user> -d <db>`

## Words
100 already-discoverable rows (士官 … 外错角, id % 2 = 1), refreshed because `backfill-icons` v5 is an "always"/unstamped step for them. No `--new` work, no promotions.

## Per script
`backfill-icons` (v5): judge chain 85 → 58 → 12 → 5 → 0 prompts (160 authored). Errors 0, no validator rejections. 98 rows linked to an icon; 2 stamped with `iconId` NULL (夏尔巴人, 士林区 — icons8 never returned an acceptable candidate).

## Sample judgments
- 士官 "NCO" → Sergeant chevrons (accepted, 4); first candidate "Law" rejected.
- 夏奥会 "Summer Olympics" → Olympic Rings (5); first candidate "Summer Landscape" rejected.
- 外积 "cross product" → rejected Christian Cross, accepted Vector (3).
- 外乡人 "out-of-towner" → rejected Spirometer and the Stranger Things logo, accepted Unknown Person (3).
- 夏令时/夏时制 "daylight saving time" → rejected Timezone -1, Dead by Daylight logo, a generic Change arrow; accepted Clock (3).

## Uncertain / for a human
- Chinese county/place names (寿宁县, 寿县, 寿阳县, 夏河县, 夏县, 夏州, 夏代) were accepted with the China flag at score 3: it locates the word rather than depicting it.
- 外祖父 and 外借 were re-prompted after acceptance (icons8 nondeterminism); both accepted again.

## Guardrails
Only `iconId` was written; no validatable field was touched. `discoverable_without_level` = 0. No content-policy drops.
