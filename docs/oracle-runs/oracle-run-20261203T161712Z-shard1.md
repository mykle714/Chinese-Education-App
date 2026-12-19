# Oracle run 20261203T161712Z — shard 1/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable`), `--shard=1/4`.
- **Backup:** `server/backups/det-20261203T161712Z-20261203T161712Z-shard1-4-new.sql.gz` (since rotated out by KEEP=1 when the shard 3/4 backup was taken at 16:47).
- **Batch (25):** 画卷, 白山宗, 总风险, 罗伦斯, 翻卷, 联宗, 脱险, 花卷, 英伦三岛, 药检, 语无伦次, 调卷, 质检, 质量检查, 阿伦达尔, 险胜, 险球, 风险管理, 惊险片, 体格检查, 高宗, 高风险, 点检, 一展身手, 七十
- **§3c drops:** none.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0 |
| validations rows touched | 0 |
| discoverable_without_level | 0 |
| rows_with_orphaned_sense (corpus) | 0 (no rise) |
| Usage at end | weekly_all 10% (resets 2026-12-07) |

## Steps
| Step | Outcome |
|---|---|
| word-forms, hsk-level, frequency-score | 25/25 |
| cluster-definitions | 25/25 |
| long-definitions + citations | 25/25; the citations step had no prompts and was applied anyway to stamp its rows |
| example-sentences | 25/25 (24 on the main pass, 1 on a retry). The segment audit flagged three split tokens: 帝都 in 历史上有好几位皇帝都叫高宗, 目的 in 这个项目的总风险, and 人们 in 工人们正在质检 (resegmented to 工人/们, one segment exception stored) |
| classifier | 25. Eight words have a classifier: 画卷 幅/卷, 花卷 个, 药检 次/项, 质检 次/项, 质量检查 次/项, 险球 个/次, 惊险片 部, 体格检查 次. The other 17 have none |
| breakdown-senses | 24/24, and no character was omitted. 七十 needed no prompt |
| breakdown-elaboration | 12 notes, 13 null. Sound notes: 罗伦斯, 阿伦达尔. Origin notes: 白山宗 (the White Mountain Sufi faction of Kashgar), 高宗 (temple name). The reviewer rejected two notes, and the repair answered null for both: 英伦三岛 (which three lands the name means is disputed) and 语无伦次 (the note only restated the definition) |
| superposition-groups | 1 character to author (展: 尸 / middle cross / two bottom pairs) |

## Flags for human review
- CLUSTER REVIEW:
  - 质检: the "quarantine" sense (from cedict) is dubious; it got its own example sentence, 进口的水果要先通过质检才能上市.
  - 阿伦达尔: the reading "a lun2 da2 er3" leaves 阿 toneless (should be ā).
- Breakdown-senses picks with no fitting candidate:
  - 风 in 风险 (总风险, 高风险, 风险管理): there is no "risk" sense, so it was tagged "wind";
  - phonetic syllables: 罗伦斯 (罗/伦), 阿伦达尔 (伦/达/尔), 英伦三岛 (伦);
  - 一展身手: 一 was tagged "as soon as" (no "once / at one go" sense); 体格检查: 格 was tagged "standard / style" (no "physique" sense).
- **Still open from earlier rounds:** 营销, 直销, 经销商, 病毒营销 and 连销店 still tag 销 "to melt (metal)". Run `backfill-breakdown-senses.js --force` on them. The 大宗 #2 and 宗主国 #2 sentences still need a regenerate path.
