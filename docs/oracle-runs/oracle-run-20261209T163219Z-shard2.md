# Oracle run 20261209T163219Z: shard 2/4, NEW worker (zh only)

- **Scope:** §3b `--new --shard=2/4`, zh. The §3 `--discoverable` refresh belongs to another worker and was skipped.
- **Backup:** `server/backups/det-20261209T163219Z-shard2-new.sql.gz`. KEEP=1 is shared across shards, so a later shard's backup may prune it.
- **Batch (25):** 扣查, 扣留, 扣肉, 扣题, 折扣, 拖累, 排他, 采出, 采场, 采收率, 采石场, 采种, 采花, 采行, 采证, 采风, 接触器, 提示付款, 撒手闭眼, 支付不起, 文童, 断腿, 暗扣, 有失厚道, 未免
- **§3c drops:** no word was dropped. Only 采花's secondary "to rape" sense was removed (it is logged in `server/logs/oracle-concerns.md`). The word ships with its literal "to pick flowers" sense.
- **Result:** 25/25 promoted. The planner re-run over the batch reports **0 prompts across 0 scripts**.

## Steps run (planner order)
1. numbered-pinyin
2. dictionary-breakdown
3. process-definitions-array
4. parts-of-speech
5. word-forms
6. hsk-level
7. frequency-score
8. cluster-definitions. 扣留 and 未免 were split into clusters. 拖累 printed a ⚠ CLUSTER REVIEW.
9. long-definitions. The 扣肉 and 采风 first drafts ran past 200 characters. Both were rewritten, and the adjudicator chose the opus draft each time.
10. longdef-citations
11. example-sentences (review → seg-audit → tagger links). One 折扣 sentence ("打八【折扣】") was rejected and rewritten to "这家店的衣服现在都有【折扣】。".
12. classifier. 7 of 25 got a measure word: 扣肉 碗/块, 采石场 座/个, 断腿 条, 暗扣 颗/个, 文童 个/名, 采场 个, 接触器 个.
13. breakdown-senses
14. breakdown-elaboration. 10 notes, all accepted at review: 扣肉, 扣题, 折扣, 拖累, 采场, 采收率, 采风 (origin), 撒手闭眼, 文童, 有失厚道. The other 15 got no note.
15. superposition-groups (0 prompts; applied to stamp)

## Verification (§5)

| Check | Result |
|---|---|
| Batch rows incomplete / discoverable | **0 / 25** |
| Validated rows overwritten since run start | **0** |
| Discoverable rows without a level | **0** |
| Orphaned breakdown senses (planner drift probe) | **0** |
| zh discoverable rows | **47,312** (a moving subset, still being backfilled) |
| Weekly usage at end of round | 72% |

## Review items

### Data defects
- **Malformed tone marks:** every 扣 word ("koù"), plus 扣肉 ("roù") and 有失厚道 ("hoù dao"). This is the same -ou diacritic defect reported in earlier rounds.
- **采场:** cedict's gloss is "slope". It is almost certainly a typo for "stope" (a mining excavation). The elaboration describes a stope, but the stored definition still says "slope".

### Cluster review
- **拖累:** the clusterer flagged it with ⚠ CLUSTER REVIEW.
- **采花:** the "to rape" sense was dropped under §3c.

### Breakdown senses
Three characters were given review notes:
- 排 in 排他
- 提 in 提示付款
- 起 in 支付不起 (a resultative complement)

### Example sentences
- Earlier seg-audit splits: 得很, 人们, 小女.
- **Known defect, 拖累 sentence 2:** "一个人迟到，拖累了整个团队" was re-segmented as 一 | 个人 after a wrong seg-audit flag on 一个人. 个人 is tagged "individual / personal". The sentence should be regenerated or re-tagged.
- 签 (to sign) had only noun candidate senses, so it was tagged with no sense.
