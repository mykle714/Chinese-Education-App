# Oracle run 2026-12-15T00:27Z → 00:34Z (shard 1/2, unset role → REFRESH, zh)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds | Park |
|---|---|---|---|---|
| 00:27Z–00:34Z | 13.0% → 13.0% | no window open (null) | 1 | none |

The round ended at §6c case 1: the planner re-run over the batch's word list printed `0 prompt(s) total across 0 script(s)`.
weekly_all did not move. A 100-row icon-judge round is about 0.1 point, below the reading's resolution (previous rounds: 12.8→12.9). All answers came from `oracle-answers.shard-1-2.jsonl`.

## Backup
`server/backups/det-20261215T002710Z-shard1-2.sql.gz`. Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words / per script
`oracle-plan.js --discoverable --limit=100 --shard=1/2` selected 100 discoverable rows (二婚 … 交换网路). They needed one step, `backfill-icons` v5, and every row was already discoverable (no `--new`).

The script itself found 81 rows needing an iconId. The judge ran in 4 links:

| Link | Prompts | Linked | Rejected / re-searched |
|---|---|---|---|
| 1 | 81 | 19 | 62 |
| 2 | 62 | 55 | 7 |
| 3 | 7 | 5 | 2 |
| 4 | 2 | 2 | 0 |

Totals: 81 linked, 0 null-icon, 0 validator failures, 0 errors.

## Guardrails (§5)
- discoverable_without_level = 0
- validated fields touched = 0
- orphaned breakdown senses = 0

## Sample / uncertain
- Accepted literal matches: 二头肌 → Muscle, 五星红旗 → China flag, 井 → Well, 井号 → Hash, 五彩 → Rainbow.
- Low-confidence stand-ins (score 3):
  - Map Pin for place names: 于田县, 于都县, 五营区, 五股乡, 亚丁, 亚松森, 亚齐.
  - Generic User for given names: 亚伦, 亚历山大.
  - Bible for biblical names: 亚比玉, 亚米拿达.
  - Others: 二次方 → Math, 二胡 → Violin, 五斗米道 → Yin Yang, 五虎将 → Warrior (Japan subcategory), 五福临门 → Maneki (a Japanese lucky cat for a Chinese blessing), 五角大楼 → the pentagon shape, 五毛党 → Trollface, 亚伯氏症 → Skull.
- Rejections included the recurring "Second Place Ribbon" hit for 二-words searched as "second …" (eight words), and digit glyphs for 五-words.

## Content-policy drops
None.
