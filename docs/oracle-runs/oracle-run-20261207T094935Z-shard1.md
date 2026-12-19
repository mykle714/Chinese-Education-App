# Oracle run 20261207T094935Z (shard 1/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-07 09:17Z → 09:50Z | 9% → 9% | 1 | none |

**Ended by:** convergence. The planner re-run over the batch returned 0 prompts across 0 scripts. No weekly override is set.

## Backup
`server/backups/det-20261207T091712Z-shard1-r0917d7.sql.gz`. **Already pruned** by shard 3's 09:47Z dump (KEEP=1 is shared across shards).

## Words promoted (25/25, none rejected)
一品锅 (461, L6); 一等奖 (785, L4); 一身是胆 (917, L6); 不怀好意 (2497, L5); 不穷 (2721, L6); 人造革 (5937, L6); 传染源 (9721, L6); 公然表示 (11845, L6); 公益事业 (11865, L5); 出缺 (13193, L6); 划得来 (13729, L5); 划算 (13733, L4); 利益集团 (14013, L6); 划位 (14797, L6); 划切 (14801, L6); 划掉 (14805, L5); 划清 (14809, L6); 划线 (14813, L5); 划重点 (14817, L4); 阿图什市 (113361, L6); 雅典 (114717, L5); 电击棒 (115933, L6); 非典 (116717, L5); 类属词典 (118113, L6); 鲁棒性 (121377, L6)

Corpus after the round: 42,158 discoverable out of 114,701 zh rows. That count covers every shard, and it is a moving subset of the corpus.

## Content-policy drops
- **高丽棒子**: a slur, a derogatory ethnic epithet for Koreans with no other sense. It was dropped before enrichment, logged in `server/logs/oracle-concerns.md`, and added to `oracle-excluded-words.json`.

## Review flags
- Cluster review:
  - 一品锅: the chafing-dish sense was split into its own cluster.
  - 不穷: mostly bound. It is almost always part of 层出不穷.
  - 公益事业: the "social facility" sense was split into its own cluster.
  - 划位: the (Tw) "divide up an area" sense was split into its own cluster.
  - 划线: "to underline" could arguably be its own sense.
- **Reading:** 阿图什市 is stored as toneless `a tú shí shì`. This is a recurring issue with the cedict 阿 prefix and is worth a manual check.
- Long definition for 鲁棒性: the validator rejected the first draft. The retry won adjudication.
- Example sentences:
  - The reviewer rejected 5 sentences, and their rewrites were accepted: 一品锅 (chafing dish), 公益事业 (public facility), 划切, 划位 (assign a spot), 划清.
  - Segmentation gaps:
    - In 工人们正在马路上划线 the segmenter produced 人们/路上. It should be 工人们 / 马路 / 上.
    - In 分成了 it produced 成了.
    - The segmenter also splits 新疆 into 新/疆 and 喀什 into 喀/什. Those words are probably not discoverable in det yet. The fragments were tagged without a sense.
- Breakdown senses. These are best guesses, flagged by `⚠ BREAKDOWN SENSE REVIEW`:
  - Transliterations, for which no semantic sense applies: 阿图什市 (图 and 什), 雅典 (典), 鲁棒性 (鲁 → phonetic).
  - Missing senses:
    - 典 has no "dictionary / reference work" label, so 类属词典 got "classic work / canon".
    - 非典 got "law; standard", standing in for 典型 "typical".
    - 一品锅 got 品 → "grade / kind".
  - Picks worth a check:
    - 公然表示: 公 → "to make public".
    - 公益事业: 事 → "work / a job" and 业 → "trade / industry".
    - 出缺: 出 → "to arise, occur".
    - 划清: 划 → "to plan; to assign; to delimit".
- Classifier: 一品锅 个/锅, 一等奖 个, 人造革 块/张, 传染源 个, 公益事业 项, 利益集团 个, 电击棒 根/支, 类属词典 本/部. The other 17 words got none.
- Breakdown elaboration: 9 notes kept, and the validator accepted all of them on the first pass.
  - Image notes: 一品锅, 一身是胆, 传染源, 划重点, 类属词典.
  - Origin note: 非典.
  - Sound notes: 阿图什市, 雅典, 鲁棒性.
  - The other 16 words got no note.
- Superposition: new tile groupings for 染, 益, 示, 穷, 胆 and 革. 穷's 穴 was split into 宀 and 八. 胆's base stroke 一 is a forced single tile.
- No SENSE SPLIT or SENSE RENAMED lines.

## Verification (§5)
| Check | Result |
|---|---|
| Discoverable rows without a level in 1–6 (corpus-wide) | 0 |
| Batch rows discoverable | 25/25 |
| Batch rows missing POS, long definition, sentences, frequency or breakdown | 0 |
| Validations rows on batch entries | 0 |
| Cross-row drift, corpus-wide | sentenceSenseOrphan 428 → 428; breakdownSenseOrphan 2 → 2 (flat; the discoverable/refresh worker owns these) |
| Planner over the batch | 0 prompts / 0 scripts |
