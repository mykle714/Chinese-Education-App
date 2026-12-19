# Oracle run 20261207T034657Z (shard 1/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-07 03:17Z → 03:47Z | 3% → 3% | 1 | none |

**Ended by:** convergence. The planner re-run over the batch returned 0 prompts across 0 scripts. `five_hour` read null. No weekly override is set.

## Backup
`server/backups/det-20261207T031713Z-shard1-r0317.sql.gz`. **Already pruned** by shard 2's 03:32Z dump (KEEP=1 is shared across shards).

## Words promoted (25/25, none rejected)
透露 (106549, L5); 通透 (106813, L6); 进退失据 (107209, L6); 关掉 (113033, L3); 阿姆哈拉 (113381, L6); 除掉 (113881, L5); 电磁学 (115989, L6); 电磁波 (115993, L6); 电磁脉冲 (115997, L6); 顶尖 (117381, L5); 预备 (117569, L5); 预先 (117573, L5); 预印本 (117577, L6); 预报 (117581, L4); 预后 (117585, L6); 预收费 (117593, L6); 预期推理 (117597, L6); 预测 (117601, L5); 预留 (117605, L5); 预科 (117609, L6); 预处理 (117613, L6); 预见 (117617, L6); 预试 (117625, L6); 预警机 (117629, L6); 预选 (117633, L6)

Corpus after the round: 41,565 discoverable out of 114,701 zh rows. That count covers every shard, and it is a moving subset of the corpus.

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

## ⚠ Data issues (not fixed)
- **'ou' tone mark misplaced in `pronunciation`:** toù appears in 透露 and 通透. `numberedPinyin` is correct.
- **Missing breakdown senses.** No candidate fit, so the closest label was forced:
  - 据 has no "foothold" sense (进退失据). Tagged "according to".
  - 冲 has no "pulse" sense (脉冲). Tagged "to rush / charge forward".
  - 本 has no "edition / copy" sense (预印本). Tagged "classifier for books".
  - 推 has no "infer" sense (推理). Tagged "to push".
  - Several 预 glosses read "to advance". The right sense ("in advance") was used silently.
- **Transliteration tagged with arbitrary senses:** 阿姆哈拉. 哈 is tagged "ha! (laughter)" and 拉 "to pull / drag".
- **⚠ CLUSTER REVIEW (3):**
  - 阿姆哈拉: the reading is toneless a, stored as a1. The language/region split is borderline.
  - 预备: the "preparatory" sense is split from the verb.
  - 预见: the verb and noun senses are split.
- **Example-sentence segment exceptions (5 stored):**
  - 有人 and 个人 were mis-segmented.
  - 才能
  - 早就 inside 一早就出发
  - 比分 inside 比分析
  - 先发 inside 先发预印本
  - Separately, the segmenter splits 埃塞俄比亚 into 埃/塞/俄/比亚. I left the segmentation alone.
- **Retries:**
  - 进退失据 needed a long-definition retry.
  - 预备 sentence 0 was replaced after review with 我们【预备】明天一早就出发。

## Breakdown elaboration
- 3 notes kept, each accepted by the validator: 进退失据 (image), 阿姆哈拉 (sound), 顶尖 (image).
- 3 drafts were rejected for invented imagery and repaired to no note: 透露, 通透, 电磁脉冲.
- The other 19 have no note.

## Classifiers
- 10 words got one:
  - 电磁波: 道/种
  - 电磁脉冲: 次/个
  - 预印本: 篇/份
  - 预报: 个/份
  - 预收费: 笔
  - 预测: 个/项
  - 预科: 门
  - 预试: 次
  - 预警机: 架
  - 预选: 次/轮
- 15 got none.
