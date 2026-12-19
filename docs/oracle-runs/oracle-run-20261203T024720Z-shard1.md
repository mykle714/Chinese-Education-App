# Oracle run 20261203T024720Z — shard 1/2 (zh, --new)

- **Scope:** zh `--new`, shard 1/2, one round. Role NEW, so no `--discoverable` planner call was made.
- **Backup:** `server/backups/det-20261203T024711Z-shard1-new.sql.gz`. It was written successfully. `DET_BACKUP_KEEP=1` means shard 0's 03:17 dump (`det-20261203T031718Z-shard0-refresh.sql.gz`) has since pruned it.
- **Usage at end:** session 68%, weekly 81%. The weekly cap is 85%.
- **Batch (25):** 偏偏, 财, 财利, 财务, 财务自由, 财势, 财报, 财富自由, 财政, 财政年度, 财政部长, 财东, 财源, 财物, 财产价值, 财产权, 财神, 财礼, 财路, 资财, 转鼓, 速食店, 边防警察, 都察院, 酒店业
- **§3c drops:** none.
- **Result:** 25 of 25 promoted (dry run, then apply). This includes the three-round carry-over 偏偏: 偏 now has clusters, so its breakdown-senses step ran.
- **Convergence:** the planner re-run over the batch returned 0 prompts across 0 scripts. Superposition-groups had 0 prompts, and its apply stamped all 23 rows.
- **§5 verification:**

  | Check | Result |
  |---|---|
  | Reviewed fields overwritten since run start | 0 |
  | Discoverable rows without a level | 0 |
  | Batch rows missing a required column | 0 (25 of 25 discoverable) |
  | Corpus-wide breakdown-sense orphan drift | 0 |

## Review flags
- **Cluster definitions:** the reviewer flagged 偏偏 and 财东. Both were resolved within the round.
- **Long definitions:** the 财 and 财神 drafts were over 200 characters. Both were shortened and accepted.
- **Example sentences:**
  - The 财 sentence was rejected and rewritten as 他靠开饭馆发了【财】，买了一套大房子。
  - Segmentation exceptions were stored for 做自己, 偷偷, 多大, 心想, 有了, 还有 (twice), 人为 and 开饭.
  - 有了 was tagged with the closest available sense, "I've got it!". Neither of its clusters fits the possessive "有了" reading, so it is a candidate for a 有了 cluster review.
- **Breakdown senses:** in these words no cluster matches the in-word meaning, so the closest label was used:

  | Word | Character | Label used | Note |
  |---|---|---|---|
  | 财政年度 | 度 | "limit / standard" | 度 has no "period / cycle" cluster |
  | 都察院 | 都 | "capital city" | in-word sense is "chief / overall" (都御史) |
  | 财路 | 路 | "road" | |
  | 酒店业 | 店 | "inn" | |

  The 都 gap also appears in the breakdown gloss the learner sees.
- **Breakdown elaboration:** 23 rows. 3 carry notes:

  | Word | Kind | Note |
  |---|---|---|
  | 财路 | image | “Money road” |
  | 都察院 | image | “Chief inspect court” |
  | 酒店业 | image | “Wine shop trade” |

  - The 都察院 note was repaired after the reviewer rejected its "capital" reading.
  - The 财东 east-seat story was rejected as possible folk etymology, and the repair answered null.

## Carry-overs
- None. 偏偏 shipped.
- Consider a 都 "chief / all" cluster and a 度 "period" cluster in a future refresh.
