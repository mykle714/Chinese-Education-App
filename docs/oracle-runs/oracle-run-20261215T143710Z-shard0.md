# Oracle run 2026-12-15T14:37Z — shard 0/2, zh, refresh round

## Session budget
| Window | weekly_all before → after | five_hour | Rounds | Park |
|---|---|---|---|---|
| 2026-12-15 14:37Z → ~14:55Z | 20.6% → 20.7% | null (no window open) | 1 | none |

Ended by §6c case 1: the planner over the batch's own word list (`--limit=200 --shard=0/2`) printed **0 prompt(s) total across 0 script(s)**.
The usage reading barely moved, which is expected: this round wrote ~190 short icon-judge answers on the Ultra plan. Every answer came from `oracle-answers.shard-0-2.jsonl`.

## Backup
`server/backups/det-20261215T143710Z-shard0-2.sql.gz`. To restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.
(The backup script also pruned shard 1's `det-20261215T142709Z-shard1-2.sql.gz`. That is the known behaviour of the shared KEEP=1 setting.)

## Words
- 100 discoverable zh rows (增收 … 外务, the 增/墨/壁/压/士/寿/夏/外 run).
- The only pending step was `backfill-icons` v5 (icon refresh).
- No new words were promoted.

## Per script: backfill-icons v5
- 4 apply passes: 91 → 64 → 25 → 9 prompts, so 189 answers authored.
- 0 validator rejections, 0 errors. The script skipped 9 rows as already current: only 91 of the 100 were processed. DB check afterwards: 95 of 100 rows have an `iconId`.
- **NULL (5)**: every one fell below the score floor (best 2/5 after 4 judged candidates):
  - 压克力: paint bucket, plastic waste, glass
  - 压台戏: movie theater, curtain, soccer ball
  - 压电: electricity hazard, Rose Quartz, Apache Spark
  - 外来物种: Star Trek bioship, herbicide, alien
  - 外加剂: test tube, drink bottle, Flask logo
- Re-search drift: icons8 returned a different first candidate on a later pass for 增长 and 壁报. They closed on Growing Plant and Newspaper.

## Judge calibration (sample)
- **Accepted metaphors (score 3):**
  - pagoda for 夏朝/夏王朝/夏商周
  - yak for 墨竹工卡 (Tibet)
  - desert for 墨玉 (Karakax)
  - vegetables for 寿光市
  - coal for 寿阳 (Shanxi)
  - television for 夏普
  - wise old man for 墨子/墨者/夏黄公
  - name tag for 墨累/士丹利
  - octopus for 墨鱼
- **Rejected:**
  - Homographs: Face ID for 墨刑, newspaper "Press" for 压, CD for 压实, LINE logo for 压线/墨线, C# logo for 夏普, Google Scholar for 士子, Air Force Commander for 外力, Submit Progress for 压服
  - Anachronistic: the modern PRC flag for the Xia dynasty
- **Literal matches (score 5):** 壁画, 壁虎, 压力计, 压路机, 士兵, 士巴拿, 夏令, 夏日, 外伤, 壁纸.

## Guardrails (§5)
- Reviewed-field writes since the round started: 0.
- `discoverable_without_level`: 0.
- No clusterer ran, so the round could not create cross-row drift.

## Uncertain / for review
- The Xia dynasty words (夏朝/夏王朝/夏商周) use a pagoda icon. Pagodas came much later than the Xia, so the icon is a generic "ancient China" symbol.
- 墨鱼 uses an octopus icon, since icons8 had no cuttlefish. 墨笔 uses a Western paint brush.
