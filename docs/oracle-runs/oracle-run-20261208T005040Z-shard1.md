# Oracle run 20261208T005040Z — shard 1/4 (zh, NEW worker)

- **Backup:** `server/backups/det-20261208T001719Z-shard1-r0017d8.sql.gz` (since pruned by the next shard's backup; KEEP=1 is shared)
- **Scope:** `oracle-plan.js --new --limit=25 --shard=1/4`, zh only (no `--discoverable` scope this round)
- **Batch (25):** 狂风暴雨, 球鞋, 发射井, 发狂, 监学, 监察人, 监工, 监查员, 监考, 监视器, 监护人, 石钟乳, 礼宾员, 管井, 节衣缩食, 精神狂乱, 编钟, 缩印, 缩小, 缩成, 缩放, 缩水, 缩略字, 缩约, 缩表
- **Result:** 25/25 promoted (`promote-discoverable.js --apply`: Promoted 25, Not ready 0)
- **Convergence:** planner over the batch → 0 prompts across 0 scripts
- **Verification SQL:** 25 rows, 25 discoverable; 0 NULL longDefinition / exampleSentences / definitionClusters / partsOfSpeech / frequencyScore / breakdown / classifier; 0 difficulty outside 1–6; corpus discoverable_without_level = 0; validator guard: 0 hits
- **Content drops:** none
- **Budget at end:** weekly_all 23%, five_hour not reported

## Scripts run
hsk-level, frequency-score, cluster-definitions, long-definitions (编钟 over-length → retry won; 发狂/监工 idiom rejections → rewrites won adjudication), longdef-citations (0 prompts; stamp-only apply), example-sentences (75 sentences), classifier (15 with, 10 without), breakdown-senses (24 prompts), breakdown-elaboration (10 notes, 15 NULL, validator accepted 10), superposition-groups (0 to author; stamp-only apply).

## Review notes
- **Cluster review:** `CLUSTER REVIEW 精神狂乱 (id=83381): delirium and mental illness kept together as one 'derangement' sense; could arguably split`. Kept as one cluster.
- **Seg-audit splits** (7 exception tokens on 6/75 sentences): s0 地上, 来得 (one sentence), 都会, 有一套, 成了; s1 在校, 成了; s2 多年.
- **Tagger nearest-fit senses:** 下 in 正下着狂风暴雨 has no "to fall (of rain)" candidate, so it was tagged "down / below / downward". This is worth a 下 re-cluster later.
- **Breakdown-senses, nearest-fit picks:** 放 (缩放 "enlarge" → "to let go / release"), 约 (缩约 → "to restrict / economize"), 学 (监学), 发 (发狂 → "to show (a feeling)"), 考 (监考).
- **Elaboration kinds:** image for 10 words: 狂风暴雨, 球鞋, 发射井, 石钟乳, 管井, 节衣缩食, 编钟, 缩放, 缩水, 缩表. The other 15 are NULL.
