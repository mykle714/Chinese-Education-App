# Oracle run 20261207T204608Z (shard 1/4, NEW worker, zh only)

- **Scope:** §3b `--new --shard=1/4`, zh only. The §3 refresh scope was skipped because another worker owns it.
- **Batch (25):** 餐具, 餐后酒, 餐食, 餐馆, 高唱入云, 点餐, 一线希望, 三宝太监, 不可逆, 不敌, 井, 井井, 井田, 来宾市, 传输, 传输控制, 传输率, 传输通道, 冰鞋, 出钟, 利宾纳, 卡宾枪, 原子钟, 古井无波, 可逆
- **Backup:** `server/backups/det-20261207T201715Z-shard1-r2017d7.sql.gz`. It has since been pruned by shard 2's backup (shared KEEP=1).
- **Outcome:** all 25 rows promoted. The planner re-run over the batch showed **0 prompts across 0 scripts**, so the batch converged. No words were dropped (§3c).
- **Usage at end:** weekly_all 19%.

## Verification (§5)
- Batch: 25/25 rows are discoverable. partsOfSpeech, longDefinition, exampleSentences, frequencyScore and definitionClusters are all non-null.
- Validator rows since 2026-12-07T20:17Z: 0.
- Discoverable rows without a level: 0.

## Flags for human review
- **Source data:**
  - The 餐后酒 pronunciation is stored as "cān hoù jiǔ", which is a typo for hòu.
  - The numberedPinyin for 井 is capitalised as "Jing3".
- **Clusters and glosses:**
  - CLUSTER REVIEW 井井.
  - The short gloss for 高唱入云 is "to praise lavishly".
  - 出钟 (sex-work slang) was given neutral, factual treatment.
- **Long definitions:** the 井井 long definition had cited 井井有条, which contains the headword. The citation was removed.
- **Breakdown senses:**
  - REVIEW lines were raised for 三宝太监, 来宾市, 出钟, 利宾纳, 卡宾枪 and 原子钟. The proper-noun and loanword characters got their nearest literal senses.
  - The capture had 23 prompts for 24 planned rows. The final planner shows no residue.
- **Example sentences:** the seg-audit flagged straddling tokens that were re-segmented: 拾得, 准的, 多事, 的话, 零的, 小的, 想来, 得很.
- **Classifiers:** 12 words got one:

  | Word | Classifier |
  |---|---|
  | 一线希望 | 线 |
  | 井 | 口 / 眼 |
  | 井田 | 块 |
  | 传输通道 | 条 |
  | 冰鞋 | 双 / 只 |
  | 利宾纳 | 瓶 / 盒 |
  | 卡宾枪 | 把 / 支 |
  | 原子钟 | 台 / 座 |
  | 餐具 | 套 / 件 |
  | 餐后酒 | 杯 / 瓶 |
  | 餐食 | 份 |
  | 餐馆 | 家 |

- **Breakdown elaboration:** 8 notes were written (一线希望, 三宝太监, 井田, 出钟, 古井无波, 高唱入云, plus "sound" notes for 利宾纳 and 卡宾枪). 16 words got no note. The validator accepted all 8.
- **Process incident:** the reviewer answer `{"accept": true}` was first written to every prompt ID in the accumulated capture, which overwrote the 24 note-writer answers. The apply then logged 8 "unparseable judge verdict" lines and stamped nothing. It was recovered by re-appending the note answers by prompt ID; nothing bad was written to det. This is the known accumulated-prompts trap.
- **Superposition groups:** 4 characters were grouped: 希, 敌, 监, 逆. 敌's 舌 was split along 千 / 口.
