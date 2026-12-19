# Oracle run 20261207T224531Z (shard 1/4, NEW worker, zh only)

- **Scope:** §3b `--new --shard=1/4`, zh only. The §3 refresh scope was skipped because another worker owns it.
- **Batch (25):** 市井小民, 布希威克, 希伯来, 希伯来书, 希拉克, 希斯, 希望落空, 希尔, 希尔顿, 希罗底, 张狂, 强敌, 从井救人, 微缩, 爱因斯坦, 应敌, 房舍, 投井下石, 投敌, 舍不得, 舍生取义, 挂钟, 探井, 控制狂, 敌国
- **Backup:** `server/backups/det-20261207T221711Z-shard1-r2217d7.sql.gz`. It has since been pruned by another shard's backup (shared KEEP=1).
- **Outcome:** all 25 rows promoted. The planner re-run over the batch showed **0 prompts across 0 scripts**, so the batch converged. No words were dropped (§3c).
- **Usage at end:** weekly_all 21%.

## Verification (§5)
- Batch: 25/25 rows are discoverable.
- Validator rows since 2026-12-07T22:17Z: 0.
- Discoverable rows without a level: 0.
- Cross-row drift: the planner printed none.

## Flags for human review
- **Clusters:** CLUSTER REVIEW was raised on:
  - 希尔: the surname and Christopher Hill were merged into one cluster.
  - 张狂: "frantic" was split off as its own cluster.
  - 微缩: the adjective/verb pair was kept as one cluster.
  - 舍不得: "hate to do something" was merged into the main sense.
- **爱因斯坦 reading:** the stored pronunciation is "ai yīn sī tǎn", which is missing 爱's tone (cedict gives ài). It was not hand-fixed; it needs a pipeline/data fix.
- **Example sentences:** the seg-audit flagged these straddling tokens:
  - 平安
  - 有的时候
  - 人们
  - 个人 (in 那几个人)
  - 成了 (in 微缩成了)
  - 地上 (in 外地上大学)
  - 多年 (in 一百多年)
- **Breakdown senses:** there is no matching candidate sense for the phonetic transliteration characters in 布希威克, 希伯来, 希伯来书, 希拉克, 希尔, 希尔顿, 希罗底 and 爱因斯坦. The nearest sense was assigned, with reviewNotes. reviewNotes were also added for 张狂 张, 从井救人 从 and 舍不得 得.
- **Breakdown elaboration:** 16 notes were written and 9 words got none. The reviewer rejected the 投井下石 note because its literal translation did not follow the character order; it was repaired to “Throw well down stone”.
- **Classifiers:** 4 words got one:

  | Word | Classifier |
  |---|---|
  | 希伯来书 | 卷 |
  | 房舍 | 间 / 座 |
  | 挂钟 | 个 / 只 |
  | 探井 | 口 |
- **Sense changes:** there were no SENSE RENAMED or SENSE SPLIT lines.
