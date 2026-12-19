# Oracle run 20261204T033209Z — shard 2/4, zh `--new`

- **Scope:** zh only. Worker role was NEW, so no `--discoverable` run. Ran with `--shard=2/4`.
- **Backup:** `server/backups/det-20261204T033209Z-shard2-4-new.sql.gz`. Restore with `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.
- **Batch (25):** 曼德勒, 曼波, 曼联, 曼苏尔, 会谈, 乐迷, 欧金翅雀, 杀人越货, 气旋, 水彩, 没精打彩, 河谷, 活神仙, 流鼻血, 深谈, 清谈节目, 无翅, 牛鼻子, 留念, 异彩, 百谷, 百越, 盘旋曲折, 看错, 秋水仙素
- **§3c drops:** none.
- **A1.5:** every word has a single cedict reading, so no reading changes.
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
| Corpus after | 35,719 discoverable of 114,701 zh. This is a moving subset |
| Usage | weekly_all 23% (22.7), resets 2026-12-07T01:00Z; no five_hour window reported |

## Promoted (id · level)
曼德勒 54082 L6 · 曼波 54086 L6 · 曼联 54090 L5 · 曼苏尔 54094 L6 · 会谈 54274 L5 · 乐迷 58558 L5 · 欧金翅雀 59790 L6 · 杀人越货 60750 L6 · 气旋 61490 L5 · 水彩 61774 L4 · 没精打彩 62706 L6 · 河谷 63002 L5 · 活神仙 64262 L6 · 流鼻血 64478 L4 · 深谈 65622 L6 · 清谈节目 65950 L6 · 无翅 69446 L6 · 牛鼻子 71018 L6 · 留念 74406 L5 · 异彩 74638 L6 · 百谷 76314 L6 · 百越 76354 L6 · 盘旋曲折 76874 L6 · 看错 77550 L4 · 秋水仙素 80454 L6

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin through longdef-citations | 25/25 |
| example-sentences | 25/25, three sentences each. The reviewer rejected 异彩 idx1 and idx2 and 看错 idx0 and idx1. Each got a rewrite: 看错's rewrites carry explicit senses (misread / mistake someone for another), and each replacement passed its own reviewer prompt. Segmentation-audit splits: 就是 (曼联 s0), 过得 (活神仙 s1), 里人 (村里人, 活神仙 s2), 地上 (土地上, 百谷 s2) |
| classifier | 25 updated: 9 with a classifier, 16 `[]` |
| breakdown-senses | 24 updated, 0 failed. Review notes: transliteration syllables in 曼德勒, 曼波, 曼联, 曼苏尔; 乐迷 (乐 yuè "music" missing); 杀人越货 (越 "to rob" missing); 没精打彩 (彩 = 采 "spirit" missing); 清谈节目 (清, 节 approximate) |
| breakdown-elaboration | 16 notes, and the validator accepted all 16 on the first pass. Sound notes: 曼德勒, 曼波, 曼苏尔. Origin notes: 曼联 (partial: 联 translates "United"), 杀人越货, 清谈节目, 百越, 秋水仙素. The other 9 are null |
| superposition-groups | 0 prompts (all 52 characters were already current); applied to confirm all 25 complete |

## Flags for human review
- **CLUSTER REVIEW (self-flagged by the clusterer):**
  - 曼苏尔 (54094): only the caliph is given.
  - 流鼻血 (64478): the figurative "aroused" sense is meme usage, kept as a low-ranked separate cluster.
  - 牛鼻子 (71018): the literal "ox's nose" sense is absent but underlies "crux".
  - 留念 (74406): "to recall fondly" is close to 留恋, could merge.
  - 看错 (77550): misread / misjudge / mistake-for, could merge.
- **留念 sentence 1** uses the "recall fondly" sense (他常常留念小时候…). Native writers would usually write 留恋 here. I accepted it because the cluster exists, but it stands or falls with the cluster-review item above.
- **Candidate gaps:** 乐 has no yuè "music" sense, 越 has no "rob/seize" sense, and 彩 has no 采 "spirit" sense. 曼, 德, 勒, 波 and 尔 have no transliteration sense; 苏 has one.
