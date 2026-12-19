# Oracle run 20261204T004740Z — shard 3/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable`), `--shard=3/4`.
- **Backup:** `server/backups/det-20261204T004740Z-shard3-new.sql.gz`. ⚠ This file is **no longer on disk**: another shard's dump rotated it out (`DET_BACKUP_KEEP=1` is shared across shards). At the end of the round the only det dump on disk was `det-20261204T010212Z-shard0-refresh.sql.gz`, which was taken mid-round.
- **Batch (25):** 谈谈, 贝卡谷地, 费曼, 超越数, 越位, 越光米, 越剧, 越南文, 越国, 越战, 越权, 越礼, 越职, 越过, 越野车, 转念, 回旋处, 迷住, 迷信, 迷彩, 迷路, 迷离, 乡谈, 错位, 错字
- **§3c drops:** none.
- **Ended by:** §6c convergence, apart from one structural residual. The planner re-run over the batch reports 1 prompt for `backfill-breakdown-senses --words=谈谈`. The export for it emits 0 prompts because the row is skipped: 谈 has no `definitionClusters`. This is the same soft miss as the previous round. It heals once 谈 itself is clustered. This was one round, as instructed.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 1 prompt / 1 script, structural (谈谈 breakdown-senses, which emits no prompt) |
| Promotion | 24/25 promoted; 谈谈 is not ready (backfill-breakdown-senses) |
| Null enrichment fields on batch | 0 |
| validations rows touched (approve/flag) since run start | 0 |
| discoverable_without_level | 0 |
| Breakdown-sense orphans | 0 corpus-wide |
| Corpus after | 35,446 discoverable of 114,701 zh (a moving subset; see CLAUDE.md) |
| Usage at end | weekly_all 20% |

## Promoted (id · level)
贝卡谷地 101975 L6 · 费曼 102475 L6 · 超越数 103623 L6 · 越位 103651 L5 · 越光米 103655 L6 · 越剧 103659 L5 · 越南文 103663 L5 · 越国 103667 L6 · 越战 103675 L5 · 越权 103679 L6 · 越礼 103687 L6 · 越职 103691 L6 · 越过 103695 L4 · 越野车 103699 L4 · 转念 105487 L5 · 回旋处 106131 L5 · 迷住 106147 L5 · 迷信 106151 L4 · 迷彩 106163 L5 · 迷路 106183 L3 · 迷离 106191 L6 · 乡谈 108875 L6 · 错位 111191 L5 · 错字 111195 L4

## Steps
| Step | Outcome |
|---|---|
| Manifest pre-steps through cluster-definitions | 25/25. No SENSE SPLIT or SENSE RENAMED lines |
| short-gloss / long-definitions + citations | 24 long definitions written. Citations exported 0 prompts. The 越南文 headline was too long and was shortened |
| example-sentences | Complete. The reviewer rejected 迷离 s1 (the chengyu 扑朔迷离) and the replacement was accepted. Segmentation splits flagged: 得很 (×2), 上都, 要看, 梁山, 个数, 多年, 较好, 才能 |
| classifier | 越野车 辆; 回旋处 个; 错字 个. The rest have none |
| breakdown-senses | 21 rows tagged; 谈谈 skipped, see above. No character was omitted. Review notes: the transliterated characters in 贝卡谷地 and 费曼; 光 in 越光米; 住 in 迷住; 离 in 迷离 |
| breakdown-elaboration | 13 notes, 11 null. Sound: 贝卡谷地, 费曼. The validator rejected 超越数 (its literal translation skipped 越); it was repaired to “Exceed cross number” and the repair was accepted |
| superposition-groups | 0 prompts. Apply was run and all 24 rows are stamped |

## Flags for human review
- **⚠ Cluster review:** 费曼, 越国, 越南文, 越过, 迷路.
- **⚠ Short gloss review:** 越南文, 迷路.
- **Breakdown gap, 越:** the per-character gloss shown for 越 in every 越X word is "generic word for peoples or states of south China…" (the Yue sense), not "to cross / exceed". This affects 越位, 越权, 越礼, 越职, 越过, 越野车 and 超越数. 越 itself is not yet enriched (not discoverable, 0 `definitionClusters`). Its stored breakdown gloss is the first raw cedict definition, and no sense tag is possible. This heals once 越 is clustered and the breakdowns are re-tagged.
- **Breakdown gap, 谈:** it has no clusters, so 谈谈 cannot be promoted until 谈 is enriched. This recurs from the previous round.
- **DEFECT (shared backup rotation):** this run's det backup was rotated out by another shard. This is the 13th round in a row.
