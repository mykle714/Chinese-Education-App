# Oracle run 20261203T181709Z — shard 1/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable`), `--shard=1/4`.
- **Backup:** `server/backups/det-20261203T181712Z-20261203T181709Z-shard1-4-new.sql.gz` (since rotated out by KEEP=1 when the shard 3/4 backup was taken at 18:47).
- **Batch (25):** 十之八九, 十有八九, 口吸盘, 同类相吸, 吸住, 吸口, 吸引力, 吸水, 吸烟区, 吸尽, 吸纳, 吸虫, 吸血者, 吸金, 吸食, 呼吸机, 呼吸道, 单细胞, 园, 园游会, 团体冠军, 多胞形, 女犯, 子细胞, 家园
- **§3c drops:** none.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts. The first re-run surfaced classifier (15 rows), breakdown-senses (24), breakdown-elaboration (24) and superposition (24); all were answered |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 1: `园.breakdown`. 园 is a single character, so the breakdown step does not apply |
| validations rows touched | 0 |
| discoverable_without_level | 0 |
| rows_with_orphaned_sense (corpus) | 0 (no rise) |
| Usage at end | weekly_all 13% (resets 2026-12-07) |

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions, parts-of-speech, word-forms, hsk-level, frequency-score | 25/25 |
| cluster-definitions | 25/25. `SENSE RENAMED` on 园: “a garden; land for growing plants” → “garden”, and “a park; a site for public recreation” → “park / public grounds” |
| long-definitions | 25/25. longdef-citations had 0 prompts |
| example-sentences | 25/25. The reviewer rejected 园 #1, which was rewritten as a 进园 sentence. The segment audit flagged 吃的 (园游会), 多年 (家园) and 花都 (园 #3, where 花 + 都 had been merged) |
| classifier | The script exported 25 prompts; 12 rows got a classifier, 13 none (e.g. 吸虫 条/只, 呼吸机 台/部, 园 个/座, 园游会 场/个, 女犯 名/个) |
| breakdown-senses | 24/24. No character was omitted |
| breakdown-elaboration | 12 notes, 12 null. The reviewer rejected three: 十之八九 (characters out of order) and 吸金 (invented sponge simile) were repaired and accepted; 多胞形 (loose polygon analogy, and 胞 has no “cell” gloss) was repaired to null |
| superposition-groups | 43 characters, all already current. 0 prompts; apply was run anyway to stamp the rows |

## Flags for human review
- **SHORT GLOSS REVIEW:**
  - from process-definitions: 口吸盘, 呼吸机, 女犯, 吸食, 园, 单细胞;
  - from clusters: 吸食, 园, 女犯.
- **Soft-split reviewNotes:** 十之八九/十有八九, 吸纳, 园, 家园, 女犯, 吸食.
- **Breakdown-senses picks with no fitting candidate:**
  - 呼吸道: 道 means “tract”; the nearest candidate was “road / path”;
  - 单细胞 and 子细胞: 细 in 细胞;
  - 园游会: 会 means “fair”.
- **胞 has no “cell” sense.** Its gloss in the breakdowns of 单细胞, 子细胞 and 多胞形 reads “placenta”. 胞's clusters likely need a “cell (biology)” sense.
- **Still open from earlier rounds:** the 销 “to melt” `--force` (12:17 batch) and the 大宗 #2 / 宗主国 #2 regenerate path.
