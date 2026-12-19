# Oracle run 20261202T141714Z — shard-0-2, REFRESH role (zh)

## Session budget
| Window | Utilization at end | Rounds | Park |
|---|---|---|---|
| current 5-hour window (resets 2026-12-02T18:10Z) | session 33%; weekly_all 65% | 1 | none |

The round ended at §6c case 1. The planner re-run over the batch's 25 words printed `0 prompt(s) total across 0 script(s)`.

## Backup
`server/backups/det-20261202T141714Z-shard0-refresh.sql.gz` was taken at round start.
⚠ It **no longer exists**: shard-1's mid-round `backup-det.sh` (KEEP=1) pruned it. The only det dump on disk is now `det-20261202T144713Z-…-shard1-new.sql.gz`, which is not a clean pre-image of this batch. This is the same hazard as the last two rounds.

## Scope
`--discoverable` reported nothing pending, so the round fell through to `--new --shard=0/2 --limit=25` (zh only), batch r1417:
专心, 专断, 专有名词, 专案小组, 专案经理, 专业人士, 专业化, 专业户, 专机, 专权, 专治, 专营, 专用, 专科学校, 专程, 专线, 专职, 专卖, 专车, 专门, 专门列车, 专门家, 建置, 后置, 后置词.

Content screen (§3c): nothing was dropped.

## Per script
Every manifest step ran export → author → apply until no unanswered prompts remained.
- cluster-definitions: 25/25. CLUSTER REVIEW flags on 专职, 专门, 建置 and 后置. 后置词 keeps "suffix" in the same cluster as postposition.
- long-definitions: 25/25. The first pass was rejected for 专业化, 专卖, 专门家 and 建置; for all four the adjudicator picked the Opus retry.
- example-sentences: 25/25.
  - Two sentences were rejected and rewritten:
    - 专卖: a redundant 只.
    - 后置: stilted, and the translation did not match. The new sentence uses the verb sense "to place after".
  - The segmentation audit flagged and re-split these segments:
    - 雨天 → 下雨 + 天
    - 只要 → 只 + 要
    - 年收入 → 每年 + 收入
    - 一个 inside 第一个
- classifier: 25/25. 12 words got a classifier:
  - 专有名词 个; 专案小组 个; 专案经理 位/个/名; 专业人士 位/名
  - 专业户 户/家; 专机 架; 专科学校 所; 专线 条
  - 专车 辆; 专门列车 趟/列; 专门家 位/名; 后置词 个
  - The other 13 got [].
- breakdown-senses: 25/25. No character was omitted. Review notes:
  - 专 has no "exclusive / monopolizing" sense, so 专断 and 专权 got a forced pick of "focused".
  - 门 in 专门 / 专门列车 / 专门家 got "category / class".
  - 经 in 专案经理 got "to pass through" (there is no "to manage" sense).
- breakdown-elaboration: 25/25.
  - Notes were written for 4 words: 专心, 专断, 专有名词, 后置词.
  - The validator rejected 专业户's draft (restates_definition), and the retry was answered null (no note).
  - The other 20 words got no note.
- superposition-groups: 0 prompts (35 characters already current). Apply was still run: 25 of 25 rows complete.

## Cross-row drift
`rows_with_orphaned_sense` was **0** at the start of the round and **0** at the end.

## Promotion
`promote-discoverable.js --words=<batch> --apply`: Promoted 25, Not ready 0.

## Verification (§5)
| Check | Result |
|---|---|
| Batch rows discoverable (with POS/longDef/examples/freq/breakdown) | 25/25 |
| Reviewed fields touched since run start | 0 |
| discoverable_without_level | 0 |
| rows_with_orphaned_sense (corpus-wide) | 0 |
| zh discoverable (a moving subset, still being backfilled) | 33042 |

## Follow-ups for a human
- In the source data, the pinyin for 后置 and 后置词 is `hoù`, with the diacritic on the wrong vowel (it should be `hòu`).
- 专 has no "exclusive / monopolizing" cluster, which forced picks in 专断 and 专权. 理 ("to manage") is not offered for 经 in 经理-type words.
- The CLUSTER REVIEW flags on 专职, 专门, 建置 and 后置, and 后置词's merged "suffix" sense.
- backup-det.sh KEEP=1 lets one shard's backup prune another shard's dump mid-round. Consider KEEP≥2 per label, or pruning per shard.
