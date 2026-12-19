# Oracle run 2026-12-01T21:47Z → 22:17Z — shard 1/2 (zh, --new)

- **Worker:** shard-1-2, role NEW (no `--discoverable` scope), zh only
- **Backup:** `server/backups/det-20261201T214713Z-shard1-2.sql.gz`
- **Batch (25):** 商业模式, 单模, 四川省, 基模, 外务省, 奥特莱斯, 奶, 奶品, 奶奶灰, 奶子, 奶母, 奶油, 奶油果, 奶油鸡蛋, 奶牛场, 奶白菜, 奶粉, 奶素, 奶茶, 奶制品, 奶头, 奶黄, 子模型, 小奶狗, 就任
- **Outcome:** converged (the planner over the batch shows 0 prompts / 0 scripts); **25/25 promoted**, 0 not ready
- **Drops (§3c):** none. 奶子 was reviewed and kept: its vulgar sense is labelled, milk is the default sense, and its sentences are neutral.

## Scripts run
numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions, longdef-citations, example-sentences (25 rows, 0 failed), classifier (25 rows; 14 with a classifier), breakdown-senses (24 rows, 0 failed), breakdown-elaboration (9 notes, 15 null; validator accepted all 9), superposition-groups (0 prompts; apply ran, 24/24 complete).

## Review flags
- **CLUSTER REVIEW:** 奶头 (nipple and teat kept in one cluster); 奶 (breast and breastfeed kept separate); 奶油 (butter split from cream, butter mainly Taiwan usage); 奶子 (vulgar register; milk kept as default)
- **SHORT GLOSS REVIEW:** 奶素, 小奶狗
- **BREAKDOWN SENSE REVIEW:** 四川省/川, 奥特莱斯/奥,特 (phonetic; no phonetic candidate sense existed), 奶奶灰/奶 (grandma, no candidate sense), 奶子/奶, 奶头/头, 小奶狗/奶
- No SENSE RENAMED / SENSE SPLIT lines.
- Segmentation audits fixed 4 mis-splits: 得很, 后进, 得直, 几年.

## §5 verification
- Reviewed fields moved since run start: **0**
- Discoverable rows without a level: **0**
- Breakdown-sense drift (corpus-wide): **0**
- Batch completeness: all 25 have POS, longDefinition, exampleSentences, frequencyScore, classifier and difficulty. 奶 has no `breakdown` because it is a single character, where that step does not apply.

## Usage at end
Session 2% (window resets 2026-12-02T03:09Z); weekly_all 50%. No park.
