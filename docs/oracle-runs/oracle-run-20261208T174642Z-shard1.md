# Oracle run 20261208T174642Z — shard 1/4 (zh, NEW)

- **Scope:** `--new`, zh only, shard 1/4. Worker role NEW (no `--discoverable` refresh).
- **Backup:** `server/backups/det-20261208T171719Z-shard1-r1717d8.sql.gz`. Shard 2/4's later backup has already pruned it under the shared KEEP=1 (known issue).
- **Batch (24):** 评价, 评审, 评断, 评奖, 评注, 评论, 评选, 评头品足, 猪场, 猪油, 猪狗, 猪精, 猪队友, 退税, 间接税, 关税国境, 一刻千金, 一时半刻, 上梁, 二头肌, 住宿, 使徒行传, 信丰县, 优先
- **Result:** 24/24 promoted (dry run: 24 would promote; apply: 24 promoted; 0 not ready). Re-running the planner over the batch gives **0 prompts across 0 scripts**.
- **Drops/exclusions:** 监禁 excluded (known breakdown-senses all-unclustered stall). No slurs or explicit words were dropped.
- **Usage at end:** weekly_all 46%; five_hour n/a.

## Verification (§5)
- Batch: 24 total, 24 discoverable with partsOfSpeech, longDefinition, exampleSentences, frequencyScore and difficulty 1–6. All 24 are oracle-stamped.
- Corpus `discoverable AND difficulty IS NULL` → 0.
- 0 validations rows on the batch. The validations table is unchanged: 42 rows, newest from 2026-07-25.
- Total zh discoverable: 45,054. This is a moving subset of the corpus.
- No drift line was printed for this batch.

## Notes for review
- **HSK levels:** 住宿 HSK4; 优先, 评价, 评论, 猪油, 猪队友, 退税 HSK5; the rest HSK6.
- **frequency-score:**
  - 4: 住宿, 优先, 评价, 评论
  - 3: 一时半刻, 二头肌, 评审, 评奖, 评选, 猪油, 猪队友, 退税
  - 2: 一刻千金, 上梁, 评断, 评注, 评头品足, 猪场, 猪狗, 猪精, 间接税
  - 1: 使徒行传, 信丰县, 关税国境
- **cluster-definitions (CLUSTER REVIEW):** 上梁 (id 1693; 3 clusters: verb "to lay an upper beam", "upper beam", "top tube (of a bicycle)"); 评论 (id 99833); 猪精 (id 101861; 2 clusters: "pork bouillon powder" and the slang "fat drama queen").
- **SHORT GLOSS REVIEW:** 猪精 (id 101861) and 猪队友 (id 101873).
- **long-definitions:** 一刻千金 was rejected (restates_gloss); the retry won. 上梁's long def avoids 上梁不正下梁歪, because that idiom contains the headword.
- **example-sentences:**
  - Three sentences were rejected for unnatural_phrasing, and the validator accepted each replacement:
    - 一时半刻: 你等我一时半刻 → 别着急，这件事一时半刻办不完。
    - 评选: 参加评选最美的城市 → 今年的评选结果明天公布。
    - 猪狗: 简直是猪狗 → 做出这种事的人，简直猪狗不如！
  - Seg-audit tokens stored: 真是 (×2), 查清, 百年, 得很, 都会.
  - A 信丰县 sentence segments 江西 as 江/西. That pair is outside the audit's scope, so I tagged each character by its own sense. The segmenter may need a fix.
- **breakdown-senses (nearest-fit):** 信丰县 信 (place name); 使徒行传 使 = envoy; 关税国境 关 = mountain pass (customs checkpoint); 上梁 上 = above/upper; 猪精 精 = essence/extract (the slang sense is goblin/spirit).
- **Gloss data issue:** 上梁's breakdown shows 梁 as "Later Liang Dynasty (907–923)", but the character means "beam" here. 梁 needs a "beam" sense or cluster.
- **breakdown-elaboration:** 10 notes kept, 14 null, and the validator accepted all 10. Kept: 一刻千金 (origin, Su Shi), 二头肌 (calque of biceps), 使徒行传, 优先, 评价, 评头品足, 猪狗, 猪精, 猪队友, 间接税.
- **superposition-groups:** 梁 [氵][刅][木]; 肌 [⺼][几].
- **classifier:** 上梁 [根], 二头肌 [块], 评注 [条], 评论 [条, 篇], 猪场 [个, 家], 猪队友 [个]. The rest are [].
