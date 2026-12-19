# Oracle run 20261203T233234Z — shard 2/4, zh `--new`

- **Scope:** zh only. Worker role was NEW, so no `--discoverable` run. Ran with `--shard=2/4`.
- **Backup:** `server/backups/det-20261203T233234Z-20261203T233234Z-shard2-4.sql.gz`. Restore with `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.
- **Batch (25):** 田七, 当世冠, 发展中, 皇冠, 尽展, 目送, 神经细胞, 红细胞, 细胞周期, 胞, 胞波, 脑细胞, 花园, 盖, 盖子, 盖牌, 盖头, 血吸虫, 转送, 送, 送交, 送去, 送服, 送走, 送医
- **§3c drops:** none.
- **Ended by:** §6c convergence. The planner re-run over the batch returned 0 prompts across 0 scripts, and the batch was then promoted. This was one round, as instructed.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0 |
| validations rows touched (approve/flag) | 0 |
| discoverable_without_level | 0 |
| Cross-row breakdown-sense drift (corpus-wide) | 0 (unchanged) |
| Corpus after | 35,323 discoverable of 114,701 zh. This is a moving subset; see CLAUDE.md |
| Usage | weekly_all 19% (18.2); weekly_scoped 0%; no five_hour window reported |

## Promoted (id · level · classifier)
田七 74054 L6 · 当世冠 74722 L6 · 发展中 75562 L4 · 皇冠 76406 L5 顶 · 尽展 76774 L6 · 目送 77022 L5 · 神经细胞 79874 L6 个 · 红细胞 83882 L5 个 · 细胞周期 84542 L6 · 胞 89414 L6 · 胞波 89418 L6 · 脑细胞 90034 L5 个 · 花园 92294 L3 个/座 · 盖 94602 L4 · 盖子 94610 L4 个 · 盖牌 94626 L6 · 盖头 94638 L6 块/个 · 血吸虫 96934 L6 条 · 转送 105590 L5 · 送 106370 L2 · 送交 106374 L5 · 送去 106378 L3 · 送服 106382 L6 · 送走 106398 L4 · 送医 106402 L5

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin, pre-cluster steps, cluster-definitions, long-definitions | 25/25 |
| example-sentences | 25/25. The reviewer rejected 当世冠 s0 and s1 (当世冠绝 parses as 当世 + 冠绝) and 胞 s1 (母亲的胞中 is unnatural). All three were rewritten and accepted. The segmentation audit flagged 我去, 天冷, 才能 (twice), 人情, 得了 and 面的; each was re-segmented and re-tagged |
| classifier | 25 updated: 8 with a classifier, 17 `[]` |
| breakdown-senses | 22/22, 0 failed |
| breakdown-elaboration | 7 notes, all accepted by the validator: 当世冠, 目送, 神经细胞, 胞波 (sound, Burmese *paukphaw*), 盖牌, 血吸虫, 送服. The other 15 are null |
| superposition-groups | 0 prompts; applied to stamp all 22 |

## Flags for human review
- **Breakdown-sense gaps:**
  - 胞 has no "cell / sac" sense. 细胞 compounds (神经细胞, 红细胞, 细胞周期, 脑细胞) are tagged "womb / placenta", and the learner sees 胞 = placenta.
  - 当 has no "present / current" sense; 当世冠 uses "the very same (day etc.)".
  - 波 in 胞波 is phonetic but is tagged "wave / surge".
  - 医 in 送医 stands for 医院; it is tagged "medicine / medical".
  - 虫 in 血吸虫 is tagged "insect / bug", although the creature is a fluke.
- **Gloss bug:** 皇 is glossed "surname Huang" in 皇冠's breakdown, which looks like a lead-gloss problem on the 皇 row.
- **Clusters:**
  - The 盖头 cluster split is uncertain (veil vs. noodle topping).
  - Cluster notes on 胞 and 盖.
  - 胞's gloss "sibling" is borderline.
- **Glosses:** 送去's short gloss was trimmed; 当世冠 has near-duplicate glosses.
- **Sentences:**
  - 胞's womb sentence was rewritten around the compound 胞衣.
  - 盖子's "shell" sentence (乌龟的盖子) is marginal.
