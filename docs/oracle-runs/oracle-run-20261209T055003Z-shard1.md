# Oracle run 20261209T055003Z — shard 1/4, zh NEW

- **Role / scope:** NEW worker, zh only, `--shard=1/4`; `--discoverable` not run (another worker owns it).
- **Backup:** `server/backups/det-20261209T051711Z-shard1-r0517d9.sql.gz` (may be pruned by a later shard's backup — KEEP=1 is shared across shards).
- **Batch (24):** 反潜, 合成代谢, 君, 君主政治, 君子之交, 君山区, 单张汇票, 国君, 在所不辞, 多肉植物, 多谢, 大爆炸, 失责, 女体盛, 密植, 布依, 汇整, 形容辞, 征名责实, 德昌县, 必有重谢, 拍谢, 拖人下水, 拖动. (监禁 was excluded as a known breakdown-senses stall.)
- **Result:** the full manifest was enriched. Planner re-run over the batch: **0 prompts across 0 scripts**. `promote-discoverable.js --apply`: **24/24 promoted**, 0 not ready.
- **Usage at close:** weekly_all 58%.
- **Content-policy drops:** none. 女体盛 (nyotaimori) was kept and given neutral, descriptive treatment.

## §5 verification
- 24/24 discoverable.
- 0 rows have a null field in partsOfSpeech, longDefinition, exampleSentences, frequencyScore, classifier or difficulty.
- 0 approved or flagged validations had their row re-run since the round started.
- 0 discoverable rows without a difficulty in 1–6.
- The corpus-wide orphaned breakdown-sense count is 0.

## Step notes
- **Steps run:** process-definitions, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions, longdef-citations (0 prompts; stamped), example-sentences, breakdown-senses, breakdown-elaboration, superposition-groups (潜, 炸), classifier.
- **Example sentences:** 24/24, 3 each.
  - Seg-audit flagged 管理人, 族人, 了事, 源于, 有的, 成了, 得很 (×2) and 种树.
- **Breakdown senses:** 23/23. Review notes went on:
  - 布依 and 拍谢: phonetic.
  - 君山区 and 德昌县: place names.
  - 合成代谢: 谢 sits in 代谢 "metabolism".
  - 征名责实: 征 "examine" and 责 "demand" have no exact candidate senses.
- **Breakdown elaboration:** 15 notes written.
  - 8 were null from the start: 君主政治, 君山区, 国君, 多谢, 失责, 密植, 德昌县, 拖动.
  - The validator rejected 2 notes, 大爆炸 and 汇整 (restates_definition), and each was repaired to no note.
  - 布依 and 拍谢 got `sound` notes; 君子之交 got an `origin` note (Zhuangzi).
- **Superposition:** 潜 and 炸 were grouped.
- **Classifier:** 7 words got a classifier:
  - 君 位
  - 单张汇票 张
  - 国君 位/个
  - 多肉植物 盆/株/种
  - 大爆炸 次
  - 汇整 份
  - 形容辞 个

## Flags for a human
- **⚠ CLUSTER REVIEW, 征名责实 (id 40305):** the gloss "to judge something at face value" contradicts the idiom's meaning, which is to check reality against the name.
- **⚠ CLUSTER REVIEW, 必有重谢 (id 40737):** it really means "a generous reward is guaranteed" (lost-item notices). Two of its example sentences use the reward reading.
- **⚠ CLUSTER REVIEW, 拖动 (id 45977):** "to tow" is merged into the "drag" cluster.
- **多肉植物:** the cedict pinyin has a tone typo, "duō roù" (should be ròu).
- **布依 example sentence:** 贵州 is segmented as 贵 + 州, so 贵 carries an imperfect sense tag.
- **汇整 classifier 份:** marginal. The word is mostly a verb; 份 applies only to the noun "summary".
