# Oracle run 2026-12-09T06:32Z (shard 2/4, NEW, zh)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. The `--discoverable` scope was skipped (another worker owns it).
- **Backup:** `server/backups/det-20261209T063215Z-shard2-r0632.sql.gz`. The next shard's backup may prune it (KEEP=1 is shared across shards).
- **Batch (25):** 险固, 电子伏, 青囊, 音响设备, 响应时间, 响水县, 饼型图, 饼肥, 高寿, 鲁特琴, 黄饼, 三鲜, 不依, 不辞劳苦, 交汇, 人人有责, 人字拖, 依安县, 依从, 依据, 依法治国, 依照, 依计行事, 保鲜期, 全拼
- **Result:** Converged: the planner re-run over the batch returned 0 prompts across 0 scripts. Promoted 25 of 25 (0 not ready).

## Verification (§5)
| Check | Result |
|---|---|
| Validator-approved/flagged fields overwritten | 0 |
| Discoverable rows without a level (difficulty 1–6) | 0 |
| Batch rows missing an enrichment column | 0 |
| Orphaned breakdown senses (corpus-wide) | 0 |
| zh discoverable rows (moving subset) | 46,358 |
| Weekly usage at end of round | 61% (resets 2026-12-14T01:00Z) |

## Scripts
- **cluster-definitions:**
  - 依据 is ordered basis/foundation first, then "according to".
  - 不依 gained a second sense, "to not let off".
  - 交汇 gained a second sense, "international cooperation" (frequency 1).
  - No SENSE RENAMED or SENSE SPLIT lines.
- **long-definitions:** all accepted.
- **longdef-citations:** nothing to translate.
- **example-sentences:** 25/25.
  - The reviewer repaired 2 青囊 sentences: an unnatural phrasing, and a literal "medicine bag" reading.
  - 5 segment exceptions were stored. The flagged segments were 在地, 坏了, 十八 (in 九十八), 那个人, 要点, 家的, 百年 (in 几百年), and 成了.
- **classifier:** 25 updated. 人字拖 got 双/只, 音响设备 got 套/台, 饼型图 got 张/个, 饼肥 got 块, and 鲁特琴 got 把.
- **breakdown-senses:** 24/24.
- **breakdown-elaboration:**
  - 11 words got no note.
  - The validator accepted 12 notes and rejected 2:
    - 保鲜期: rejected as restates_definition, then repaired to no note.
    - 青囊: rejected as factual_error, then repaired. The note now cites the Hua Tuo legend.
- **superposition:** 0 prompts. 54 characters were already current. Apply ran for 25/25.

## Review items
- **Clusters (⚠ CLUSTER REVIEW):**
  - 交汇: the "(international) cooperation" gloss is cryptic.
  - 青囊: metonymic and old.
- **Breakdown senses (⚠ BREAKDOWN SENSE REVIEW):**
  - 响水县: place-name characters.
  - 高寿: 高 "high" vs the honorific reading.
  - 鲁特琴: 特 is used only for its sound.
- **Wrong character sense:** 鲜 shows "aquatic foods" in 三鲜 and 保鲜期, with no sense tag. It should read "fresh". 固 in 险固 has no sense tag.
- **Pinyin:** 高寿 is "gāo shoù" (the où defect again).
- **POS:**
  - 依法治国 has the lead gloss "rule of law" but is tagged as a verb.
  - 电子伏 is tagged noun+classifier.
  - 依照 is tagged preposition+verb.
- **Sentence segmentation:** after the audit, 那个人 was re-split as 那 + 个人, which is an imperfect boundary.

## Lessons
- Never name an answer dict `A` in code that exec's `unans.py`. It clobbers the answers-path global, and add.py then appended a stale `/tmp/bs.json` from an earlier batch. That was harmless here because its pids belong to other prompts.
