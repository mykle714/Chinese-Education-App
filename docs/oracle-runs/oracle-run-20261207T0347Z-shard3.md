# Oracle run 20261207T0347Z (shard 3/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-07 03:47Z → ~04:30Z | 3% → 4% | 1 | none |

**Ended by:** convergence. The planner re-run over the batch returned 0 prompts across 0 scripts.

## Backup
`server/backups/det-20261207T034719Z-20261207T0347Z-shard3-new.sql.gz`. **Already pruned** by shard 1's 04:17Z dump (KEEP=1 is shared across shards). No local copy was kept.

## Words promoted (25/25, none rejected)
足尖 (103823, L6); 跑掉 (103951, L4); 路透集团 (104171, L6); 透光 (106515, L6); 透平机 (106519, L6); 透支 (106523, L5); 透明程度 (106527, L6); 透视图 (106539, L6); 透视画法 (106543, L6); 透镜 (106547, L6); 透风 (106551, L5); 阿萨姆 (113615, L6); 电磁感应 (115991, L6); 电磁理论 (115995, L6); 顶尖级 (117383, L5); 预备知识 (117571, L6); 预告片 (117579, L5); 预定义 (117583, L6); 预感 (117587, L5); 预提费用 (117591, L6); 预案 (117599, L6); 预热 (117603, L5); 预约 (117611, L4); 预制 (117615, L6); 预言 (117619, L5)

Corpus after the round: 41,615 discoverable out of 114,701 zh rows. That count covers every shard, and it is a moving subset of the corpus.

## Content-policy drops
None.

## Verification (§5)
| Check | Result |
|---|---|
| Discoverable rows without a level in 1–6 (corpus-wide) | 0 |
| Batch rows discoverable | 25/25 |
| Batch rows missing POS, long definition, sentences, frequency, breakdown or difficulty | 0 |
| Reviewed (approve/flag) rows whose sentences moved since the run started | 0 |
| Rows with orphaned breakdown senses (corpus-wide) | 0 (flat) |
| Planner over the batch | 0 prompts / 0 scripts |

## A1.5 pronunciation fixes
- Nine 透 words: `toù` → `tòu` (透光, 透平机, 透支, 透明程度, 透视图, 透视画法, 透镜, 透风, and 路透集团).
- 阿萨姆: `a sà mǔ` → `ā sà mǔ`.
- The 透 'toù' malformation recurs in every 透 batch. A corpus-wide check is worth doing.

## ⚠ Data issues (not fixed)
- **CLUSTER REVIEW:** 预热 (preheat vs. warm-up/prepare) and 透支 (4 clusters: overdraw / overdraft / overspend / exhaust). SHORT GLOSS REVIEW was raised on the 透支 headlines.
- **Missing breakdown senses.** No candidate fit, so the closest label was forced:
  - 程 in 透明程度: tagged "rule / formula".
  - 感/应 in 电磁感应: tagged "to feel" / "to answer / respond".
  - 提 in 预提费用: no "accrue / withdraw" sense; tagged "to lift / carry by hand".
  - 案 in 预案: no "plan / proposal" sense; tagged "record / file".
- **Transliterations tagged with literal senses:** 路 in 路透集团 ("road") and 平 in 透平机 ("flat, level"). Their breakdown notes are kind "sound".
- The 预 gloss reads "to advance". The note used "in advance".

## Example sentences
- The reviewer rejected 足尖 s2 as unnatural (足尖 vs 脚趾). It was rewritten as 她用【足尖】轻轻点地，转了一个圈。 and accepted.
- 透支 gained a 4th sentence, for its noun sense: 这张卡的【透支】额度是五万元。
- The segmenter glued tokens together in these sentences. The seg-audit split each one, and the next link re-segmented it correctly:
  - 百度 (两百度)
  - 成了 (记成了)
  - 家的 (我家的猫)
  - 什么样 (什么样子)
  - 有的 (所有的)
  - 得很 (画得很真实)
  - 晚会 (早晚会被)
  - 难看 (很难看懂)

## Other steps
- Classifiers: 透平机 台; 透视图 张/幅; 透镜 片/块; 预告片 部; 预案 套. The other 20 words got none.
- Breakdown elaboration: 12 notes, all accepted by the validator, and 13 words with no note.
