# Oracle run — 2026-12-15T04:07Z → 04:14Z (shard 1/2, zh, unset role → REFRESH)

**Ended by:** convergence — `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `0 prompt(s) total across 0 script(s)`.

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| single (five_hour null) | 15.4% → 15.4% | 1 | none |

Flat reading: a small icon-judge round (146 short prompts). Every answer came from `server/logs/oracle-answers.shard-1-2.jsonl`, which I authored. Earlier icon rounds moved weekly_all by 0–0.3 points, so this is not an anomaly.

## Backup
`server/backups/det-20261215T040712Z-s12.sql.gz` (61M). Restore with `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.

## Words
100 zh rows that were already discoverable (备查 … 优化, id % 2 = 1). They were refreshed for `backfill-icons` v5, which was pending because the rows had no v5 stamp. No `--new` work was done and nothing was promoted.

## Per script
`backfill-icons` (v5): the judge chain went 83 → 47 → 11 → 5 → 0 prompts, with Errors 0 on every apply.
- **93 rows were linked to an icon.**
- **7 were stamped `iconId` NULL:** 备用, 备用环, 备办, 传, 传道者, 传种, 仪队.
- 传道者 had no icons8 result for "preacher", so it ended null without another prompt.
- 传话人's postman accept was captured twice because icons8 returned a different skin-tone variant, which produced a new promptId.

## Sample judgments
- **Accepted:**
  - 传承 → Genealogy chart
  - 备而不用 → First Aid Kit
  - 伤身 → Smoking
  - 价值连城 → Diamond
  - 尽自 → Infinity
  - 传呼 → Pager
- **Rejected homograph or character-level misses:**
  - Chocolate Spread for 传三过四
  - Ring Doorbell for 备用环
  - Snail for 价层 ("valence shell")
  - DC's Atom character for 价层
  - Castle for 价值连城
  - Bavarian "Catering" costume and a buffet sideboard for 备办
  - Opium-poppy restriction sign for 传种

## Uncertain (worth a human look)
- 价层 was accepted at score 2: a generic Physics icon standing in for the valence shell.
- These were accepted at score 2 as place or text stand-ins: 仪征市 (city block), 仪礼 (book), 传产 (gas industry), 伤势 (blisters), 伤道 (wound), 伤风败俗 (evil emoji).

## Guardrails
§5 results: reviewed fields moved = 0; discoverable_without_level = 0; rows_with_orphaned_sense = 0. There were no content-policy drops.
