# Oracle run 20261204T014720Z — shard 3/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable` scope worked), `--shard=3/4`.
- **Backup:** `server/backups/det-20261204T014720Z-shard3-new.sql.gz`. ⚠ It was **rotated out** by shard 1's 02:17Z dump (`DET_BACKUP_KEEP=1` is shared across shards). A copy was kept at `/tmp/s34x-backup-det-20261204T014720Z.sql.gz`; /tmp is not durable.
- **Batch (25):** 谈谈, 错配, 开曼群岛, 阴差阳错, 阴错阳差, 阳谷县, 杂谈, 头彩, 惊错, 鱼翅瓜, 鼻烟, 鼻环, 鼻骨, 三体问题, 不才, 不题, 主题公园, 人才流失, 偏题, 八家将, 具保, 具格, 具体, 具体而微, 切题
- **§3c drops:** none.
- **Ended by:** §6c convergence, apart from one structural residual. The planner re-run over the batch reports only `backfill-breakdown-senses --words=谈谈`, which exports 0 prompts because 谈 has no `definitionClusters`. One round, as instructed.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | Structural residual only (谈谈 breakdown-senses, emits no prompt) |
| Promotion | 24/25 promoted; 谈谈 is not ready (backfill-breakdown-senses) |
| Null enrichment fields on batch | 0 |
| validations rows touched since run start | 0 |
| discoverable_without_level | 0 |
| Breakdown-sense drift/orphans | none printed |
| Corpus after | 35,545 discoverable zh (a moving subset; see CLAUDE.md) |
| Usage at end | seven_day 21% |

## Promoted (id · level)
三体问题 1539 L6 · 不才 2507 L6 · 不题 2943 L6 · 主题公园 4019 L4 · 人才流失 5767 L5 · 偏题 9123 L5 · 八家将 11575 L6 · 具保 12187 L6 · 具格 12191 L6 · 具体 12195 L3 · 具体而微 12199 L6 · 切题 13663 L5 · 错配 111223 L6 · 开曼群岛 112523 L6 · 阴差阳错 113951 L5 · 阴错阳差 114003 L6 · 阳谷县 114267 L6 · 杂谈 115239 L5 · 头彩 117823 L5 · 惊错 120175 L6 · 鱼翅瓜 121307 L6 · 鼻烟 123575 L6 · 鼻环 123579 L5 · 鼻骨 123599 L6

## Steps
| Step | Outcome |
|---|---|
| example-sentences | Complete. Segment audits flagged wrongly glued 再说, 才能, 有的, 得很 |
| breakdown-senses | 22 rows tagged; 谈谈 skipped (谈 has no clusters). Review notes: 开曼 (transliteration), 家 in 八家将, 阳 in 阳谷县, 错 in 惊错, 具体而微 |
| breakdown-elaboration | All elaborated. Validator rejected and repaired: 人才流失 (literal translation skipped 人), 具体而微 (Mencius names three disciples, not one). Null notes: 三体问题, 主题公园, 切题, 错配, 阳谷县, 杂谈, 头彩, 鼻环, 鼻骨 |
| superposition-groups | 具: [[0-4],[5,6,7]]; 将: [[0,1,2],[3,4,5],[6,7,8]] |
| process-definitions-array | Re-staled by the cluster splits; all orders confirmed. Short glosses: 八家将 "Ba Jia Jiang", 惊错 "nonplussed" |
| classifier | 主题公园 座/个, 偏题 道, 杂谈 篇, 鱼翅瓜 个, 鼻烟 撮, 鼻环 个/只, 鼻骨 块; the rest none |

## Flags for human review
- **不题:** POS judgment worth a look.
- **阳谷县:** the cedict source has the typo "Yangu".
- **八家将:** carries a derogatory slang sense.
- **Tagger approximations:** 中 zhòng and 一面 had no exact cluster.
- **谈谈:** blocked until 谈 itself is clustered (recurs for the 3rd round).
- **DEFECT (shared backup rotation):** this run's det backup was rotated out by another shard — 14th round in a row.
