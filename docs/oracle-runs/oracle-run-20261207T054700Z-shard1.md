# Oracle run 20261207T054700Z (shard 1/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-07 05:17Z → 05:47Z | 5% → 5% (4.8) | 1 | none |

**Ended by:** convergence. The planner re-run over the batch returned 0 prompts across 0 scripts. `five_hour` read null. No weekly override is set.

## Backup
`server/backups/det-20261207T051712Z-shard1-r0517.sql.gz`. **Already pruned** by shard 2's 05:32Z dump (KEEP=1 is shared across shards).

## Words promoted (24/24, none rejected)
吊挂 (19857, L5); 吊死 (19865, L5); 吊球 (19869, L6); 吊装 (19881, L6); 吊车 (19885, L5); 吊销 (19889, L6); 吊顶 (19893, L6); 哈拿 (21533, L6); 塔什干 (26105, L6); 塔吊 (26125, L6); 大小写 (27749, L5); 大拿 (27829, L6); 失写症 (29057, L6); 好棒 (29929, L2); 家什 (32565, L6); 写下 (33365, L3); 写字板 (33369, L5); 写实 (33373, L6); 写手 (33377, L5); 写照 (33381, L6); 写道 (33385, L5); 宽以待人 (33389, L6); 宽口 (33393, L6); 宽城区 (33397, L6)

Corpus after the round: 41,764 discoverable out of 114,701 zh rows. That count covers every shard, and it is a moving subset of the corpus.

## Content-policy drops
- **哈棒** was dropped before export. Its only sense is explicit-sexual Taiwanese slang. It is logged in `server/logs/oracle-concerns.md` and added to `oracle-excluded-words.json`. The batch went ahead with 24 words.

## Verification (§5)
| Check | Result |
|---|---|
| Discoverable rows without a level in 1–6 (corpus-wide) | 0 |
| Batch rows discoverable | 24/24 |
| Batch rows missing POS, long definition, sentences, frequency, classifier, difficulty or breakdown | 0 |
| Reviewed (approve/flag) rows whose sentences moved since the run started | 0 |
| Rows with orphaned breakdown senses (corpus-wide) | 0 (flat) |
| Planner over the batch | 0 prompts / 0 scripts |

## ⚠ Data issues (not fixed)
- **⚠ CLUSTER REVIEW (3):**
  - 吊销
  - 家什 (utensils / furniture)
  - 写字板 (writing tablet / clipboard)
- **Multi-cluster words:**
  - 吊车: crane | elevator
  - 大拿: expert / authority | boss, man in power
  - 家什: utensils, tools | furniture
  - 写字板: writing tablet | clipboard
  - 写手: writer | scribe, copyist
- **Transliterations tagged with arbitrary breakdown senses.** Each carries a BREAKDOWN SENSE REVIEW note:
  - 哈拿: 哈 is tagged "ha!" and 拿 "to take".
  - 塔什干: 塔, 什 and 干.
- **Missing breakdown senses.** No candidate fit, so the closest label was forced:
  - 拿 has no "hold power" sense (大拿). Tagged "to take; to hold".
  - 照 has no "likeness / portrait" sense (写照). Tagged "to shine / to reflect".
- **The segmenter splits these proper names inside example sentences, probably because they are missing from det.** The split characters carry imperfect sense tags.
  - 撒母耳 → 撒/母/耳
  - 长春 → 长/春
  - 乌兹别克斯坦 → 乌兹别克/斯/坦
- **Example-sentence segment exceptions (glued segments reported):**
  - 人们
  - 地上
  - 家的 (3×)
  - 都会 (2×)
  - 得了
  - 得很 (2×)
  - 好用
  - 的话
- **Rewrites after review:** 吊死 sentence 2 used the idiom 别…吊死在一棵树上 and was rejected for a translation mismatch. It became 警察说，那个人是在树上【吊死】的。

## Breakdown elaboration
- **12 notes accepted by the validator on the first pass:**
  - 吊球 (image)
  - 吊车 (image)
  - 吊顶 (image)
  - 哈拿 (sound)
  - 塔什干 (sound)
  - 塔吊 (image)
  - 大小写 (image)
  - 大拿 (image)
  - 家什 (image)
  - 写实 (image)
  - 写手 (image)
  - 宽以待人 (image)
- **2 notes were repaired and kept:**
  - 吊销 was rejected for a factual error (an invented "suspend then cancel" sequence). It became “Withdraw cancel”.
  - 写照 was rejected for invented imagery (a mirror). It became “Write the likeness”.
- **3 were repaired to no note:**
  - 吊装 (restates the definition)
  - 好棒 (stick → great is folk etymology)
  - 写道 (restates the definition)
- The others have no note on the first pass: 吊挂, 吊死, 失写症, 写下, 写字板, 宽口, 宽城区.

## Classifiers
- 吊车: 台, 辆
- 塔吊: 台, 座
- 大拿: 位, 个
- 家什: 件, 套
- 写字板: 块, 个
- 写手: 位, 名, 个
- All other rows: [].

## Superposition
- 宽: 宀 / 艹 / 见. These are the three detected natural parts.
- The other characters in the batch were already stamped.
