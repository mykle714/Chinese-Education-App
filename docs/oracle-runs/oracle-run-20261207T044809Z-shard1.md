# Oracle run 20261207T044809Z (shard 1/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-07 04:17Z → 04:50Z | 3% → 4% | 1 | none |

**Ended by:** convergence. The planner re-run over the batch returned 0 prompts across 0 scripts. `five_hour` read null. No weekly override is set.

## Backup
`server/backups/det-20261207T041712Z-shard1-r0417.sql.gz`. **Already pruned** by a later shard's dump (KEEP=1 is shared across shards).

## Words promoted (25/25, none rejected)
一把死拿 (597, L6); 一级棒 (797, L4); 下拜 (1937, L6); 世纪末年 (3061, L5); 乱写 (4517, L4); 什 (5985, L2); 什器 (5989, L6); 佛典 (7341, L6); 做礼拜 (9189, L5); 仪典 (10089, L6); 典故 (12209, L5); 典章 (12213, L6); 典质 (12217, L6); 南方周末 (17013, L6); 印古什 (17469, L6); 古典文学 (18749, L5); 古典音乐 (18753, L4); 合肥市 (19713, L6); 吊审 (19849, L6); 吊床 (19853, L5); 预防性 (117637, L5); 预防针 (117641, L4); 高祖父 (120713, L6); 黄父鬼 (122673, L6); 龙蛇混杂 (123865, L6)

Corpus after the round: 41,665 discoverable out of 114,701 zh rows. That count covers every shard, and it is a moving subset of the corpus.

## Content-policy drops
None.

## Verification (§5)
| Check | Result |
|---|---|
| Discoverable rows without a level in 1–6 (corpus-wide) | 0 |
| Batch rows discoverable | 25/25 |
| Batch rows missing POS, long definition, sentences, frequency, classifier or difficulty | 0 |
| Batch rows with null `breakdown` | 1 (什, a single character; the breakdown step does not apply) |
| Reviewed (approve/flag) rows whose sentences moved since the run started | 0 |
| Rows with orphaned breakdown senses (corpus-wide) | 0 (flat) |
| Planner over the batch | 0 prompts / 0 scripts |

## ⚠ Data issues (not fixed)
- **⚠ CLUSTER REVIEW (5):**
  - 乱写: "scribble" is split from "write without basis"; these could be one sense.
  - 什: the shen2 "what" sense is bound inside 什么; the shi2 senses are bound or literary.
  - 典故: "the story behind something" is split from "literary allusion"; these could merge.
  - 典章: the source glosses are cryptic; the adjectival gloss "institutional" sits in the noun cluster.
  - 龙蛇混杂: the literal gloss is kept with the figurative one. The POS is adjective, though "motley crowd" reads as a noun.
- **SHORT GLOSS REVIEW:**
  - 乱写 → "to write carelessly"
  - 典故 → "backstory"
- **Missing breakdown senses.** No candidate fit, so the closest label was forced:
  - 乐 has no "music" (yue4) sense (古典音乐). Tagged "happy / cheerful".
  - 故 has no "old story" sense (典故). Tagged "incident / happening".
  - 做 has no "attend / perform (a service)" sense (做礼拜). Tagged "to hold (an event)".
- **Transliterations and proper names tagged with arbitrary senses:**
  - 印古什: 印 is tagged "to print" and 什 "assorted".
  - 合肥市: 合 and 肥.
  - 黄父鬼: 黄.
- **Example-sentence segment exceptions (stored):**
  - 个人 inside 他这个人
  - 听清 inside 听清楚
  - 家的 inside 搬家的时候
  - 说中 inside 传说中
  - 不太好 inside 不太好懂
  - 查清 inside 调查清楚
  - 真是
  - 过人 inside 给过人药方
- **The segmenter splits 什一税** into 什/一/税. I left the segmentation alone.
- **Rewrites after review:**
  - 吊审 sentence 0 was rejected for unnatural phrasing. It became 法院今天把那个犯人【吊审】了。
  - 龙蛇混杂 sentence 0 was rejected for a translation mismatch. Its English was fixed.

## Breakdown elaboration
- 10 notes kept, each accepted by the validator:
  - 一把死拿 (image)
  - 一级棒 (sound)
  - 做礼拜 (image)
  - 典故 (image)
  - 印古什 (sound)
  - 合肥市 (origin: the Fei River confluence)
  - 预防针 (image)
  - 高祖父 (image)
  - 黄父鬼 (origin, stated as legend)
  - 龙蛇混杂 (image)
- 一级棒's first draft was rejected for giving a literal translation in a sound note. The retry dropped it.
- The others have no note. 吊审 has no note because the origin of 吊 there ("to summon") is uncertain.

## Classifiers
- 佛典: 部, 本
- 什器: 件
- 仪典: 场
- 吊床: 张
- 预防针: 针
- 高祖父: 位
- All other rows: [].

## Superposition
- 吊 (口 / 巾)
- 拜 (手 / 手)
- 棒 (木 / two top bars / 大 / bottom 干 block)
