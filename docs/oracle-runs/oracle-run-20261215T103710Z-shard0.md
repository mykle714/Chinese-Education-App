# Oracle run — 2026-12-15T10:37Z, shard 0/2, zh refresh

## Session budget
| Window | weekly_all before | after | five_hour | Rounds | Park |
|---|---|---|---|---|---|
| 2026-12-15 10:37–10:45Z | 19.6% | 19.6% | null | 1 | none |

Ended at the §6c convergence gate: `oracle-plan.js --words=<batch> --limit=200 --shard=0/2 --lang=zh` → `0 prompt(s) total across 0 script(s)`.
Flat usage: benign. This was a ~160-prompt icon-judge round with short JSON answers on Ultra, consistent with the previous three rounds (each flat to 0.1). Every answer came from `oracle-answers.shard-0-2.jsonl`, authored this session.

## Backup
`server/backups/det-20261215T103710Z-shard02-1037.sql.gz` (61M). Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 discoverable zh rows (合股线 … 同义反复, the 合/吉/吊/同 run), refreshed because `backfill-icons` v5 (required since 2026-12-13) was unstamped. No other step was pending. There was no `--new` work and no promotions. No clusterer ran, so no new cross-row drift.

## Per script — backfill-icons v5
6 apply links: 79 → 58 → 18 → 4 → 1 → 0 new prompts (160 answers authored). 0 errors, 0 validator rejections. Result: 97 linked, 3 NULL.
- Stamped NULL (3): 合股线 (no icons8 match); 吊带 (candidates were a leather bracelet, fencing pants and others, all off-target, so it fell below the floor); 同犯 (no acceptable candidate).
- 同温层 re-captured a fresh candidate ("Particle") on link 4 because icons8 search is nondeterministic. It closed on link 5 with Sky.

## Sample judgments
- Rejected homographs: a "Joint" crime icon (合资), Well (合脚), Guitar for 吉- place names, Plumber (吊线), Olympic Rings (吊环, later accepted as Gymnastics), Google Earth logo (同温层), DC Atom logo (吉电子伏).
- Weak accepts at score 3: generic Portrait for transliterated names (吉本斯 etc.), City Buildings / city guide for counties and districts, Malaysia flag for 吉兰丹, Snow for 吉林省, Desert for 吉木萨尔, Twins for 同款, Helping Hand for 同甘共苦.
- Good fits: 吉野家 → Rice Bowl, 吊塔 → Crane, 吊车尾 → loser figure.

## Worth a human look
- The score-3 stand-ins for place and person names (Portrait, City Buildings) are generic. A reviewer may prefer NULL for them.

## Guardrails
No validator-protected rows in the batch. Reviewed-field writes since run start = 0. `discoverable_without_level` = 0. No content-policy drops.
