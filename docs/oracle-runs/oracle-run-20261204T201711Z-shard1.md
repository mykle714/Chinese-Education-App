# Oracle run: shard 1/4, zh, NEW (2026-12-04)

- **Role:** NEW (§3b only; `--discoverable` skipped per invocation), `--shard=1/4`, zh only.
- **Run start:** 2026-12-04T20:17:11Z
- **Backup:** `server/backups/det-20261204T201711Z-20261204T201711Z-shard1-4.sql.gz` (since rotated out by `KEEP=1` when the shard-2 backup ran at 20:32).
- **Batch (24):** 见怪, 亲善大使, 注销, 词性标注, 试验间, 软着陆, 轻车熟路, 转注, 迪克, 迪士尼, 迪斯科, 追光灯, 追加剂, 追念, 追想, 追根问底, 追比, 追索, 追随, 达致, 那儿, 间使, 关塔那摩, 关注
- **Outcome:** 24/24 promoted. Convergence planner over the batch: 0 prompts / 0 scripts.
- **Verification:**
  - 24/24 rows have every required field.
  - No reviewed field moved.
  - `discoverable_without_level` = 0.
  - Corpus-wide orphaned breakdown senses = 0.
  - zh discoverable count: 37,385 / 114,701 (a moving subset).
- **Usage at end:** weekly_all 41% (resets 2026-12-07T01:00Z); no session window open.
- **Content-policy drops (§3c):** 那话儿 (explicit-sexual slang). Added to `oracle-excluded-words.json` and logged in `oracle-concerns.md`.

## Steps
HSK → frequency-score → cluster-definitions → long-definitions → longdef-citations (nothing to do) → example-sentences 24/24 (2 repaired) → classifier (5 with) → breakdown-senses 24/24 → breakdown-elaboration (16 notes, all accepted by the reviewer; 8 null) → superposition-groups (0 prompts; 48 characters already current, applied).

## For human review
- **⚠ 追 has no clusters (highest-impact item).** The single-character row 追 is not discoverable and has no `definitionClusters`. Every 追- word therefore shows 追 = "musical instrument (old)", the alphabetically first cedict gloss, in its breakdown. This affects 追光灯, 追加剂, 追念, 追想, 追根问底, 追比, 追索 and 追随 in this batch, plus any earlier 追- words. Suggested fix: enrich 追 through the pipeline (cluster-definitions), then re-run breakdown-senses on its host words.
- **Cluster review:** 软着陆 and 追比 carry ⚠ CLUSTER REVIEW. Other splits: 注销 (2 senses), 迪士尼 (Disney vs Walt Disney), 追索 (demand payment listed first), 间使 (jiàn "secret envoy" vs jiān acupoint Pc-5), 关注 (follow on social media vs pay attention).
- **Example-sentence repairs:**
  - 轻车熟路 → 你第一次做这个工作，怎么做得这么【轻车熟路】？
  - 迪斯科 → 这首迪斯科舞曲 (replaced 迪斯科音乐)
- **Segmentation audit splits:** 都会, 得很, 上税, 多年, 才能, 就要, 我去.
- **Tagger mislabel:** in a 追比 sentence (…没完成任务的差人), the segmenter split 差人 "yamen runner" into 差 + 人. The tagger had to give 差 the "inferior, poor" sense, which is wrong.
- **Breakdown-sense gaps.** Each of these got the closest available label:
  - Transliteration characters: 克 (迪克), 士 (迪士尼), 科 (迪斯科), 关/塔/那 (关塔那摩).
  - 比 in 追比 (the deadline sense; no candidate fits).
  - 间 in 间使 (spy sense mapped to "to sow discord").
  - 见 in 见怪, 想 in 追想, 注 in 关注 (注 still lacks a "pour / concentrate" sense, as in earlier rounds).
- **Elaboration:** sound notes for 迪克, 迪士尼, 迪斯科 and 关塔那摩. 间使's note ("Gap envoy … a spy") is worth a look.
- **Classifiers:** 亲善大使 位/名 · 试验间 间 · 追光灯 盏/台 · 追加剂 剂/针 · 间使 名/位.
