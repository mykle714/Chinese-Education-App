# Oracle run 20261209T214521Z (shard 1/4, zh, NEW worker)

- **Batch (24 words, 23 promoted):** 霍州市, 霍比特人, 霍然, 霍霍, 风电厂, 高句丽, 不可避免, 休闲, 做完, 各, 各位, 各国, 各式各样, 各族人民, 各界, 各自为政, 各行其是, 吸附剂, 天各一方, 失敬, 安闲, 完事大吉, 完全, 完好无缺
- **Backup:** `server/backups/det-20261209T211710Z-shard1-r2117d9.sql.gz`
- **Convergence:** the planner's re-run left 1 prompt, the breakdown-senses step for 霍霍. This is the known all-unclustered stall, the same as 监禁: 霍 has no definitionClusters, so the script skips the row and never stamps it. Its promote check says not ready on breakdown-senses, so 霍霍 stays non-discoverable. Future `--new` batches should skip it.
- **§5 check:**
  - 23/23 promoted rows have every enrichment column filled.
  - `discoverable_without_level` = 0.
  - None of the batch's rows has a validations row.
  - The planner reported no drift.
- **Usage:** weekly_all was 77% (resets 2026-12-14T01:00Z).
- **Content drops:** none.
- **Deviation:** early in the round I ran `oracle-plan.js --help`. It has no help flag, so it ran an unsharded `--new` plan. The plan is read-only, so nothing was written.

## Flags for human review
- **CLUSTER REVIEW:**
  - 完全: adverb and adjective split into separate clusters.
  - 霍比特人: the book title *The Hobbit* is a gloss.
  - 霍然: literary register.
  - 高句丽: the gou1 reading.
  - 休闲: "to lie fallow" is split into its own sense.
  - 失敬: "to show disrespect" is kept alongside the apology formula.
- **SHORT GLOSS REVIEW:** 霍霍 (onomatopoeia) and 高句丽.
- **Example-sentence defect, 做完:** the stored sentence is 「活儿太多了，今天肯定做完不了。」. It is unidiomatic: the natural form is 做不完. I accepted it at the review step, and the script has no per-word regeneration flag. It needs a regeneration or a validator flag.
- **Segmentation:** the audit flagged 5 tokens on 4 of 69 sentences:
  - 的话 (in 你说的话…)
  - 头上 (in 石头上)
  - 开门 and 现在 (in 推开门 / 出现在)
  - 才能
- **Breakdown sense review notes:**
  - 各自为政: 为 = "to do".
  - 失敬: 失 = "to fail".
  - 霍比特人: 比 and 特 are phonetic.
  - 高句丽: 高 and 句 are phonetic/proper-name characters; 句 has no gou1 sense.
- **Breakdown glosses:** in every 霍 word, 霍 is glossed "(literary) suddenly". It has no clusters, which is why 霍霍 stalled.
- **Classifiers:** 2 words got one: 霍比特人 [个] and 风电厂 [座, 家]. The other 22 have none.
- **Breakdown elaborations:** 10 notes, all accepted by the validator:
  - image: 各位, 各界, 各自为政, 吸附剂, 天各一方, 失敬, 完事大吉
  - sound: 霍比特人, 霍霍, 高句丽

  The other 13 have no note.
