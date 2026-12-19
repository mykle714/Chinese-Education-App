# Oracle run 20261210T013212Z (shard 2/4, NEW, zh)

- **Scope:** `--new --shard=2/4`, zh only. The batch (25 words) is the 避/闲/附 family:
  退避, 远避, 避世绝俗, 避税港, 避重就轻, 避难, 避雷针, 避风港, 闲在, 闲花, 闲静, 闲事, 闲口, 闲散, 闲混,
  闲言闲语, 闲钱, 附, 附则, 附加物, 附子, 附属品, 附注, 附身, 附面层
- **Backup:** `server/backups/det-20261210T013214Z-shard2-r0132y.sql.gz`. Other shards may prune it, because KEEP=1 is shared across shards.
- **Result:** converged (the planner re-run found 0 prompts across 0 scripts). **Promoted 25/25** (0 already discoverable, 0 not ready).
- **Plan:** the full manifest ran: A1.5 pronunciation check → … → example-sentences → breakdown-senses → breakdown-elaboration → superposition-groups → classifier (convergence re-run).
  The planner listed 14 nounPos rows for classifier; the script exported 25.
- **Verification:**

  | Check | Result |
  |---|---|
  | `discoverable_without_level` | 0 |
  | Validated fields overwritten | 0 (no batch row has a validations entry) |
  | zh discoverable rows (a moving subset) | 48,187 |

  - **Shard-wide drift:** the planner still reports sentenceSenseOrphan 2 and breakdownSenseOrphan 13 across the shard. Neither touches this batch (no script was named for it), so neither was reconciled this round.
- **Usage:** weekly_all was 82% at the end of the round, below the 85% cap.
- **Content-policy drops:** none.

## Fixes and decisions
- **Cluster review:**
  - 远避: "forsake" was split into its own cluster.
  - 闲散: the "(of resources) unused" sense was split into its own cluster.
  - 附则: "bylaw" was kept with "supplementary provisions".
- **Multi-cluster words:** 远避, 闲散, 附.
- **Breakdown senses:** in 附面层, 附 was assigned "to attach". This is borderline.
- **Example sentences:**
  - Seg-audit flagged these glued segments: 跟人, 人们, 种麻, 人选, 从来不, 服药, 小女.
  - The English of 闲事 sentence 1 was revised to contain the translatedVocab.
- **Classifiers:**

  | Word | Classifier |
  |---|---|
  | 避雷针 | 根 |
  | 闲花 | 朵 |
  | 闲事 | 件 |
  | 闲钱 | 笔 |
  | 附则 | 条 |
  | 附子 | 株 |
  | 附属品 | 件 |
  | 附注 | 条 |

  The other 17 rows got none.
- **Breakdown elaboration:** notes were stored for 避世绝俗, 避税港, 避重就轻, 避雷针, 避风港, 闲花, 闲事, 闲口, 附子, 附身, 附面层. The rest are NULL.
