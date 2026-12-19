# Oracle run: shard 3/4, zh, NEW (2026-12-04)

- **Role:** NEW (§3b only; `--discoverable` skipped per invocation), `--shard=3/4`, zh only.
- **Run start:** 2026-12-04T15:47:13Z
- **Backup:** `det-20261204T154713Z-shard3-new.sql.gz`. It has been rotated out of `server/backups/`, because another shard's `DET_BACKUP_KEEP` pruning removes it; a copy is kept in `/tmp/s34/`.
- **Batch (25):** 偏注, 光追, 全熟, 别无二致, 北洋陆军, 千奇百怪, 印度支那, 可怪, 命中注定, 哈瓦那, 在那儿, 地拉那, 多那太罗, 大陆, 大陆架, 大雨如注, 天使投资, 奇形怪状, 奇怪, 奇谈怪论, 奥迪, 学以致用, 密使, 专注, 布加迪
- **Outcome:** 25/25 promoted. Convergence planner over the batch: 0 prompts / 0 scripts.
- **Verification:**
  - 25/25 rows have every required field.
  - No reviewed field moved.
  - `discoverable_without_level` = 0.
  - Corpus-wide orphaned breakdown senses = 0.
  - zh discoverable count: 36,938 / 114,701 (a moving subset).
- **Usage at end:** weekly_all 36%; no session window open.

## Steps
numbered-pinyin → dictionary-breakdown → process-definitions-array → parts-of-speech → word-forms → hsk-level → frequency-score → cluster-definitions → long-definitions → example-sentences 25 → classifier 25 → breakdown-senses → breakdown-elaboration → superposition-groups (4 prompts: 怪, 迪, 追, 陆 stroke tiles).

## For human review
- **§A1.5 pronunciation fix:** 奥迪 had a toneless reading; it was fixed through the sanctioned path.
- **Cluster review:**
  - 全熟
  - 可怪
  - 在那儿: the reading is the toneless "zai4 na r", and the "over there" sense is missing.
  - 多那太罗
  - 奇形怪状: its gloss was copied from 千奇百怪.
  - 大陆
- **Breakdown-sense gaps (character clusters lack the needed sense):**
  - 注 has no "to pour / to concentrate (attention)" sense. 偏注, 命中注定, 大雨如注 and 专注 were tagged "to put on record; to register", with a reviewNote.
  - 致 has no "manner / style" sense, which 别无二致 needs.
  - In 可怪, 可 is closer to "worthy of".
  - Transliterations (印度支那, 哈瓦那, 地拉那, 多那太罗, 奥迪, 布加迪) got placeholder senses, with notes.
- **Breakdown gloss defects:**
  - 光追: 追 is glossed "musical instrument (old)".
  - 密使 and 天使投资: 使 is glossed "to make" where it should be "envoy / messenger".
- **Example-sentence segmentation:**
  - In the 地拉那 sentence, 阿尔巴尼亚 is split into single characters, so 尔 and 巴 carry ill-fitting tags.
  - In the 千奇百怪 sentence, 什么样子 is split into 什么样 + 子.
  - Seg audits split 来台, 别看, 家长会, 成了 and 才能.
  - One 千奇百怪 sentence was rejected by review and then repaired.
- **Elaboration:**
  - Null at draft: 全熟, 大陆, 奇怪.
  - 密使: rejected as restates_definition; the repair returned null.
  - 别无二致: rejected as wrong_literal_translation, then repaired and accepted.
  - Sound notes were written for the transliterations.
- **Classifier:** 大陆 块/个, 奥迪 辆, 布加迪 辆, 密使 名/位/个, 天使投资 笔. The other 20 got `[]`.
- **Superposition:** 追's top 丿 is a forced single-stroke tile, because it is its own IDS component.
- **Ops defect (repeat):** a shared `DET_BACKUP_KEEP` lets one shard's rotation prune other shards' backups.

## Concerns / exclusions
None dropped.
