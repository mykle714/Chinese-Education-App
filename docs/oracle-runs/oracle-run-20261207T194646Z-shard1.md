# Oracle run 20261207T194646Z (shard 1/4, NEW worker, zh only)

- **Scope:** §3b `--new --shard=1/4`, zh only. The §3 refresh scope was skipped because another worker owns it.
- **Batch (25):** 皇冠出版, 真人版, 网版, 美声唱法, 圣餐, 台湾雀鹛, 旧版, 调停, 猫儿山, 猫步, 猫科, 过猫, 配餐, 金湾区, 限, 限制级, 限定词, 限时信, 限行, 限高架, 集餐, 电唱, 电子版, 灵猫类, 领唱
- **Backup:** `server/backups/det-20261207T191712Z-shard1-r1917d7.sql.gz`. The next shard's backup may prune it (shared KEEP=1).
- **Outcome:** all 25 rows promoted. The planner re-run over the batch showed **0 prompts across 0 scripts**, so the batch converged. No words were dropped and no concerns were logged (§3c).
- **Usage at end:** weekly_all 18%; the five-hour window is not reported.

## Verification (§5)
- Batch: 25/25 rows are discoverable, and partsOfSpeech, longDefinition, exampleSentences, frequencyScore, definitionClusters and difficulty are all non-null. `breakdown` is non-null on 24 rows; the 25th is 限, a single character, where the step does not apply.
- Validator rows since 2026-12-07T19:17Z: 0.
- Discoverable rows without a level: 0.
- Drift probes: the batch-scoped planner printed no drift lines. Corpus-wide counts were not re-measured this round.

## Flags for human review
- **process-definitions:** 台湾雀鹛's gloss went over the 20-character limit and was re-answered as "fulvetta".
- **Long definitions:**
  - 集餐 was shortened to fit the 200-character limit.
  - The Taiwan regional mentions were dropped from 过猫 and 台湾雀鹛.
- **Example sentences:**
  - 电唱's sentences use the full form 电唱机.
  - The proper nouns 广西 and 珠海 were segmented as 广/西 and 珠/海, and each piece got its nearest literal sense. This is a segmenter defect.
  - 一家 in 一家公司 was tagged "a school or group" because no candidate sense fits.
  - The seg-audit flagged 3 tokens on 3 of the 75 sentences: 好用 (in 集餐的时候最好用公筷 → 最好 + 用), 坏了 (被刮坏了 → 坏 + 了), and one more on a third sentence.
- **Breakdown senses:**
  - 台 in 台湾雀鹛 has no toponym sense, so it was tagged "platform, stage".
  - 过猫 got the nearest literal senses only.
- **Breakdown elaboration:** 8 notes were written and 16 words got no note. The validator accepted all 8. The 电唱 note contrasts the record player with the hand-cranked gramophone, but its definition also lists "gramophone".
- **Breakdown gloss for 版:** 网版 still shows "a register" (the character-level issue from the previous round).
- **Classifiers:** 6 words got one: 网版 [块, 张], 台湾雀鹛 [只], 猫儿山 [座], 限时信 [封], 限高架 [道, 个], 领唱 [位, 个].
