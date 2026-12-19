# Oracle run 20261206T024717Z (shard 3/4, worker role NEW, zh only)

- **Scope:** one §3b `--new` batch of 25 zh rows (`--shard=3/4`). Refresh scope (`--discoverable`) skipped; another worker owns it.
- **Backup:** `/tmp/s34/det-20261206T024717Z-20261206T024717Z-shard3-new.sql.gz`. It was copied out of `server/backups/` because the shared KEEP=1 prune deletes it there.
- **Batch:** 白腰文鸟, 眼前一亮, 蒙蒙亮, 节拍, 绝对零度, 线杆, 县政府, 总杆赛, 背城借一, 腰包, 腰带, 腰果鸡丁, 腰间, 临时政府, 自拍杆, 舌下, 舌乳头, 舌根, 舌面, 草创, 调嘴学舌, 变速杆, 费口舌, 军团杆菌, 轻嘴薄舌
- **Result:** all 25 promoted to `discoverable` (difficulty 4–6). Converged: the planner re-run over the batch reports 0 prompts across 0 scripts. Corpus: 40,270 zh discoverable. That is a moving subset and includes other shards' promotions.
- **Content-policy drops:** none.
- **§5 checks:**
  - All 25 rows have partsOfSpeech, longDefinition, exampleSentences, frequencyScore, breakdown and difficulty.
  - 0 discoverable rows are missing a level.
  - No validator-protected field was touched.
  - Breakdown-sense orphans across the corpus: 0.
  - weekly_all was 73% at round end.

## Scripts run (manifest order)
- The full zh manifest through example-sentences.
- breakdown-senses (25 rows).
- breakdown-elaboration: 17 notes and 8 null. The validator accepted 15. It rejected 2 as `restates_definition` (线杆, 舌根); both were repaired to null.
- superposition-groups: 0 prompts to author. Apply was run to stamp the rows, and all 25 are complete.
- classifier: 8 words got a classifier, 17 did not.

## Review notes
- **Clusters:**
  - 腰包 has 2 senses: purse (figurative) first, then waist pack.
  - 舌根 has 2 senses: back of the tongue, and dorsal (phonetics).
  - 舌面 has 2 senses: blade of the tongue, and laminal (phonetics).
  - Every other word has a single sense.
  - CLUSTER REVIEW notes were left on 蒙蒙亮 (POS), 舌下, 舌乳头, 舌根, 舌面, 费口舌 and 轻嘴薄舌.
- **Long definitions:**
  - The first draft for 白腰文鸟 was 201 characters, over the cap. The retry was 179.
  - 舌根 no longer repeats the tongue-map myth.
- **Example sentences:**
  - One 费口舌 sentence split the headword, so it was replaced.
  - Seg-audit splits: 头上 (in 舌头上), 会长 (可能会长), 罪人 (得罪人), 一二 (一九一二年), 成了 (组成了), 看清 (看清楚), 才能 (才能防止).
- **Breakdown senses:** these are best-guess labels:
  - 文 in 白腰文鸟
  - 一 in 眼前一亮
  - 蒙 in 蒙蒙亮
  - 节 in 节拍
  - 对 in 绝对零度
  - 背 in 背城借一
  - 临 in 临时政府
  - 头 in 舌乳头
  - 团 in 军团杆菌
- **Classifiers:**

  | Word | Classifier(s) |
  |---|---|
  | 白腰文鸟 | 只 |
  | 线杆 | 根 |
  | 总杆赛 | 场 |
  | 腰包 | 个 |
  | 腰带 | 条/根 |
  | 腰果鸡丁 | 份/盘/道 |
  | 自拍杆 | 根 |
  | 变速杆 | 根 |
- **SENSE SPLIT lines:** none.

## Anomalies / design flaws
1. **Corpus-wide `sentenceSenseOrphan` drift** read 87 rows on the planner re-runs this round, down from 137 last round. None of those rows are in this batch, so the refresh worker's reconcile appears to be making progress. This NEW-role worker does not run `--reconcile`.
2. **The classifier export contained all 25 rows**, although the planner said 18 noun rows. The script applies its own row selection, so that is not a problem: 17 rows were stored with an empty classifier.
