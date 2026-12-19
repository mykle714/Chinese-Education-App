# Oracle run 20261209T074557Z — shard 1/4, zh NEW

- **Role / scope:** NEW worker, zh only, `--shard=1/4`; `--discoverable` not run (another worker owns it).
- **Backup:** `server/backups/det-20261209T071714Z-shard1-r0717d9.sql.gz` (may be pruned by a later shard's backup — KEEP=1 is shared across shards).
- **Batch (24):** 新陈代谢, 昌图, 昌乐, 昌江区, 昌迪加尔, 普通潜鸟, 会昌县, 有一拼, 有潜力, 朝鲜八道, 朝鲜字母, 朝鲜日报, 李氏朝鲜, 杜哈, 杜塞道夫, 杜比, 杜门不出, 杜松子, 东昌府区, 核爆炸, 植, 植根, 植树造林, 植物人.
- **Result:** the full manifest was enriched. Planner re-run over the batch: **0 prompts across 0 scripts**. `promote-discoverable.js --apply`: **24/24 promoted** (difficulty 4–6), 0 not ready.
- **Usage at close:** weekly_all 62% (61.1). five_hour not reported.
- **Content-policy drops:** none.

## §5 verification
- 24/24 discoverable.
- 0 rows have a null field in partsOfSpeech, longDefinition, exampleSentences, frequencyScore, classifier, difficulty or (multi-char) breakdown.
- 0 validations exist on any batch row, so no approved/flagged field was touched.
- 0 discoverable rows corpus-wide without a difficulty in 1–6.
- The planner re-run reported no cross-row drift (orphan count 0, not risen).

## Step notes
- **Steps run:** word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions, longdef-citations, example-sentences, classifier, breakdown-senses, breakdown-elaboration, superposition-groups (0 prompts; all 54 characters already current; stamped).
- **Cluster definitions:** 新陈代谢 split into two clusters (metabolism / the new replaces the old); the run printed a CLUSTER REVIEW and a short-gloss review warning for it.
- **Example sentences:** seg-audit flagged 西南部, 市政府, 多年, 才能 and 家的; each was re-segmented and stored as a segment exception.
- **Classifier:** 4 words got a classifier, the other 20 got none:
  - 普通潜鸟 只
  - 杜松子 颗/粒
  - 核爆炸 次/场
  - 植物人 个/名
- **Breakdown senses:** 24/24. Transliteration characters (昌迪加尔, 杜哈, 杜塞道夫, 杜比) were given their first candidate with a "transliteration — used for sound only" reviewNote; no character omitted. 杜松子's 杜 was assigned "birchleaf pear" (the run printed a review warning — 杜 here is part of 杜松 "juniper").
- **Breakdown elaboration:** 4 `sound` notes (昌迪加尔, 杜哈, 杜塞道夫, 杜比), accepted first pass. 10 `image` notes went through the repair link (新陈代谢, 普通潜鸟, 有一拼, 朝鲜八道, 李氏朝鲜, 杜门不出, 杜松子, 核爆炸, 植树造林, 植物人): the first drafts opened with a placeholder “Literal”: instead of the actual literal translation, the validator rejected all of them for wrong_literal_translation, and the repairs (proper “Plant person”: … openings) were accepted. 有潜力, 朝鲜字母, 朝鲜日报 and 植根 were repaired to no note (restates_definition). The 5 place names (昌图, 昌乐, 昌江区, 会昌县, 东昌府区) got no note — no origin invented.

## Flags for a human
- **⚠ CLUSTER REVIEW, 新陈代谢:** check the two-cluster split and its short gloss.
- **Example sentence, 一家 in "一家公司":** no candidate sense fit (needed "one company/household"); tagged "a school or group" as nearest. Worth a sense on 一家 or a seg exception.
- **Breakdown glosses:** 核爆炸's 炸 is shown as "(coll.) to blanch" — the explode sense is missing from 炸's candidates for this word; 鲜 in the 朝鲜 words is shown as "aquatic foods" (no Korea/Joseon sense); 杜 in 杜松子 as "birchleaf pear".
- **Oracle disclosure:** every answer and every review in this round was authored by the same model (inherent to oracle mode).
