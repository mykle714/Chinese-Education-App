# Oracle run 20261208T224715Z — shard 1/4, zh, NEW

- **Started:** ~2026-12-08T22:17:11Z · **Finished:** 2026-12-08T22:47:15Z
- **Role:** NEW worker (`--new`, `--shard=1/4`), zh only; `--discoverable` scope skipped (owned by another worker).
- **Backup:** `server/backups/det-20261208T221711Z-shard1-r2217d8.sql.gz` (since pruned by the next shard's backup; KEEP=1 is shared).
- **Usage at end:** weekly_all 51% (reset 2026-12-14T01:00Z).

## Batch (24 words, all promoted)
口琴, 口风琴, 喜寿, 喜饼, 囊中取物, 囊泡, 固件, 固守, 固定电话, 固态, 固有词, 固网电信, 固体, 团灭, 城固县, 塞特犬, 寿命不长, 寿宁县, 寿终, 寿衣, 寿限, 寿面, 大寿, 大灭绝

Drops: none (no slur / explicit-sexual words).

## Steps run (planner order)
numbered-pinyin → dictionary-breakdown → process-definitions-array → parts-of-speech → word-forms → hsk → frequency-score → cluster-definitions (固守 / 寿终 tie-breaks) → long-definitions (喜寿 compressed below 200 chars; the first 寿终 draft cited 寿终正寝, which contains the headword, so it was rejected and rewritten, with adjudicator answer `{"winner":"opus"}`) → longdef-citations → example-sentences (24 rows; rewrites on 口风琴 (弹→吹) and 寿终 (the "come to an end" sense, an old bridge)) → classifier (24) → breakdown-senses (24) → breakdown-elaboration (13 notes accepted, 11 null) → superposition-groups (0 prompts, applied).

**Convergence:** planner re-run over the batch → 0 prompts across 0 scripts.
**Promote:** 24/24 promoted, 0 not ready.

## §5 verification
- Batch completeness (POS, longDefinition, exampleSentences, definitionClusters, frequencyScore): 0 rows missing. `breakdownElaboration` is NULL on 11 rows, all of them null-kind notes by design.
- Validator rows on batch words: 0.

## Flags for review
- **A1.5 readings:** every 寿 word (喜寿, 寿命不长, 寿宁县, 寿终, 寿衣, 寿限, 寿面, 大寿) stores the cedict tone mark misplaced as `shoù` instead of `shòu`. This is the same corpus defect as 人寿保险 and the 肉 `roù` words.
- **Cluster review:** 固守.
- **Breakdown-senses:** 话 has no "telephone" sense and 信 has no "message" sense. 塞特 is a transliteration, but no transliteration sense exists for 塞 or 特. 寿宁 and 城固 are place names, so literal senses were used.
- **Example sentences:**
  - The segmenter left single-character splits that the seg-audit cannot merge: 陕/西 and 汉/中 (城固县), 福/建 and 宁/德 (寿宁县).
  - The seg-audit split these segments: 西南部, 家养, 就是, 吹了, 家的, 成了, 期末考, 十八, 在家, 百年.
  - 一家 was tagged with a forced sense ("the same family") where it means "one shop".
  - In the 寿终 sentence, 老 (old bridge) could only get "old (of people)", because 老 has no general "old" sense.
