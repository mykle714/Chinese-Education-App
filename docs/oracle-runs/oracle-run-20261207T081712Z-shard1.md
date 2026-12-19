# Oracle run 20261207T081712Z (shard 1/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-07 08:17Z → 08:46Z | 8% → 8% | 1 | none |

**Ended by:** convergence. The planner re-run over the batch returned 0 prompts across 0 scripts. No weekly override is set.

## Backup
`server/backups/det-20261207T081712Z-shard1-r0817.sql.gz`. **Already pruned** by shard 2's 08:32Z dump (KEEP=1 is shared across shards).

## Words promoted (25/25, none rejected)
清末民初 (65869, L6); 乌什塔拉 (68845, L6); 乌拜迪 (68889, L6); 百科词典 (76313, L5); 破土典礼 (78749, L6); 礼拜三 (80221, L2); 礼拜六 (80225, L2); 礼拜日 (80229, L2); 结拜 (84729, L6); 罗拜 (86853, L6); 听写 (88821, L3); 听说读写 (88853, L4); 肥大 (89137, L5); 肥料 (89141, L5); 肥田 (89149, L6); 兴都库什 (91461, L6); 蒙大拿 (94397, L6); 药典 (95425, L6); 复合肥 (98097, L6); 复写纸 (98101, L6); 计量棒 (99489, L6); 读写能力 (101373, L5); 迪拜 (106085, L4); 过劳肥 (107493, L6); 重典 (109673, L6)

Corpus after the round: 42,060 discoverable out of 114,701 zh rows. That count covers every shard, and it is a moving subset of the corpus.

## Content-policy drops
None.

## Review flags
- Short gloss: the validator rejected 肥田's first gloss at 21 characters. The retry, "to fertilize soil", was accepted.
- Long definitions: some first drafts went over budget or included register commentary. The validator rejected them and the retries were accepted.
- Example sentences:
  - 过劳肥 #1: the tagger's only candidates for 得了 were "that's enough" and "possible (rhetorical)", and neither fits. The segmentation audit split it, so 得 is now tagged "to catch (an illness)".
  - **Imperfect tag stored:** 错 in 这次听写我只错了一个字 is tagged "to miss / let slip". "Wrong / mistaken" would fit better.
- Breakdown senses:
  - The transliterations 乌什塔拉, 乌拜迪, 兴都库什 and 蒙大拿 have best-guess labels, because no semantic sense applies.
  - Picks worth a check: 罗拜 → 罗 "to gather / collect"; 肥大 → 肥 "loose-fitting (of clothes)"; 肥田 → 肥 "fertile (of soil)".
  - 药典 and 重典 → 典 "law; standard"; 重典 → 重 "serious / important".
- Classifier: 百科词典 部/本, 药典 部/本, 肥料 种/袋, 复合肥 种/袋, 复写纸 张, 计量棒 根/支. The other 19 words got none.
- Breakdown elaboration: 15 notes kept, including sound notes for 乌什塔拉, 乌拜迪, 兴都库什, 蒙大拿 and 迪拜. The validator rejected 2 drafts:
  - 罗拜 (wrong_literal_translation): the note read 罗 as "circle". The repair, "Gather bow", was accepted.
  - 重典 (restates_definition): repaired to no note.
- No SENSE SPLIT or SENSE RENAMED lines, and no cross-row drift.

## Verification (§5)
| Check | Result |
|---|---|
| Discoverable rows without a level in 1–6 (corpus-wide) | 0 |
| Batch rows discoverable | 25/25 |
| Batch rows missing POS, long definition, sentences, frequency, breakdown, classifier or difficulty | 0 |
| Reviewed (approve/flag) rows whose sentences moved since the run started | 0 |
| Cross-row drift (orphaned breakdown / sentence senses) | none reported by the planner |
| Planner over the batch | 0 prompts / 0 scripts |
