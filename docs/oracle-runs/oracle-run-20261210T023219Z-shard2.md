# Oracle run 20261210T023219Z (shard 2/4, NEW, zh)

- **Scope:** `--new --shard=2/4`, zh only. The batch (25 words) is the 乘/劲 family plus neighbours:
  随声附和, 隐避, 雅各伯, 一个劲, 三更半夜, 中国梦, 乘, 乘以, 乘务员, 乘坐, 乘数, 乘法表, 乘用车, 乘船, 乘警,
  乘风, 任泽区, 伏地魔, 佛朗明哥, 来劲, 依我看, 候乘, 光泽, 克朗, 劲急
- **Backup:** `server/backups/det-20261210T023219Z-shard2-new.sql.gz`. Other shards may prune it, because KEEP=1 is shared across shards.
- **Result:** converged (the planner re-run found 0 prompts across 0 scripts). **Promoted 25/25** (0 already discoverable, 0 not ready).
- **Plan:** the full manifest ran: word-forms, hsk, frequency-score, cluster-definitions, long-definitions (+ citations), example-sentences, classifier, breakdown-senses, breakdown-elaboration, superposition-groups (0 prompts; the apply run stamped it).
- **Verification:**

  | Check | Result |
  |---|---|
  | `discoverable_without_level` | 0 |
  | Validated fields overwritten | 0 |
  | Incomplete enrichment fields | 0 (乘 has a NULL breakdown because it is a single character) |
  | Rows with orphaned senses (corpus-wide) | 0 |
  | zh discoverable rows (a moving subset) | 48,258 |
- **Usage:** weekly_all was 82.7% at the end of the round, below the 85% cap.
- **Content-policy drops:** none.

## Fixes and decisions
- **Cluster review flags:**
  - 乘船: "to ferry" could read as transitive.
  - 克朗: tagged as both a noun and a classifier.
  - 雅各伯: the senses are split between Jacob and Saint James.
- **Data defects (needs human review):**
  - 候乘's source display pinyin is "hoù chéng", which puts the tone mark on the wrong vowel. This is the same -ou defect seen before.
  - 乘's row reading is cheng2, but the row carries sheng4 senses.
  - 乘数 has classifier `["个"]`, which arguably breaks the classifier rule.
- **Classifiers:**

  | Word | Classifier |
  |---|---|
  | 乘务员 | 名, 位, 个 |
  | 乘数 | 个 |
  | 乘法表 | 张 |
  | 乘用车 | 辆 |
  | 乘警 | 名, 位 |
- **Example sentences:**
  - Opus flagged and repaired the 隐避 sentence.
  - The tagger forced 波特 to the "porter (dark beer)" sense.
  - The seg-audit re-segmented 马上来.
  - In 面积等于长乘以宽, 宽 is tagged as an adjective. It should be the noun "width", but no noun sense exists.
- **Breakdown senses:** the transliterations (佛朗明哥, 克朗, 雅各伯, 伏地魔) were tagged with their literal character senses. 任 in 任泽区 is a place name.
- **Breakdown elaboration:** 12 notes were written and the validator accepted all 12. The other 12 words got no note.
  - Image notes: 一个劲, 三更半夜, 乘用车, 乘警, 乘风, 来劲, 光泽, 随声附和.
  - Sound notes: 伏地魔, 佛朗明哥, 克朗, 雅各伯.
