# Oracle run 2026-12-15T04:17Z (shard 0/2, zh only, one round)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 2026-12-15 04:17Z → 04:27Z | 15.4% → 15.5% (resets 2026-12-21T01:00Z) | null (no window open) | 1 |

**How the run ended:** §6c case 1, convergence. `oracle-plan.js --words=<batch> --shard=0/2 --limit=200` printed **0 prompt(s) total across 0 script(s)**.
**Flat usage:** weekly rose only 0.1 points. That is expected for a judge-only icon round of about 170 short answers on the Ultra plan. Every answer came from the oracle answers file (each apply reported zero missing IDs), so no live API path was involved.

## Backup
`server/backups/det-20261215T041712Z-shard02-0417.sql.gz` (61 MB). It pruned the other shard's `det-20261215T040712Z-s12.sql.gz` (KEEP=1 is shared across shards, a known issue).
Restore: `gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Words (refresh, `--discoverable`)
The batch was 100 already-discoverable rows (全向 … 八宝丹), each missing the `backfill-icons` v5 stamp, its only pending step. No drift lines.
- 19 rows already had an `iconId` and were stamped at export with no prompt.
- 79 rows were linked through the judge chain.
- 2 rows were stamped with `iconId` NULL (no candidate reached score 3): **两河文明** (the candidates were a movie alien and a galaxy) and **两面三刀** (the candidates were a triangle, a circled "2" and a medical mask; "theater masks" and "traitor" returned nothing usable).
- Final state: 98 of the 100 rows have an icon.

## Per link (backfill-icons judge chain)
| Link | Prompts | Linked |
|---|---|---|
| 1 | 81 | 15 |
| 2 | 66 | 48 |
| 3 | 17 | 14 |
| 4 | 3 | 2 |
| 5–6 | 1 + 0 | 0 (two words stamped NULL) |

There were no validator failures and no errors.

## Sample judgments
- Accepted: 全景 → Panorama (5), 两口子 → Couple (4), 两弹一星 → Satellite (4), 全等图形 → Geometry (4), 两用 → Swiss Army Knife (4).
- Rejected as homograph or off-intent: 全麻 → Cannabis (麻 means anesthesia here), 全等图形 → Figure Skating, 八国联军 → Battlestar Galactica soldiers, 两汉 → a Japanese temple, 八二丹 → Face Powder.

## Uncertain / worth a human look
- Several accepts are loose category markers at score 3: 全省 and 两广 → Map, 全新纪 → Rock, 两极 → Magnet (filed under casino), 全托 → ABC Block, 两点水 → Ice (a drinks icon).
- The 两河文明 and 两面三刀 icons are NULL. Assigning them by hand in the fie would close the gap.

## Content-policy drops
None.

## Guardrails
- `discoverable_without_level` = 0.
- Validator-reviewed rows touched since the run started = 0.
- No clusterer ran, so this round could not create breakdown drift.
