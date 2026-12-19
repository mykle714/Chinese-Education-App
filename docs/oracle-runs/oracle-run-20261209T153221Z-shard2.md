# Oracle run 20261209T153221Z: shard 2/4, NEW worker (zh only)

- **Scope:** §3b `--new --shard=2/4`, zh. The §3 `--discoverable` refresh belongs to another worker and was skipped.
- **Backup:** `server/backups/det-20261209T153221Z-shard2-new.sql.gz`. KEEP=1 is shared across shards, so a later shard's backup may prune it.
- **Batch (25):** 前腿, 劳累, 北达科他, 厚实, 厚德载物, 厚生省, 厚薄, 受累, 吃回扣, 在所难免, 基隆, 报童, 墨累, 夜不闭户, 安非他命, 密闭, 封闭性, 巴塞隆纳, 带累, 带扣, 性接触, 应付, 应付过去, 扣去, 扣应
- **§3c drops:** none. 性接触 (sexual contact) and 安非他命 (amphetamine) were kept because they are clinical or medical terms, not explicit content or slurs. Their example sentences are framed medically.
- **Result:** 25/25 promoted. The planner re-run over the batch reports **0 prompts across 0 scripts**.

## Steps run (planner order)
1. word-forms
2. hsk-level
3. frequency-score
4. cluster-definitions (受累 was re-clustered)
5. long-definitions. 厚德载物's first draft ran past 200 characters. The 173-character retry won, with the adjudicator choosing the opus draft.
6. longdef-citations (0 prompts; applied to stamp)
7. example-sentences (×3 links of review → seg-audit → tagger)
8. classifier. 3 of 25 got a measure word: 前腿 条/只, 报童 个/名, 带扣 个.
9. breakdown-senses
10. breakdown-elaboration. 17 notes, all accepted at review. The other 8 got no note: 前腿, 劳累, 厚实, 报童, 密闭, 封闭性, 性接触, 扣去.
11. superposition-groups (0 prompts; applied to stamp)

## Verification (§5)

| Check | Result |
|---|---|
| Batch rows incomplete / discoverable | **0 / 25** |
| Validated rows overwritten since run start | **0** |
| Discoverable rows without a level | **0** |
| Orphaned breakdown senses, corpus-wide | **0** |
| zh discoverable rows | **47,214** (a moving subset, still being backfilled) |
| Weekly usage at end of round | 71% |

## Review items

### Data defects
- **Malformed tone marks:** 厚实, 厚德载物, 厚生省, 厚薄 ("hoù"), 吃回扣, 带扣, 扣去, 扣应 ("koù"). The mark should sit on the o: hòu, kòu. This is the same defect as 仁厚 and 临危受命 in earlier rounds, and it looks systematic for the -ou finals in numberedPinyin → diacritic conversion.

### Cluster review
Flagged: 厚实, 厚生省, 封闭性, 带累, 应付, 受累.
- **应付:** cedict lists only "to deal with; to cope". The common "to do perfunctorily / go through the motions" sense (应付差事) is missing.

### Breakdown senses
- **Transliterations:** 北达科他 (达, 科, 他), 基隆 (基), 墨累 (墨, 累), 安非他命 (all four) and 巴塞隆纳 (巴, 塞, 纳) are phonetic. Each got a placeholder sense plus a review note. Their elaborations are "sound" notes.
- **吃回扣:** no candidate covers 吃 in its "pocket / take" sense. "to absorb, soak up" is the nearest.
- **扣应:** a Taiwan phono-semantic loan of "call in". 应 was tagged "to answer / respond".

### Example sentences
Seg-audit splits:
- 除了 (in 开除了)
- 家的 (in 搬家的)
- 得可以
- 才能 (in 只有…才能)
