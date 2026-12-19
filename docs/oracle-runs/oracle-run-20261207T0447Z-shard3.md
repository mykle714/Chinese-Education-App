# Oracle run 20261207T0447Z (shard 3/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-07 04:47Z → ~05:20Z | 4% → 5% | 1 | none |

**Ended by:** convergence. The planner re-run over the batch returned 0 prompts across 0 scripts.

## Backup
`server/backups/det-20261207T044718Z-20261207T0447Z-shard3-new.sql.gz`. The server copy is **already pruned** (KEEP=1 is shared across shards). A local copy is kept at `/tmp/s34/det-20261207T044718Z-20261207T0447Z-shard3-new.sql.gz`.

## Words promoted (25/25, none rejected)
亚米拿达 (5251, L6); 什叶 (5991, L6); 倒写 (8611, L6); 元末明初 (10327, L6); 典型 (12203, L5); 典座 (12207, L6); 典当 (12211, L6); 冰棒 (12579, L4); 加拿大 (15151, L3); 化肥 (16067, L5); 半吊子 (16695, L6); 古典派 (18751, L6); 吃拿卡要 (19463, L6); 吊带背心 (19851, L5); 吊打 (19855, L5); 吊杆 (19859, L6); 吊桥 (19863, L5); 吊灯 (19867, L5); 吊索 (19875, L6); 吊运 (19887, L6); 吊盐水 (19895, L6); 预谋杀人 (117627, L6); 预防 (117635, L4); 养父 (118855, L5); 鲁蛇 (121391, L6)

Corpus after the round: 41,715 discoverable out of 114,701 zh rows. That count covers every shard, and it is a moving subset of the corpus.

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

## A1.5 pronunciation decisions
All 25 readings were judged correct and none was changed. Checked specifically: 吃拿卡要 `qiǎ`, 典当 `dàng`, 半吊子 `diào zi`.

## ⚠ Data issues (not fixed)
- **CLUSTER REVIEW:** 倒写 (see its cluster note). Three SHORT GLOSS REVIEW flags were raised during clustering.
- **Transliteration breakdown senses:** 亚米拿达, 什叶, 加拿大 (拿/大) and 鲁 in 鲁蛇 have no "phonetic" cluster on the component characters. They were given placeholder senses plus reviewNotes. A per-character "phonetic use" cluster would fix this class of word.
- **Seg-audit boundary splits** in example sentences: 天天, 多用, 上船, 人们, 视线, 到头, 一定要 (in 不一定要), 多年, 什么的, 不太好. Each was re-segmented.

## Breakdown elaboration
- 15 notes were drafted. 13 were accepted as written. Two were rejected:
  - 吊桥: restates the definition, repaired to no note.
  - 典座: the seat story was unsupported, so the note was rewritten to say “Manage seats”: seating/bedding, later the kitchen.
- **Over-cap retries:** the first drafts for 典座 (101), 化肥 (108) and 吊打 ran over the 100-character 2-char cap (`CAP_TWO_CHAR`). The retry prompt asks for 80 characters, 80% of the cap.
- **Process trap:** the over-cap retry prompts carry the same `Word:` header as the validator prompts. Answering by word wrote `{"accept": true}` onto three writer retries ("unparseable judge verdict"). I fixed it by answering those retries by promptId.
