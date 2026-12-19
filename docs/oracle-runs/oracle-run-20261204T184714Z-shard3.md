# Oracle run: shard 3/4, zh, NEW (2026-12-04)

- **Role:** NEW (§3b only; `--discoverable` skipped per invocation), `--shard=3/4`, zh only.
- **Run start:** 2026-12-04T18:47:14Z
- **Backup:** `det-20261204T184714Z-shard3-new.sql.gz`. Another shard's `DET_BACKUP_KEEP` pruning has rotated it out of `server/backups/`; a copy is kept in `/tmp/s34/`.
- **Batch (25):** 试验场, 超经验, 迪, 迪奥, 追剧, 追问, 追客, 追思会, 追星, 追查, 追根求源, 运使, 那个人, 那天, 那摩温, 那时, 那会儿, 那里, 错落有致, 阿迪达斯, 陈列, 陈套, 陈德良, 陈纳德, 陈旧
- **Outcome:** 25/25 promoted. Convergence planner over the batch: 0 prompts / 0 scripts.
- **Verification:**
  - 25/25 rows have every required field.
  - No reviewed field moved.
  - `discoverable_without_level` = 0.
  - Corpus-wide orphaned breakdown senses = 0.
  - zh discoverable count: 37,236 / 114,701 (a moving subset).
- **Usage at end:** weekly_all 39–40%; no session window open.
- **Content-policy drops:** none.

## Steps
frequency-score → cluster-definitions → long-definitions (retries for 迪 and 那会儿 adjudicated `{"winner":"opus"}`) → example-sentences 25/25 (2 flagged, both repaired; 5 segment exceptions stored) → breakdown-senses 22/22 → breakdown-elaboration 24 (14 notes, all accepted by the reviewer; 10 null) → superposition-groups (0 prompts; 43 characters already current, applied) → classifier.

## For human review
- **Reading:** the reading for 阿迪达斯 was corrected at §A1.5 (the cedict most-popular-reading check).
- **Cluster review flags:** 那会儿, 那天, 那个人.
  - 那个人 has two senses: "that person" and "Mr. Right".
  - 那天 has two senses: "that day" and "the other day".
- **迪 (bound form):** its example sentences were rewritten around 迪人以智 / 迪人智慧 / the 迪智育人 school motto, because 迪 is not a free word in modern use.
- **Breakdown-sense gaps:**
  - The single-character rows 追 and 陈 have **no `definitionClusters`**. Their breakdown entries carry no sense, and the learner sees raw glosses: 追 = "musical instrument (old)", which is wrong for all 7 追- words, and 陈 = "(bound form) to lay out", which is wrong for 陈旧 and 陈套. Suggested repair: enrich 追 and 陈 (cluster-definitions), then run `backfill-breakdown-senses --reconcile`.
  - 套 in 陈套 is tagged "to copy a model", the nearest available label.
  - 落 in 错落有致 is tagged "to fall / drop"; in this word it means "scattered".
  - The transliterations 迪奥, 那摩温, 阿迪达斯 and 陈纳德, and the given name in 陈德良, got placeholder senses with reviewNotes.
- **Example-sentence tagging:** 一家 has no "one (household/business) classifier" sense, so it was tagged "a school or group" as the nearest label.
- **Segmentation audit flags:** 人们 (in 工人们), 有一点 (in 没有一点), 换新 (in 换新的), 坏了 (in 急坏了), 在下 (in 定在下周六).
- **Elaboration:** sound notes were written for 迪奥, 那摩温 (Shanghai pidgin "number one"), 阿迪达斯 and 陈纳德. 陈德良 got no note, because it is a Vietnamese name rendered in Sino-Vietnamese characters rather than a phonetic spelling. 运使 got an origin note (an imperial transport commissioner).
- **Classifiers:** 试验场 个/处 · 追客 个/位 · 追思会 场/个 · 运使 位/个 · 那摩温 个 · 陈套 套 (questionable).
