# Oracle run 20261209T064619Z — shard 1/4, zh NEW

- **Role / scope:** NEW worker, zh only, `--shard=1/4`; `--discoverable` not run (another worker owns it).
- **Backup:** `server/backups/det-20261209T061719Z-shard1-r0617d9.sql.gz` (may be pruned by a later shard's backup — KEEP=1 is shared across shards).
- **Batch (24):** 拖地, 拖布, 拖把, 拖放, 拖移, 拖船, 拖车头, 拖长, 拼刺, 拼合, 拼单, 拼婚, 拼成, 拼板玩具, 拼死拼活, 拼火, 拼盘, 拼读, 拼错, 拼餐, 收汇, 文昌市, 文辞, 新昌县.
- **Result:** the full manifest was enriched. Planner re-run over the batch: **0 prompts across 0 scripts**. `promote-discoverable.js --apply`: **24/24 promoted** (all difficulty 6), 0 not ready.
- **Usage at close:** weekly_all 60% (59.7). five_hour not reported.
- **Content-policy drops:** none.

## §5 verification
- 24/24 discoverable.
- 0 rows have a null field in partsOfSpeech, longDefinition, exampleSentences, frequencyScore, breakdown, classifier or difficulty.
- 0 approved or flagged validations had their row re-run since the round started.
- 0 discoverable rows without a difficulty in 1–6.
- The corpus-wide orphaned breakdown-sense count is 0, so it did not rise.

## Step notes
- **Steps run:** word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions (24/24; the strict reviewer accepted all), longdef-citations (0 prompts; stamped), example-sentences, classifier, breakdown-senses, breakdown-elaboration, superposition-groups (0 prompts; all 34 characters already current; stamped).
- **Cluster definitions:** short glosses were added for 拼错, 拖船 and 拖地.
- **Example sentences:** 24/24, 3 each, and all passed the reviewer.
  - Seg-audit flagged 了债, 换新, 家的, 得很, 雨天, 较好 and 完了. Each one was re-segmented and confirmed.
  - 7 segment exceptions are stored across 72 sentences.
- **Classifier:** 6 words got a classifier, and the other 18 got none:
  - 拖布 把
  - 拖把 把
  - 拖船 艘/条
  - 拖车头 辆
  - 拼板玩具 套/副
  - 拼盘 份/个
- **Breakdown senses:** 24/24. Review notes went on:
  - 拖车头 头: "top / end / beginning" was chosen, because 车头 is the front of the vehicle.
  - 拼火 火: "ammunition, ordnance" was the closest candidate for "firing".
  - 文昌市 文: a place name; "culture" was chosen.
  - 拖地 拖: the "mop" sense was chosen; the word's "trail on the ground" sense is secondary.
- **Breakdown elaboration:** 11 `image` notes, which the validator accepted 11/11:
  - 拖布, 拖把, 拖车头, 拼刺, 拼单, 拼板玩具, 拼死拼活, 拼火, 拼盘, 拼读, 收汇.
  - The other 13 got no note. That includes both place names: no origin was invented for 文昌 or 新昌.

## Flags for a human
- **⚠ CLUSTER REVIEW, 拖船:** "tugboat" and "boat towed by a tugboat" are opposite referents but sit under one headword. Check the cluster split.
- **⚠ CLUSTER REVIEW, 文辞:** check where the bare "writing" gloss was placed among the clusters.
- **Example sentence:** 茶园 is segmented as 茶 + 园. It is not in det as a headword (gsa split).
- **Oracle disclosure:** every answer and every review in this round was authored by the same model (inherent to oracle mode).
