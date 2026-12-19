# Oracle run 20261203T001713Z — shard 0/2 (REFRESH worker, zh only)

- **Scope:** the `--discoverable` refresh plan reported nothing pending, so this round ran a `--new` batch (`--shard=0/2`) of 25 zh words.
- **Batch:** 网景, 美景, 背景, 背景调查, 胡瓜鱼, 旧景重现, 苦瓜, 菜瓜, 表露无遗, 补遗, 西瓜虫, 见景生情, 软硬件, 办公大楼, 近景, 通泰, 远景, 遗作, 遗传信息, 遗传工程, 遗传率, 遗存, 遗志, 遗族, 遗案
- **Backup:** `server/backups/det-20261203T001713Z-shard0-refresh.sql.gz`
- **Convergence:** the planner re-run over the batch returned 0 prompts across 0 scripts (§6c case 1).
- **Promoted:** 25 of 25. zh discoverable is now 33525.
- **Verification:**
  - Validated fields moved: 0
  - `discoverable_without_level`: 0
  - Missing enrichment columns: 0
  - Breakdown orphaned senses: 0
- **Usage at end:** session 21%, weekly 76%.

## Review flags
- ⚠ **CLUSTER REVIEW:**
  - 菜瓜: the loofah sense is regional.
  - 遗存: the noun and verb senses are split.
  - 背景: background and backdrop are separate clusters.
  - 通泰: the literary "comfortable" sense is merged in.
- **Breakdown-senses reviewNotes:**
  - 网景: 景 is a calque of English "-scape".
  - 背景: 背 is read as "back".
- **Segment exceptions:** 5 tokens across 75 sentences: 顶上, 片花, 存在, 得了, 有人. In 吃得了, 了 is tagged as a verb with the "to understand" sense, to get the liǎo reading.
- **Classifier:** 13 rows got a classifier and 12 got none. 近景 was given the generic 个, which is imperfect.
- **Breakdown elaboration:** 15 notes and 10 NULL. All 15 were accepted by the validator. 胡瓜鱼 is explained as named for the fish's cucumber smell.
- Content-policy drops: none.
