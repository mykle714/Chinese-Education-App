# Oracle run 2026-12-02T17:17Z (shard-0-2, REFRESH worker, zh only)

- **Scope:** `--discoverable` reported nothing pending, so the round fell through to `--new --shard=0/2`. It took 25 zh words (the 害/景/京/瓜/硬 cluster): 人文景观, 伯恩斯, 佛手瓜, 伤天害理, 光害, 光遗传学, 全景, 冰硬, 切中要害, 前景可期, 加害, 动脉硬化, 北京大学, 北京市, 北京日报, 北京周报, 南京, 南京市, 南瓜, 取景, 受害人, 吃瓜, 吉恩, 嘴硬, 四害.
- **Backup:** `server/backups/det-20261202T171714Z-shard0-refresh.sql.gz`, still present at the end of the round. A copy is kept at `/tmp/det-20261202T171714Z-shard0-refresh.sql.gz.keep` in case KEEP=1 pruning removes the original.
- **Pipeline:** the full zh manifest ran. Superposition-groups had 0 prompts (all 45 characters were already current), and its apply stamped 25/25 rows.
- **Convergence:** `oracle-plan.js --words=<batch>` returned 0 prompts across 0 scripts (§6c case 1).
- **Promotion:** 25/25 promoted, 0 not ready. zh discoverable is now 33189, a moving subset.

## Verification (§5)
- Batch: 25/25 discoverable, 0 missing POS/longDef/examples/frequency/breakdown/difficulty.
- `discoverable_without_level` = 0.
- Validator-reviewed rows touched: 0.
- Orphaned breakdown senses, corpus-wide: 0 at the start and 0 at the end. No `SENSE SPLIT` lines were printed.

## Flags for human review
- **Data defect, carried over:** 受害人's pronunciation is stored as "shoù" and should be "shòu".
- **CLUSTER REVIEW:**
  - 伯恩斯: the surname and Nicholas Burns are kept as one cluster.
  - 吃瓜: the glosses have no literal "eat melon" sense.
  - 伤天害理: noun-like glosses are kept in the adjective+verb cluster.
- **SHORT GLOSS REVIEW:** 吃瓜, 嘴硬.
- **Example sentences:**
  - The reviewer flagged 伯恩斯's sentence ("是美国驻华大使") as stale. The fix "曾经是美国驻华大使" was accepted.
  - The segmentation audit split these glued segments: 用光 (光遗传学), 连笔 (冰硬), 个人 and 从来不 (嘴硬).
  - The gsa split 云南 into 云/南, which the audit cannot report.
  - The labeler had no "became" sense for 成, so 成了 was tagged "to be done" as the best fit.
- **Classifiers:** 8 words got one: 人文景观 处, 佛手瓜 个, 全景 幅/张, 北京大学 所, 北京日报 份, 北京周报 本/期, 南瓜 个, 受害人 名/个.
- **BREAKDOWN SENSE REVIEW** (best-fit picks where no exact sense exists):
  - 伯 in 伯恩斯 and 吉 in 吉恩 are phonetic, but neither has a phonetic candidate.
  - 中 in 切中要害 is zhòng "to hit", which has no candidate.
  - 吃 in 吃瓜 is used figuratively.
- **BREAKDOWN ELABORATION:**
  - 12 notes were written and the validator accepted all 12, with 0 repairs.
  - Sound notes: 伯恩斯, 吉恩.
  - Image notes: 佛手瓜, 伤天害理, 冰硬, 切中要害, 前景可期, 南京, 南瓜, 取景, 吃瓜, 嘴硬.
  - The remaining 13 words got no note.
  - The 吃瓜 note was trimmed to fit the 2-char cap of 100.
  - The 南瓜 note ("reached China from the south, by sea") is a softened origin claim and is worth a human check.
- **Budget at end:** session 88%, weekly 68%.
