# Oracle run 20261203T234731Z — shard 3/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable`), `--shard=3/4`.
- **Backup:** `server/backups/det-20261203T234731Z-shard3-new.sql.gz`. ⚠ This file is **no longer on disk**: shard 1's 00:17Z dump rotated it out (`DET_BACKUP_KEEP=1` is shared across shards). The only det dump left is `det-20261204T001712Z-20261204T001710Z-shard1-4-new.sql.gz`, which was taken mid-round.
- **Batch (25):** 波谷, 深谷, 清越, 游仙, 满堂彩, 白鼻子, 盘错, 破除迷信, 谷雨, 空谷足音, 笔谈, 精彩, 纳木错, 美谈, 老生常谈, 色迷, 花彩, 华彩, 苏莱曼, 记错, 谈不上, 谈得来, 谈笑风生, 谈谈, 谷歌
- **§3c drops:** none. 色迷 ("lecherous") is mild, not explicit, so it was kept.
- **Ended by:** §6c convergence, apart from one structural residual. The planner re-run over the batch reports 1 prompt for `backfill-breakdown-senses --words=谈谈`, and the script cannot answer it: 谈 has no `definitionClusters`, so the row is counted as skipped and never gets a stamp. This is the documented soft miss (see oracle-run-20260803T043300Z). It heals once 谈 itself is clustered. This was one round, as instructed.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 1 prompt / 1 script, structural (谈谈 breakdown-senses, which emits no prompt) |
| Promotion | 24/25 promoted; 谈谈 is not ready (backfill-breakdown-senses) |
| Null enrichment fields on batch | 0 |
| validations rows touched (approve/flag) since run start | 0 |
| discoverable_without_level | 0 |
| Breakdown-sense orphans | 0 corpus-wide |
| Corpus after | 35,347 discoverable of 114,701 zh (a moving subset; see CLAUDE.md) |
| Usage at end | weekly_all 19% (resets 2026-12-07T01:00Z); five_hour no window open |

## Promoted (id · level)
波谷 63619 L6 · 深谷 65627 L5 · 清越 65955 L6 · 游仙 66215 L6 · 满堂彩 67059 L6 · 白鼻子 76199 L6 · 盘错 76907 L6 · 破除迷信 78827 L6 · 谷雨 81063 L5 · 空谷足音 81391 L6 · 笔谈 82295 L6 · 精彩 83323 L4 · 纳木错 84067 L6 · 美谈 87211 L6 · 老生常谈 87851 L5 · 色迷 92047 L6 · 花彩 92327 L6 · 华彩 93619 L6 · 苏莱曼 95615 L6 · 记错 99627 L4 · 谈不上 100639 L5 · 谈得来 100655 L5 · 谈笑风生 100663 L5 · 谷歌 101583 L3

## Steps
| Step | Outcome |
|---|---|
| Manifest pre-steps, POS, process-definitions-array, word-forms, HSK, frequency-score, cluster-definitions | 25/25 |
| short-gloss / long-definitions + citations | 25/25. The short gloss was rejected once for length and fixed. The 谷雨 long definition was over the 200-character cap and was shortened |
| example-sentences | 25/25. The reviewer rejected 色迷 s2 (the form used was reduplicated 色迷迷) and 花彩 s2 (unnatural); both retries were accepted. 盘错's adjective sentence was re-answered with targetPos "adjective" (it had "adj"). Segmentation splits flagged: 得了, 个人 (×2), 真是, 就是 (×2), 才能, 成了, 得很, 只见, 红灯 (红灯/笼 → 红/灯笼) |
| classifier | 深谷 条; 美谈 段/则. The rest have none |
| breakdown-senses | 24/25 (谈谈 skipped, see above). No character was omitted. Review notes: the transliterated characters in 纳木错 and 苏莱曼; 精 in 精彩; 得 in 谈得来; 生 in 谈笑风生 |
| breakdown-elaboration | 14 notes, 11 null. Origin: 白鼻子, 空谷足音, 老生常谈. Sound: 纳木错, 苏莱曼, 谷歌. The validator rejected 满堂彩 and 花彩 (restates_definition); both were repaired to null |
| superposition-groups | 0 prompts. Apply was run to stamp the rows |

## Flags for human review
- **⚠ Cluster review:**
  - 华彩: the adjective and noun senses are merged into one cluster.
  - 盘错: the figurative noun sense ("an intricate matter") is split into its own cluster. Its example sentence "这件事是个盘错" is marginal; it was accepted because the cedict sense supports it.
- **Breakdown gap, 谷:** its only gloss is still "corn" (波谷, 深谷, 谷雨, 空谷足音, 谷歌). This recurs from the previous round.
- **Breakdown gap, 谈:** it has no clusters, so 谈谈 cannot be promoted until 谈 is enriched.
- **Segmenter gap:** 拉萨 is split as 拉/萨, and the audit cannot rejoin it.
- **DEFECT (shared backup rotation):** this run's det backup was rotated out by another shard (see the top of this report). This is the 12th round in a row.
