# Oracle run — shard 1/4, zh, NEW (2026-12-05)

- **Role:** NEW (§3b only; `--discoverable` skipped per invocation), `--shard=1/4`, zh only.
- **Run start:** 2026-12-05T01:17:10Z
- **Ended by:** §6c convergence. The planner over this batch's own word list returned 0 prompts / 0 scripts. One round only, per the invocation.
- **Backup:** `server/backups/det-20261205T011710Z-shard1-4.sql.gz`. ⚠ **This file no longer exists.** The shard-2/3 workers' `backup-det.sh` runs (01:32Z, 01:47Z) pruned it under the default `DET_BACKUP_KEEP=1`. The newest surviving pre-image is `det-20261205T013214Z-…-shard2-new.sql.gz`, and it already includes this round's writes. KEEP=1 is unsafe with 4 parallel workers: each worker's pre-image lasts only until the next worker's round starts.
- **Batch (25):** 黄帝内经, 不分胜败, 不败之地, 丹凤眼, 人中龙凤, 倒败, 刺探, 包探, 喉塞音, 喉片, 喉轮, 坐探, 太空探索, 失败主义, 密探, 小混混, 平移, 引爆装置, 战败, 手下败将, 折磨, 探口风, 探奇, 探店, 探月
- **Outcome:** 25/25 promoted (0 not ready). zh discoverable count is now 37,883 / 114,701 (a moving subset).
- **Verification (§5):** 0 null required fields; 0 validator-reviewed rows touched; `discoverable_without_level` = 0.
- **Usage at end:** seven_day 46% (resets 2026-12-07T01:00Z); no session window open.
- **Content-policy drops:** none.

## Promoted (word id level)
不分胜败 2193 6 · 不败之地 2533 6 · 丹凤眼 3877 6 · 人中龙凤 5633 6 · 倒败 8637 6 · 刺探 14173 6 · 包探 15893 6 · 喉塞音 22373 6 · 喉片 22377 5 · 喉轮 22381 6 · 坐探 25173 6 · 太空探索 28925 5 · 失败主义 29077 6 · 密探 32885 6 · 小混混 34373 5 · 平移 37553 6 · 引爆装置 38801 6 · 战败 43697 5 · 手下败将 43997 6 · 折磨 45317 5 · 探口风 47421 6 · 探奇 47425 6 · 探店 47433 5 · 探月 47437 6 · 黄帝内经 122621 6

## Steps
The full zh manifest ran in planner order: numbered-pinyin → dictionary-breakdown → process-definitions-array → parts-of-speech → word-forms → hsk-level → frequency-score → cluster-definitions → long-definitions → longdef-citations → example-sentences → breakdown-senses → breakdown-elaboration → superposition (0 prompts; stamped via apply, 25/25) → classifier on the re-plan.
- **Long-defs:** 包探 needed one opus retry, and the chooser picked opus.
- **Example sentences:** 1 sentence was flagged by the audit and repaired (刺探), then re-accepted. Seg-audit exceptions were stored for 10 tokens across 9 sentences.
- **Breakdown-elaboration:** 13 notes, all accepted by the validator; 12 null.
- **Classifier:** 10 with, 15 without. 丹凤眼 双; 包探/坐探/密探 个/名; 喉塞音 个; 喉片 片/颗; 小混混 个/群; 引爆装置 个/套; 手下败将 个/员; 黄帝内经 部/本.

## For human review
- **⚠ CLUSTER REVIEW 平移 (id 37553):** the everyday "shift sideways" sense was split from the technical geometry noun. These could arguably be one cluster.
- **⚠ BREAKDOWN SENSE REVIEW:** 小混混 tags 小 as "young"; 折磨 tags 折 as "to break / snap" (in 折磨 the sense is closer to "torment").
- **Sense compromise in 探店 sentence #1:** 一家 is really 一 + the classifier 家, but the seg-audit kept it as one token. No 一家 sense fit, so the tag was set to the least-wrong cluster ("a school or group"). The segment needs a re-split.
- **Corpus-wide drift (not this worker's scope):** sentenceSenseOrphan 5 rows, breakdownSenseOrphan 6 rows. The `--discoverable` worker owns the reconcile.
