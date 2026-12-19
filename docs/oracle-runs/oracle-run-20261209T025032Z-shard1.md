# Oracle run 20261209T025032Z — shard 1/4, zh NEW

- **Role / scope:** NEW worker, zh only, `--shard=1/4`; `--discoverable` not run (another worker owns it).
- **Backup:** `server/backups/det-20261209T021713Z-shard1-r0217d9.sql.gz`, since pruned by the shard-3/4 backup `det-20261209T024733Z-shard3-4-new-r0247` (KEEP=1 is shared across shards).
- **Batch (24):** 西充县, 西施犬, 角闪石, 贵宾犬, 农旅, 回转寿司, 送还, 还不如, 还原, 还原号, 还好, 还款, 还乡女, 金合欢, 金毛犬, 钢琴, 长寿区, 闪人, 闪光胶, 闪卡, 闪婚, 闪念, 闪眼, 闪语
- **Result:** the full manifest was enriched. Planner re-run over the batch: **0 prompts across 0 scripts**. `promote-discoverable.js --apply`: **24/24 promoted**, 0 not ready.
- **Usage at close:** weekly_all 55%; five_hour returned null.
- **Content-policy drops:** none.

## §5 verification
- 24/24 discoverable.
- 0 rows have a null longDefinition, exampleSentences, partsOfSpeech, definitionClusters or frequencyScore.
- 0 validations created since the round started.
- 0 discoverable rows without a difficulty in 1–6.
- The planner reports no cross-row drift.

## Step notes
- **Clusters:**
  - Split into several senses: 送还, 还原, 还好, 闪眼.
  - ⚠ CLUSTER REVIEW on 还乡女; ⚠ SHORT GLOSS REVIEW on 闪眼.
- **Long definitions:**
  - 钢琴 was trimmed to fit the cap.
  - The reviewer's retries were written for 西充县, 闪人 and 闪眼; the adjudicator answered `opus`.
- **Example sentences:** a coverage retry added a noun sentence for 还原: 今天化学课上，老师讲了氧化和【还原】的区别。 (sense "reduction (chemistry)"). The reviewer then accepted all 4 sentences.
  - Seg-audit flagged 6 segments: 家的 (西施犬 and 贵宾犬), 请看 (送还), 有了 (闪念), 地上 (闪眼), 过得 (闪婚).
  - 南充 has no det row, so it was segmented as 南 + 充 in the 西充县 sentence and tagged best-effort.
- **Classifier:** 16 words got a classifier; 送还, 还不如, 还原, 还好, 闪人, 闪婚, 闪眼 and 农旅 got none.
  - ⚠ The two proper place names, 西充县 and 长寿区, got 个. That is debatable, since place names rarely take a classifier.
- **Breakdown senses:** 22 rows stamped, with 6 `BREAKDOWN SENSE REVIEW` notes.
  - The characters have no fitting sense in: 西充县 (充), 西施犬 (西/施, from the personal name Xi Shi), 回转寿司 (寿/司, which transliterate "sushi"), 还不如 (还), 金合欢 (合).
  - 角闪石's 角 is a best guess (named for the mineral's angular cleavage).
  - 闪 has no clusters of its own, so every 闪- word shows the gloss "to dodge" for 闪.
- **Breakdown elaboration:** 12 notes were written and 12 words got no note.
  - The validator rejected 贵宾犬 (invented VIP imagery), and the repair is no note.
  - Notes of kind `origin`: 西施犬, 还乡女, 闪语 (闪 = Shem).
- **Superposition:** 0 prompts. All 24 rows were already current, and apply stamped them.

## Flags for a human
- **cedict pinyin typo:** 回转寿司 and 长寿区 carry the tone-marked `shoù`, though their numbered pinyin is `shou4`. The same typo was flagged in earlier rounds.
- **闪 needs clusters:** it is unclustered, so every 闪- breakdown shows "to dodge" where "flash" is meant.
- **闪眼 senses** ("to blink at" / "to open wide") are obscure. A human should check the clusters.
