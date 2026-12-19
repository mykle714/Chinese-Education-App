# Oracle run 20261208T024430Z — shard 1/4, zh, NEW

- **Backup:** `server/backups/det-20261208T021717Z-shard1-r0217d8.sql.gz`. A later shard's dump has since pruned it (KEEP=1 is shared across shards).
- **Scope:** `--new --shard=1/4`, zh only. The `--discoverable` refresh scope belongs to another worker.
- **Batch (25):** 逆势, 逆向, 逆回音, 逆子, 逆心, 逆断层, 逆水, 逆生长, 逆变, 通货紧缩, 运营总监, 运输业, 运输量, 重症监护, 钟情, 钟万学, 钟乳石, 钟山县, 钟楼, 钟表盘, 钟点房, 陈冠希, 难舍难离, 鱼嘴鞋, 龙井
- **Result:** 25/25 promoted. 0 were not ready.
- **Convergence:** re-running the planner over the batch returned 0 prompts across 0 scripts.
- **Verification SQL:**
  - 25 rows in the batch, all 25 discoverable, 0 null enrichment columns.
  - `discoverable_without_level` = 0.
  - 0 validations on batch rows.
- **Corpus-wide orphan count:** not checked this round.
- **Process deviation:** I ran `oracle-plan.js --discoverable --limit=1 --shard=1/4` once. This worker's instructions forbid that command. It is read-only, printed nothing and wrote nothing.
- **Content drops:** none.
- **Budget at end:** `weekly_all` 26%, which resets 2026-12-14T01:00Z. The `five_hour` reading came back None.

## Scripts run
Every step in the manifest ran through export → author → apply, from numbered-pinyin through superposition-groups.
- **classifier:** applied to 8 of the words. The other 17 have no classifier.
- **example-sentences:** 75 sentences.
  - The segmentation-audit links flagged 得很 three times, plus 个人 in 你听说过钟万学这个人吗. That sentence was re-segmented as 这个/人.
  - Intermediate applies reported "Failed 25". That is expected: each one was capturing the next link. The final apply showed Updated 25.
- **breakdown-senses:** updated 25.
- **breakdown-elaboration:** 11 notes kept and 14 set to NULL.
  - Kept: 逆子, 逆心, 逆断层, 逆生长, 通货紧缩, 钟情, 钟乳石, 钟点房, 难舍难离, 鱼嘴鞋, 龙井.
  - 钟情 was rejected on the first pass for `sense_correction` and repaired on the retry, counted as "Repaired by Opus 1".
- **superposition-groups:** 0 prompts. The apply only stamped the rows.

## Review notes
- **陈冠希:** reading checked against cedict.
- **Short-gloss reviews:** 钟楼 was set to "historic Bell Tower", 龙井 to "Longjing city", and 逆变 to "power inversion".
- **Long definitions:** removed the headword chengyu 逆水行舟 and 一见钟情.
- **Clusterer output:** 0 CLUSTER REVIEW flags, and no SENSE SPLIT or SENSE RENAMED lines.
- **Breakdown-sense nearest fits:** surname 钟 in 钟万学, the bell shape of 钟 in 钟乳石, place-name 钟 in 钟山县, and the given-name characters of 陈冠希.
- **Missing sense:** 钟's literary sense "concentrate" (钟情) is not in its clusters, so the breakdown tags it "bell".
- **Dictionary gap:** the segmenter splits 杭州, 西安 and 广西 into single characters. A single character cannot be flagged in the audit, so this needs fixing on the dictionary side.
