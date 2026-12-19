# Oracle run 2026-12-07T11:32:14Z — shard 2/4 (zh, NEW worker)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. `--discoverable` was not run, because another worker owns it.
- **Backup:** `server/backups/det-20261207T113214Z-shard2-new.sql.gz` (54M). KEEP=1 is shared across shards, so a later shard's backup will prune it.
- **Batch (25):** 临写, 舞弄, 花肥, 蒙大拿州, 装神弄鬼, 词典学, 调弄, 长宽, 雅什, 雅诺什, 电棒, 顶拜, 食言而肥, 不划算, 二次革命, 佛卡夏, 传染病, 公益活动, 共同利益, 其乐不穷, 冰染染料, 出示, 划, 划拉, 划船 (the 划/弄/肥 families)
- **Convergence:** re-running the planner over the batch returned **0 prompts across 0 scripts**. Over the round the planner counts went 340 / 14 scripts → 272 → 161 / 7 → 86 / 4 → 0.
- **Promotion:** `promote-discoverable.js --apply` reported Promoted: 25 | Not ready: 0.
- **§5 verification:**
  - All 25 rows are discoverable.
  - 0 rows are missing partsOfSpeech, longDefinition, exampleSentences, frequencyScore, breakdown (multi-char words), difficulty or classifier.
  - Validations overwritten: 0 rows.
  - `discoverable_without_level`: 0.

## Scripts run (planner order, export → author → apply)
| Script | Result |
|---|---|
| A1.5 pinyin check → POS … long-definitions / citations | 25. 食言而肥's long-def was shortened after the length check. 佛卡夏's long-def was regenerated after an `elaborates_regional` rejection. |
| example-sentences | 25. 划 has 4 sentences: after a regen prompt, a noun "stroke" sentence (这个字的最后一划…) was added to the three verb sentences. |
| classifier | 25 stamped. 8 got a classifier: 佛卡夏 块/个 · 传染病 种 · 公益活动 项/次/场 · 冰染染料 种 · 划船 条/艘 · 花肥 种/袋 · 雅什 首 · 电棒 根/支 |
| breakdown-senses | 24 (11 BREAKDOWN SENSE REVIEW notes; see below) |
| breakdown-elaboration | 14 notes, all accepted at review. 10 got no note: 公益活动, 共同利益, 其乐不穷, 出示, 划船, 舞弄, 花肥, 词典学, 调弄, 长宽. 3 are kind sound: 佛卡夏, 蒙大拿州, 雅诺什. 2 are kind origin: 雅什, 食言而肥. |
| superposition-groups | 24/24. Export captured 0 prompts, then apply ran. |

## Review notes / flags for a human
- **Pinyin (A1.5):** cedict capitalized the proper-noun readings and dropped the tone. This was fixed for the batch. Separately, **7 already-discoverable rows** have toneless `numberedPinyin`. They are outside this batch and were not touched.
- **CLUSTER REVIEW:** 花肥, 装神弄鬼, 调弄, 电棒 and **划**. 划 now has 9 clusters; draw (hua4) and transfer/assign were merged. Totals were 6 flagged, 3 tiebreaks and 1 short-gloss review.
- **Re-clustering 划 orphaned breakdown sense labels:** breakdownSenseOrphan drift was 16 rows right after the re-cluster and is **1 row** corpus-wide at round end. That repair belongs to the refresh worker's `--reconcile`.
- **Seg-audit splits (all re-split correctly):** 他用 and 手把 (划拉 s1), 在台 (舞弄 s1), 真是 (其乐不穷 s2), 家人 (两家人, 调弄 s2).
- **BREAKDOWN SENSE REVIEW (weak fits):**
  - The transliterations 佛卡夏, 蒙大拿州 and 雅诺什 got placeholder senses.
  - These characters got nearest-fit labels:
    - 命 in 革命
    - 活/动 in 活动
    - 出 "take out"
    - 划 in 划拉: "scratch" stands in for sweep/scrape
    - 临 "copy a model": no such cluster exists
    - 典 in 词典
    - 什 in 篇什
    - 顶 "crown of the head"
  - Sense gaps worth a cluster: 临 "to copy (calligraphy)", 划 "to scrape together" and 什 "set of ten poems".
- **Tagger choices worth noting:** 划 s2 tags 小心 as an interjection. 划 s4 tags 划 as a noun ("stroke").
- **sentenceSenseOrphan:** 316 corpus-wide at round end. It was 337 at round start and 386 last round, so the refresh worker's reconcile is making progress.
- **Concerns / exclusions:** none added.
