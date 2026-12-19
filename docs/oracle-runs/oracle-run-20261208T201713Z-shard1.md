# Oracle run 20261208T201713Z — shard 1/4 (zh, NEW)

- **Scope:** `--new`, zh only, shard 1/4. Worker role NEW (no `--discoverable` refresh).
- **Backup:** `server/backups/det-20261208T201713Z-shard1-r2017d8.sql.gz`. Shard 2's backup (`det-20261208T203210Z-…-shard-2-4`) has since pruned it under the shared KEEP=1 (known issue).
- **Batch (24):** 荣, 荣威, 荣归主, 荣华富贵, 民丰县, 清丰县, 环肌, 登徒子, 白眉拳, 结梁子, 翻子拳, 声优, 肌肉发达, 肌酸, 万荣县, 丰南区, 丰富多彩, 丰年, 丰水期, 丰县, 资优, 里肌肉, 铁拳, 长拳
- **Result:** 24/24 promoted (dry run: 24 would promote; apply: 24 promoted; 0 not ready). Re-running the planner over the batch gives **0 prompts across 0 scripts**.
- **Drops/exclusions:** none. 登徒子 ("lecher") is not explicit content and was kept.
- **Usage at end:** weekly_all 49% (48.3 precise; resets 2026-12-14T01:00Z); five_hour n/a.

## Verification (§5)
- Batch: 24 total, 24 discoverable.
  - 0 rows are missing partsOfSpeech, longDefinition, exampleSentences (3 each), frequencyScore, difficulty, breakdown (multi-char) or classifier.
- 0 validations touch the batch, and 0 were created since the run started.
- Corpus `discoverable AND difficulty outside 1–6` → 0.
- Corpus rows with an orphaned breakdown sense → 0.
- Total zh discoverable: 45,349. This is a moving subset of the corpus.

## Notes for review
- **Difficulty:**
  - 4: 丰富多彩
  - 5: 荣, 声优, 肌肉发达, 里肌肉, 铁拳
  - 6: the remaining 18
- **frequency-score:**
  - 4: 丰富多彩
  - 3: 荣, 荣华富贵, 声优, 肌肉发达, 里肌肉, 铁拳
  - 1: 荣归主, 环肌
  - 2: the remaining 15
- **Pronunciation data:** the cedict reading for 肌肉发达 and 里肌肉 puts the tone mark on the wrong vowel ("roù" instead of "ròu"). The pipeline carries this through unchanged. Needs a cedict-side fix.
- **cluster-definitions:**
  - 荣 split into glory / honor and thriving.
  - 登徒子 split into lecher and Master Dengtu (the historical figure); it carries a CLUSTER REVIEW flag.
  - 铁拳 split into iron fist and Tekken (the video game).
- **classifier:**
  - 荣威 → 辆
  - 登徒子 → 个
  - 声优 → 位, 个
  - 里肌肉 → 块
  - 铁拳 → 记
  - all others → []
- **breakdown-senses:** 7 rows are flagged for review:
  - 荣威: brand name
  - 荣归主: 归 "to return" (really "to be ascribed to")
  - 清丰县 and 万荣县: place names
  - 登徒子: personal-name characters, so no candidate sense fits
  - 肌肉发达: 达
  - 资优: 资 means aptitude (资质); there is no such candidate. Add an "endowment / qualifications" sense to 资's clusters.
- **breakdown-elaboration:**
  - 8 notes kept: 荣威, 荣归主, 登徒子, 白眉拳, 声优, 肌酸, 里肌肉, 长拳.
  - The reviewer rejected 资优's draft for restating the definition; the repair is null.
  - 结梁子 was answered null on purpose, because the origin of 梁子 as slang for "grudge" is disputed.
- **example-sentences:**
  - The segmenter has no entries for 新疆, 河南, 山西, 江苏 and 濮阳, so they split into single characters. The audit cannot merge segments.
  - The segment audit split 大学生, 真是 (×2), 电能, 都会 and 吃的.
  - The reviewer rejected two of 荣's sentences that used 荣 as a bare noun; both were rewritten with 以…为荣.
  - 荣's third sentence uses 欣欣向荣.
