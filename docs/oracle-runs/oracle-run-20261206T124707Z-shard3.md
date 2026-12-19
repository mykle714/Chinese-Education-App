# Oracle run 20261206T124707Z (shard 3/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-06 12:47Z → ~13:25Z | 82% → 82% (82.2) | 1 | none |

**Ended by:** convergence. The planner re-run over the batch returned 0 prompts across 0 scripts. This was a single-round invocation.

## Backup
`server/backups/det-20261206T124716Z-20261206T124707Z-shard3-new.sql.gz`. It has already been pruned by a later shard's backup (KEEP=1 is shared). A copy is at `/tmp/s34/det-20261206T124716Z-20261206T124707Z-shard3-new.sql.gz`.
Restore: `gunzip -c <file> | psql -h 127.0.0.1 -U cow_user -d cow_db`

## Words promoted (25/25, none rejected)
一中原则 (363, L6); 不透水 (2899, L5); 乱掉 (4523, L4); 亚父 (5227, L6); 人尖儿 (5715, L6); 以身作则 (6515, L5); 佛口蛇心 (7343, L6); 起床号 (103435, L6); 农艺 (105883, L6); 造型艺术 (106903, L6); 游艺会 (107363, L6); 金城汤池 (110063, L6); 镇静药 (111447, L5); 双人床 (114971, L3); 云液 (115635, L6); 静 (116663, L3); 静力学 (116667, L6); 静坐不动 (116671, L5); 静心 (116683, L5); 静脉吸毒 (116695, L6); 静养 (116703, L5); 养鱼池 (118887, L5); 高扬 (120615, L6); 鱼池 (121283, L5); 龙床 (123807, L6)

Corpus after the round: 41,165 discoverable out of 114,701 zh rows. That count covers every shard, so it moves as other workers promote.

## Content-policy drops
None.

## A1.5 pre-enrichment fixes (rows not yet discoverable)
- 不透水: pinyin corrected.
- 起床号: reading changed to hao4.
- 鱼池: headword lowercased; definitions set to `["fishpond"]`.

## Verification (§5)
| Check | Result |
|---|---|
| Validator guard (approved/flagged rows touched since run start) | 0 |
| Discoverable rows without a level in 1–6 (corpus-wide) | 0 |
| Batch rows discoverable | 25/25 |
| Batch rows missing POS, long definition, sentences or frequency | 0 |
| Batch rows missing a breakdown | 1: 静, a single character, so a NULL breakdown is expected |
| Batch rows carrying the oracle mark in enrichmentLog | 25/25 |
| Breakdown-sense orphans (verify query, corpus-wide) | 0 |

## Per script
- **Converged without incident:** numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, long-definitions and longdef-citations. longdef-citations had 0 prompts; apply stamped it.
- **cluster-definitions:** done for all 25 words. Three CLUSTER REVIEW flags:
  - 亚父 is an honorific noun.
  - 静: the quiet and still senses were merged.
  - 静脉吸毒: the source glosses say "intravenous drug" but mean intravenous drug *use*. The definitions should be reviewed.
- **SENSE RENAMED 静:** three clusters were merged into "quiet / still". The carry-forward updated 32 sentence tags (18 rows) and 25 breakdown rows. The orphan count afterwards is 0, and there was no `⚠ SENSE SPLIT`.
- **example-sentences:** sentences stored for all 25 words (21, then 4 more).
  - The native reviewer rejected sentences for 人尖儿, 双人床, 高扬 and 静心. All four were rewritten and accepted.
  - The seg-audit raised these exceptions: 成了 (in 金城汤池's sentence), 一个 (in 第一个), 的话 (in 亚父的话), 什么的 (in 干什么的).
  - Segmenter quirk: in 亚父's sentence "项羽把范增尊为亚父", the name 范增 was split into 范 + 增. It was labelled as given. The name should be a single segment, so this needs a follow-up.
- **classifier:** 25 rows; 11 words got a classifier:

  | Word | Classifier |
  |---|---|
  | 亚父 | 位 |
  | 人尖儿 | 个 |
  | 起床号 | 声 |
  | 造型艺术 | 门/种 |
  | 游艺会 | 场/次 |
  | 镇静药 | 片/粒/种 |
  | 双人床 | 张 |
  | 静力学 | 门 |
  | 养鱼池 | 个/口 |
  | 鱼池 | 个/口 |
  | 龙床 | 张 |

  Every other word got `[]`.
- **breakdown-senses:** 24/24. These review notes were raised:
  - 中 in 一中原则 abbreviates 中国; "middle / center" was used.
  - 原 in 原则: no "principle" sense exists, so the nearest was used.
  - 术 in 艺术: only "technique, method" was available.
  - 游 in 游艺: "to travel / roam" was used for "play".
  - 吸 in 吸毒: "inhale" was used, though here it means drug-taking by injection.
  - 养 in 静养: "nurse one's health" has no matching sense, so "to support / provide for" was used. 养 needs a "nourish / recuperate" cluster.
- **breakdown-elaboration:** 24 rows; 15 notes, 9 null.
  - No note for the transparent words 不透水, 乱掉, 农艺, 双人床, 静坐不动, 养鱼池 and 鱼池.
  - I rejected 镇静药 (restates_definition) and 高扬 (invented_imagery/restates_definition), and each was repaired to null.
- **superposition-groups:** 3 characters needed grouping:
  - 尖: 小 | 大
  - 掉: 扌 | ⺊ | 日 | 十
  - 蛇: 中 | the tick and dot | 宀 | 匕. 虫 was split along its sub-components because it is too big.

  24/24 words are complete.
