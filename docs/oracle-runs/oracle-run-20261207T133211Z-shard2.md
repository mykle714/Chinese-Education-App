# Oracle run 2026-12-07T13:32:11Z — shard 2/4 (zh, NEW worker)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. `--discoverable` was not run (another worker owns it).
- **Backup:** `server/backups/det-20261207T133217Z-20261207T133211Z-shard2-new.sql.gz`. It has already been pruned by shard 4's 14:02 backup (KEEP=1 is shared across shards).
- **Batch (25):** 宗教改革, 宁夏省, 宽大为怀, 尖峰, 尼赫鲁, 峰, 峰线, 左下, 左传, 左对齐, 左联, 左近, 左面, 常染色体, 年终奖, 广播剧, 广播节目, 广播电台, 情操, 感染, 感染率, 怀仁堂, 怀古, 怀安县, 怀春
- **Budget:** not re-read at the end of the round.
- **Convergence:** re-running the planner over the batch returned **0 prompts across 0 scripts**. Counts over the round: 340 prompts / 14 scripts → 143 / 6 → 93 / 4 → 0.
- **Promotion:** `promote-discoverable.js --apply` reported Promoted: 25 | Not ready: 0.
- **§5 verification:** 25/25 rows are discoverable. All 25 have a longDefinition, exactly 3 example sentences and a difficulty of 1–6.

## Scripts run (planner order, export → author → apply)
| Script | Result |
|---|---|
| POS … clusters | 25 |
| long-definitions / citations | 25. Opus retries won for 宽大为怀, 年终奖, 情操 and 怀春. Citations captured 0 prompts and were stamped. |
| example-sentences | 25 × 3 sentences (DB-verified). 3 drafts were rejected at review and rewritten: 峰[1] (高峰), 情操[0] and 怀古[0]. Final apply reported "Flagged sentences : 3". |
| classifier | 25 stamped. 9 got a classifier: 尖峰 座 · 峰 座 · 峰线 条 · 左传 部 · 常染色体 条 · 年终奖 笔/份 · 广播剧 部 · 广播节目 个/档 · 广播电台 家 |
| breakdown-senses | 24/24 |
| breakdown-elaboration | 11 notes and 13 words with no note. The 11 notes: 宁夏省 (origin), 宽大为怀, 尼赫鲁 (sound), 左传 (origin), 常染色体, 广播剧/节目/电台 (the "wide-sow" image behind broadcast), 感染, 怀仁堂, 怀春. 10 were accepted at the first review. 左传 was rejected (sense_correction). It was repaired to "Zuo commentary": named for its reputed author, the historian Zuo Qiuming, and the repair was accepted. |
| superposition-groups | 24/24. Export captured 0 prompts, then apply ran. |

## Review notes / flags for a human
- **Seg-audit splits:** 成了 (×2: 宁夏省, 广播剧), 十二 (常染色体), 还有 (尖峰), 一条龙 (峰线 s2), 歌唱 (怀春 s2).
- **Segmenter gaps:** seg-audit can only split, so these could not be merged and were tagged fragment by fragment:
  - 宁夏 was segmented as 宁/夏 in 宁夏省 s1 (tagged "peaceful" / "the Xia dynasty").
  - 张家口 was segmented as 张/家/口 in 怀安县 s2 (tagged as nouns with no sense).
  - 那个人 was left as one segment.
- **Tagger choice:** in 两峰骆驼, 峰 is tagged as a classifier.
- **BREAKDOWN SENSE REVIEW:**
  - 宁夏省 夏 → "the Xia dynasty" (the name refers to Western Xia).
  - 左传 左 → "left". A surname sense is missing.
  - 左对齐 对 → "to match / suit".
  - 广播节目 节 → "classifier for segments".
  - 情操 操 → "to grasp / hold". A moral-integrity sense is missing.
  - 怀安县 is a place name; its characters got place-name senses.
  - The transliterated 尼 and 鲁 got phonetic labels.
- **Drift:** sentenceSenseOrphan fell from 266 at the earlier plan to **223** corpus-wide at the final plan; the refresh worker's reconcile is running. breakdownSenseOrphan is 1.
- **Concerns / exclusions:** none added.
