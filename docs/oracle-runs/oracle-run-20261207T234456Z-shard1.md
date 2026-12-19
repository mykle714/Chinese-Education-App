# Oracle run 20261207T234456Z — shard 1/4 (zh, NEW worker)

- **Backup:** `server/backups/det-20261207T231713Z-shard1-r2317d7.sql.gz`
- **Scope:** `oracle-plan.js --new --limit=25 --shard=1/4`, zh only (no `--discoverable` scope this round)
- **Batch (25):** 敌将, 敌情, 敌方, 敌营, 数据传输, 斑喉希鹛, 斯坦利, 断舍离, 普希金, 暴走鞋, 台钟, 杀人狂, 杀敌, 求田问舍, 沉井, 油井, 油鞋, 泰坦, 洛希尔, 深井, 无形输出, 狂态, 狂暴者, 狂热, 狂笑
- **Result:** 25/25 promoted (`promote-discoverable.js --apply`: Promoted 25, Not ready 0)
- **Convergence:** planner over the batch → 0 prompts across 0 scripts
- **Verification SQL:** 25 rows, 25 discoverable; 0 NULL longDefinition / exampleSentences / definitionClusters / partsOfSpeech / frequencyScore; 0 difficulty outside 1–6
- **Content drops:** none

## Scripts run
numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions (断舍离/求田问舍 shortened after over-length), longdef-citations (nothing to translate), example-sentences (75 sentences), classifier (10 with, 15 without), breakdown-senses, breakdown-elaboration (20 notes, 5 NULL, validator accepted 20), superposition-groups (0 to author; stamp-only apply).

## Review notes
- **Cluster review:** 狂态 — 2 clusters; CLUSTER REVIEW flag: "'scandalous scene' could arguably merge with wild manners". Kept as split.
- **Seg-audit splits** (6 exception tokens on 6/75 sentences): s0 人们, 雨天; s1 从来不, 说中, 顶上, 成了.
- **Accepted segmentation imperfections:** 敌情 s0 弄清/楚 split passed audit and was tagged as-is; 狂暴者 s1 re-split 传说/中的 tagged 中的 as a noun.
- **Breakdown-senses, transliteration placeholders:** 利 (斯坦利), 金 (普希金), 泰 (泰坦), 尔 (洛希尔).
- **Breakdown-senses, nearest-fit picks:** 据 (数据传输), 暴 (暴走鞋), 井 (深井).
- **Elaboration kinds:** sound — 斯坦利, 普希金, 泰坦, 洛希尔; origin — 断舍离, 求田问舍; NULL — 敌将, 敌营, 杀敌, 油井, plus one more; rest image.
