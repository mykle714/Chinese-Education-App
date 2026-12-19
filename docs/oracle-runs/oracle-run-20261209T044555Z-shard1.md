# Oracle run 20261209T044555Z — shard 1/4, zh NEW

- **Role / scope:** NEW worker, zh only, `--shard=1/4`; `--discoverable` not run (another worker owns it).
- **Backup:** `server/backups/det-20261209T041710Z-shard1-r0417d9.sql.gz` (it may be pruned by a later shard's backup, since KEEP=1 is shared across shards).
- **Batch (24):** 依亲, 依顺, 保鲜, 修辞格, 光鲜, 全责, 切责, 动植物, 汇价, 汇出行, 汇报, 汇差, 汇业银行, 汇流, 汇票, 汇聚, 汇金, 南昌县, 危地马拉, 危局, 危机四伏, 危而不持, 危重病人, 危难.
- **Result:** the full manifest was enriched. Planner re-run over the batch: **0 prompts across 0 scripts**. `promote-discoverable.js --apply`: **24/24 promoted**, 0 not ready.
- **Usage at close:** weekly_all 57%; five_hour returned null.
- **Content-policy drops:** none.

## §5 verification
- 24/24 discoverable.
- 0 rows have a null field in partsOfSpeech, longDefinition, exampleSentences, frequencyScore, breakdown or classifier.
- 0 validations moved since the round started.
- 0 discoverable rows without a difficulty in 1–6.
- The corpus-wide orphaned breakdown-sense count is 0.

## Step notes
- **Clusters:** all 24 words are single-cluster.
  - ⚠ CLUSTER REVIEW note on 汇差 (reading cha1).
  - There were no SENSE RENAMED or SENSE SPLIT lines.
- **Long definitions:** 24/24.
  - 汇流 went to the adjudicator, which picked opus.
- **Example sentences:** 24/24, 3 each.
  - Seg-audit flagged 得很 twice (准备得很充分, 发展得很快).
- **Classifier:** 6 words got a classifier:
  - 修辞格 种
  - 动植物 种
  - 汇出行 家
  - 汇业银行 家
  - 汇票 张
  - 危重病人 位/个
- **Breakdown senses:** 24/24. Review notes went on:
  - 危地马拉: its characters are a phonetic transliteration.
  - 汇报: 汇 tagged "collection".
  - 修辞格: 修 "to decorate".
  - 汇业银行: 业.
- **Breakdown elaboration:** 12 notes were written and 12 words got no note. 8 were null from the start (依顺, 全责, 危局, 危重病人, 危难, 汇价, 汇差, 汇金). The validator rejected 4 notes (保鲜, 光鲜, 切责, 汇流), and each was repaired to no note.
  - 危地马拉 got a `sound` note and 危而不持 an `origin` note (Analects 季氏).
- **Superposition:** 0 prompts; apply ran.


## Flags for a human
- **危重病人:** the dd is "critically ill" (adjectival), but the headword is the noun "critically ill patient".
- **危而不持:** the dd "no one saves nation" reads awkwardly.
- **汇金:** cedict glosses it "finance", but in practice it is mostly the name 中央汇金 (Central Huijin).
- **一家:** the candidate senses lack the "one + classifier" reading.
- **Segmentation:** in the 南昌县 example sentence, 江西 is split into 江 + 西; in another sentence, 南昌 is split into 南 + 昌.
- **汇差:** CLUSTER REVIEW note (cha1).
- **汇聚:** a noun pair came up in the long-def planner.
- **longdef-citations:** stamped []
