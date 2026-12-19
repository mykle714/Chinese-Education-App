# Oracle run 2026-12-07T20:33:00Z — shard 2/4 (zh, NEW worker)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. No `--discoverable` invocation of any kind.
- **Backup:** `server/backups/det-20261207T203218Z-20261207T203300Z-shard2-new.sql.gz`. It has since been pruned by another shard's backup (KEEP=1 is shared across shards).
- **Batch (25):** 停顿, 传唱, 出版, 出版者, 出餐, 加餐, 合唱团, 唱反调, 唱戏, 唱白脸, 唱空城计, 唱黑脸, 大亚湾, 大合唱, 大限, 大餐, 家猫, 宽限, 工作餐, 平版, 年限, 张湾区, 快餐交友, 户限, 早餐
- **Budget at the end:** `weekly_all` 19%; there is no five_hour window.
- **Convergence:** re-running the planner with `--words=<batch> --shard=2/4 --full` returned **0 prompts across 0 scripts**.
- **Promotion:** Promoted: 25 | Not ready: 0.
- **§5 verification:**
  - 25/25 discoverable.
  - 0 nulls in `longDefinition`, `exampleSentences`, `definitionClusters` and `frequencyScore`.
  - 0 rows have `difficulty` outside 1–6.
  - The corpus-wide discoverable zh count is 43,029. It describes a moving subset.
- **Drift:** no cross-row drift lines for this batch.

## Scripts run (planner order, export → author → apply)
| Script | Result |
|---|---|
| frequency-score, cluster-definitions | 25. No SENSE RENAMED or SPLIT lines. CLUSTER REVIEW flagged 停顿, 加餐, 唱空城计, 唱黑脸 and 大合唱 |
| long-definitions / longdef-citations | 25. The adjudicator picked the opus retry for 大限, 户限 and 唱戏. 唱白脸 was over the 200-character cap and was shortened. Citations had 0 prompts; apply ran |
| example-sentences | 25. The reviewer rejected 4 sentences, all repaired: 唱反调[2], 家猫[1], 年限[1] and 年限[2] |
| classifier | 10 with a classifier: 出版者 家; 加餐 顿; 合唱团 个,支; 大合唱 场; 大餐 顿; 家猫 只; 工作餐 顿,份; 平版 块; 户限 道; 早餐 顿,份 |
| breakdown-senses | 25 (24 prompts plus 1 done without a prompt). Review notes on 出版 (出), 大亚湾 (亚) and 张湾区 (张); in the place names no candidate fits |
| breakdown-elaboration | 11 notes, 14 null. 传唱 was rejected for restating the definition and repaired to null. There are 3 origin notes (the opera face colours in 唱白脸 and 唱黑脸, and Zhuge Liang's ruse in 唱空城计) |
| superposition-groups | 0 prompts (38 characters current); apply stamped 25/25 |

## Review notes / flags for a human
- **年限:** the rewritten sentence at index 1 ("合同的年限是三年") nearly duplicates index 0 ("这份合同的年限是五年").
- **唱黑脸:** the lead gloss "to play strict one" comes from the source and is awkward English.
- **Tagger:** I tagged 老 in 老房子 with the sense "outdated", which is debatable.
- **Seg-audit splits reported:** 深圳市, 起来, 要有, 个人, 罪人, 我去, 不行了.
- **Breakdown senses for place names:** 张 in 张湾区 and 亚 in 大亚湾 are tagged with best-guess senses.
- No content-policy drops.
