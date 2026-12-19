# Oracle run 20261206T004717Z (shard 3/4, worker role NEW, zh only)

- **Scope:** one §3b `--new` batch of 25 zh rows (`--shard=3/4`). Refresh scope (`--discoverable`) skipped — owned by another worker.
- **Backup:** `server/backups/det-20261206T004717Z-20261206T004717Z-shard3-new.sql.gz` (51M) was taken before any write, but had already been pruned by another shard's backup (KEEP=1 is shared across shards) before it could be copied to `/tmp/s34`.
- **Batch:** 创办者, 创造性, 动态清零, 原创, 国民政府, 地面零点, 城府, 外借, 外激素, 天府, 学府, 实拍, 尼克森, 山腰, 市府, 府第, 府谷县, 张口结舌, 急拍拍, 性激素, 恶舌, 应激源, 拍戏, 拍案, 拍发
- **Result:** all 25 promoted to `discoverable` (difficulty 5–6). Converged: planner over the batch reports 0 prompts across 0 scripts. Corpus: 40,120 zh discoverable (moving subset).
- **Content-policy drops:** none.
- **§5:** 0 discoverable rows without a level; no validations touched (latest `createdAt` 2026-07-25); orphan drift fell (sentenceSenseOrphan 235 → 186, breakdownSenseOrphan 2 → 1). weekly_all 71%.

## Scripts run (manifest order)
numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions (25 accepted), longdef-citations (0 prompts), example-sentences, breakdown-senses, breakdown-elaboration (10 notes, 15 null; all 10 validator-accepted), superposition-groups (0 to author; 46 characters current), classifier (unblocked on re-plan; 6 with a classifier, 19 without).

## Review notes
- **Clusters:** two-sense words are 外借 (lend out / borrow) and 拍案 (slap the table / "astonishing!"); the rest are single-sense. Review notes on 地面零点 and 城府.
- **Example sentences — seg-audit splits:** 击中, 个人, 得很, 中的, 都会. Splitting 袭 / 击中 re-segmented to 袭击 / 中.
- **Unfixable splits** (need a merge, which seg-audit cannot do; pieces were tagged): 二 / 十五, 成 / 都, 第三十 / 七, 内 / 蒙古, 四 / 川. Final apply: 5 segment exceptions on 5 of 72 audited sentences.
- **Breakdown senses:** review notes on 城府, 天府, 学府, 尼克森 (克 purely phonetic), 府谷县, 急拍拍, 拍发.
- **Breakdown elaboration:** 尼克森 is a sound note (transliteration of "Nixon"); 地面零点 is described as a calque of "ground zero".
- **Classifiers:** 创办者 位/个, 学府 所/座, 府第 座/处, 外激素 种, 性激素 种, 应激源 种/个.
- **SENSE SPLIT lines:** none.

## Anomalies / design flaws
1. **The 创 wrong-sense gloss continues** (see run 20261205T234719Z): 创 (id 14710) is still not discoverable and has no `definitionClusters`, so 创办者 / 创造性 / 原创 show 创 = "(bound form) a wound" in the breakdown. This resolves once 创 is enriched and breakdown-senses `--reconcile` runs. Component-first ordering in the `--new` planner would avoid it.
2. **The run's own backup did not survive** to the end of the round (shared KEEP=1 prune). Each shard should keep its own backup, or the backup script should prune per label.
