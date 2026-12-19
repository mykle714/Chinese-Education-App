# Oracle run: shard 1/2, zh, NEW (害/恩/瓜/楼/泰 batch)

- **Budget at end:** session 37% (resets 2026-12-02T13:09Z), weekly_all 62%
- **Backup:** `server/backups/det-20261202T114712Z-shard1-new.sql.gz`
- **Convergence:** I re-ran the planner over this batch with `--shard=1/2`. It reported 0 prompts across 0 scripts, so the run is not parked.
- **§5:** all 25 rows are discoverable with the required fields non-null. Discoverable rows without a level: 0. Validations rows touched: 0. No cross-row drift was reported in the plan.

## Promoted (25)
- 害相思病 32533
- 害处 32539
- 害马 32541
- 家景 32633
- 小黄瓜 34611
- 尼加拉瓜 34877
- 强硬态度 39135
- 强硬立场 39137
- 心硬 40615
- 恩人 41567
- 恩德 41581
- 恩情 41583
- 恩爱 41585
- 恩格尔 41595
- 恩义 41599
- 情景喜剧 41929
- 感恩 42549
- 应景 43075
- 打瓜 44441
- 托尔斯泰 44601
- 推恩 47641
- 摩天楼 48541
- 教学楼 50363
- 文化遗产 50913
- 斯泰西 51337

## Per-script results
| Step | Result |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions | Updated 25 each |
| long definitions | Updated 25. Drafts that cited a chengyu or phrase containing the headword were rewritten (秀恩爱, 恩格尔系数, 感恩节, 推恩令). The 推恩 draft went over the length cap (201 chars), was rejected and then retried. ⚠ The adjudicator prompts were answered `{"accept":true}` instead of `{winner}`. A DB check shows that 害相思病, 恩德, 恩义 and 推恩 hold the compliant retry text. |
| longdef-citations | 0 prompts ("Nothing to translate: 25"). The planner confirms the stamp. |
| example sentences | Updated 25 over chained links. The reviewer rejected 推恩 #1, which was rewritten as 孟子说，好的君王应该【推恩】于百姓。 |
| classifier | Unlocked by POS. Updated 25: 害马 匹 · 小黄瓜 根/条 · 强硬态度/强硬立场 种 · 恩人 位/个 · 恩情 份 · 情景喜剧 部 · 打瓜 个 · 摩天楼 座/栋 · 教学楼 栋/座 · 文化遗产 项/处. The other 14 get none. |
| breakdown senses | Updated 24 (恩人 had no ambiguous characters) |
| breakdown elaboration | 17 notes: image 12, origin 1 (害马, Zhuangzi), sound 4 (尼加拉瓜, 恩格尔, 托尔斯泰, 斯泰西). The other 8 are null. All 17 passed review. |
| superposition | 0 prompts. Apply was run and stamped 25/25 (48 characters already current). |

## Flags
- **Pronunciation:** 恩格尔 is stored as "en gé ěr", missing the tone on 恩 (the same gap as 周恩来). Not fixed.
- **§3c:** no drops.
- **Segmentation splits applied:** 家的 (她家的家景), 个人 (两个人 / 这个人), 红灯 (红灯笼), 多层 (一百多层).

## CLUSTER REVIEW
- 害马: a literal "black horse of the herd" gloss.
- 恩格尔: the tone gap noted above.
- 应景: missing the "for form's sake" sense.

## BREAKDOWN SENSE REVIEW
- Transliterations where no candidate fits:
  - 尼加拉瓜: 加, 拉 and 瓜
  - 恩格尔: 格 and 尔
  - 托尔斯泰: 尔 and 泰
  - 斯泰西: 泰 and 西
- 推恩: 推 has no "to extend" label.
- 打瓜: 打 is a best guess.
