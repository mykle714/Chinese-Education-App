# Oracle run 20261206T034717Z (shard 3/4, worker role NEW, zh only)

- **Scope:** one §3b `--new` batch of 25 zh rows (`--shard=3/4`). Refresh scope (`--discoverable`) skipped; another worker owns it.
- **Backup:** `/tmp/s34/det-20261206T034721Z-20261206T034717Z-shard3-new.sql.gz`. It was copied out of `server/backups/` because the shared KEEP=1 prune deletes it there.
- **Batch:** 重创, 开封府, 开拍, 阿森松岛, 零下, 零嘴, 零工经济, 零族, 零时, 零用钱, 零落, 零起点, 零零星星, 零点五, 电线杆, 青森, 高亮, 高风亮节, 麻麻亮, 黑森森, 龙舌兰酒, 一审, 三炮, 下定决心, 不久
- **Result:** all 25 promoted to `discoverable` (difficulty 3–6). Converged: the planner re-run over the batch reports 0 prompts across 0 scripts. Corpus: 40,345 zh discoverable. That is a moving subset and includes other shards' promotions.
- **Content-policy drops:** none.
- **§5 checks:**
  - All 25 rows have partsOfSpeech, longDefinition, exampleSentences, frequencyScore, breakdown and difficulty.
  - 0 discoverable rows are missing a level.
  - No validator-protected field was touched.
  - Breakdown-sense orphans across the corpus: 0.
  - weekly_all was 74% at round end (resets 2026-12-07T01:00Z).

## Scripts run (manifest order)
- The full zh manifest through example-sentences. Citations had 0 prompts; apply was run to stamp the rows.
- breakdown-senses (23 rows; the other 2 needed no prompt).
- breakdown-elaboration: 19 notes and 6 null (三炮, 不久, 开封府, 零下, 零点五, 麻麻亮). The validator accepted all 19.
- superposition-groups: 3 characters authored (决, 审, 炮). 审's long central vertical is a forced lone tile.
- classifier: 5 words got a classifier, 20 did not.

## Review notes
- **Clusters:**
  - 开拍 has 3 senses: start filming, start the bidding, and start a trading session.
  - 零落 includes the literary "withered and fallen" sense.
  - CLUSTER REVIEW notes were left on 三炮, 零零星星, 电线杆 and 麻麻亮.
- **Example sentences:**
  - Seg-audit splits: 地下 (sentence 1), 花都 (sentence 2), and 坏了, 总有, 历史上 (sentence 3).
  - Not fixable: in one sentence, 河南 was segmented as 河/南 and 哈尔滨 as 哈/尔/滨. Seg-audit can only split segments, not merge them.
    - The pieces were tagged; 哈 and 尔 were left without a sense.
  - The sense was left blank where no candidate fit: 下 (rain or snow falling) and 有了.
- **Breakdown senses:** these are best-guess labels:
  - 松 and 森 in 阿森松岛 (transliteration)
  - 经 and 济 in 零工经济 (from the compound 经济)
  - 族 in 零族 (periodic-table group)
  - 开 and 封 in 开封府 (place name)
  - 麻 in 麻麻亮 (dialect "dim"; weak guess)
- **Classifiers:**

  | Word | Classifier(s) |
  |---|---|
  | 三炮 | 个 |
  | 零嘴 | 种 |
  | 零用钱 | 笔 |
  | 电线杆 | 根 |
  | 龙舌兰酒 | 瓶/杯 |
- **SENSE SPLIT lines:** none.

## Anomalies / design flaws
1. **Corpus-wide `sentenceSenseOrphan` drift** read 37 rows on the re-plan, down from 87 last round. None of those rows are in this batch, so the refresh worker's reconcile is making progress.
2. **The classifier export contained all 25 rows**, although the planner said 16 noun rows. The script applies its own row selection, so that is not a problem.
