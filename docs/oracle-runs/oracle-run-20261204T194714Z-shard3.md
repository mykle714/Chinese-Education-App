# Oracle run — shard 3/4, zh, NEW (2026-12-04)

- **Role:** NEW (§3b only; `--discoverable` skipped per invocation), `--shard=3/4`, zh only.
- **Run start:** 2026-12-04T19:47:14Z
- **Backup:** `det-20261204T194716Z-shard3-new.sql.gz` (rotated out of `server/backups/` by another shard's `DET_BACKUP_KEEP` pruning; copy kept in `/tmp/s34/`).
- **Batch (25):** 陈设, 陈说, 陈酒, 陈云林, 陆上, 陆地, 陆基, 陆河县, 陆军, 陆运, 雅致, 集注, 面熟, 风致, 马致远, 马陆, 验光师, 验明正身, 验血, 验资, 验电器, 体验, 鬼怪, 三皇五帝, 五帝
- **Outcome:** 25/25 promoted. Convergence planner over the batch: 0 prompts / 0 scripts.
- **Verification:** 25/25 rows carry every required field (POS, longDefinition, ≥3 example sentences, frequencyScore, clusters, classifier on nouns); `discoverable_without_level` = 0; batch orphaned breakdown senses = 0. zh discoverable 37,336 / 114,701 (moving subset).
- **Usage at end:** weekly_all 41%; no session window open.
- **Content-policy drops:** none.

## Steps
numbered-pinyin → dictionary-breakdown → process-definitions-array → parts-of-speech → word-forms → hsk-level → frequency-score → cluster-definitions → long-definitions → longdef-citations → example-sentences 25/25 (陆上 s3 rejected and rewritten) → classifier (10 with / 15 without) → breakdown-senses 20/20 → breakdown-elaboration 25 (5 notes, all accepted by the reviewer; 20 null) → superposition-groups (帝 authored: 亠 / 丷 / 冖 / 巾).

## For human review
- **集注:** the row carries only the "to focus / concentrate" sense. The cedict "collected annotations" sense is missing. ⚠ Its classifier was stored as 部/本, which fits the missing annotations sense rather than the stored verb sense. It should be [] or re-run once the sense is restored. The classifier script has no `--force`, so this needs a human decision.
- **注 still lacks a "pour / concentrate" cluster.** In 集注 it is tagged "to put on record; to register" with a reviewNote. This is the same gap reported in earlier rounds.
- **陈 single-char row still has no `definitionClusters`.** Its breakdown shows "(bound form) to lay out" in 陈酒 (where it means "old / aged") and in 陈云林.
- **Clustering choices:**
  - 陈设: noun/verb split (furnishings freq 3, display 2).
  - 三皇五帝: rulers 3 / historiography 1.
  - 验血: reading kept as xiě (the colloquial reading is xuè).
  - 验明正身 was flagged.
- **Breakdown-sense reviewNotes:**
  - 陈云林, 马致远 and 陆河县: name characters were given their literal senses. 马 has no surname candidate.
  - 验光师: 师 was tagged "teacher / master" with a reviewNote (it means a professional, the "-ist" sense).
  - 皇 shows "surname Huang" in 三皇五帝 (the char has no "sovereign" cluster).
- **Elaboration notes written:**
  - 陈设 image
  - 陈酒 image ("Old wine")
  - 验光师 image
  - 验明正身 origin (identity check before execution)
  - 体验 image ("Body test")
- **Segmentation audit flags:** 说中, 得很 (×2), 个人, 小花, 中的, 才能, 什么的. These segmentation artifacts could not be fixed:
  - 中的 in 传说中的 (tagged as a particle)
  - 小令 split into 小/令
  - 海基 split into 海/基
- **Classifiers:**
  - 陈设 件/套
  - 陈酒 瓶/坛
  - 陆地 块/片
  - 陆军 支
  - 集注 部/本 (see above)
  - 马陆 条/只
  - 验光师 位/名/个
  - 验电器 个/台
  - 体验 次/种
  - 鬼怪 个/只
