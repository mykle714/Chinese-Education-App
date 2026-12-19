# Oracle run 20261210T035053Z — shard 1/4, zh NEW (tag r0317d10)

- **Scope:** zh `--new`, `--shard=1/4`. Worker role NEW, so the discoverable scope was skipped.
- **Batch (23):** 拔, 拔地, 拔毒, 拔海, 拔营, 拔节, 拔苗助长, 拔高, 掉链子, 据我所知, 数据链路, 斑背潜鸭, 新泽西, 明朗, 春秋大梦, 普雷斯堡, 暗堡, 更动, 更博, 更年期, 更新, 更是, 更次
- **Excluded as stalls:** 监禁 and 霍霍 (carried over from earlier rounds).
- **Result:** all 23 promoted. Promote dry run: 23 would promote, 0 not ready. Apply: 23 promoted.
- **Convergence:** the planner re-run over the batch returns 0 prompts across 0 scripts.
- **§5 check:** 23 of 23 rows are discoverable, and 0 are missing partsOfSpeech, longDefinition, exampleSentences, definitionClusters or frequencyScore.
- **Backup:** `server/backups/det-20261210T031713Z-shard1-r0317d10.sql.gz`. It has since been pruned: the shared KEEP=1 means the next shard's backup (`det-20261210T034712Z-shard3-r0347`) deleted it.
- **Usage:** weekly_all was 83% at the start and 84% at the end, against an 85% cap. The next round should expect to park at the cap.
- **Drops:** none. No slurs or explicit words in this batch.

## Scripts run
process-definitions, numbered-pinyin, dictionary-breakdown, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions, longdef-citations, example-sentences, classifier, breakdown-senses, breakdown-elaboration, superposition-groups.

Superposition-groups exported 0 prompts; apply then stamped 22 of 22 rows.

## Flags for human review
- **Stale wordForms (5 rows):** the wordForms for 拔, 掉链子, 明朗, 春秋大梦 and 更新 were authored before the cluster re-ranking changed the lead gloss. `backfill-word-forms` has no `--force`, so these stay stamped but may not match the new lead.
- **新泽西:** the lead gloss is "New Jersey, US state".
- **CLUSTER REVIEW:**
  - 拔: 'to seize' (拔城) is placed with 'to pull out'.
  - 拔高: 'to build up' is grouped with 'to overrate'.
  - 掉链子: zi5 neutral tone.
  - 明朗: 'bright' is placed with cheerful.
  - 更新: 'to regenerate' is split off as technical.
- **SHORT GLOSS REVIEW:** 掉链子 [bicycle chain comes off].
- **Breakdown-sense fallbacks:** several characters had no candidate that fits.
  - 新泽西 西: 'west', though it is phonetic here.
  - 普雷斯堡 雷: 'thunder', though it is phonetic here.
  - 数据链路 据: 'according to'; it means 'evidence' here.
  - 数据链路 路: 'road'.
  - 更次 次: 'order, sequence'.
  - 拔节 and 拔高 拔: nearest label.
- **Example-sentence rejections (rewritten, then accepted on re-review):**
  - 拔 sentence 1: 出类拔萃 misuse.
  - 拔 sentence 2: 拔 used for "select".
  - 拔高 sentence 2: 显得很拔高.
  - 更是 sentence 0.
  - A noun sentence was added for 更新.
- **Segmentation:**
  - Seg-audit straddles were reported for 上来, 书写, 火烧, 得很 (×2), 都会 and 多年.
  - 布拉迪斯拉发 was split into single transliteration characters, which the tagger had to force onto sense 1 as nouns.
- **Breakdown elaboration:** the 春秋大梦 note was flagged as invented_imagery and repaired. Null notes: 据我所知, 数据链路, 明朗, 更动, 更新, 更是, 更次.
- **Classifiers:** 数据链路 条, 斑背潜鸭 只, 暗堡 座. The other 20 rows have none.
