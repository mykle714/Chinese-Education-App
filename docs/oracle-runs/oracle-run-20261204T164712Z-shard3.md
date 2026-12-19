# Oracle run: shard 3/4, zh, NEW (2026-12-04)

- **Role:** NEW (§3b only; `--discoverable` skipped per invocation), `--shard=3/4`, zh only.
- **Run start:** 2026-12-04T16:47:12Z
- **Backup:** `det-20261204T164712Z-shard3-new.sql.gz`. Another shard's `DET_BACKUP_KEEP` pruning has rotated it out of `server/backups/`; a copy is kept in `/tmp/s34/`.
- **Batch (24):** 布林迪西, 常熟市, 平陆县, 引人注目, 志怪, 怪, 怪手, 怪气, 怪声怪气, 怪象, 应验, 投注, 早熟, 景致, 校验码, 核试验场, 标注, 检验医学, 次大陆, 水怪, 水陆, 注入, 注射, 注明
- **Outcome:** 24/24 promoted. Convergence planner over the batch: 0 prompts / 0 scripts.
- **Verification:**
  - 24/24 rows have every required field.
  - No reviewed field moved.
  - `discoverable_without_level` = 0.
  - Corpus-wide orphaned breakdown senses = 0.
  - zh discoverable count: 37,037 / 114,701 (a moving subset).
- **Usage at end:** weekly_all 37%; no session window open.

## Steps
numbered-pinyin → dictionary-breakdown → process-definitions-array → parts-of-speech → word-forms → hsk-level → frequency-score → cluster-definitions 24 → long-definitions 24 → longdef-citations (0 prompts, applied) → example-sentences 24 → classifier 24 → breakdown-senses 23 → breakdown-elaboration 23 → superposition-groups (0 prompts; 41 characters already current, applied).

## For human review
- **Cluster review:**
  - 怪: the "to wonder at" sense needs a look (tiebreak [2,4]).
  - 早熟: split into separate clusters.
  - 水陆: the "amphibian" sense needs a look (tiebreak [0,1]).
- **Short-gloss reviews:** 投注 → "to devote oneself"; 水陆 → "land and sea fare".
- **Breakdown-sense gaps (repeat from the 15:47 round):**
  - 注 has no "to pour / to concentrate" cluster. 引人注目, 投注, 注入 and 注射 were tagged "to put on record; to register", with a reviewNote.
  - 致 has no "interest / appeal" sense, which 景致 needs; it was tagged "fine; delicate; exquisite".
  - 气 in 怪气 and 怪声怪气 was tagged "vital energy (qi)" where it means "manner".
  - The transliteration 布林迪西 and the place names 常熟市 and 平陆县 got literal placeholder senses.
  - Suggested repair: re-cluster 注 and 致, then run `backfill-breakdown-senses --reconcile`.
- **Example sentences:**
  - 注射 #2 was rejected (unnatural_phrasing) and 怪声怪气 #2 was rejected (target_word_misused). Both were rewritten.
  - Seg-audit exceptions were stored: 9 tokens on 8 sentences.
- **Elaboration:**
  - 11 notes were accepted. 布林迪西 got a sound note; 常熟市 got the "constant ripe" naming origin.
  - Null at draft: 平陆县, 怪气, 怪象, 景致, 核试验场, 标注, 检验医学, 水怪, 水陆.
  - 校验码, 注入 and 注明 were rejected as restates_definition; each repair returned null.
- **Classifier:** 9 of 24 words got one:
  - 怪手 台/辆
  - 怪象 种
  - 投注 笔
  - 景致 处
  - 校验码 位
  - 核试验场 座/个
  - 次大陆 个
  - 水怪 只/条
  - 注射 针/次

  The other 15 got `[]`.
- **Ops defect (repeat):** a shared `DET_BACKUP_KEEP` lets one shard's rotation prune other shards' backups.

## Concerns / exclusions
- **支那** was dropped pre-export as a slur: its only sense is the colonial Japanese ethnic slur for China. It is logged in `server/logs/oracle-concerns.md` and added to `oracle-excluded-words.json`.
