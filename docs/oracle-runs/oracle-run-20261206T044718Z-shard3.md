# Oracle run 20261206T044718Z (shard 3/4, worker role NEW, zh only)

- **Scope:** one §3b `--new` batch of 25 zh rows (`--shard=3/4`). Refresh scope (`--discoverable`) skipped; another worker owns it.
- **Backup:** `/tmp/s34/det-20261206T044722Z-20261206T044718Z-shard3-new.sql.gz`. It was copied out of `server/backups/` because the shared KEEP=1 prune deletes it there.
- **Batch:** 不止, 久, 久病, 久经, 低音炮, 修整, 先决条件, 受审, 地久天长, 多数决, 大炮, 审问, 审度, 审查, 审结, 审美眼光, 审计长, 审读, 对决, 山炮, 底止, 引决, 复审, 打横炮, 持久战
- **Result:** all 25 promoted to `discoverable` (difficulty 5–6 for most). Converged: the planner re-run over the batch reports 0 prompts across 0 scripts. Corpus: 40,420 zh discoverable. That is a moving subset and includes other shards' promotions.
- **Content-policy drops:** none. 引决 ("to commit suicide", a historical/literary term) is dictionary content, not a slur or explicit material, so it was kept.
- **§5 checks:**
  - All 25 rows have partsOfSpeech, longDefinition, exampleSentences and frequencyScore. 24 have breakdown; 久 is single-character, so `dictionary-breakdown` does not apply.
  - 0 discoverable rows are missing a level.
  - No validator-protected field was touched.
  - Breakdown-sense orphans across the corpus: 0.
  - weekly_all was 74% at round end (resets 2026-12-07T01:00Z).

## Scripts run (manifest order)
- The full zh manifest through example-sentences.
  - Long-definitions: 25/25. Two opus retries (久病's verb definition ran past the length cap; 引决's definition included register commentary). The adjudicator picked the compliant retry both times.
  - Citations had 0 prompts; apply was run to stamp the rows.
  - Example sentences: 25/25. The audit rejected one sentence, 久经 #2 (这种老方法久经使用, unnatural). The opus repair 这位老船长【久经】风浪，什么天气都不怕。 was accepted.
- classifier: 7 words got a classifier, 18 did not.
- breakdown-senses: 22 rows; the other 3 needed no prompt.
- breakdown-elaboration: 7 notes and 17 null. The validator rejected 山炮 ("Mountain cannon" only restated "mountain gun"); its repair was null.
- superposition-groups: 1 character authored (整): 木 frame, 口, 攵, then 正 split into top bar + ⺊ and left post + base.

## Review notes
- **Clusters:**
  - 不止, 修整, 大炮, 审查, 山炮 and 复审 each split into two senses.
  - CLUSTER REVIEW notes were left on 不止, 久病, 地久天长 and 山炮.
- **Example sentences:**
  - Seg-audit splits: 好多, 古城, 真是 (sentence 1), 就是 (sentence 2), and 才能 in 怎样才能提高… (sentence 3; it is 才 + 能 there, not 才能 "talent").
  - 历史上 and 这位 were accepted as single segments.
- **Breakdown senses:** these are best-guess labels:
  - 修 in 修整 ("to trim" → "to repair")
  - 受 in 受审 ("to suffer / endure")
  - 地 in 地久天长 ("the ground, soil" for "earth")
  - 结 in 审结 ("to settle, check out")
  - 光 in 审美眼光
  - 底 in 底止
  - 引 in 引决 (classical "take up a blade"; flagged by BREAKDOWN SENSE REVIEW)
  - 横 in 打横炮 (flagged by BREAKDOWN SENSE REVIEW)
- **Elaboration notes:**
  - 地久天长 is an origin note citing Laozi (Daodejing ch. 7, 天长地久).
  - 引决 got no note, because the 引 reading is uncertain and the rules forbid guessing at an origin.
- **Classifiers:**

  | Word | Classifier(s) |
  |---|---|
  | 低音炮 | 个/台 |
  | 先决条件 | 个 |
  | 大炮 | 门/尊 |
  | 审计长 | 位/名 |
  | 对决 | 场 |
  | 山炮 | 门 |
  | 持久战 | 场 |
- **SENSE SPLIT lines:** none.

## Anomalies / design flaws
1. **受审's pinyin is wrong** in det: it reads "shoù shěn" (misplaced tone mark; should be "shòu shěn"). It showed up in the classifier and breakdown prompts. No step in the manifest fixes pinyin, so it is unfixed.
2. **Corpus-wide `sentenceSenseOrphan` drift was not re-measured.** The planner prints the corpus-wide figure only when the batch itself has drift, and this batch had none. The last reading was 37, at the end of the previous round. The only way to re-measure is `--discoverable`, which this NEW worker may not run.
