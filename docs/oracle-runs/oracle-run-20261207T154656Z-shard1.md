# Oracle run 2026-12-07T15:17Z → 15:47Z — shard 1/4 (zh, NEW worker)

- **Scope:** §3b `--new`, zh only, `--shard=1/4`. Did not run the §3 `--discoverable` refresh; another worker owns it.
- **Backup:** `server/backups/det-20261207T151713Z-shard1-r1517d7.sql.gz`
- **Batch (25):** 胆, 胆子, 胆小鬼, 胆石, 胆管, 胆肥, 胆量, 临夏县, 华夏, 蛇胆, 补缺, 规划人员, 计划经济, 试播, 警示, 变革, 贵妇人, 赫伯特, 赫图阿拉, 赫山区, 赫拉特, 赫本, 轻染, 转播, 金夏沙
- **Result:** 25/25 promoted (`promote-discoverable.js`: Not ready 0). The final planner re-run reported 0 prompts across 0 scripts.
- **Content-policy drops:** none.
- **Budget at end:** weekly_all 15%, weekly_scoped 0%.

## Steps
| Script | Outcome |
|---|---|
| POS → word-forms → hsk → frequency → clusters → long-def → citations | done. The 华夏 long-definition reviewer rejected a citation of 华夏儿女, which contains the headword; the retry replaced it |
| example-sentences | all 25 rows written. One rewrite: the 胆肥 retry `他喝了点酒就【胆肥】了，什么话都敢说。` (the first draft split 胆…肥). Segmentation-audit reports: 歌唱 (这首歌唱的是), 成了 ×3 (轻染/赫本 sentences), 的话 (老师的话) |
| classifier | Updated 25. Got a classifier: 胆 个; 胆小鬼 个; 胆石 块/颗; 胆管 条/根; 蛇胆 个/颗; 规划人员 位/名/个; 警示 条; 变革 场/次; 贵妇人 位/个; 转播 次 |
| breakdown-senses | 24 multi-character rows. Review notes on transliterations (赫伯特, 赫图阿拉, 赫拉特, 赫本, 金夏沙), on 临夏县 / 华夏 (夏), on 经/济 in 计划经济 (opaque), and on 胆小鬼, 胆肥, 补缺, 轻染 |
| breakdown-elaboration | 13 rows got no note (NULL). 6 notes of kind image or origin (胆小鬼, 胆肥, 胆量, 临夏县, 华夏, 变革) and 5 of kind sound (赫伯特, 赫图阿拉, 赫拉特, 赫本, 金夏沙). The reviewer accepted all 11 |
| superposition-groups | 0 prompts (44 characters already current); apply stamped 24/24 |

## Verification (§5)
- Batch: 25/25 discoverable, 0 rows with a null required field.
- Discoverable rows with no level: **0**.
- Validator-approved or flagged rows touched by this round: **0**.
- Drift (corpus-wide): breakdownSenseOrphan **0** (was 1 last round); sentenceSenseOrphan **166** (down from 216). This round did not create either.

## Flags for human review
- **Elaboration notes are oracle-drafted and oracle-reviewed.** The gallbladder-as-seat-of-courage notes (胆小鬼, 胆肥, 胆量) and the 临夏 "beside the Daxia River" origin are the ones to spot-check.
- **Classifier borderline:** 胆 个 and 警示 条.
