# Oracle run 20261207T124900Z (shard 1/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-07 12:17Z → 12:49Z | 11% → 12% | 1 | none |

**Ended by:** convergence. The planner was re-run over this batch's own word list and returned 0 prompts across 0 scripts. No weekly override is set.

## Backup
`server/backups/det-20261207T121713Z-shard1-r1217d7.sql.gz` has **already been pruned** by shard 3's 12:47Z dump (KEEP=1 is shared across shards).

## Words promoted (24/24, none rejected)
播种 (48957, L5); 播音 (48961, L5); 操 (49109, L5); 操作台 (49113, L6); 操切 (49125, L6); 操守 (49129, L6); 操持 (49133, L6); 操演 (49137, L6); 操办 (49153, L6); 收益 (49757, L5); 改革派 (49877, L6); 救恩计划 (50245, L6); 整齐划一 (50685, L6); 斗胆 (51165, L6); 新婚夫妇 (51449, L5); 日益 (52237, L5); 早操 (52317, L5); 春妇 (52833, L6); 有胆量 (54673, L5); 本益比 (55305, L6); 果实散播 (56313, L6); 果播 (56317, L6); 染 (56489, L5); 染指 (56493, L6)

After the round the corpus has 42,382 discoverable rows out of 114,701 zh rows. That count covers all shards and is a moving subset.

## Content-policy drops
- 操蛋 (vulgar) was dropped from the batch, added to `oracle-excluded-words.json`, and logged to oracle-concerns.

## Review flags
- **Clusterer:** no `SENSE RENAMED` or `⚠ SENSE SPLIT` lines.
- **Cluster review:**
  - 操: "to play" read as 操琴; grasp/hold kept separate.
  - 操持: reading cao1 chi.
  - 操演: the demonstration sense could merge with drill.
  - 染: the contaminate and acquire-bad-habits senses are close; the color-washes sense is kept separate.
- **Short gloss review:** 染 [to add color washes] → "to tint a painting"; also 本益比 and 果播.
- **Breakdown senses:**
  - 整齐划一 一 and 染指 染 were flagged for review.
  - 斗胆 斗: the dǒu "dipper" sense is missing, so "to fight / struggle" was the fallback.
  - 操守 操: no "moral conduct" sense.
- **Example sentences / segmentation:**
  - 操场 was split into 操|场 (操 sentence 2).
  - 一家 in 一家小饭馆 has no "one establishment" sense, so it was tagged "a school or group".
  - Seg-audit splits: 得很, 成了 (sentence 1); 特别的 (sentence 2); 的话 ×2 and 种树 (sentence 3); 别管 (the 操办 retry).
- **Breakdown elaboration:** 8 notes, all accepted by the validator (操守, 救恩计划, 整齐划一, 斗胆, 春妇, 有胆量, 本益比, 染指), and 14 nulls. The 操守 and 染指 drafts were over the cap and were shortened.
- **Classifier:** 4 nouns got classifiers: 操 套/节, 操作台 个/张, 新婚夫妇 对, 春妇 个/名.

## Verification (§5)
- Validator-approved/flagged fields moved: **0 rows**.
- `discoverable_without_level`: **0**.
- All 24 rows have non-null POS, longDefinition, exampleSentences, frequencyScore, breakdown (multi-char) and difficulty.
- Drift was flat for the whole round: sentenceSenseOrphan 316, breakdownSenseOrphan 1.
