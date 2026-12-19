# Oracle run 20261203T034713Z — shard 1/2 (zh, --new)

- **Scope:** zh `--new`, shard 1/2, one round. Role NEW, so no `--discoverable` planner call was made.
- **Backup:** `server/backups/det-20261203T034713Z-shard1-new.sql.gz`. It was written successfully. `DET_BACKUP_KEEP=1` means shard 0's 04:17 dump (`det-20261203T041720Z-…-shard0-refresh.sql.gz`) has since pruned it.
- **Usage at end:** session 4% (the five-hour window reset mid-round), weekly 83%. The weekly cap is 85%.
- **Batch (25):** 酒测, 酒色财气, 量测, 银柳, 钱财, 开封, 杂店, 杂货店, 鸡柳条, 难测, 云珠, 电子警察, 电珠, 饭岛柳莺, 体察, 面包店, 黑店, 黑眉柳莺, 鼓, 鼓山, 鼓手, 鼓板, 鼓楼区, 鼓声, 鼓舞
- **§3c drops:** none.
- **Scripts run:**
  1. process-definitions
  2. parts-of-speech
  3. word-forms
  4. hsk
  5. frequency-score
  6. cluster-definitions
  7. long-definitions
  8. longdef-citations
  9. example-sentences
  10. classifier
  11. breakdown-senses
  12. breakdown-elaboration
  13. superposition-groups: 0 prompts. Its apply confirmed all 24 multi-character word rows complete.
- **Result:** 25 of 25 promoted (dry run, then apply).
- **Convergence:** the planner re-run over the batch (`--shard=1/2`) returned 0 prompts across 0 scripts.
- **§5 verification:**

  | Check | Result |
  |---|---|
  | Discoverable rows without a level (corpus-wide) | 0 |
  | Validations touching batch rows | 0 (no reviewed field could be overwritten) |
  | Batch rows discoverable | 25 of 25 |

## Review flags
- ⚠ **Cluster review: 体察.** "To observe closely" and "to experience" are kept as two clusters. They could arguably be one sense: to perceive through experience.
- ⚠ **Cluster review: 鼓.** "To strike" is its own cluster, but it could alternatively sit with "drum / to drum".
- ⚠ **Short gloss: 黑店.** The gloss is "bandit inn".
- ↪ **Sense renamed: 鼓.** The clusterer carried forward 3 renamed labels, which touches 6 sentence tags and 13 breakdown rows.
- ⚠ **Sense split: 鼓.** The split is "to drum; to strike (a drum)". It leaves orphan drift: sentenceSenseOrphan 1 and breakdownSenseOrphan 1. The repair is a `--reconcile` pass on example-sentences and breakdown-senses, which belongs to the discoverable refresher (shard 0), not this NEW worker.
- **Example sentences:** three sentences were rewritten because the segmenter split them badly:

  | Word | Sentence | Bad split |
  |---|---|---|
  | 杂店 | s1 | 一 + 家小 |
  | 酒色财气 | s3 | 一 + 个人 |
  | 鼓楼区 | s3 | 福 + 州 |

  Segmentation exceptions were stored for 一家, 一层, 的话, 成了, 偷偷 and 有的.
- **Classifier:** 15 of 25 got a measure word. 电子警察 → 个 and 电珠 → 个/只 are borderline uses of 个.
- **Breakdown senses:** the closest literal label was used where no cluster fits the in-word meaning:

  | Word | Character | Label used | Why |
  |---|---|---|---|
  | 饭岛柳莺 | 饭 | "meal / cooked rice" | 饭岛 transliterates Iijima |
  | 电子警察 | 子 | "noun suffix" | part of 电子 |
  | 面包店 | 包 | "bag / package" | part of 面包 |
  | 鼓山 | 鼓 | "drum / to drum" | place name |

- **Breakdown elaboration:** 24 rows. 17 carry notes, all accepted by the validator. 7 are null: 量测, 钱财, 开封, 难测, 鼓山, 鼓手, 鼓声.

## Carry-overs
- None. The 鼓 orphan drift is for the refresher to reconcile.
