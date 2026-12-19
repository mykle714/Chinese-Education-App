# Oracle run 2026-12-05T12:47:25Z, shard 3/4, NEW worker (zh)

- **Ended by:** §6c case 1. I re-ran the planner over this batch with `--shard=3/4`, and it reports `0 prompt(s) total across 0 script(s)`. Not parked.
- **Budget:** weekly_all (`seven_day`) was 58% at the end (resets 2026-12-07T01:00Z). No five_hour/session window was returned. I completed one round.
- **Backup:** `server/backups/det-20261205T124725Z-shard3-new.sql.gz`. Another shard's KEEP=1 prune has already deleted it. The surviving copy is `/tmp/s34/det-20261205T124725Z-shard3-new.sql.gz`.
- **§5:**
  - All 24 rows were promoted (dry run 24/24 ready, then apply 24/24).
  - Discoverable zh rows without a valid level (difficulty outside 1–6), corpus-wide: 0.
  - Validations created since the run started: 0. Validations on the batch rows: 0.
  - The planner reported no cross-row drift (no orphaned breakdown or sentence senses).
  - Corpus count is 38,965 zh discoverable out of 114,701. This is a moving subset.
- **§3c:** no drops. 初探 is still excluded (structural residual).
- **§A1.5:** six 埃 rows had toneless `ai` pinyin: 埃夫伯里 25411, 埃布罗河 25415, 埃德加 25419, 埃曼塔 25435, 埃尔多安 25443 and 埃里温 25459. I fixed them to āi / ai1 and recomputed the tone with `backfill-tones.js`. About 55 already-discoverable rows match `'^[aeiou] '` and probably have the same defect. That is outside this NEW worker's scope.

## Promoted (24): id, difficulty, classifier

| Word | id | Diff. | Classifier | Word | id | Diff. | Classifier |
|---|---|---|---|---|---|---|---|
| 一把手 | 595 | 5 | — | 化为泡影 | 16055 | 6 | — |
| 一击入洞 | 615 | 6 | — | 十字架刑 | 16479 | 6 | — |
| 下寒武统 | 1919 | 6 | — | 反智主义 | 18267 | 6 | — |
| 二把手 | 4735 | 5 | — | 埃夫伯里 | 25411 | 6 | — |
| 倒春寒 | 8643 | 6 | 场 | 埃布罗河 | 25415 | 6 | — |
| 冰洞 | 12591 | 6 | 个 | 埃德加 | 25419 | 6 | — |
| 刑 | 13687 | 5 | — | 埃斯库多 | 25431 | 6 | — |
| 刑事犯罪 | 13695 | 5 | 起 | 埃曼塔 | 25435 | 6 | 块 |
| 刑人 | 13699 | 6 | — | 埃尔多安 | 25443 | 6 | — |
| 刑名之学 | 13703 | 6 | — | 埃里温 | 25459 | 6 | — |
| 刑求 | 13715 | 6 | — | 鼠得克 | 123511 | 6 | — |
| 刑警 | 13723 | 5 | 名/位 | 鼠药 | 123523 | 5 | 包 |

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin … hsk-level, frequency-score | Converged |
| cluster-definitions | Converged, with review notes (below) |
| long-definitions, longdef-citations | Converged |
| example-sentences | 24/24. The reviewer rejected one sentence (一把手, unnatural 一个一把手), and its rewrite was accepted |
| seg-audit | Reported glued tokens: 多大 (很多大洞), 门外 (城门外), 画画 (这幅画画的), 花都 (的花都冻), 过当 (想过当). 5 exceptions stored over 66 audited sentences |
| breakdown senses | Updated 23, failed 0. 埃 is single-sense and needed no prompt |
| breakdown elaboration | 14 notes (8 sound, 2 origin, 4 image) and 9 null. The reviewer rejected 3 drafts: 一把手 and 二把手 were repaired to null, and 刑名之学 was rewritten to the 形名 reading and accepted |
| superposition | 4 component characters grouped (埃, 寒, 泡, 洞). Apply 12/12 |
| classifier | Ran after the first re-plan. 6 of 24 got a classifier |

## Flags for a human
- **CLUSTER REVIEW:**
  - 一把手: the dated "working hand / team member" sense is kept as a separate second cluster.
  - 冰洞: "hole in ice" vs "crevasse" are split; they could merge.
  - 刑: "torture" is split from "punishment / sentence" (borderline).
  - 刑人: a literary word, with both senses rare.
  - 刑求: Taiwan-usage term.
- **Source data:** 十字架刑's cedict gloss is misspelled "crucifiction", and the typo now appears in the dd and sense label.
- **Weak example sentence:** 埃德加's sentence mentions 埃德加·爱伦·坡. The segmenter split 爱伦坡 into 爱/伦/坡, which were tagged as nouns with no sense.
- **Breakdown senses (best guesses, each with a review note):**
  - Transliterations (all the 埃 words, 鼠得克) have no phonetic sense except for 斯, so I used each character's first sense.
  - 统 in 下寒武统 → "whole / all" (no geological "series" sense).
  - 主/义 in 反智主义 → "main / primary" / "meaning" (no "-ism" sense).
- **Elaboration:** 鼠得克 is a sound note ("rat" + sound). 得克 probably echoes the "-tak" of the Ratak trade name, but I could not verify that, so the note doesn't claim it.
