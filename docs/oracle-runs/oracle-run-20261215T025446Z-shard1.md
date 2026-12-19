# Oracle run — 2026-12-15T02:47Z → 02:55Z (shard 1/2, zh, refresh)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-15 02:47Z–02:55Z | 14.2% → 14.4% | 1 | none |

- **How the round ended:** the batch converged. `oracle-plan.js --words=<batch> --limit=200` printed `0 prompt(s) total across 0 script(s)` over all 100 rows (the default `--words` scope caps at 50, so `--limit` was raised).
- **Usage:** weekly_all rose 0.2 points; every answer came from `oracle-answers.shard-1-2.jsonl`.

## Backup
`server/backups/det-20261215T024710Z-shard1-2.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable rows (保固 … 修规) were refreshed for `backfill-icons` v5 (required step, unstamped). No new words shipped, none promoted.

## Per script: backfill-icons (v5)
| Link | Prompts answered | Next prompts |
|---|---|---|
| export | — | 92 |
| 1 | 92 | 63 |
| 2 | 63 | 25 |
| 3 | 25 | 5 |
| 4 | 5 | 0 |

- **End state:** 98 rows linked, 2 null: 修正主义 (the "ideology" stand-in returned nothing usable), 保丽龙 (styrofoam: icons8 gave bathroom foam, then food peanuts; "polystyrene" found nothing).
- **Errors:** 0; no authored answer was rejected by the validator.
- 保长, 保山市, 修武县 were re-captured after an acceptance because icons8 returned a different variant of the same icon (new promptId); each settled on the second acceptance.

## Sample judgments
- **County/city names** (保德, 信丰县, 修文县, 修武县, 保定市, 保山市): the literal search returned Sheriff or Deadlift; rejected, and the China flag was accepted at score 3 as a place-name marker. 信德省 got Pakistan's flag.
- **Personal names** 保尔 / 保罗: a Breaking Bad logo was rejected; a Name Tag was accepted at 3.
- **Homograph misses, all rejected:** 信用观察 → a wristwatch; 信访局 → bureau furniture; 保育箱 → a Pokémon egg incubator; 修正液 → industrial fluid, medical tape, white chocolate (ended on Stationery, 3).
- **Good literal hits:** 保管箱 → safe deposit box (5), 保鲜纸 → plastic wrap (5), 修规 → blueprint (5), 保护色 → camouflage (5).

## Guardrails
- Validator-reviewed fields touched since run start: 0.
- Discoverable rows without a 1–6 level: 0.
- No cluster step ran, so breakdown-sense drift was not affected.
- Content-policy drops: none. 保险套 (condom) was judged with a clinical Healthcare icon, as ordinary vocabulary.
