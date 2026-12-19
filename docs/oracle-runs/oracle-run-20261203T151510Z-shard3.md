# Oracle run — 2026-12-03 (shard 3/4, zh `--new`, worker role NEW)

## Session budget
| Window | Start → end | Utilization before → after | Rounds | Park |
|---|---|---|---|---|
| 1 | 2026-12-03T14:48Z → ~15:15Z | not re-read this round (launch gate passed) | 1 | none |

**Ended by:** §6c convergence. The planner re-run over this batch (`--shard=3/4 --words=<batch>`) returned **0 prompts across 0 scripts**. The invocation allows one round only.

## Backup — ⚠ pre-image no longer exists
This round's dump was `server/backups/det-20261203T144709Z-shard3-new.sql.gz`. **It has been deleted.** Shard 0's 15:02Z dump (`det-20261203T150213Z-shard0-refresh.sql.gz`) rotated it out, because `DET_BACKUP_KEEP=1` is shared across all workers. This is the fifth round in a row with this defect. All 25 rows were never-enriched, `discoverable = FALSE` rows before the round, so a rollback means un-promoting them.

## `--new` round: promoted 25/25 (none rejected, none left behind)
| id | word | level | classifier |
|---|---|---|---|
| 46971 | 卷起 | 5 | n/a (not a noun) |
| 46979 | 卷发 | 4 | ["头"] |
| 52499 | 明仁宗 | 6 | [] |
| 52575 | 明武宗 | 6 | [] |
| 54739 | 有惊无险 | 6 | n/a |
| 56599 | 查检 | 6 | n/a |
| 59247 | 检修 | 5 | [] |
| 59251 | 检字表 | 6 | [] |
| 59255 | 检察总长 | 6 | [] |
| 59263 | 检查 | 3 | [] |
| 59267 | 检校 | 6 | n/a |
| 59271 | 检测 | 5 | [] |
| 59279 | 检举 | 6 | n/a |
| 59283 | 检警调 | 6 | [] |
| 60507 | 死海古卷 | 6 | [] |
| 63351 | 法相宗 | 6 | [] |
| 65831 | 清太宗 | 6 | [] |
| 68447 | 火险 | 5 | [] |
| 75771 | 白卷 | 5 | ["份","张"] |
| 76999 | 目标检测 | 6 | [] |
| 77655 | 真言宗 | 6 | [] |
| 79583 | 社会保险 | 5 | [] |
| 87607 | 翻检 | 6 | n/a |
| 87955 | 考卷 | 4 | ["份","张"] |
| 92767 | 英伦风格 | 5 | [] |

Corpus counter after promotion: **34,448** zh rows are discoverable. This count includes the work of all workers. `discoverable = TRUE` is a moving subset.

## Per script
| Script | Result |
|---|---|
| pre-pass scripts (pinyin, breakdown, POS, word-forms, hsk-level, frequency-score) | All applicable batch rows updated. |
| process-definitions-array | First pass stamped most rows. **有惊无险, 检举 and 法相宗 were left unstamped**: their short-gloss post-pass link was never answered in the first pass, and the convergence re-run of the planner caught it. Answered on the re-run: "a close shave", "to report", "Yogācāra school" (all three printed as SHORT GLOSS REVIEW). Note: with `--words=` this script ignores stamps and re-exports every multi-gloss row, so the re-run was scoped to the planner's 3 words. |
| cluster-definitions | All updated, with no SENSE SPLIT or RENAMED lines. Two CLUSTER REVIEW flags: 查检 and 检测. |
| long-definitions + longdef-citations | All updated. The validator rejected two drafts, which went to Opus retries: 检查 (covers_other_sense) and 检警调 (elaborates_regional). longdef-citations had 0 prompts. |
| example-sentences | 25/25, Failed 0. Each sentence went through seg-audit → tagger (3 links). The segmentation audit flagged 只当 and 人们 in sentence 1. No Opus repairs. |
| breakdown-senses | 25 updated, 0 failed. Review notes were added; see "Uncertain" below. |
| breakdown-elaboration | 17 notes and 8 null. The validator accepted 16 first-pass notes and rejected 2. 英伦风格's claim that 伦 was borrowed from "London" was disputed etymology (folk_etymology); the repair is null. 火险's claim that "insurance" extends "danger" was wrong (factual_error); the repair says 险 is short for 保险 and was re-validated. |
| superposition-groups | 0 prompts. 46/46 characters were already current, and 25/25 word rows are complete. |
| classifier | 19 updated: 3 got a classifier and 16 got []. Answers were mapped by parsing "Word: X (" in each prompt. The planner unblocked this step only after the first re-run. |

## Sample content
- **白卷**: "“Blank scroll”: exam papers were once scrolls, and you handed this one in unwritten."
- **检举**: "“Inspect raise”: dig out someone's wrongdoing and raise it with the authorities."
- **火险**: "“Fire danger”: the risk of fire. For insurance, the second character is short for “insurance”."

## Guardrail evidence
- `reviewed_touched` since run start (14:48:09Z) = **0**.
- `discoverable_without_level` = **0**.
- `rows_with_orphaned_sense` (breakdown, corpus-wide) = **0**.
- All 25 rows are discoverable and have non-null POS, long definition, example sentences, frequency score, breakdown and difficulty.

## Uncertain / for human review
- **CLUSTER REVIEW flags:** 查检 and 检测.
- **伦 in 英伦风格:** no candidate sense fits ("London"/"Britain"). It carries the placeholder "human relationships", and the elaboration note is null.
- **目 in 目标检测:** no good sense fits (target/goal).
- **举 in 检举, 相 in 法相宗, and 宗 in the temple names 明仁宗, 明武宗 and 清太宗** were each tagged with the closest available sense and a review note.
- **有惊无险's short gloss "a close shave"** is a noun phrase, but the definitions are verbal ("to get through … without mishap").
- **Carried over from earlier rounds:**
  - the 销 sell-compounds;
  - 骨关节炎 节 = "festival";
  - the missing 录 "admit", 签 "to sign" and 关 "joint" senses.

## Content-policy drops
None.
