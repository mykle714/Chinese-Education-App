# Oracle run — shard 3/4, zh, NEW (2026-12-04)

- **Role:** NEW (§3b only; `--discoverable` skipped per invocation), `--shard=3/4`, zh only.
- **Run start:** 2026-12-04T22:47:09Z
- **Ended by:** §6c convergence — planner over this batch's own word list returned 0 prompts / 0 scripts; one round only, per invocation.
- **Backup:** `det-20261204T224711Z-20261204T224709Z-shard3-new.sql.gz`, copied to `/tmp/s34/` at round start (shards' `DET_BACKUP_KEEP` pruning rotates `server/backups/`). Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.
- **Batch (25):** 聚合作用, 聚居, 聚积, 聚落, 聚议, 聚齐, 胡天胡帝, 虚文浮礼, 视效, 跳出, 跳大神, 跳板, 跳水, 跳级, 跳脚, 跳视, 跳车, 跳集体舞, 跳高, 道光帝, 铁板烧, 高效率, 高聚物, 黄帝族, 黑客帝国
- **Outcome:** 25/25 promoted (dry run 25 would-promote, 0 not ready). zh discoverable 37,635 / 114,701 (moving subset).
- **Verification (§5):** reviewed rows touched = 0; `discoverable_without_level` = 0; corpus orphaned breakdown senses = 0.
- **Usage at end:** seven_day 44% (resets 2026-12-07T01:00Z); no session window open. No weekly override.
- **Content-policy drops:** none.

## Promoted (id · level)
聚合作用 88479 6 · 聚居 88487 6 · 聚积 88503 6 · 聚落 88507 6 · 聚议 88511 6 · 聚齐 88527 5 · 胡天胡帝 89447 6 · 虚文浮礼 95915 6 · 视效 98875 6 · 跳出 104191 4 · 跳大神 104195 6 · 跳板 104199 5 · 跳水 104207 4 · 跳级 104211 5 · 跳脚 104215 6 · 跳视 104223 6 · 跳车 104227 5 · 跳集体舞 104235 5 · 跳高 104239 4 · 道光帝 107655 6 · 铁板烧 111667 5 · 高效率 120619 5 · 高聚物 120751 6 · 黄帝族 122623 6 · 黑客帝国 122967 5

## Steps
Full zh manifest in planner order: numbered-pinyin → dictionary-breakdown → process-definitions → parts-of-speech → word-forms → hsk-level → frequency-score (1×7, 2×8, 3×9, 4×1) → cluster-definitions (multi-cluster: 胡天胡帝, 跳出, 跳板, 跳水, 跳脚) → long-definitions (24 first pass; 跳视 retried after `comments_on_register`, adjudicator picked the retry) → longdef-citations (stamped) → example-sentences 25 (75/75 validator-accepted, 0 repaired) → breakdown-senses 25 → breakdown-elaboration 25 (13 notes, all reviewer-accepted; 12 null) → superposition-groups (0 prompts, 42 chars current) → classifier (re-planned; 5 with / 20 without: 聚落 个/处, 跳板 块, 铁板烧 份, 高聚物 种, 黑客帝国 部).

## For human review
- **CLUSTER REVIEW flags:** 聚居 ("to congregate" loose), 跳大神 (verb vs noun), 跳板 ("jumping-off point" kept with springboard), 跳脚 ("to dance on one's feet" odd source gloss).
- **SHORT GLOSS REVIEW:** 跳出 → "to pop up"; 跳脚 → "to hop about".
- **Breakdown-sense review notes:** 胡天胡帝 天 (heaven, imprecise; 胡 is really "how" in the Shijing source), 跳集体舞 体, 道光帝 道/光 (reign title read literally), 黄帝族 黄 (literal colour).
- **Segmentation audit offenders:** 得直, 河边, 得了, 成了, 组织学, 个人, 才能 ×2, 得很 (9 tokens on 8 of 75 sentences).

## Sample content
- **胡天胡帝** — elaboration (origin): “How heaven, how god”: a Book of Songs line marveling at a lady's godlike splendor; later read as wild, reckless excess.
- **跳视** — "The quick jump the eyes make from one point to the next, as when reading a line of text…"; elaboration: “Jump look”: the eyes leap from point to point instead of gliding smoothly.
- **铁板烧** — elaboration: “Iron plate cook”: food grilled on a flat iron plate, a direct rendering of Japanese teppanyaki.
- **黑客帝国** — elaboration: “Hacker empire”: the film's title rendered as a realm ruled by hackers and machines.
