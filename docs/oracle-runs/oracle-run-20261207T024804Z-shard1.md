# Oracle run 20261207T024804Z (shard 1/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-07 02:17Z → 02:48Z | 2% → 2% (resets 2026-12-14T01:00Z) | 1 | none |

**Ended by:** convergence. The planner re-run over the batch returned 0 prompts across 0 scripts. `five_hour` read null. No weekly override is set.

## Backup
`server/backups/det-20261207T021712Z-shard1-r0217.sql.gz`. **Already pruned** by shard 3's 02:47Z dump (KEEP=1 is shared across shards).

## Words promoted (25/25, none rejected)
闻过则喜 (88549, L6); 脱皮掉肉 (89817, L6); 舌尖 (91609, L5); 莱姆 (93761, L5); 苏姆盖特 (95557, L6); 兰姆打 (95693, L6); 蛇信 (96117, L6); 蛇年 (96121, L4); 蛇毒素 (96125, L6); 蛇管 (96129, L6); 蛇绿岩 (96133, L6); 蛇头 (96145, L6); 蛇龙珠 (96149, L6); 行为数据 (97177, L6); 卖掉 (102837, L4); 路透社 (104169, L5); 软磁盘 (104989, L6); 透亮 (106513, L5); 透射 (106517, L6); 透明度 (106525, L5); 透明质酸 (106529, L6); 透水 (106533, L6); 透红 (106537, L6); 透视法 (106541, L6); 透通性 (106545, L6)

Corpus after the round: 41,465 discoverable out of 114,701 zh rows. That count covers every shard.

## Content-policy drops
None.

## Verification (§5)
| Check | Result |
|---|---|
| Discoverable rows without a level in 1–6 (corpus-wide) | 0 |
| Batch rows discoverable | 25/25 |
| Batch rows missing POS, long definition, sentences, frequency, breakdown or difficulty | 0 |
| Reviewed (approve/flag) rows whose sentences moved since the run started | 0 |
| Rows with orphaned breakdown senses (corpus-wide) | 0. The previous round saw 34, so another worker's `--reconcile` cleared them. |
| Planner over the batch | 0 prompts / 0 scripts |

## ⚠ Data issues (not fixed)
- **'ou' tone mark misplaced in `pronunciation`:** roù (脱皮掉肉) and toù (路透社 and every 透 word). `numberedPinyin` is correct.
- **Missing breakdown senses.** No candidate fit, so the closest label was forced:
  - 过 has no "fault" sense (闻过则喜).
  - 信 has no "snake's tongue" sense (蛇信).
  - 据 has no "evidence" sense (数据).
  - 质 has no "substance" sense (透明质酸).
- **Transliterations tagged with arbitrary senses:** 苏姆盖特, 兰姆打, 路透社 (路).
- **⚠ CLUSTER REVIEW (4):**
  - 舌尖: the apical sense is split out.
  - 透射: "passage" is vague.
  - 透明度: the split could be merged.
  - 透水: percolation is placed with permeable.
- **Segment exceptions stored** in example sentences: 他用, 人们 (×2), 迟到, 有一点, 光能.

## Per script
- **Earlier links:**
  - numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score: 25/25.
  - cluster-definitions: 25/25. Two senses each for 舌尖, 蛇头, 透亮, 透明度 and 透水.
- **long-definitions:** 25/25.
  - 舌尖 and 蛇年 failed the length assert and were shortened.
  - 舌尖's cultural note was dropped because it would have cited 舌尖上的中国, which contains the headword.
  - 蛇头's draft restated its gloss. The reviewer rejected it, and the adjudicator picked opus.
- **longdef-citations:** nothing to translate.
- **example-sentences:** 25/25. 透红's "红得透红" was rejected as unnatural phrasing and repaired to "黄里透红".
- **breakdown-senses:** 23 updated; the 2 remaining words needed none.
- **breakdown-elaboration:** 12 notes, all accepted by the reviewer; 13 null.
  - origin: 闻过则喜 (Mencius / Zilu)
  - sound: 莱姆, 苏姆盖特, 兰姆打, 路透社
  - image: 脱皮掉肉, 蛇管, 蛇绿岩, 蛇头, 透明质酸, 透红, 透视法
- **superposition-groups:** 0 prompts; apply stamped 25/25.
- **classifier:** 4 words got a classifier:
  - 莱姆: 个, 颗
  - 蛇管: 根, 条
  - 蛇头: 个, 名
  - 软磁盘: 张

## Oracle disclosure
Every answer, review and adjudication in this round was written by the same oracle session. Each one passed the script's own validators unmodified.
