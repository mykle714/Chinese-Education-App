# Oracle run 2026-12-15T18:07Z → 18:20Z (shard 1/2, zh, refresh)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 18:07Z–18:20Z | 21.6% → 21.6% | 1 | none |

The round ended at convergence (§6c case 1): `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `0 prompt(s) total across 0 script(s)`.
Usage did not move. The reading is an integer-scale figure, and the whole round was about 210 short judge answers. Every answer came from `oracle-answers.shard-1-2.jsonl`, and each apply re-captured the prompts that remained. Prior rounds today show the same flat pattern. No halt.

## Backup
`server/backups/det-20261215T180710Z-shard1-2.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
- 100 already-discoverable rows (太监 … 套服) were refreshed by `backfill-icons` v5. The planner names this step for every row ("always").
- No `--new` words were shipped or promoted this round.

## Per script
`backfill-icons` (zh): the judge prompt chain went 98 → 69 → 26 → 15 → 3 → 1 → 0, with 0 validator rejections and 0 errors.
- 5 rows were stamped with `iconId` NULL after their search angles ran out: 失节, 太空舞步, 失仪, 失察, 失体统.

## Sample judgments
- 奇才 "genius": rejected the "Genius" music-logo icon, then rejected a plain light bulb, then accepted Albert Einstein (4).
- 失去后劲 "to lose momentum": accepted Low Battery (4).
- 失职 "neglect duty": accepted Head in Sand (4).
- 太麻里乡: rejected Cannabis (the icons8 search matched 麻 to cannabis). Rejected the generic flags, then accepted a Taiwan landmark (3).
- 失禁: accepted a clinical catheter-bag icon (3).

## Uncertain
- Several low-confidence accepts at score 2: 奇谈怪论 → chat bubble, 失身分 → crying emoji, 失常 → question mark. A human may prefer NULL for these.
- Abstract 失-words ("lose X") mostly fall back to the generic "Lose" glyph. I rejected that glyph each time; most of these words ended on metaphor icons.

## Guardrails
- `discoverable_without_level` = 0.
- The reviewed-field check returned 0 hits.
- No content-policy drops this round.
