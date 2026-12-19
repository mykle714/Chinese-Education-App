# Oracle run 20261208T055026Z (shard 1/4, zh, NEW)

**Scope:** `--new --shard=1/4`, zh only. The batch had 24 words: 禁不起, 禁制令, 禁书, 禁止吸烟, 禁卫, 禁赛, 禁酒, 秀恩爱, 秀林, 秀水乡, 秀美, 秀英区, 秀丽, 程序库, 程序码, 积习难改, 紫禁城, 网络广告, 网络环境, 网络空间, 网络红人, 网络设计, 网络铁路, 习以成性. 监禁 was left out because of the known breakdown-senses all-unclustered stall: 监 and 禁 have no `definitionClusters`.

**Backup:** `server/backups/det-20261208T051720Z-shard1-r0517d8.sql.gz`. A later shard's dump has since pruned it (KEEP=1 is shared across shards).

**Interruption:** the round parked at 05:23Z while the PPE stack was down for the deploy. It was not a budget cap. After the DB came back, the round resumed from word-forms.

**Scripts run (oracle export/apply):**
- numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech
- word-forms, frequency-score, cluster-definitions
- long-definitions: 紫禁城 was over length and was shortened.
- example-sentences: 72 sentences. The validator rejected and rewrote 3:
  - 禁不起: removed the stray 吗
  - 禁赛: now uses 对…禁赛
  - 习以成性: removed the redundant 习惯
- classifier:
  - 禁制令: 项/道/份
  - 禁书: 本/部
  - 禁卫: 名/个
  - 程序库: 个
  - 程序码: 段/行
  - 紫禁城: 座
  - 网络广告: 条/则
  - 网络红人: 个/位/名
  - All other words: `[]`
- breakdown-senses: 1 + 23 updated.
- breakdown-elaboration: 8 notes kept and 16 null.
  - 禁不起: rejected as invented_imagery, then repaired to no note.
  - 习以成性: rejected because the translation skipped 以, then repaired.
- superposition-groups: 0 prompts. Apply still ran, and all 24 of 24 are complete.

**Convergence:** the planner over the batch (`--shard=1/4`) returned 0 prompts across 0 scripts. Promote: 24/24, with 0 not ready.

**Verification (§5):**

| Check | Result |
|---|---|
| Validations touched | 0 |
| Discoverable rows without a 1–6 difficulty | 0 |
| Batch rows with a null enrichment column, or not discoverable | 0 |

Corpus discoverable is now 43,902. That count covers a moving subset of the corpus. At the end, weekly_all was 33% (resets 2026-12-14T01:00Z) and no five_hour window was open.

**Content:** no slur or explicit-sexual drops.

## Review lines
- ⚠ SHORT GLOSS REVIEW 禁卫 (id=80045): 'the palace guard (or a member of that unit)' → 'palace guard'. Short-gloss review lines were also printed for 禁不起, 禁赛, 秀恩爱, 秀林, 秀水乡, 秀英区, 程序库, 程序码, 积习难改 and 网络铁路.
- Breakdown-sense review notes:
  - 起 in 禁不起: a complement; "rise" is the nearest fit.
  - 林 in 秀林 and 英 in 秀英区: place names, so a literal sense was picked.
  - 以 in 习以成性
- Segmentation: the seg-audit split 画图 (画/图表), 真是 and 近前. 桂林 was segmented as 桂/林, which is a gap in the segmenter dictionary.

## Data-quality issues found (not fixed this round)
- **The 禁 breakdown gloss is still the jīn reading "to endure"** in every jìn word: 禁书, 禁赛, 禁酒, 禁卫, 禁制令, 禁止吸烟, 紫禁城. 禁 has no sense clusters, so breakdown-senses cannot point it at "to forbid". This is the same root cause as the 监禁 stall.
- **秀 = "(bound form) refined" in 秀恩爱.** 秀 is missing the loan sense "show" (from English).
- **络 offers only "a net-like object"** for 网络 compounds. It has no "network" sense.
