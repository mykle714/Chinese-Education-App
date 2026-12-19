# Oracle run 20261203T214733Z — shard 3/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable`), `--shard=3/4`.
- **Backup:** `server/backups/det-20261203T214733Z-shard3-new.sql.gz`. ⚠ This file is **no longer on disk**: shard 1's 22:17Z dump rotated it out (`DET_BACKUP_KEEP=1` is shared across shards). The only det dump left is `det-20261203T221714Z-20261203T221712Z-shard1-4-new.sql.gz`, which was taken mid-round, before this batch's promotion.
- **Batch (25):** 做错, 内在超越, 六合彩, 出错信息, 前翅, 半翅目, 南越, 口鼻, 司马谈, 哈迷, 商谈, 土库曼, 大错, 失迷, 奥斯曼, 安达曼海, 山谷市, 布谷鸟, 张灯结彩, 彩信, 彩排, 彩色笔, 彩超, 彩电, 后鼻音
- **§3c drops:** none. A1.5 (the cedict most-popular-reading check) was clean.
- **Ended by:** §6c convergence. The planner re-run over the batch returned 0 prompts across 0 scripts, and the batch was promoted. This was one round, as instructed.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0 |
| validations rows touched (approve/flag) since run start | 0 |
| discoverable_without_level | 0 |
| Breakdown-sense drift | 0 corpus-wide, 0 in batch |
| Corpus after | 35,148 discoverable of 114,701 zh (a moving subset; see CLAUDE.md) |
| Usage at end | weekly_all 16% (resets 2026-12-07T01:00Z) |

## Promoted (id · level)
做错 9203 L3 · 六合彩 11971 L6 · 内在超越 11063 L6 · 出错信息 13243 L5 · 前翅 14423 L6 · 半翅目 16779 L6 · 南越 17119 L6 · 口鼻 18723 L5 · 司马谈 19399 L6 · 后鼻音 39831 L5 · 哈迷 21575 L6 · 商谈 22107 L5 · 土库曼 24659 L6 · 大错 28331 L5 · 失迷 29143 L6 · 奥斯曼 29555 L6 · 安达曼海 31923 L6 · 山谷市 35495 L6 · 布谷鸟 36887 L5 · 张灯结彩 39035 L5 · 彩信 39383 L4 · 彩排 39391 L5 · 彩电 39419 L4 · 彩色笔 39403 L4 · 彩超 39415 L5

## Steps
| Step | Outcome |
|---|---|
| Manifest pre-steps, POS, process-definitions-array, word-forms, HSK, frequency-score, cluster-definitions | 25/25 |
| long-definitions + citations | 25/25. 内在超越's draft went over the cap; the compressor prompt was answered |
| example-sentences | 25/25. The reviewer rejected 失迷 s2 ("不要失迷在别人的期待里"); the retry ("雾太大了，我们在山路上失迷了方向。") was accepted. Audits flagged 8 tokens on 8 of 72 audited sentences: 我去, 多年, 了事, 那是, 家人, 才能, 个人, 他用, 路上 |
| classifier | 25 answered. Seven have a classifier: 出错信息 条, 前翅 对, 布谷鸟 只, 彩信 条, 彩排 场, 彩色笔 支, 彩电 台 |
| breakdown-senses | 25/25. No character was omitted. Review notes: the transliterated characters in 土库曼/奥斯曼/安达曼海, 布 (onomatopoeia) in 布谷鸟, 哈 (short for 哈利) in 哈迷, 信 in 信息, 合 in 六合彩 |
| breakdown-elaboration | 11 notes, 14 null, and the validator accepted all 11. Sound: 土库曼, 奥斯曼, 安达曼海, 布谷鸟. Image: 半翅目 (a calque of Hemiptera), 哈迷, 山谷市, 张灯结彩, 彩信, 彩排, 后鼻音 |
| superposition-groups | 4 characters authored: 曼, 翅, 越, 迷 |

## Flags for human review
- **Cluster gaps:** the labeler found no fitting candidate sense for 签 "to sign" or 中 zhòng "to win/hit" in example-sentence segments, so `sense` was omitted for those tokens. This is the same 中 gap as the previous round.
- **Breakdown senses with no transliteration option:** 哈 in 哈迷 is pinned to "to be crazy about", and 奥 in 奥斯曼 to "profound / mysterious". These are best guesses because the clusters have no phonetic sense.
