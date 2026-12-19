# Oracle run 20261204T013235Z — shard 2/4, zh `--new`

- **Scope:** zh only. Worker role was NEW, so no `--discoverable` run. Ran with `--shard=2/4`.
- **Backup:** `server/backups/det-20261204T013235Z-20261204T013235Z-shard2-4.sql.gz`. Restore with `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.
- **Batch (25):** 低谷, 倒彩声, 假仙, 光彩, 入迷, 出错, 利伯曼, 前鼻音, 北越, 印鼻, 口彩, 吃错药, 和谈, 报错, 大仙, 奇谈, 奥特曼, 定向越野, 容错, 密谈, 富色彩, 对谈, 展翅高飞, 山谷, 川谷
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
| Corpus after | 35,521 discoverable of 114,701 zh. This is a moving subset; see CLAUDE.md |
| Usage | weekly_all 21% (20.3), resets 2026-12-07T01:00Z; no five_hour window reported |

## Promoted (id · level)
低谷 7190 L5 · 倒彩声 8618 L6 · 假仙 8918 L6 · 光彩 10578 L5 · 入迷 11014 L5 · 出错 13242 L4 · 利伯曼 13954 L6 · 前鼻音 14482 L6 · 北越 16258 L6 · 印鼻 17562 L6 · 口彩 18634 L6 · 吃错药 19514 L5 · 和谈 21166 L6 · 报错 26018 L5 · 大仙 27502 L6 · 奇谈 29286 L6 · 奥特曼 29578 L5 · 定向越野 32174 L6 · 容错 32726 L6 · 密谈 32922 L6 · 富色彩 32994 L6 · 对谈 34050 L5 · 展翅高飞 35210 L6 · 山谷 35494 L4 · 川谷 36046 L6

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin, pre-cluster steps, cluster-definitions | 25/25. Authored headlines: 报错 → "to misinform", 吃错药 → "to take wrong meds", 奇谈 → "absurd argument", 展翅高飞 → "to fulfill potential" |
| long-definitions + citations | 25/25 accepted. The 利伯曼 gloss became "Lieberman". The 奇谈 long-def cited 天方夜谭, and that citation was replaced |
| example-sentences | 25/25; all reviewers accepted. Segmentation-audit overrides: s1 真是, 在台, 成了; s2 他用, 里人, 有人, 中流, 的话; s3 都会, 得了, 得很 |
| classifier | 25 updated: 14 with a classifier, 11 `[]` |
| breakdown-senses | 25/25, 0 failed. Review notes: 奥特曼 (phonetic), 对谈 (对 "face" vs "reply"), 川谷 (plant name) |
| breakdown-elaboration | 13 notes. The validator accepted 12 on the first pass. 口彩 was rejected for invented imagery and repaired to “Mouth luck”. 容错 and 对谈 restated the definition and were repaired to null. Sound notes: 利伯曼 and 奥特曼. The other 12 are null |
| superposition-groups | 0 prompts; applied to stamp all 25 |

## Flags for human review
- **Pinyin defect (not hand-fixed):** 奥特曼 is stored as `ao tè màn` / `ao te4 man4`, with no tone on 奥. This is the same toneless-"a/ao" class as 阿尔盖达 in the previous round.
- **Stub definition:** 川谷 = "same as 薏苡[yi4 yi3]" (Job's tears). The breakdown tags 谷 as "grain"; 川 is literal.
- **Cluster review:**
  - 光彩 is missing the adjectival "glorious / honorable" sense (脸上光彩).
  - 出错: the noun "error" is kept in the same cluster as the verb.
  - 密谈: "commune" is kept with "private discussion".
  - 假仙: Taiwan usage.
  - 低谷, 吃错药 and 展翅高飞 were split into literal and figurative senses.
- **Per-sense frequency scores:** 低谷 low point 3 / valley 2; 吃错药 act strangely 4 / wrong medicine 2; 报错 report 3 / misinform 2; 奇谈 odd story 2 / ridiculous argument 3; 展翅高飞 soar 3 / develop 2.
- **Collocation:** 富色彩 is a slightly unusual headword (normally 富有色彩). The example sentences use it as an adjective.
- **Breakdown-sense gaps:**
  - 倒 has no "reverse / opposite" sense in the right form. 倒彩 uses "contrary to expectation".
  - 彩 has no "good luck / omen" sense. 口彩 uses "applause".
  - 越 has no "Vietnam (abbr.)" sense. 北越 uses "Yue peoples".
  - 利, 伯, 曼, 奥 and 特 have no transliteration sense.
