# Oracle run — 2026-12-03 (shard 3/4, zh `--new`, worker role NEW)

## Session budget
| Window | Start → end | Utilization before → after | Rounds | Park |
|---|---|---|---|---|
| 1 | 2026-12-03T11:47Z → ~12:24Z | weekly_all 4.6% → 5.2%; five_hour not reported (null) | 1 | none |

**Ended by:** §6c convergence. The planner re-run over this batch (`--shard=3/4 --words=<batch>`) returned **0 prompts across 0 scripts**. The invocation allows one round only.

## Backup — ⚠ pre-image no longer exists
This round's dump was `server/backups/det-20261203T114710Z-shard3-4-new.sql.gz`. **It has been deleted again.** Shard 1's 12:17Z dump (`det-20261203T121712Z-…-shard1-4-new.sql.gz`) rotated it out, because `DET_BACKUP_KEEP=1` is shared across all workers. This is the same defect as the previous round.

All 25 rows were `discoverable = FALSE`, never-enriched rows before this round. Rolling the round back would therefore mean un-promoting them, not restoring older content.

## `--new` round: promoted 25/25 (none rejected, none left behind)
| id | word | level | classifier |
|---|---|---|---|
| 69659 | 烟圈 | 6 | ["个"] |
| 70187 | 热销 | 5 | [] |
| 71003 | 牛顿力学 | 6 | [] |
| 73683 | 生态圈 | 6 | [] |
| 76079 | 白读 | 6 | [] |
| 76543 | 皮炎 | 6 | [] |
| 77023 | 目录 | 4 | ["份"] |
| 83083 | 米尔顿 | 6 | [] |
| 85019 | 统读 | 6 | [] |
| 85027 | 统销 | 6 | [] |
| 86811 | 罗圈 | 6 | ["个"] |
| 90335 | 胶圈 | 6 | ["个"] |
| 90491 | 脸孔 | 5 | ["张"] |
| 93795 | 莱顿大学 | 6 | [] |
| 94391 | 蒙圈 | 6 | [] |
| 95927 | 虚无假设 | 6 | [] |
| 97223 | 行销 | 5 | [] |
| 98611 | 西顿 | 6 | [] |
| 99247 | 解读 | 5 | [] |
| 99623 | 记录 | 3 | ["项"] |
| 99671 | 设 | 5 | [] |
| 99675 | 设定 | 5 | [] |
| 99687 | 设立 | 5 | [] |
| 99691 | 设计 | 4 | [] |
| 99975 | 试销 | 6 | [] |

Corpus counter after promotion: **34,148** zh rows are discoverable. This count includes the work of all workers. `discoverable = TRUE` is a moving subset.

## Per script
| Script | Result |
|---|---|
| pre-pass scripts (pinyin, breakdown, definitions array, POS, word-forms, hsk-level, frequency-score) | All batch rows updated. |
| cluster-definitions | No SENSE SPLIT or SENSE RENAMED lines. CLUSTER REVIEW flags are listed under "Uncertain". |
| long-definitions | Two drafts were rejected by the validator and replaced by accepted Opus retries: 生态圈 and 设. |
| longdef-citations | Done. The planner confirmed the rows are stamped. |
| example-sentences | All 25 words done, final apply Failed 0. 设 has 4 sentences; the 4th shows the conjunction use (设有困难…). The audit rejected two sentences, both for 统读 and 统销 being used as verbs; the Opus repairs were accepted. The segmentation audit flagged sentence 0 (上学, 看书, 一句话) and sentence 1 (都会 in the 生态圈 sentence, 人们 in 老人们 for 白读, 多年 in 很多年 for 解读, 坏了 for 罗圈, 个数 for 设); each was re-segmented. The tagger tagged 们 as "suffix" and 小 in 小王 as "prefix"; both passed validation. |
| classifier | 25 updated: 6 got a classifier (烟圈/罗圈/胶圈 个, 目录 份, 脸孔 张, 记录 项) and 19 got `[]`. Answers were mapped by headword and spot-checked; the previous round's mis-mapping did not recur. |
| breakdown-senses | 23 updated, 0 failed. Every listed component was assigned. |
| breakdown-elaboration | 12 notes and 12 null; 设 is a single character and got no prompt. The validator rejected 3 drafts (热销 and 设计 for restating the definition, 蒙圈 as folk etymology). The Opus repair gave "no note" for all 3. Sound notes: 牛顿力学, 米尔顿, 莱顿大学, 西顿. Image notes: 白读, 目录, 统读, 统销, 罗圈, 虚无假设, 解读, 设定. |
| superposition-groups | 38 characters, all already current, 0 prompts. The apply run was done to stamp the rows (24/24 complete). |

## Sample content
- **目录** elaboration: "“Item record”: a written record of the items inside, listed one by one."
- **解读** elaboration: "“Untie read”: read something and untangle what it really means."
- **设定** elaboration: "“Set fix”: set something up and fix it in place, as you do with a device's settings."
- **白读** elaboration: "“Plain reading”: the plain, spoken way to say a character, as opposed to the bookish literary one."

## Guardrail evidence
- No approved or flagged validation row was touched: the `reviewed_touched` query since run start (11:45Z) returned **0 rows**.
- `discoverable_without_level` = **0**.
- `rows_with_orphaned_sense` (breakdown, corpus-wide) = **0**.
- All 25 batch rows are discoverable and have non-null POS, long definition, example sentences, frequency score, classifier and difficulty.

## Uncertain / for human review
- **CLUSTER REVIEW flags:**
  - 目录: catalog and table of contents could be merged.
  - 解读: interpret and decode could be merged.
  - 记录: the "note-taker" sense is rare.
  - 设: "(math.) given" is grouped with suppose/if.
  - 设计: plan is a separate cluster from design.
- **记录 example sentence:** "打破了世界记录" was accepted. The standard written form for a sports record is 纪录.
- **Breakdown-sense picks that are only the closest candidate:**
  - Transliterations: 牛 in 牛顿力学 → "newton (unit of force)"; 米/尔 in 米尔顿 → "meter" / "you (literary)"; 西 in 西顿 → "west". 莱 and 顿 had a single gloss.
  - 热 in 热销 → "fervent, ardent", for the figurative sense "popular".
  - 录 in 目录 → "a diary; records".
  - 罗 in 罗圈 → "to sift"; the character here means the sieve itself.
  - 学 in 莱顿大学 / 牛顿力学 → "field of study".
- **销 shows only "to melt (metal)"** in 热销, 统销, 行销 and 试销, with no "to sell" sense. The elaboration notes used the sell sense silently. The gloss for 销 itself may need a sense fix.
- **Backup rotation:** the shared `DET_BACKUP_KEEP=1` deleted this round's pre-image (see above). It needs per-shard retention.

## Content-policy drops
None.
