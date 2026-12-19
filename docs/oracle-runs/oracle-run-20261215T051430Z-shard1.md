# Oracle run — 2026-12-15T05:07Z → 05:14Z (shard 1/2, zh, unset role → refresh)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 05:07Z–05:14Z (five_hour reads null on Ultra) | 15.8% → 15.9% | 1 | none |

Ended by: §6c case 1 — the batch converged (`oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `0 prompt(s) total across 0 script(s)`).

## Backup
`server/backups/det-20261215T050709Z-s12.sql.gz` (61M).
Restore: `gunzip -c server/backups/det-20261215T050709Z-s12.sql.gz | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable rows (内切 … 全能, id % 2 = 1), refreshed for one reason: `backfill-icons` v5 is a required zh step since 2026-12-13 and these rows carried no stamp. No new words; nothing promoted.

## Per script — backfill-icons v5
Judge chain 79 → 65 → 21 → 10 → 2 → 0 prompts (177 authored). Errors 0 on every apply; no validator rejections.
96 linked, 4 stamped with `iconId` NULL: 全地形车 (icons8 returned the AT-ST walker, a Suzuki logo, a bicycle and a road, never an ATV), 全局 / 全盘 (overall-situation abstractions; candidates were overalls, a big-box store, a page-view UI glyph and an ophthalmology icon), 内视镜 (no endoscope icon found).

## Sample judgments
- 内卷 → treadmill (accepted 3 via the stand-in "treadmill": running hard without getting anywhere). A rat silhouette and a color wheel were rejected.
- 全新世 → iceberg (accepted 2). A dinosaur was rejected as misleading because dinosaurs long predate the Holocene.
- 内鬼 → spy figure (4). 全才 / 全能 → Swiss army knife (4). 内胆 → rice cooker (4).
- Homographs rejected: 内化 / 内向 / 内比都 → panties (a fallback on the Chinese term), 全熟 → water well, 内联 → inline skating, 全桥 → road bridge.

## Uncertain / worth a human look
- Weak but accepted stand-ins at score 2: 内源 → fountain, 内陆国 → "inland" real-estate glyph, 全新统 → rock/ore, 内乡县 / 全州县 → map pin, 全罗北道 / 全罗道 → South Korean flag, 内联 → generic code icon.
- `reviewed_moved` 0; `discoverable_without_level` 0; `rows_with_orphaned_sense` 0 (was 0 at start).
- Content-policy drops: 0.
- Flat usage: +0.1 pt on a 177-prompt icon round, consistent with prior rounds. `BACKFILL_ORACLE=apply` replayed answers from my own answers file, so this round shows no sign of a call that bypassed the oracle.
