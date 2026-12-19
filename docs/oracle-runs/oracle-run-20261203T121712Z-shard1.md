# Oracle run 20261203T121712Z — shard 1/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable`), `--shard=1/4`.
- **Backup:** `server/backups/det-20261203T121712Z-20261203T121712Z-shard1-4-new.sql.gz`
- **Batch (25):** 营销, 牛顿, 生物圈, 异读, 病毒营销, 发炎, 直呼其名, 直销, 眼圈, 经销商, 花圈, 记录器, 设备, 设局, 设想, 设有, 设色, 设防, 读卡器, 读数, 读书机, 读经, 软流圈, 速录师, 连销店
- **§3c drops:** none.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0 |
| validations rows on batch | 0 (untouched) |
| discoverable_without_level | 0 |
| rows_with_orphaned_sense (corpus) | 0 (no rise) |
| Usage at end | weekly_all 6% (resets 2026-12-07) |

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin … frequency-score | all stamped |
| cluster-definitions | 25 rows. 牛顿 split into name + unit; 设想 split into "to imagine" + "to be considerate of". Cluster-review lines: 眼圈, 读经, 设想 |
| short gloss | Review lines: 读书机, 软流圈, 读经, 设想 |
| long-definitions (+ citations) | 25/25 stamped. Citations had 0 prompts and were stamped by an apply run |
| example-sentences | 25/25. The reviewer rejected 营销 sentence 0, and the repair was accepted. 7 segment exceptions stored on 7 of 72 audited sentences: 有的, 多个, 都会, 常用, 就要, 的话, 来得 |
| classifier | 25 (8 with a classifier: 经销商, 花圈, 记录器, 设备, 读卡器, 读书机, 速录师, 连销店; 17 none) |
| breakdown-senses | 25/25; no character omitted |
| breakdown-elaboration | 5 notes (牛顿 sound; 生物圈, 直呼其名, 设局, 软流圈 image), 20 null. The 速录师 draft was rejected for `sense_correction` and repaired to null |
| superposition-groups | 0 prompts (all 41 characters current); stamped |

## Flags for human review
- Breakdown-senses picks with weak candidate fits:
  - 经销商: 经 means "deal in / manage" here; the closest candidate is "to pass through". A review note was written.
  - 牛顿: 牛 is a transliteration syllable; "newton (unit of force)" was picked.
  - 直销: "straight / vertical" was picked for 直 ("directly").
- 销 has no "sell" gloss in the learner-facing breakdown of 营销, 直销, 经销商, 病毒营销 or 连销店; it shows "to melt (metal)". The 销 row (id 110823) is not discoverable yet and has no clusters, so the breakdown falls back to its first raw gloss. This resolves once 销 itself is enriched; its definitions include "to sell".
- 连销店 is a variant of the usual 连锁店.
- Example-sentence sense tags: 一家 in 一家连销店 was tagged with no sense, because no candidate fit.
