# Oracle run 20261208T003233Z — shard 2/4, NEW (zh)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. The --discoverable scope was skipped (NEW-role worker).
- **Backup:** `server/backups/det-20261208T003235Z-20261208T003233Z-shard2-new.sql.gz`
- **Batch (25):** 墨子, 墨巴本, 墨尔本, 墨笔, 墨线, 墨西哥人, 压缩, 压缩比, 大敌当前, 套鞋, 学监, 对敌, 工作狂, 巴希尔, 布希鞋, 布里坦尼, 希伯来人, 希伯来语, 希格斯, 希尔伯特, 希特勒, 平坦, 库德斯坦, 康斯坦察, 微缩胶卷
- **Result:** the planner converged at 0 prompts across 0 scripts. **25/25 promoted**, 0 not ready.

## Steps
All manifest steps ran export → oracle answer → apply in planner order:
numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions, longdef-citations, example-sentences, classifier, breakdown-senses, breakdown-elaboration, superposition-groups.

## Review items
- **CLUSTER REVIEW 对敌:** flagged by the clusterer and kept as authored. It needs a human look at its sense split.
- **Long-def adjudication (压缩):** the retry draft used banned "seen as" framing, so the adjudicator kept the original.
- **Example sentences:**
  - 压缩 sentence #2 had been tagged as a noun, but 压缩 is a verb there. It was rejected and rewritten as 这些照片【压缩】以后还是很清楚。
  - The seg-audit flagged 管理学, 成了, 再发, 前提, 冠军队, 得了 and 二十三, and these were re-segmented.
  - ⚠ **Quality caveat (康斯坦察):** in 我们坐火车从布加勒斯特去了康斯坦察, the segmenter still splits 布加勒斯特 into single characters with nonsense senses. The audit flag did not merge the over-split transliteration. This needs a human or segmenter fix.
- **Classifiers:**
  - 9 nouns got a classifier: 墨笔 支/管, 墨线 条/根, 墨西哥人 个/位, 套鞋 双/只, 学监 位/个, 工作狂 个, 布希鞋 双/只, 希伯来人 个/位, 微缩胶卷 卷/盘.
  - The other 16 got none.
- **Breakdown-senses:** each character in the transliterations (墨巴本, 墨尔本, 巴希尔, 布里坦尼, 希伯来*, 希格斯, 希尔伯特, 希特勒, 库德斯坦, 康斯坦察) got the closest candidate label, plus a reviewNotes entry "phonetic transliteration; no candidate fits". The 当 in 大敌当前 uses the verbatim candidate "when / at (a time)".
- **Breakdown-elaboration:**
  - 23 notes were accepted.
  - ⚠ The validator flagged 压缩比 (restates_definition) and 布希鞋 (factual_error/wrong_kind: 鞋 is "shoe", not part of a sound loan). Both retries answered `{"kind":null}`. The run printed BREAKDOWN ELABORATION REVIEW lines for both.
  - 对敌 and 平坦 are null, because their literal reading is the definition.

## Verification
- `discoverable_without_level` = 0
- Batch completeness: 0 incomplete, 25 discoverable
- Reviewed-field guard: 0 rows
- Corpus-wide breakdown orphans = 0 (no drift created)

## Usage
weekly_all 24%. The five_hour window had no reading.
