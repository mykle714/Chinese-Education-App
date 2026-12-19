# Oracle run 2026-12-02T16:17Z (shard-0-2, REFRESH worker, zh only)

- **Scope:** `--discoverable` reported nothing pending, so the round fell through to `--new --shard=0/2`. It took 25 zh words (the 置/演/京 cluster): 置办, 置顶, 群演, 临时演员, 处置, 表演赛, 装置, 试演, 起落装置, 路演, 配置, 重置, 开演, 上楼, 不景气, 不识泰山, 京, 京味, 京哈铁路, 京报, 京山市, 京师, 京广铁路, 京东, 京华时报.
- **Backup:** `server/backups/det-20261202T161713Z-shard0-refresh.sql.gz` was pruned by shard-1's 16:47 `backup-det.sh` (KEEP=1), the fifth round running. A copy taken at the start of the round survives at `/tmp/det-20261202T161713Z-shard0-refresh.sql.gz.keep`, and it is a clean pre-image.
- **Pipeline:** the full zh manifest ran, ending with breakdown-senses, then breakdown-elaboration, then superposition-groups. Superposition-groups had 0 prompts, and its apply stamped 24/24 rows. After that, `breakdown-senses --reconcile --words=京族` repaired one cross-row drift (see below).
- **Convergence:** `oracle-plan.js --words=<batch>` returned 0 prompts across 0 scripts (§6c case 1).
- **Promotion:** 25/25 promoted, 0 not ready. zh discoverable is now 33140, a moving subset.

## Verification (§5)
- Batch: 25/25 discoverable.
- `discoverable_without_level` = 0.
- Validator-reviewed rows touched: 0 (the batch has no `validations` rows).
- Orphaned breakdown senses, corpus-wide:
  - 1 mid-round. Re-clustering 京 split its senses (`⚠ SENSE SPLIT`, id=5534), which orphaned 京族's (id=5555) stored 京 sense.
  - `--reconcile` re-tagged it to "Jing ethnic minority" and brought the count back to 0.
  - The 京 clusterer also printed `SENSE RENAMED` "big; huge" → "big", and that one was carried forward automatically.

## Flags for human review
- **CLUSTER REVIEW:**
  - 装置: "installation" might mean the act of installing.
  - 配置: configuration and allocation could arguably merge.
  - 京: "big" is archaic, so it is ordered after the everyday senses.
- **SHORT GLOSS REVIEW:** 起落装置, 路演, 开演. 京's lead gloss is "ten quadrillion".
- **Example sentences:**
  - The reviewer rejected two of 重置's sentences. Sentence 0 was rewritten; sentence 2 was regenerated as "手机一直死机，你试过重置吗？".
  - The segmentation audit split these glued segments:
    - 旧家
    - 坏了, 上一个, 人们, 成了
    - 要看 (in 都要看京报)
  - The audit cannot report single-character mis-splits of place and ethnic names: 哈/尔/滨, 广/州, 武/汉, 京/族, 广/西.
- **BREAKDOWN SENSE REVIEW** (best-fit picks where no exact sense exists):
  - 气 is tagged "weather" in 景气.
  - 哈 and 广 are abbreviations of place names.
  - The characters of 京山市 are used as a place name.
  - 师 is tagged "troops" in 京师.
  - 京东 is a company name.
  - Also picked as best fit: 办, 临, 置, and 开 as "to open" in 开演.
- **BREAKDOWN ELABORATION REVIEW:**
  - The validator accepted 13 notes.
  - It rejected 4, and each repair returned no note: 置顶, 试演 and 重置 restated the definition; 开演 used invented imagery.
  - Two notes were over the 100-character cap for 2-character words and were shortened: 京味 (106 → 93 characters) and 京师 (107 → 92).
  - These had no note on the first pass: 上楼, 京报, 京山市, 京东, 置办, 处置, 装置.
- **Classifiers:** 12 words got one: 临时演员/群演 个/名, 京东 家, 京华时报/京报 份, 京哈铁路/京广铁路 条, 表演赛 场, 装置 套/个, 起落装置 套, 试演/路演 场/次. The other 13 have none.
