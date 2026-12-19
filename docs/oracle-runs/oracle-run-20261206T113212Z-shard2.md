# Oracle run 20261206T113212Z (shard 2/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-06 11:32Z → ~12:50Z | ~80% → 82% | 1 | none |

**Ended by:** convergence. The planner re-run over the batch (`--shard=2/4`) returned 0 prompts across 0 scripts. This was a single-round invocation.

## Backup
`server/backups/det-20261206T113212Z-shard2-new.sql.gz`. It has already been pruned by a later shard's backup (KEEP=1 is shared).
Restore: `gunzip -c <file> | psql -h 127.0.0.1 -U cow_user -d cow_db`

## Words promoted (25/25, none rejected)
一再 (406, L5); 一改再改 (618, L6); 不事张扬 (2110, L6); 不越雷池 (2874, L6); 传扬 (9710, L6); 六艺 (12010, L6); 共谋者 (12094, L6); 再三 (12270, L5); 再世 (12274, L6); 再入 (12278, L6); 再婚 (12282, L5); 再会 (12294, L4); 再现 (12298, L5); 再生水 (12302, L6); 再发 (12310, L6); 再处理 (12314, L6); 再制纸 (12318, L6); 再说 (12322, L4); 再造 (12326, L6); 冷静 (12750, L4); 加减号 (15186, L6); 重整旗鼓 (109742, L6); 长久 (111898, L5); 长枪短炮 (112010, L6); 长治久安 (112038, L6)

Corpus after the round: 41,065 discoverable out of 114,701 zh rows. The discoverable set is a moving subset because other shards are promoting in parallel.

## Content-policy drops
None.

## Per script
- **Through citations:** these steps converged — definitions, parts of speech, word forms, HSK level, frequency score, clusters, long definitions and citations.
  - Two authoring fixes along the way: the 不越雷池 short gloss was over 20 characters and got an override; the 六艺 long definition was 213 characters and was trimmed.
- **Clusters:**
  - CLUSTER REVIEW flags: 加减号 (plus and minus signs / plus-minus sign), 再造 (to rebuild / to save someone's life), 再说 (three senses), 冷静 (calm / quiet, deserted).
  - SHORT GLOSS REVIEW flags: 六艺, 再造, 再说.
- **Long definitions:** the validator rejected two drafts, 再会 and 长枪短炮, for register commentary. Opus won both adjudications.
- **example-sentences:** 25/25 rows.
  - The validator rejected 3 sentences, and all 3 were repaired: 不事张扬 #0, 再发 #0, 再造 #1.
  - The 再造 repair is a "rebuild" sentence: 地震以后，人们用三年时间再造了这座小城。
  - The segmentation audit reported these bad merges: 误会 (错误会), 完了 (卖完了), 听清 (听清楚), 看不清 (看不清楚), and 才能 (才 + 能) in three sentences. 11 exceptions were stored in total.
  - The 六艺 sentence-1 tagger answer omitted the sense for 乐 and 射, which have candidate lists. The row was accepted. Re-tag it if the drift probe ever flags it.
- **classifier:** 25 rows; 4 got one. 共谋者 名/个; 加减号 个; 再制纸 张; 长枪短炮 台.
- **breakdown-senses:** 25/25 rows, with every listed character assigned. reviewNotes were left for 再生水 生 ("life" is the closest label to 再生 "regenerate") and 长枪短炮 枪/炮 (figurative).
- **breakdown-elaboration:**
  - Notes (9): 不事张扬, 不越雷池 (origin: 庾亮's order to 温峤), 传扬, 再三, 再会, 再生水, 冷静, 重整旗鼓, 长枪短炮.
  - Self-review rejected 3 drafts as restates_definition, and all became null: 再世, 再现, 长治久安.
  - 13 rows got no note on the first pass.
- **superposition-groups:** 0 prompts. Apply ran anyway, and 25/25 rows were complete.

## Verification (§5)
- Every batch row has POS, long definition, 3 example sentences, frequencyScore, clusters and breakdown.
- Discoverable without a level in 1–6: 0.
- No `validations` rows exist for any batch word, so nothing approved or flagged could have been overwritten.
- Drift is corpus-wide, not in this batch: breakdownSenseOrphan 12 (at the ≤12 bar), sentenceSenseOrphan 1.

## Open gaps
- 再生水 生: none of the clusters is "regenerate"; "life" is the nearest.
- The 才能 glue, where 才 and 能 are separate words, recurs in almost every "怎样才能 / 才能" sentence. The segmenter's longest-match picks 才能 "talent" each time, and the audit has to undo it.
