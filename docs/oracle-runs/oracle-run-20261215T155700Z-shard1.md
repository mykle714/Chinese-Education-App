# Oracle run 2026-12-15T15:47Z → 15:57Z — shard 1/2, zh, refresh (backfill-icons v5)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 15:47Z–15:57Z | 20.9% → 20.9% (int 21 → 21) | 1 | none |

`five_hour` reads `null` on this plan. Ended at §6c case 1 (converged):
`oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `100 candidate rows … 0 prompt(s) total across 0 script(s)`.
Flat reading: one icons-only round of short judge answers. The answer path is this session's
(`oracle-prompts.shard-1-2.jsonl` / `oracle-answers.shard-1-2.jsonl`), so the reading is not anomalous.

## Backup
`server/backups/det-20261215T154714Z-shard1-2.sql.gz`. Restore with:
`gunzip -c <file> | docker exec -i cow-postgres psql -U $POSTGRES_USER -d $POSTGRES_DB`

## Words
100 already-discoverable rows were refreshed for `backfill-icons` (v5, a required zh step):
塔可饼 … 士大夫 (planner `--discoverable --limit=100 --shard=1/2`). There was no `--new` work, and nothing was promoted.

## Per script — backfill-icons
- Judge chain: 99 → 69 → 29 → 13 → 5 → 3 → 2 → 1 → 0 prompts, 221 answers authored.
- Errors 0; no validator rejects. Export found no icons8 result for 1 word.
- No-icon stamps (8): 增温层, 塞子, 塞, 塔塔尔, 塔塔儿, 墨守成规, 壁网球, 墨索里尼.
  - 塞/塞子: stopper searches kept returning corkscrews or bottles.
  - 塔塔尔/塔塔儿: no ethnic symbol was found; candidates were towers, generic flags and tents.
  - 墨索里尼: I rejected the Italy flag and rank chevrons as misleading.
- icons8 nondeterminism: 壁灯 re-captured a prompt on 5 consecutive links (Genie Lamp, Brick Wall, Jack O'Lantern ×2, Light). It settled on Lamp (3/5). 塔州 and 压倒 also re-captured once after an earlier accept.

## Sample judgments
- 塔吊 → Radio Tower rejected → Construction Crane accepted 5/5.
- 塔塔粉 → Kawaii Ice Cream, then Face Powder rejected → Baking accepted 3/5.
- 墨粉 → Face Powder (cosmetic toner homograph) rejected → Send to Printer accepted 3/5.
- 壁球 → squash vegetable ×2 rejected → Racquetball accepted 4/5.
- County/prefecture/city names (塔城地区, 塔河县, 墨江县, 墨玉县, 增城区, 塞勒姆, 墨西拿) → Sheriff/Sale/etc. rejected → Map accepted 3/5.

## Uncertain — worth a human look
- 墨湾/墨西哥湾/墨西哥城 → Mexico flag 3/5 (the country, not the gulf or the city).
- 塔州 → Australia flag 3/5; 塞哥维亚 → Spain flag 3/5.
- 压根 → Prohibited sign 3/5 (stands in for the "not at all" negation).
- 士大夫 → Graduation Cap 3/5 (a modern scholar symbol).

## Guardrails
- §5: `discoverable_without_level` = 0.
- Reviewed-field check = 0 (the icons step writes no validatable column).
- Content-policy drops: 0.
