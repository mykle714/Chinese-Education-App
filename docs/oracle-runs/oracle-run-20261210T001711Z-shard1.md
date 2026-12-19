# Oracle run 20261210T001711Z — shard 1/4, zh, NEW

- **Scope:** zh `--new --shard=1/4` (the --discoverable scope is owned by another worker)
- **Backup:** `server/backups/det-20261210T001711Z-shard1-4-new.sql.gz`
- **Batch (23):** 乘务, 乘势, 乘法, 乘兴, 乘号, 乘龙, 乳腐, 伊朗, 佛朗哥, 使劲, 依我来看, 依然故我, 出丧, 初更, 加减乘除, 劲, 劲度系数, 劲敌, 劲直, 劲风, 包乘组, 同床异梦, 哥德堡
  - 监禁 and 霍霍 were excluded because they are known breakdown-senses all-unclustered stalls.
- **Usage:** weekly_all was ≈80% at the start and 81% at the end (cap 85%). It resets 2026-12-14T01:00Z.

## Steps run (each was exported, answered and applied)
numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions, longdef-citations, example-sentences (23), classifier, breakdown-senses (22 prompts), breakdown-elaboration (11 notes, 11 NULL), superposition-groups (0 prompts; apply was run, 22/22 complete).

- **HSK levels:** 使劲 → 4; 乘法, 乘号, 伊朗, 依我来看, 加减乘除 and 劲 → 5; the other 16 → 6.
- **Classifiers:** 乘号 → 个; 乳腐 → 块; 劲 → 股; 劲风 → 阵/股; 包乘组 → 个; 劲敌 → 个. The other 17 got none.
- **Convergence:** the final planner run over the batch printed "0 prompt(s) total across 0 script(s)".

## Promotion
`promote-discoverable.js --apply`: Considered 23, Promoted 23, Not ready 0.

## §5 verification
- Batch: 23 rows discoverable, 0 enrichment columns NULL. 劲 has no `breakdown` because it is a single character, so that step does not apply to it.
- 0 validations rows since 2026-12-10T00:17:11Z.
- Discoverable rows without a difficulty: 0.
- The planner reported no cross-row drift.

## Review flags
- **Cluster review:**
  - 乘兴: the "on an impulse" split.
  - 乘龙: the 乘龙快婿 (ideal son-in-law) sense is missing.
  - 依然故我: the derogatory "stuck in one's ways" gloss is merged into the neutral sense.
  - 劲: where the Taiwan-pronunciation note sits, and the boundary between "manner / air" and "enthusiasm / zest".
  - 劲度系数: cedict's "coefficient of restitution" is an error; it is the spring constant.
  - 同床异梦: the separate "marital dissension" noun sense.
- **Glosses:**
  - 出丧's gloss reads like a noun on a verb.
  - 包乘组's definition "chartering charge" is dubious. Its sentence uses "assigned train crew".
- **Breakdown gloss defects in the shared single-character rows:**
  - 乘 shows "(archaic) four" in every 乘- word's breakdown. That is the sheng4 sense; it should be "to ride / multiply". 乘 has no clusters of its own, so breakdown-senses never asks about it.
  - 更 in 初更 shows "even more" instead of "night watch".
  - 堡 in 哥德堡 shows "burger" instead of "fort".
  - The notes used the right senses without comment.
- **Breakdown-sense approximations (each has a reviewNote):** 伊 (伊朗), 佛 (佛朗哥) and 德 (哥德堡) are transliterations; 依 in 依然故我.
- **Breakdown-elaboration:** the validator rejected 哥德堡's sound note: 堡 renders "-borg" by meaning too. The repair was accepted. There are sound notes for 伊朗, 佛朗哥 and 哥德堡.
- **Segments flagged by the seg-audit:** 得很, 看不清, 书写, 加快, 成了, 个人, 就是 (×2), 路上, 完了, 书记 (史书记载), 开眼 (睁不开眼).
- **Content drops:** none.
