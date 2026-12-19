# Oracle run — 2026-12-15T04:27Z → 04:37Z (shard 1/2, zh, unset role → REFRESH)

**Ended by:** convergence — `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `0 prompt(s) total across 0 script(s)`.

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| single (five_hour null) | 15.5% → 15.6% | 1 | none |

A small rise from a small icon-judge round (203 short prompts). Every answer came from `server/logs/oracle-answers.shard-1-2.jsonl`, which I authored.

## Backup
`server/backups/det-20261215T042713Z-s12.sql.gz` (61M). Restore with `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.

## Words
100 zh rows that were already discoverable (优尼科 … 光明正大, id % 2 = 1). They were refreshed for `backfill-icons` v5, which was pending because the rows had no v5 stamp. No `--new` work was done and nothing was promoted.

## Per script
`backfill-icons` (v5): the judge chain went 88 → 75 → 26 → 13 → 1 → 0 prompts, with Errors 0 on every apply.
- **95 rows were linked to an icon.**
- **5 were stamped `iconId` NULL:** 光州, 元朝, 先发, 先有, 元阳.
- To end the chain, words on their 4th or later search term were given a final reject with no next term (元朝, 元阳, 先发, 光州, 充满, 先到先得), or a reasonable stand-in was accepted at score 3.
- 元古代 was captured once more after its Silver Ore accept, because icons8 returned a different candidate. It ended with Rock accepted at score 3.

## Sample judgments
- **Accepted:**
  - 充实 → Cornucopia (score 4)
  - 优越 → First Place
  - 先进集体 → Trophy
  - 充值 → Wallet
  - 先王之道 → Crown
  - 先汉 → Great Wall
  - 元末明初 → Pagoda
- **Rejected homograph misses:**
  - Rock Music for 元古代
  - Magnetic Fields hazard for 元阳
  - Full Screen glyph for 充满
  - Area Chart for 光明新区
  - Play button for 光明正大
  - Code Blocks for 先发
  - Yuan currency for 元朝
  - Jahangir Khan for 元朝

## Uncertain (worth a human look)
- These were accepted at score 3 as loose stand-ins:
  - 充公 → grabbing hand
  - 光信号 → network cable
  - 光明正大 → lab scales, standing in for "scales of justice"
  - 元古代 → rock
  - 优游自得 → bathroom "Relaxing" figure
- Place names got flags as stand-ins: China for 元氏县 and 元谋县, Hong Kong for 元朗.
- **icons8 data defect:** 光州's flag candidate carries garbled metadata ("for Huangchuan 潢川 in Xinyang, Henan"). It was rejected 3 times and ended null.

## Guardrails
§5 results: reviewed fields moved = 0; discoverable_without_level = 0; rows_with_orphaned_sense = 0. There were no content-policy drops.
