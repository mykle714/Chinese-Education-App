# Oracle run 20261207T115058Z (shard 1/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-07 11:17Z → 11:51Z | 11% → 11% (10.8%) | 1 | none |

**Ended by:** convergence. The planner was re-run over this batch's own word list and returned 0 prompts across 0 scripts. No weekly override is set.

## Backup
`server/backups/det-20261207T111714Z-shard1-r1117d7.sql.gz` has **already been pruned** by shard 3's 11:47Z dump (KEEP=1 is shared across shards).

## Words promoted (25/25, none rejected)
左上 (36237, L4); 左思 (36265, L6); 左氏春秋 (36273, L6); 左营区 (36277, L6); 左转 (36289, L3); 左云县 (36297, L6); 巴林左旗 (36605, L6); 广播 (38433, L3); 广播室 (38437, L5); 得益于 (39957, L5); 快锅 (40953, L6); 性传播 (41257, L6); 怀 (43197, L5); 怀化县 (43205, L6); 怀念 (43213, L5); 怀特 (43225, L6); 怀旧 (43233, L6); 怀远县 (43237, L6); 怀集县 (43241, L6); 托木尔峰 (44597, L6); 指示 (46529, L5); 提示 (47877, L5); 播报 (48945, L6); 播州区 (48949, L6); 播放列表 (48953, L4)

After the round the corpus has 42,308 discoverable rows out of 114,701 zh rows. That count covers all shards and is a moving subset.

## Content-policy drops
None. 性传播 ("sexually transmitted") was kept because it is clinical or public-health vocabulary, not explicit content.

## Review flags
- **Clusterer:**
  - `SENSE RENAMED 怀`
  - `⚠ SENSE SPLIT 怀`. The sentences that point at the split label need `backfill-example-sentences.js --reconcile`, which the discoverable worker owns.
- **Cluster review:** 得益于.
- **Short gloss review:** 怀.
- **Long definitions:**
  - The reviewer rejected the drafts for 怀 and 怀特; the opus alternative won the chooser.
  - The 左思 draft was over the cap and was shortened.
- **Example sentences:**
  - The validator flagged one sentence each for 广播 and 性传播, and opus repaired both.
  - 3 segment exceptions were stored:
    - 在内 in the 巴林左旗 sentence
    - 大学生 in 怀念大学生活
    - 知道了 in the 广播 sentence
  - The segmenter also split 广州 into 广|州. Both parts are single characters, so this could not be reported as an exception.
  - Tagger: 一家 has no candidate sense for the classifier reading "a/one", so the closest available sense was picked.
- **Classifier:** 6 nouns got classifiers:
  - 广播室 间/个
  - 快锅 个/口
  - 左氏春秋 部
  - 播放列表 个
  - 指示 项/条
  - 提示 条/个
- **Breakdown senses:** 24 updated. These are best guesses and carry review notes:
  - Transliterations, where no sense applies semantically: 巴林 (巴 got "surname Ba"), 怀特, and 托木尔.
  - Place-name characters.
  - 播放列表: 放 was tagged "to let go"; "to play" would be the truer sense.
- **Breakdown elaboration:** 10 notes kept; the other 15 words got none.
  - Origin notes: 左氏春秋, 左营区 (Koxinga's left camp), 左云县 (named from the merged Zuowei and Yunchuanwei garrisons), 怀远县.
  - Image notes: 广播 (the "broadcast" seed-sowing parallel), 快锅.
  - Sound notes: 怀特, 托木尔峰 (Uyghur "Tömür", iron), 巴林左旗.
  - 巴林左旗 was repaired: the first draft was a sound note that also gave a quoted literal translation, which the rules forbid.
  - 怀化县 was repaired to no note, because its imperial naming motive is not well attested.
- **Superposition:** 0 prompts. All 43 characters were already current, and apply stamped all 24 multi-character rows.

## Verification (§5)
| Check | Result |
|---|---|
| Discoverable rows without a level in 1–6 (corpus-wide) | 0 |
| Batch rows discoverable | 25/25 |
| Batch rows missing partsOfSpeech, longDefinition, exampleSentences, frequencyScore, classifier or difficulty | 0 |
| Batch rows missing breakdown | 0 (怀 is a single character, so breakdown does not apply) |
| Validated or flagged fields on batch rows | 0 |
| Rows with an orphaned breakdown sense (corpus-wide) | 16 |

## Drift
- **sentenceSenseOrphan:** 351 rows corpus-wide. During the round it went 336 → 337 → 351. Most of the rise is probably the 怀 split (怀 is a very common component). Nothing is left in this batch, and this worker does not own the reconcile.
- **breakdownSenseOrphan:** 16 rows corpus-wide. Last round's report showed 0. This batch has no orphans, so the new ones are in rows outside this shard's batch, most likely from the 怀 relabel or from other workers' clustering. It needs `backfill-breakdown-senses.js --reconcile`, which the discoverable worker owns.
