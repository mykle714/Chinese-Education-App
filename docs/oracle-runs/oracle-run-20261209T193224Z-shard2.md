# Oracle run 20261209T193224Z: shard 2/4, NEW worker (zh only)

- **Scope:** §3b `--new --shard=2/4`, zh. The §3 `--discoverable` refresh belongs to another worker and was skipped.
- **Backup:** `server/backups/det-20261209T193224Z-20261209T193224Z-shard2.sql.gz`. It had already been pruned by a later shard's dump by the end of the round, because KEEP=1 is shared across shards.
- **Batch (25):** 闭口不言, 闭环, 闭着, 闭门会议, 闭关, 闭集, 关禁闭, 隆, 隆乳, 隆化县, 隆德县, 隆起, 隆隆, 飞腿, 首付款, 马尔他, 马耳他, 一句, 上供, 交往, 供不应求, 供应室, 供热, 供石, 供职
- **§3c drops:** none. 隆乳 ("breast enlargement") is a clinical term and was kept.
- **Result:** 25/25 promoted. The planner re-run over the batch reports **0 prompts across 0 scripts**.

## Steps run (planner order)
1. numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms
   - 隆's numberedPinyin was lowercased from `Long2` to `long2`.
2. hsk-level, then frequency-score
3. cluster-definitions
   - ⚠ CLUSTER REVIEW lines were printed for 一句, 交往 and 闭关.
   - ⚠ SHORT GLOSS REVIEW lines were printed for 上供, 闭关, 供不应求, 供石, 供职, 闭口不言, 关禁闭, 隆化县 and 隆德县.
   - 隆's "to bulge" cluster stores frequency score 3, but 2 was the answer given. This was not hand-fixed.
4. long-definitions. For 一句, the adjudicator picked the opus draft.
5. longdef-citations (rows are stamped)
6. example-sentences: 25/25 written. 隆 has 6 sentences, including the coverage retries.
   - The segmenter split 宁夏, 承德 and 作响 into single characters.
   - It over-merged 少来, 高地, 有帮助 and 小的. Seg-audit re-split all four.
   - In 隆's sentences, 新 (Singapore) and 隆 (Kuala Lumpur) had no fitting sense. They were tagged "proper noun" with no sense.
7. classifier: 25 updated. 6 rows got a measure word:
   - 供应室: 间
   - 供石: 块, 方
   - 闭门会议: 次, 场
   - 隆起: 处
   - 飞腿: 记
   - 首付款: 笔
8. breakdown-senses: 22/22 written. Review notes are listed below.
9. breakdown-elaboration: 8 notes and 16 nulls. The validator accepted all 8.
   - **Sound notes:** 马尔他, 马耳他.
   - **Image notes:** 上供, 交往, 供石, 闭关, 隆隆, 飞腿.
10. superposition-groups (0 prompts; applied to stamp)

## Verification (§5)

| Check | Result |
|---|---|
| Batch rows incomplete / discoverable | **0 / 25** (隆 has no breakdown, which is expected for a single-character word) |
| Validated rows overwritten since run start | **0** |
| Discoverable rows without a level | **0** |
| Orphaned breakdown senses (corpus-wide) | **0** |
| zh discoverable rows | **47,606** (a moving subset, still being backfilled) |
| Weekly usage at end of round | 76%, resets 2026-12-14T01:00Z |

## Review items

### Data defects
- **隆 "to bulge" cluster:** the stored frequency score is 3, but the answer given was 2.

### Cluster and gloss review
- ⚠ CLUSTER REVIEW lines were printed for 一句, 交往 and 闭关.
- ⚠ SHORT GLOSS REVIEW lines were printed for 9 rows (see step 3).

### Breakdown senses
These breakdowns use the nearest available label, not an exact sense:
- 马尔他 and 马耳他 are phonetic transliterations, so every character is a forced pick.
- 隆 in 隆化县 and 隆德县 is a place-name element ("grand / prosperous").
- 应 in 供应室 and 供不应求: 供应 is a fused verb.
- 上 in 上供.
- 隆隆 is onomatopoeia, tagged with the "drum sound" sense.
- 供 has no clustered sense to point at, so it is shown as "(bound form) offerings" in 6 words. In 供职, 供热 and 供应, the "offerings" gloss is the wrong sense.

### Segmentation
The segmenter misfired on 宁夏, 承德 and 作响 (split) and on 少来, 高地, 有帮助 and 小的 (over-merged).
