# Oracle run — shard 3/4, zh, NEW (2026-12-04)

- **Role:** NEW (§3b only; `--discoverable` skipped per invocation), `--shard=3/4`, zh only.
- **Run start:** 2026-12-04T20:47:14Z
- **Backup:** `det-20261204T204714Z-shard3-new.sql.gz` (rotated out of `server/backups/` by another shard's `DET_BACKUP_KEEP` pruning; copy kept in `/tmp/s34/`).
- **Batch (25):** 报效, 大帝, 大英帝国, 天帝, 失效日期, 奇效, 帝京, 帝制, 帝国, 弹跳板, 成效, 效价能, 效法, 时效性, 暴跳如雷, 有效, 有效期, 氧效应, 波比跳, 浮世, 浮出, 浮想, 浮标, 浮游生物, 浮石
- **Outcome:** 25/25 promoted. Convergence planner over the batch: 0 prompts / 0 scripts.
- **Verification:** 25/25 rows carry every required field (POS, longDefinition, example sentences, frequencyScore, breakdown, classifier, difficulty); `discoverable_without_level` = 0; reviewed rows touched = 0; corpus orphaned breakdown senses = 0. zh discoverable 37,435 (moving subset).
- **Usage at end:** seven_day 42%; no session window open.
- **Content-policy drops:** none.

## Steps
numbered-pinyin → dictionary-breakdown → process-definitions-array → parts-of-speech → word-forms → hsk-level → frequency-score → cluster-definitions 25 (multi-cluster: 大帝, 有效, 浮想) → long-definitions 25 (帝京 rejected for comments_on_register; retry won) → longdef-citations (0 prompts) → example-sentences 25 (有效期 #1 translation_mismatch and 浮想 #1 unnatural, both rewritten) → breakdown-senses 23 → breakdown-elaboration 25 (7 notes kept, 18 null; 报效 and 效法 drafts rejected by the reviewer and repaired to null) → superposition-groups (效: 亠 / 八 / 乂 / 攵; 浮: 氵 / 爫 / 子) → classifier (4 with / 21 without).

## For human review
- **CLUSTER REVIEW flags:** 帝国 ("imperial" kept inside the "empire" cluster); 效价能 (potency and titer kept together).
- **⚠ BREAKDOWN SENSE REVIEW 波比跳:** 波/比 are a transliteration of "burpee"; they were tagged with literal senses (wave / compare). Review note also on 效价能's 价.
- **Elaboration notes written:** 大英帝国 image ("Great English empire"), 失效日期 image, 暴跳如雷 image, 波比跳 sound (波比 = "burpee" + 跳 "jump"), 浮世 image ("Floating world", Buddhist transience), 浮想 image, 浮石 image.
- **Segmentation audit:** offenders flagged were 一二, 大一, 成了, 得了, 好多, 他用, 米高, 有了, 经过, 多年, 才能 (11 tokens on 11 of 69 sentences). Possible miss: 才能 in 效价能 sentence 1 ("才能决定") was answered `[]`.
- **Classifiers:** 弹跳板 块, 浮标 个, 浮石 块, 波比跳 个.
