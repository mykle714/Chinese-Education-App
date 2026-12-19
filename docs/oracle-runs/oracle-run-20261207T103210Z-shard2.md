# Oracle run 2026-12-07T10:32:10Z — shard 2/4 (zh, NEW worker)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. `--discoverable` was skipped because another worker owns it.
- **Backup:** `server/backups/det-20261207T103210Z-shard2-new.sql.gz`. It has already been pruned by a later shard's backup, because KEEP=1 is shared across shards.
- **Batch (25):** 末车, 本末倒置, 棒, 棒极了, 棒球迷, 棒赛, 永乐大典, 波什格伦, 波拿巴, 混合肥料, 烧写器, 特写, 玛拿西, 瓜拿纳, 礼拜二, 礼拜四, 简写, 肥, 肥城市, 肥实, 肥田粉, 肥羊, 肥乡区, 脑满肠肥, 胶棒
- **Convergence:** the planner re-run over the batch returned 0 prompts across 0 scripts.
- **Promotion:** `promote-discoverable.js --apply` → Promoted: 25 | Not ready: 0. A post-check found all 25 discoverable, with no null exampleSentences, longDefinition, partsOfSpeech or definitionClusters. No validations exist on the batch.

## Scripts run (planner order, export → author → apply)
| Script | Result |
|---|---|
| process-definitions-array … long-definitions / citations | 25 |
| example-sentences | 25. 肥 has 4 sentences; its verb sense came through a reviewer retry. |
| classifier | 25 stamped. 8 got a classifier: 末车 班 · 棒 根/条 · 棒球迷 个/名 · 永乐大典 部 · 烧写器 台/个 · 特写 张/个 · 肥羊 只 · 胶棒 根/支 |
| breakdown-senses | 23 |
| breakdown-elaboration | 15 notes, all accepted at review. 8 got no note: 末车, 棒极了, 混合肥料, 简写, 肥城市, 肥实, 肥乡区, 胶棒 |
| superposition-groups | 23/23. 0 prompts were exported, then apply ran. |

## Review notes / flags for a human
- **CLUSTER REVIEW:**
  - 棒赛 has a vulgar register. It is Taiwanese slang for "to take a crap". It was kept because it is crude but neither a slur nor sexual.
  - In 波什格伦, 什 is read **shén**.
- **Short-gloss review:** 简写, 肥 and 肥羊.
- **SENSE RENAMED (肥):** labels were carried forward by the clusterer. 11 sentence rows and 21 breakdown rows were updated.
- **Segmentation flaws. The tags these force are visible to learners:**
  - **玛拿西 sentence 1:** I reported 一个人 in 一个人物, and the re-segmenter produced 一 / 个人 / 物. It was tagged as given: 个人 as "individual / personal" and 物 as "thing". It should be 一个 / 人物.
  - **Audits that re-split correctly:** 家老 (这家老店), 就是 (一开始就是), 多年 (很多年), 长得 ×2, 才能 (才 + 能, in 多久才能做好), and 邯郸市中心 (邯郸市 + 中心).
  - **肥 sentence 3 (这条裤子太肥了，你穿小一号的吧):** 一号 has no "size" cluster, so "number one" was used.
- **BREAKDOWN SENSE REVIEW (weak fits):**
  - The transliterations (波什格伦, 波拿巴, 玛拿西, 瓜拿纳) and 棒赛 (a Taiwanese phonetic loan) have placeholder senses.
  - In 肥城市 and 肥乡区, 肥 = "fertile" belongs to a place name.
  - In 烧写器, 烧 is the computing sense of "burn".
- **sentenceSenseOrphan:** the planner shows 386 corpus-wide. It was 380 earlier this round. These are outside this NEW worker's scope and belong to the refresh worker's `--reconcile`. If the count keeps rising across rounds, the reconcile pass is not running.
- **Concerns / exclusions:** none added. 棒赛 was reviewed and kept.
