# Oracle run 2026-12-07T14:32:10Z — shard 2/4 (zh, NEW worker)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. `--discoverable` was not run (another worker owns it).
- **Backup:** `server/backups/det-20261207T143221Z-20261207T143210Z-shard2-new.sql.gz`. It has already been pruned by a later shard's backup (KEEP=1 is shared across shards).
- **Batch (25):** 怀特岛, 怀旧感, 怀乡, 指示代词, 挂怀, 播报员, 播弄, 播放机, 播音员, 操作员, 操作系统, 操典, 操劳, 操控, 操盘, 操航, 操行, 改革者, 放胆, 文革, 暗示, 书卷奖, 有夏, 有妇之夫, 有穷
- **Budget at the end:** `seven_day` 14% (resets 2026-12-14T01:00Z). `five_hour` returned null.
- **Convergence:** re-running the planner over the batch returned **0 prompts across 0 scripts**.
- **Promotion:** `promote-discoverable.js --apply` reported Promoted: 25 | Not ready: 0.
- **§5 verification:**
  - 25/25 rows are discoverable.
  - discoverable-without-a-valid-difficulty = 0 corpus-wide.
  - There are 0 validations rows on the batch, so nothing could be overwritten.

## Scripts run (planner order, export → author → apply)
| Script | Result |
|---|---|
| POS … clusters | 25. There were no SENSE SPLIT or SENSE RENAMED lines. |
| long-definitions / citations | 25. Self-review rejections were rewritten for 指示代词 and 操控. Citations captured 0 prompts and were stamped by apply. |
| example-sentences | 25. 有夏 ("China") took several rounds. Its final sentences use "the land of Xia" as the English. |
| classifier | 25 stamped. 13 got a classifier and 12 did not. |
| breakdown-senses | 25/25 |
| breakdown-elaboration | 18 notes, 7 words with no note. |
| superposition-groups | Export captured 0 prompts (43 characters were already current), then apply stamped 25/25. |

**Breakdown-elaboration detail:**
- 15 notes were accepted at the first review.
- 怀乡 was rejected as restates_definition and repaired to no note.
- 操盘 was rejected as invented_imagery and repaired.
- 有穷 was rejected as sense_correction and repaired.
- 操行, 文革, 暗示 and 有夏 went over the 80-character cap for 2-character words and were shortened.

## Review notes / flags for a human
- **⚠ SHORT GLOSS REVIEW** (from the clusterer):
  - 播弄 → "to boss people about"
  - 操盘 → "to play the market"
- **BREAKDOWN SENSE REVIEW:** each of these characters lacks a fitting cluster.
  - 操行 操 → "to grasp / hold". The moral-integrity sense (操守) is missing. The same gap appeared in last round's 情操.
  - 操劳 操 → "to operate / handle"
  - 操作系统 统 → "to unify / gather together"
  - 有夏 有 → "there is / exists". The archaic dynasty-name prefix sense is missing.
- **Transliteration:** 怀特岛's 怀/特 got "bosom" and "special / unusual", because a character cannot be omitted. The elaboration note is kind "sound".
- **Seg-audit splits:**
  - 都会 (怀乡)
  - 得很
  - 得当 (播音员)
  - 多年
  - 书写
  - 数清
- **Segmenter gap:** 古称 was segmented as 古/称 in 有夏 s3 and tagged fragment by fragment (称 → "name / appellation").
- **Drift:**
  - breakdownSenseOrphan went from 1 to **0** corpus-wide.
  - sentenceSenseOrphan fell from 216 to **166** corpus-wide. The refresh worker's reconcile is running.
- **Concerns / exclusions:** none added.
