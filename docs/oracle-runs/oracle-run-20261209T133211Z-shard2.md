# Oracle run 20261209T133211Z: shard 2/4, NEW worker (zh only)

- **Scope:** §3b `--new --shard=2/4`, zh. The §3 `--discoverable` refresh is owned by another worker and was skipped.
- **Backup:** `server/backups/det-20261209T133211Z-shard2-4.sql.gz`. KEEP=1 is shared across shards, so shard 3's later backup (`det-20261209T134710Z-shard3-r1347.sql.gz`) has since pruned it.
- **Batch (25):** 贫嘴滑舌, 贫气, 贫农, 责令, 责任保险, 责怪, 责难, 转危为安, 辞任, 辞书学, 辞章, 辞谢, 追责, 都昌县, 防杜, 杂交植物, 顺昌县, 高盛, 鲜明, 鲜活货物, 鲜美, 鲜菜, 鲜货, 丽辞, 黄嘴潜鸟
- **§3c drops:** none.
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
12. classifier (8 of 25 got a measure word: 贫农 个/户, 责任保险 份/种, 辞章 篇, 杂交植物 种/株, 鲜活货物 批, 鲜菜 种/棵, 鲜货 批, 黄嘴潜鸟 只)
13. breakdown-senses
14. breakdown-elaboration (11 notes went to review: 10 accepted; 鲜货 was rejected as restating its definition and repaired to "no note")
15. superposition-groups (0 prompts; applied to stamp)

## Verification (§5)

| Check | Result |
|---|---|
| Discoverable rows without a level | **0** |
| Validator-reviewed fields in the batch / validated rows overwritten since run start | **0 / 0** |
| Batch rows incomplete | **0** |
| Orphaned breakdown senses, corpus-wide | **0** |
| zh discoverable rows | **47,018** (a moving subset, still being backfilled) |
| Weekly usage at end of round | 69% |

## Review items

### Cluster review
- **贫气:** the "garrulous" sense (the talkative 贫(嘴) reading) was split from the "stingy" sense.
- **丽辞:** the variant-form note (麗詞|丽词) was kept in its only cluster.
- **Re-export oddity:** after the clusters had converged, a re-export reported "Updated 10" with 15 prompts.

### Short-gloss review
Flagged: 贫嘴滑舌, 辞任, 辞谢, 都昌县, 顺昌县, 黄嘴潜鸟.

### Breakdown senses
- **No exact candidate:** 贫气's "stingy/mean" sense (贫 → nearest, "inadequate / deficient").
- **Nearest offered sense:** 杂交植物 交 (crossbreeding → "to intersect") and 追责 追 ("to look into").
- **Literal readings of names:** in 都昌县, 顺昌县 and 高盛 (Goldman Sachs) the characters are part of a proper name, so each got its nearest literal sense.
- **Raw gloss shown:** 辞 shows the cedict "variant of 詞|词" as its learner-facing gloss in 辞书学/辞章/丽辞, even though the tagged sense is "words / diction".

### Example sentences
- **Seg-audit splits reported (and corrected):**
  - 个人 (in 这个人)
  - 头上 (in 源头上)
  - 后进 (in 毕业后进)
  - 成了 (in 形成了)
  - 奶奶的
  - 上去 (in 早上去)
  - 还有 (in 至今还有)
  - 完了 (in 卖完了)
- **Split place names:** the segmenter split 福建, 江西 and 九江 into single characters. Those characters were tagged noun with no sense. This is a recurring gsa gap (see earlier: 广东, 河南, 海南, 拉萨, 新疆).
