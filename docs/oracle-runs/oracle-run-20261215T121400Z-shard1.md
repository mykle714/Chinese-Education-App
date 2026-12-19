# Oracle run — 2026-12-15T12:07Z → 12:14Z (shard 1/2, zh, unset role → refresh)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 12:07–12:14Z | 20.0% → 20.0% | none open (null) | 1 |

Ended at §6c case 1: the planner re-run over the batch's own word list (`--limit=200 --shard=1/2`) printed **0 prompt(s) total across 0 script(s)**.
Flat usage: one small refresh round (146 short judge prompts) fits inside a 0.1-point step, and every answer came from `oracle-answers.shard-1-2.jsonl`. This is not an anomaly.

## Backup
`server/backups/det-20261215T120709Z-shard1.sql.gz`. To restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable rows (吊床 … 名目), refreshed because `backfill-icons` v5 was missing. No `--new` work and no promotions.

## Per script
| Script | Prompts per link | Linked | Null | Errors |
|---|---|---|---|---|
| backfill-icons v5 | 77 → 50 → 11 → 6 → 2 → 0 | 75 of the 77 that needed an icon (the other 23 were already done) | 2 | 0 |

- Null (no acceptable candidate): 吊床 (hammock: Bed, Relax, Palm Tree and Camping were all rejected or ran out), 同质 (homogeneous: Module, Measuring Cylinder, Police Uniform, Registry Editor).
- No validator rejections. The judge format was accepted on every link.

## Sample of what was linked
吊车 → Crane · 同床异梦 → Dreaming In Bed · 同归于尽 → Explosion · 同感 → Two Hearts · 同花大顺 → Cards · 名利双收 → Euro Money · 名次 → Podium · 同志 → "Destination" (icons8 filled-flag2, a red flag).

## Uncertain
- 同志: the stored icon name is "Destination", but its commonName is filled-flag2, the flag candidate judged for "red flag". Worth checking that it looks right.
- 吊死 → Skull (score 2–3). It is generic but on-meaning.
- 同位素: icons8 is not deterministic and restarted the chain once. It ended on Physics.

## Guardrails
- §5 reviewed-field query: 0 rows. discoverable_without_level: 0.
- No content-policy drops.
