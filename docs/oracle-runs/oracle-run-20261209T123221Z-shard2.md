# Oracle run 20261209T123221Z: shard 2/4, NEW worker (zh only)

- **Scope:** §3b `--new --shard=2/4`, zh. The §3 `--discoverable` refresh is owned by another worker and was skipped.
- **Backup:** `server/backups/det-20261209T123221Z-shard2-new.sql.gz`. Because KEEP=1 is shared across shards, taking it pruned shard 1's `det-20261209T121716Z-shard1-r1217d9.sql.gz`.
- **Batch (25):** 种植牙, 空气炸锅, 红喉潜鸟, 经济危机, 义不容辞, 职责, 脑贫血, 临危受命, 自责, 华盛顿, 万那杜, 卫氏朝鲜, 裂变炸弹, 西昌, 词汇学, 语汇, 谢, 谢客, 谢意, 谢特, 谢绝参观, 谢通门县, 谢灵运, 丰盛, 负责人
- **§3c drops:** none. 谢特 ("shit!", loanword) is vulgar but is neither a slur nor sexual, so it was kept.
- **Result:** 25/25 promoted. The planner re-run over the batch reports **0 prompts across 0 scripts**.

## Steps run (planner order)
1. numbered-pinyin
2. dictionary-breakdown
3. process-definitions-array
4. parts-of-speech
5. word-forms
6. hsk-level
7. frequency-score
8. cluster-definitions
9. long-definitions
10. longdef-citations
11. example-sentences
12. classifier (7 of 25 got a measure word)
13. breakdown-senses
14. breakdown-elaboration
15. superposition-groups (0 prompts; all 62 characters were already current; applied to stamp)

## Verification (§5)

| Check | Result |
|---|---|
| Discoverable rows without a level | **0** |
| Validator-reviewed fields in the batch | **0** (nothing to overwrite) |
| Batch rows incomplete | **0** |
| Orphaned breakdown senses, corpus-wide | **12** (also 12 at round start; flat, and not in this batch. The `--reconcile` repair belongs to the refresh worker) |
| zh discoverable rows | **46,945** (a moving subset, still being backfilled) |
| Weekly usage at end of round | 68% |

## Review items

### Data defects
- 临危受命's stored pinyin is `lín wēi shoù mìng`. "shoù" is malformed and should be `shòu`.

### Short-gloss review
Flagged: 华盛顿, 西昌, 谢客.

### Cluster review
- 万那杜: Taiwan-usage name (the mainland form is 瓦努阿图).
- 谢绝参观: a sign phrase, clustered as a verb.
- 西昌: the Xichang Satellite Launch Center was split into its own cluster.
- 谢: "to apologize" and "to wither" are bound-form senses.
- Neither SENSE RENAMED nor SENSE SPLIT lines were printed.

### Long definitions
- 谢特 went through adjudication.
- 谢客's headline was shortened to "to thank guests".
- 西昌's gloss was changed to "Xichang".

### Example sentences
- Seg-audit splits:
  - 目的 (in 这个项目的), 家的, and 花都 (in 院子里的花都谢了): all three were split correctly.
  - 拉萨: flagged, but it came back as 拉 / 萨 anyway. 拉 was tagged with no sense.
- 一点儿 is segmented as 一点 / 儿.

### Breakdown senses
These are transliterations or proper names, and no candidate fits. Each still got the nearest label with a review note, because no character may be omitted:
- 华盛顿
- 万那杜
- 谢特
- 谢通门县
- 谢灵运: no "surname Xie" candidate was offered for 谢.
- 西昌
- 卫氏朝鲜: 朝 and 鲜.

### Breakdown elaboration
- 谢意 and 丰盛: the drafts were rejected as `restates_definition` and repaired to no note.
- Sound notes: 华盛顿, 万那杜, 谢特, 谢通门县.
