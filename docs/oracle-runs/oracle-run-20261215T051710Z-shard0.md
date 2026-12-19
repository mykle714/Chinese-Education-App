# Oracle run 2026-12-15T05:17Z — shard 0/2, zh, refresh

## Session budget
| Window | weekly_all before → after | five_hour | Rounds | Park |
|---|---|---|---|---|
| 05:17Z → 05:26Z | 15.9% → 16.1% | null (no window reading) | 1 | none |

Ended by §6c case 1: `oracle-plan.js --words=<batch> --limit=200 --shard=0/2` → `0 prompt(s) total across 0 script(s)` (also 0/0 unsharded).
Flat-ish usage (+0.2 pt) is expected for a short-answer icon-judge round on Ultra; all answers came from `server/logs/oracle-answers.shard-0-2.jsonl`.

## Backup
`server/backups/det-20261215T051710Z-shard02-0517.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Words
100 already-discoverable zh rows refreshed — only pending step was `backfill-icons` v5 (always/required since 2026-12-13):
再四 … 出国 (再*, 冠*, 冰*, 冷*, 准*, 出*). No new words, no promotion.

## Per script — backfill-icons (zh)
| Link | Prompts | Linked |
|---|---|---|
| 1 | 88 | 20 |
| 2 | 68 | 44 |
| 3 | 24 | 15 |
| 4 | 9 | 3 |
| 5 | 2 | 0 |
| 6 | 2 | 2 |
193 judge prompts authored, 0 validator failures. 12 rows needed no prompt (cached/direct).
Stamped iconId NULL (below score floor 2/5 after 4 judged): 冰塞, 冰河时代, 冰船, 冷笑.

## Sample judgments
- 冰山一角 → Iceberg (5/5); 冠状病毒 → Coronavirus (5/5); 冷气机 → Air Conditioner (5/5)
- 冷宫 → Dog House (4/5, "the doghouse" metaphor); 冷暴力 → Silence emoji (3/5)
- 冷冷清清 / 冷清清 → Tumbleweed (4/5); 出入 → revolving door (4/5)
- 冰毒 (methamphetamine) → generic Drugs (medicine) icon (3/5) — standard vocabulary, not a §3c drop
- Rejected homographs: Fantastic Four (再四), Bing logo (冰心), Rock Music (冰糖), Bow Tie / Cupid's Bow (再拜), cocktail Shot (冷枪)

## Uncertain / worth a look
- 冰硬 and 出入 re-captured judge prompts across passes (icons8 search non-determinism); both accepted the same concept again (Icicle 3/5, revolving door 4/5).
- 冰毒 icon is a pills/medicine glyph — accurate category but may read as "medicine".
- 冰染染料 → Paint Bucket (3/5); 冰片 (borneol) → Mortar and Pestle (3/5).

## Guardrails
- `discoverable_without_level` = 0.
- Reviewed fields written since run start = 0 (icons write no validatable field).
- Content-policy drops: 0.
