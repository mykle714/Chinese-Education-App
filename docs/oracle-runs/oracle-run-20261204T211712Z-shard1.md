# Oracle run — shard 1/4, zh, NEW (2026-12-04)

- **Role:** NEW (§3b only; `--discoverable` skipped per invocation), `--shard=1/4`, zh only.
- **Run start:** 2026-12-04T21:17:12Z
- **Backup:** `det-20261204T211714Z-20261204T211712Z-shard1-4.sql.gz` (taken successfully at round start; since rotated out of `server/backups/` by another shard's `DET_BACKUP_KEEP` pruning — no copy retained).
- **Batch (25):** 阿卡迪亚, 陈元光, 陈列台, 陈年, 陈放, 陈木胜, 陈冲, 陈省身, 陈美, 陈词, 陈货, 陈陈相因, 陆, 陆克文, 陆委会, 陆机, 陆海空军, 陆生, 陆良县, 陆贝, 雅人深致, 灵怪, 验伤, 验方, 验票
- **Outcome:** 25/25 promoted. Convergence planner over the batch: 0 prompts / 0 scripts.
- **Verification:** 25/25 rows carry POS, longDefinition, example sentences, definitionClusters, frequencyScore, difficulty; `discoverable_without_level` = 0; validations rows touched = 0; drift probes 0. zh discoverable 37,485 / 114,701 (moving subset).
- **Usage at end:** seven_day 42% (resets 2026-12-07T01:00Z); no session window open.
- **Content-policy drops:** none.

## Steps
numbered-pinyin → dictionary-breakdown → process-definitions-array → parts-of-speech → word-forms → hsk-level → frequency-score → cluster-definitions → long-definitions → longdef-citations (0 prompts) → example-sentences → classifier (4 with / 21 without) → breakdown-senses → breakdown-elaboration (8 drafts; 4 accepted, 4 rejected and repaired to null) → superposition-groups (0 prompts, 24/24 complete).

## For human review
- **Batch composition:** 9 of 25 are proper names (陈元光, 陈木胜, 陈冲, 陈省身, 陈美, 陆克文, 陆机, 阿卡迪亚, 陆良县). The commonness ranking (word scored by its rarest char) lets surname-led names through; consider whether names deserve this priority.
- **A1.5 reading fixes:** 陆 → lu4 (the cedict liu4 "six" banker's form demoted); 阿卡迪亚 → a1 ka3 di2 ya4.
- **CLUSTER REVIEW flags:** 陈年, 陆, 灵怪.
- **Example sentences:** validator rejected 陈词 #1 (unnatural_phrasing → 这些【陈词】大家早就听腻了。, sense "clichéd remarks") and 验票 #2 (translation_mismatch → 上车以前要先【验票】。). Seg-audit splits: 上去 (马上去), 天才 (明天才), 要有. ⚠ 验伤 sentence re-segmented to 明天 + 才能 — 才能 stays glued where it should read 才 + 能 (recurring defect across shards).
- **Classifiers:** 陈列台 个, 陆贝 只, 灵怪 个, 验方 个/张.
- **⚠ BREAKDOWN SENSE REVIEW:** name characters in 阿卡迪亚, 陈元光, 陈木胜, 陈冲, 陈省身, 陈美, 陆克文, 陆机 carry literal senses; also 因 (陈陈相因), 会 (陆委会), 生 (陆生), 良 (陆良县), 致 (雅人深致). Every 陈 component shows the bound-form gloss "to lay out" even where the word uses "old / stale" (陈年, 陈货, 陈词, 陈陈相因) — single-char 陈 is not yet discoverable and has no definitionClusters, so every component falls back to its first gloss. Enrich 陈, then `backfill-breakdown-senses --reconcile`/`--force` on these rows.
- **Elaboration notes written:** 阿卡迪亚 sound, 陆克文 sound (echoes "Kevin Rudd"), 陈陈相因 origin (Shiji granary grain), 雅人深致 origin (Xie An / Book of Songs). Drafts for 陈年, 陈词, 陈货 (sense_correction) and 陆委会 (restates_definition) were rejected and repaired to null.
