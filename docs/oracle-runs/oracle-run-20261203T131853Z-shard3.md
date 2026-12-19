# Oracle run — 2026-12-03 (shard 3/4, zh `--new`, worker role NEW)

## Session budget
| Window | Start → end | Utilization before → after | Rounds | Park |
|---|---|---|---|---|
| 1 | 2026-12-03T12:47Z → ~13:19Z | weekly_all 5.7% → 6.3%; five_hour not reported (null) | 1 | none |

**Ended by:** §6c convergence. The planner re-run over this batch (`--shard=3/4 --words=<batch>`) returned **0 prompts across 0 scripts**. The invocation allows one round only.

## Backup — ⚠ pre-image no longer exists
This round's dump was `server/backups/det-20261203T124716Z-shard3-4-new.sql.gz`. **It has been deleted.** Shard 1's 13:17Z dump rotated it out, because `DET_BACKUP_KEEP=1` is shared across all workers. This is the third round in a row with this defect. All 25 rows were never-enriched, `discoverable = FALSE` rows before the round, so a rollback means un-promoting them.

## `--new` round: promoted 25/25 (none rejected, none left behind)
| id | word | level | classifier |
|---|---|---|---|
| 101371 | 读报 | 4 | [] |
| 101375 | 读心 | 6 | [] |
| 101379 | 读书人 | 5 | ["个","位"] |
| 101383 | 读法 | 5 | ["种","个"] |
| 101395 | 读音 | 4 | ["个","种"] |
| 105459 | 转圈 | 4 | ["个"] |
| 105603 | 转录 | 6 | [] |
| 106127 | 回圈 | 6 | ["个"] |
| 106731 | 通气孔 | 6 | ["个"] |
| 106807 | 通读 | 6 | [] |
| 106839 | 通风孔 | 6 | ["个"] |
| 107459 | 运销 | 6 | [] |
| 107511 | 过孔 | 6 | ["个"] |
| 107943 | 远程登录 | 6 | [] |
| 109851 | 重读 | 5 | [] |
| 110387 | 针孔 | 6 | ["个"] |
| 110823 | 销 | 5 | ["根","个"] |
| 110831 | 销子 | 6 | ["根","个"] |
| 110839 | 销行 | 6 | [] |
| 110843 | 销路 | 5 | ["条"] |
| 111035 | 录取率 | 5 | [] |
| 111039 | 录影 | 5 | ["段"] |
| 111043 | 录用 | 5 | [] |
| 111047 | 录音 | 3 | ["段","盘"] |
| 111051 | 录音机 | 3 | ["台","部"] |

Corpus counter after promotion: **34,248** zh rows are discoverable. This count includes the work of all workers. `discoverable = TRUE` is a moving subset.

## Per script
| Script | Result |
|---|---|
| pre-pass scripts (pinyin, breakdown, definitions array, POS, word-forms, hsk-level, frequency-score) | All applicable batch rows updated. |
| cluster-definitions | 25 updated, with no SENSE SPLIT or SENSE RENAMED lines. **销 was re-clustered into 5 senses**: to sell, to cancel / annul, to spend / expend, pin / bolt, to melt (metal). 转圈 got 3 senses; 读音, 转录 and 录用 got 2 each. |
| long-definitions | 25 updated. The validator rejected the 销 draft and an Opus retry replaced it. |
| longdef-citations | 0 prompts. The apply run was done to stamp the rows. |
| example-sentences | 25/25, with a final apply of Updated 1 / Failed 0 and no further prompts. 读音 sentence 2 was rewritten (血 xuè / xiě) to replace an awkward literary-reading sentence. The 销 "to spend / expend" fill was answered null because no natural standalone use exists; pin/bolt and cancel cover the other senses. The segmentation audit split 常用, 小女, 他用, 的话, 多年 and 坏了, and the splits were re-tagged. 转圈 has a 4th sentence that uses it as a noun ("几个快速的转圈"). |
| classifier | 25 updated: 15 got a classifier and 10 got []. Answers were keyed by prompt id against each prompt's `Word:` line. |
| breakdown-senses | 24 updated, 0 failed. |
| breakdown-elaboration | 10 image notes and 14 null. 销 is a single character and got no prompt. The validator rejected 5 drafts for restating the definition (读法, 转录, 通读, 针孔, 录影), and the Opus repair gave "no note" for all 5. |
| superposition-groups | 31 characters, all already current, 0 prompts. The apply run was done to stamp the rows (24/24 complete). |

## Sample content
- **读书人**: "“Read book person”: someone whose life is reading books, the old picture of a scholar."
- **重读**: "“Heavy reading”: a syllable said with extra weight, the way English calls it stressed."
- **销路**: "“Sales road”: the route goods travel to buyers, so the market for them."
- **回圈**: "“Turn-back circle”: code that circles back to its start and runs again."

## Guardrail evidence
- `reviewed_touched` since run start (12:47:16Z) = **0**.
- `discoverable_without_level` = **0**.
- `rows_with_orphaned_sense` (breakdown, corpus-wide) = **0**. The 销 re-clustering kept "to melt (metal)" as a label, so no existing pointer was orphaned.
- All 25 rows are discoverable and have non-null POS, long definition, example sentences, frequency score and difficulty. 24/24 multi-character rows have a breakdown; 销 is a single character.

## Uncertain / for human review
- **CLUSTER REVIEW flags:**
  - 重读: the chóng dú "to reread" reading is missing; this row is zhòng dú only.
  - 读音: the clusters split by register (pronunciation vs. literary reading).
  - 转录: "transcription" is the genetics sense.
  - 销路: "sales event" is a poor cedict gloss.
- **Follow-up to last round's 销 note:** 销 now has a "to sell" cluster. The earlier compounds 热销 / 统销 / 行销 / 试销 still point at "to melt (metal)", which remains a valid label, so drift probes will not fire. They need `backfill-breakdown-senses --force --words=热销,统销,行销,试销` (or a manual review) to move them to "to sell".
- **销 classifier ["根","个"]** applies to the pin/bolt sense only. The word's lead sense is "to sell".
- **Breakdown-sense picks that are only the closest candidate:**
  - 录 in 录用 and 录取率 → "to record". There is no "to admit / employ" cluster for 录. Consider adding one when 录 is re-clustered.
  - 登/录 in 远程登录 → "to record / publish" / "to record". There is no "log in" sense.
- **签 tagger gap** (example-sentence segment tagging): 签's candidate list held only noun senses, with no "to sign". It was tagged as a verb with no sense.

## Content-policy drops
None.
