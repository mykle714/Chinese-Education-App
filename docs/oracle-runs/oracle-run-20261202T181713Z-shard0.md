# Oracle run 2026-12-02T18:17Z (shard-0-2, REFRESH worker, zh only)

- **Scope:** `--discoverable` reported nothing pending, so the round fell through to `--new --shard=0/2`. It took 25 zh words (the 国泰/景/瓜/害/楼 cluster): 国泰, 国泰航空, 图景, 地瓜, 地瓜面, 城楼, 外景, 夜景, 大杀风景, 好景不长, 安提瓜岛, 害, 害人精, 害喜, 害死, 害病, 害眼, 害群之马, 害虫, 害鸟, 实景, 小楼, 居民楼, 层楼, 布劳恩.
- **Backup:** `server/backups/det-20261202T181713Z-shard0-r1817.sql.gz`, still present at the end of the round. A copy is kept under `/tmp/s0/`.
- **Pipeline:** the full zh manifest ran, in this order:
  - frequency-score
  - cluster-definitions
  - long-definitions: retries for 大杀风景 and 好景不长 were won by the opus side.
  - longdef-citations
  - example-sentences
  - classifier
  - breakdown-senses
  - breakdown-elaboration
  - superposition-groups: 0 prompts (all 42 characters were already current); its apply stamped 24/24 multi-character rows.
- **Convergence:** `oracle-plan.js --words=<batch>` returned 0 prompts across 0 scripts (§6c case 1).
- **Promotion:** 25/25 promoted, 0 not ready. zh discoverable is now 33238, a moving subset.
- **Content-policy drops:** none.

## Verification (§5)
- Batch: 25/25 discoverable. Every row has POS, longDef, examples, frequency and difficulty. The single character 害 has no breakdown, which is expected for a single character.
- `discoverable_without_level` = 0.
- Validator-reviewed rows touched: 0.
- Orphaned breakdown senses, corpus-wide: 0 at the end. No `SENSE SPLIT` lines were printed.

## Flags for human review
- **CLUSTER REVIEW:**
  - 国泰: the "national peace" sense was flagged by the clusterer.
  - 害: the clusters lack the 害怕/害羞 "to feel (afraid/shy)" sense and the "to suffer from (an illness)" sense of 害病/害眼/害喜.
- **Data defect, out of batch:** 安提瓜和巴布达 (id 31831) has the same toneless "an" pronunciation problem.
- **Example sentences:**
  - The segmentation audit split these glued segments: 真是 (in 真是大杀风景), 市中心, 上去 (in 晚上去), 家的 (in 谁家的), 当空 (in 当空姐), 迟了 (in 推迟了), 坏了 (in 弄坏了), 得很 (in 显得很).
  - 果子 was segmented as 果 + 子 in one sentence, which the audit cannot report.
  - The labeler had no fitting sense for 一家, so `sense` was left out.
- **Classifiers:** 12 words got one and 13 got none.
  - 图景 幅
  - 地瓜 个/块
  - 城楼 座
  - 外景 个
  - 夜景 片
  - 害人精 个
  - 害群之马 个/匹
  - 害虫 种/只
  - 害鸟 只/种
  - 小楼 座/栋
  - 居民楼 栋/座/幢
  - 层楼 座/栋
  - The generic 个 for 外景 and 害人精 is a weak pick.
- **BREAKDOWN SENSE REVIEW** (best-fit picks where no exact sense exists):
  - 害 in 害喜/害病/害眼 is "to suffer from", which has no candidate, so it was tagged "to harm".
  - 风 in 大杀风景 has no "scenery" candidate.
  - The phonetic characters in 安提瓜(岛) and 布劳恩, and 泰 in the brand name 国泰, got the closest label.
- **BREAKDOWN ELABORATION:**
  - 14 notes were written; the other 10 words got no note.
  - The validator accepted 13. 国泰's note was rejected because it claimed "Cathay" renders 国泰, which is false; the corrected note ("“Country peaceful”: an auspicious name wishing the nation peace and safety.") was accepted.
  - Sound notes: 安提瓜岛, 布劳恩.
  - Origin note: 害群之马 (Zhuangzi).
  - Image notes: 国泰, 国泰航空, 地瓜, 地瓜面, 城楼, 大杀风景, 好景不长, 害人精, 害喜, 实景, 层楼.
- **Budget at end:** session 13%, weekly 69%.
