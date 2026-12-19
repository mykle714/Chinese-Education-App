# Oracle run 2026-12-15T14:17Z — shard 0/2, zh, refresh round

## Session budget
| Window | weekly_all before → after | five_hour | Rounds | Park |
|---|---|---|---|---|
| 2026-12-15 14:17Z → 14:24Z | 20.5% → 20.6% | null (no window open) | 1 | none |

Ended by §6c case 1: the planner over the batch's own word list (`--limit=200`) printed **0 prompt(s) total across 0 script(s)**.
Flat-ish usage is benign: ~170 short icon-judge answers on Ultra; every answer came from `oracle-answers.shard-0-2.jsonl`.

## Backup
`server/backups/det-20261215T141711Z-shard0-2.sql.gz`, restored with `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.
(The backup script pruned `det-20261215T140708Z-shard1-2.sql.gz`, shard 1's backup. This is the known shared KEEP=1 behaviour.)

## Words
There were 100 discoverable zh rows (基民 … 增持, the 基/堂/报/场/塔/塞/境/增 run). The only pending step was `backfill-icons` v5 (the "always" step, icon refresh). No new words were promoted.

## Per script: backfill-icons v5
- Apply passes: 5. Prompts: 82 → 54 → 22 → 11 → 1, so 170 answers were authored. 0 validator rejections, 0 errors.
- 18 rows needed no judge prompt (cached or already resolved on export).
- **NULL (3)**:
  - 报告员: the only candidate was a graph report, scored 1/5.
  - 基点: the start-flag search returned a finish flag, then the LINE logo. Best score was 2/5.
  - 境地: the candidates were Environment Care, Dance With Devil and a so-so hand gesture.
- Search results that changed between passes: 境地, 境外 and 增强 got a different first candidate on a later pass. 境外 closed on Travel Agency and 增强 closed on Strength.

## Judge calibration (sample)
- Accepted metaphors, scored 3: longevity noodles for 增年, the radiation symbol for 场区应急/场外应急, the Russia flag for 塔塔儿人/塔塔尔族, the China flag for 基诺族, the Ireland flag for 塞尔特语, an angry fist for 报复/报复性, the Mexico flag for 塔瓦斯科.
- Rejected:
  - Off-sense matches: Quotation marks for 报价单, Bench Press for 报禁, Face Powder for 基石 ("foundation"), Close Window for 报收, Copy for 报复, Gas Station for 基站.
  - Unrelated or misleading: the Kremlin for 塔林/塔瓦斯科, a mushroom cloud for the nuclear-emergency classes, and a Racism icon for 基诺族.
- Accepted on a literal depiction, scored 5: 塔, 塔可, 报话机, 塔罗卡, 塞内加尔, 塞席尔, 塞舌尔.

## Guardrails (§5)
- Reviewed-field writes since the round started: 0.
- `discoverable_without_level`: 0.
- No clusterer ran, so this round could not create cross-row drift.

## Uncertain / for review
- 塔塔尔族 is glossed as the Tatar group of Xinjiang, but its icon is the Russia flag (Tatars' Volga homeland), scored 3. 基诺族 → China flag is generic.

## Content-policy drops
None.
