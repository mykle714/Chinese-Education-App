# Oracle run 2026-12-02T21:17Z (shard-0-2, REFRESH worker, zh only)

- **Scope:** `--discoverable` reported nothing pending, so the round fell through to `--new --shard=0/2`. It took 25 zh words (the 楼/泰/死 cluster): 楼船, 楼兰, 楼面, 机关布景, 正中要害, 死硬, 死记硬背, 没苦硬吃, 波恩大学, 泰来县, 泰勒, 泰半, 泰和, 泰国, 泰安县, 泰山, 泰山北斗, 泰山乡, 泰式, 泰东, 泰格尔, 泰武乡, 泰然处之, 泰米尔语, 泰华.
- **Backup:** `server/backups/det-20261202T211711Z-shard0-refresh.sql.gz`. The other shard's backup pruned it from `server/backups/` again (KEEP=1 is shared). The copy that survives is `/tmp/det-20261202T211711Z-shard0-refresh.sql.gz`.
- **Pipeline:** the full zh manifest ran in planner order:
  - long-definitions: the reviewer rejected the drafts for 泰山北斗 and 泰东, which were rewritten.
  - classifier: 楼船 艘/条, 楼面 层, 机关布景 套, 波恩大学 所; the rest have none.
  - breakdown-senses: complete.
  - breakdown-elaboration: 17 notes, 8 null.
    - 泰来县 was rejected as folk etymology and repaired to null.
    - The null words are 楼面, 泰和, 泰山, 泰山乡, 泰武乡, 泰然处之, 泰华 and 泰来县.
  - superposition-groups: 0 prompts (all 46 characters were already current); its apply stamped 25/25 rows.
- **Convergence:** `oracle-plan.js --words=<batch>` returned 0 prompts across 0 scripts (§6c case 1).
- **Promotion:** 25/25 promoted, 0 not ready. zh discoverable is now 33382, a moving subset.
- **Content-policy drops:** none.

## Verification (§5)
- Batch: 25/25 discoverable and fully enriched. Every multi-character row has a breakdown.
- `discoverable_without_level` = 0.
- Validator-reviewed rows touched: 0.
- Orphaned breakdown senses, corpus-wide: 0.

## Flags for human review
- **CLUSTER REVIEW:** 泰山北斗.
- **SHORT GLOSS REVIEW:** 泰山, 泰山北斗, 泰华.
- **Breakdown-sense gaps.** The single characters below lack the needed cluster, so the nearest label was used:
  - 泰 has no "Thai / Thailand" sense, so 泰国 and 泰式 were tagged "peaceful / safe".
  - 斗 has no dǒu "Big Dipper" sense (泰山北斗).
  - 中 has no zhòng "to hit" sense (正中要害).
  - Transliterations (泰勒, 泰格尔, 泰米尔语, 波恩, 楼兰) were given their nearest labels.
- **Example sentences:**
  - 王教授 was tagged with 王 "king", because 王 has no surname cluster.
  - The segmenter split 山东 into 山|东 in the 泰安县 sentence. The pipeline cannot merge segments.
  - 不去理解 was mis-segmented as 不去理|解. It was split to 不|去|理, but 理|解 stays split.
  - The audit split the glued segments 坏了 and 这位.
  - The 泰格尔 sentence's golfer is usually rendered 泰格 (Tiger Woods), so the sentence is worth a look.
- **Lesson (repeat):** when you answer validator prompts in bulk, filter to the "strict reviewer" prompts only. Answering every prompt in the file overwrote the drafts (last line wins) and caused 18 "unparseable judge verdict" errors until the drafts were re-appended.
