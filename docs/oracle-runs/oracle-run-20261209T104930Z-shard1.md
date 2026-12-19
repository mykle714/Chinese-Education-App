# Oracle run 2026-12-09T10:49Z — shard 1/4 (zh, role NEW)

- **Scope:** `oracle-plan.js --new --shard=1/4`, zh only (no `--discoverable` scope; another worker owns it).
- **Backup:** `server/backups/det-20261209T101710Z-shard1-4-new.sql.gz` (since pruned by the next shard's backup; KEEP=1 is shared)
- **Batch (24):** 绿植, 肥鲜, 能源危机, 临危, 自然拼读, 致辞, 落叶植物, 血拼, 计时炸弹, 谢仪, 谢恩, 谢尔盖, 谢绝, 谢词, 谢通门, 贫嘴, 贫寒, 贫液, 贫穷, 贫血, 贫限想, 责, 责任人, 责任感
- **Result:** converged (planner re-run: 0 prompts across 0 scripts). `promote-discoverable.js --apply` promoted **24/24**, 0 not ready.
- **§5 verification:** 0 approved/flagged fields overwritten (the batch has no `validations` rows). `discoverable_without_level` = 0. No cross-row drift reported for the batch. All 24/24 batch rows are discoverable, with partsOfSpeech, longDefinition, exampleSentences, frequencyScore, breakdown (multi-char) and difficulty 1–6 all set.
- **Budget at end:** weekly_all 66% (resets 2026-12-14T01:00Z); five_hour null.
- **Content policy (§3c):** nothing dropped.

## A1.5 reading / data fixes
- All 24 readings match cedict's most-popular reading. No fixes were needed.

## Flags for human review
- **CLUSTER REVIEW:** 肥鲜, 贫液, 贫限想.
- **责:** register 5/5 vs an authored frequency of 3. SENSE RENAMED (carried forward by the clusterer). Word-forms are noun only.
- **贫限想:** the POS is tagged verb, but word-forms gave adjective only.
- **谢通门:** the short gloss was invented (county name).
- **Example sentences:** 24 updated; 4 flagged and repaired (致辞, 谢恩, 责 ×2). 责 now carries two near-duplicate sentences (保护环境，人人有责 / 保卫国家，人人有责). Seg-audit wrong segments: 完了, 人家, 娘的, 目的, 个人 ×2, 层楼. The 谢通门 sentence split 西藏 and 日喀则 into single characters (segmentation gap).
- **Breakdown-senses review notes:** none of the candidate senses fit exactly for these: 任 in 责任, 自/然 in 自然拼读, 机 in 危机, and 拼 in 血拼. The transliterations 谢尔盖 and 谢通门 have no meaningful sense.
- **Breakdown elaboration:** 12 notes (临危, 肥鲜, 自然拼读, 致辞, 血拼 [sound + pun], 谢尔盖, 谢通门, 贫嘴, 贫寒, 贫液, 贫血, 贫限想). The validator rejected 自然拼读's first draft for `invented_imagery`, and a retry fixed it. It rejected 计时炸弹, 谢恩 and 谢绝 as `restates_definition`; each was repaired to no note. That leaves 12 with no note.

## Classifiers
绿植 盆/株/棵 · 能源危机 场/次 · 落叶植物 种/株 · 计时炸弹 颗/枚 · 谢仪 份 · 谢词 篇/段 · 血拼 场 · 致辞 篇 · 责任人 位/名/个; others none.

## Other steps
Also ran: clusters, long-defs, citations, word-forms, breakdown-senses (23 updated), frequency-score (责 5; 绿植, 责任感, 贫穷, 贫血 4; 谢通门, 贫液 1; the rest 2–3), and superposition-groups (0 prompts, 43 characters already current, applied to stamp).
