# Oracle run 20261207T0847Z (shard 3/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-07 08:47Z → ~09:18Z | 8% → 9% (8.5) | 1 | none |

**Ended by:** the known breakdown-senses stall, not 0/0. The planner re-run over the batch (`--shard=3/4 --words=<batch>`) leaves **1 prompt across 1 script**: `backfill-breakdown-senses --words=拜拜`. This is the same stall as the 06:47Z and 07:47Z rounds: 拜 (id 46178, shard 2) has no `definitionClusters`. `five_hour` read null. No weekly override is set.

## Backup
`server/backups/det-20261207T084712Z-20261207T0847Z-shard3-new.sql.gz`. The server copy was already pruned, because KEEP=1 is shared across shards. A local copy is at `/tmp/s34/det-20261207T084712Z-20261207T0847Z-shard3-new.sql.gz`.

## Words promoted (23/25)
礼拜五 (80223, L3); 礼拜堂 (80227, L5); 积肥 (81151, L6); 结末 (84735, L6); 经典 (85139, L4); 绿肥 (85323, L6); 圣典 (88327, L6); 肉末 (88951, L4); 肥力 (89131, L6); 肥差 (89139, L6); 肥东县 (89143, L6); 肥牛 (89147, L4); 肥美 (89159, L5); 肥头大耳 (89171, L5); 胡弄 (89451, L6); 茶叶末儿 (93031, L6); 转写 (105475, L6); 连写 (106975, L6); 量化宽松 (109975, L6); 铁棒 (111675, L5); 隐写术 (114547, L6); 电视棒 (116039, L5); 面肥 (116927, L6)

**Not promoted:**
- 拜拜 (46195): blocked only by `backfill-breakdown-senses`, as in the last two rounds.
- 肉棒: dropped for content policy (see below).

Corpus after the round: 42,108 discoverable out of 114,701 zh rows. That count covers every shard, and it is a moving subset of the corpus.

## Content-policy drops
- **肉棒**: the batch included it, and it is an explicit-sexual term. It was dropped before enrichment, added to `server/scripts/backfill/shared/oracle-excluded-words.json`, and logged in `server/logs/oracle-concerns.md`.

## Steps run
numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions, longdef-citations (nothing to translate), example-sentences, classifier, breakdown-senses, breakdown-elaboration, superposition-groups (0 prompts, applied; all 41 characters already current).

- **A1.5 reading check:** fixed 肉末 (88951) to `ròu mò`.
- **Example sentences:** 23/23 written, and the reviewer accepted every sentence.
  - Segmentation audit splits:
    - Sentence 1: 在地 (绿肥), 离合 (肥东县), 多年 (肥力).
    - Sentence 2: 得很 (肥东县).
    - Sentence 3: 多年 (礼拜堂), 不觉 (结末), 都会 (经典), 他用 (胡弄), 知道了 (肥力).
  - Re-planning surfaced a `sentenceSenseOrphan` on 肉末. One of its sentences tagged 再 with the stale label "then; not until then". It was reconciled (`--reconcile`) to "then (afterwards)".
- **Classifier:** 7 rows got classifiers and 16 got []:
  - 圣典 部/本
  - 电视棒 个/根
  - 礼拜堂 座/间
  - 经典 部/本
  - 肥差 份/个
  - 肥牛 盘/份
  - 铁棒 根/条
- **Breakdown notes:** 17 drafted and 6 written as no note.
  - 5 drafts were rejected:
    - 礼拜五: the literal translation added "day".
    - 肥东县: the naming history was wrong.
    - 量化宽松: the description of QE was wrong.
    - 连写 and 电视棒: the note only restated the definition.
  - All five were repaired. 连写 and 电视棒 now have no note.

## Verification (§5)
| Check | Result |
|---|---|
| Discoverable rows without a level in 1–6 (corpus-wide) | 0 |
| Batch rows discoverable | 23/24 in scope (拜拜 blocked) |
| Batch rows missing POS, long definition, sentences, frequency or breakdown | 1 (拜拜, not discoverable) |
| Reviewed (approve/flag) rows whose sentences moved since the run started | 0 |
| Rows with orphaned breakdown senses (corpus-wide) | **2** (0 last round) — not from this batch, see below |
| Planner over the batch | 1 prompt / 1 script (the 拜拜 stall) |

## ⚠ Data issues (not fixed)
- **New breakdown-sense orphans from a 再 re-clustering.** Another shard re-clustered 再 between rounds. As a result:
  - 再不然 (12273) still points at "then; not until then".
  - 再好不过 (12281) still points at "(before an adjective) more; further".
  - The planner's `breakdownSenseOrphan` probe sees both rows. They are outside this shard's batch, so a discoverable worker should run `backfill-breakdown-senses --reconcile --words=再不然,再好不过`.
  - The same re-clustering produced the 肉末 sentence orphan. The planner also reports **429 `sentenceSenseOrphan` rows corpus-wide**, so a `--reconcile` pass is needed for those as well.
- **拜 (id 46178) has no `definitionClusters`**, so 拜拜 stays unstampable.
- **肥东县 sentence 1:**
  - The segmentation split 离合 into 离 and 合, so 合 and 肥 (from 合肥) are tagged as separate segments.
  - Neither has a fitting sense: 合 was tagged "to join / combine" and 肥 "fat (of a person or animal)" as a best effort.
  - The split itself came from the audit, which correctly rejected 离合.
- **礼拜五's numberedPinyin** was stored capitalized as `Li3 …`.
- **拜拜's long definition** repeats "for good".
- **Breakdown-senses review notes** (best-effort picks):
  - 肥差: 差 is read chāi "errand", which none of 差's clusters covers, so "different" is a placeholder. 肥 was tagged "to become rich by illegal means".
  - 肥东县: 肥 is a toponym from 合肥, tagged "fat".
  - 结末: 结 was tagged "to settle, check out".
  - 转写: 转 was tagged "to turn / change direction".
  - 面肥: 肥 was tagged "fertilizer" (metaphorical).
  - 肥美: 肥 was tagged "fertile".
- **Clusterer review flags:**
  - 3 clusters were flagged for review.
  - 5 short lead glosses were flagged.
  - Multi-cluster words: 结末, 经典, 肥美, 胡弄, 转写, 连写, 面肥.
