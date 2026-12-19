# Oracle run 20261207T134935Z (shard 1/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-07 13:17Z → 13:49Z | 13% → 13% | 1 | none |

**Ended by:** convergence. The planner was re-run over this batch's own word list and returned 0 prompts across 0 scripts. No weekly override is set.

## Backup
`server/backups/det-20261207T131712Z-shard1-r1317d7.sql.gz` has **already been pruned** by a later shard's dump (KEEP=1 is shared across shards).

## Words promoted (24/24, none rejected)
染毒 (56497, L6); 染色质 (56501, L6); 横峰县 (59097, L6); 权益 (59433, L5); 正中下怀 (59873, L6); 残缺 (60645, L6); 江夏区 (62261, L6); 法塔赫 (63293, L6); 法益 (63349, L6); 减益 (66037, L6); 演播室 (67253, L5); 无穷无尽 (69409, L5); 无缺 (69441, L6); 奖品 (71901, L4); 独胆英雄 (72021, L6); 王益 (72381, L6); 现场直播 (72725, L5); 留存收益 (74389, L6); 登峰 (75465, L6); 益友 (76649, L6); 益母 (76653, L6); 益处 (76657, L5); 益阳市 (76661, L6); 直播带货 (77113, L5)

After the round the corpus has 42,456 discoverable rows out of 114,701 zh rows. That count covers all shards and is a moving subset.

## Content-policy drops
- 白左 (slur) was dropped from the batch, added to `oracle-excluded-words.json`, and logged to oracle-concerns.

## Review flags
- **Source data:**
  - 染毒: the cedict gloss is only "contamination" (a noun), but the example sentences tag it both as a verb and as a noun.
  - 染色质: the source gloss "chromosome" is loose (the word means chromatin), and the clusterer flagged it for review.
  - 益母: usually said as 益母草.
- **Breakdown senses:**
  - These have no fitting candidate sense:
    - 正中下怀: 中 (zhòng, "to hit") and 下 (下怀, "my humble heart").
    - 染色质: 质 ("matter").
    - 现场直播 and 直播带货: 直 ("direct").
    - 益处: 处.
  - Place names and transliterations got literal guesses, flagged for review: 横峰县, 江夏区, 法塔赫, 王益, 益阳市.
  - 益友 got no prompt because none of its components have clusters (the known all-unclustered case).
- **Example sentences:**
  - Rewrites, all accepted on review:
    - 正中下怀 sentence 1.
    - 无缺 sentences 1 and 2. These were built on 完整无缺, because 完好无缺 is in det and would swallow the target.
  - 得了 in 减益 sentence 1 was left without a sense: no candidate fits, and the segmentation audit did not split it.
  - 正中下怀 sentence 2 (这正好正中下怀) is slightly redundant, but the reviewer accepted it.
  - Segmentation-audit splits: 得很 and 天才 (sentence 1); 我去 and 有了 ×2 (sentence 2); 人们 and 什么样 (sentence 3).
- **Breakdown elaboration:**
  - 9 notes were kept, all accepted by the validator: 染色质, 正中下怀, 法塔赫 (sound), 减益, 无穷无尽, 无缺, 独胆英雄, 益母, 直播带货.
  - 15 words got no note, including the two below.
  - The validator rejected the 益友 and 现场直播 notes for restating the definition; the repair pass set both to no note.
- **Classifier:** 8 words got classifiers: 权益 项, 演播室 间, 奖品 件/份, 独胆英雄 位, 现场直播 场, 益友 位, 益母 株, 直播带货 场.
- **Superposition:** needed no prompts and was stamped by the apply run (24/24).

## Verification (§5)
- Required enrichment columns: no NULLs on the 24 batch rows.
- `discoverable_without_level` = 0.
- Validator-protected fields: none of the batch rows have validation rows, so nothing protected changed.
- Drift is flat across the round: sentenceSenseOrphan 266, breakdownSenseOrphan 1 (≤ 1). The clusterer printed no `⚠ SENSE SPLIT` lines.
