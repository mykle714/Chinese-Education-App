# Oracle run 20261202T041711Z — shard-0-2, REFRESH role (zh)

## Session budget
| Window | Utilization at end | Rounds | Park |
|---|---|---|---|
| current 5-hour window (resets 2026-12-02T08:10Z) | session 24%; weekly_all 57% | 1 | none |

The round ended at §6c case 1. The planner re-run over the batch's 25 words printed `0 prompt(s) total across 0 script(s)`.

## Backup
`server/backups/det-20261202T041711Z-shard0-refresh.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Scope
`--discoverable` reported nothing pending, so the round fell through to `--new --shard=0/2 --limit=25` (zh only):
史丹佛, 吉兰丹, 吉兰丹河, 因由, 因私, 国际私法, 士丹利, 大公无私, 学术自由, 家私, 张丹, 志丹县, 新闻自由, 正当理由, 没来由, 无由, 无私, 营私, 王丹, 由, 由来, 由于, 由着, 私, 私了.

Content screen (§3c): nothing was dropped.

## Per script
Every manifest step ran export → author → apply until no unanswered prompts remained.
- cluster-definitions: 25/25. CLUSTER REVIEW flagged 大公无私 and 家私.
- long-definitions: 25/25. 史丹佛 and 由 needed an Opus retry. Every longDef citation was checked: none cites a chengyu that contains the headword.
- longdef-citations: stamped 25/25.
- example-sentences: 25/25.
  - The reviewer rejected sentences for 吉兰丹河, 因私, 家私, 无由, 由 (idx2) and 私 (idx0, idx1). All were replaced and accepted.
  - One labeler answer for 一 in the 王丹 sentence was corrected before apply.
  - The audit reported these mis-glued segments, which were re-segmented: 成了, 个人 (×3), 卖光了, 人们.
- classifier: 25/25. Only 吉兰丹河 got one (条).
- breakdown-senses: 23/23 multi-character rows. Review notes were left for 王丹, 由于, 由着 and 私了. For 私了's 了, "to settle" was the closest available label.
- breakdown-elaboration: 23/23.
  - Sound notes (4): 史丹佛, 吉兰丹, 吉兰丹河, 士丹利.
  - Image notes (9): 因私, 国际私法, 大公无私, 家私, 没来由, 无由, 营私, 由来, 私了.
  - Origin note (1): 志丹县, named after Liu Zhidan.
  - The other 9 words got no note.
  - First drafts that needed rework:
    - 因私: the draft was over the 100-character cap. It was shortened.
    - 志丹县: the draft did not open with the literal translation. It was re-authored.
  - 由着: the validator rejected the draft (restates_definition, wrong_literal_translation). The repair was no note.
- superposition-groups: 0 prompts (36 characters already current). Apply was still run: 23 of 23 rows complete.

## Cross-row drift
- At round start the planner counted 4 breakdownSenseOrphan rows corpus-wide: 交由, 自由, 经由, 自由自在. All four still pointed at the old 由 label "from; by; via; through".
- I repaired them with `backfill-breakdown-senses.js --reconcile` (4/4 updated). `rows_with_orphaned_sense` is now **0**.
- The sentenceSenseOrphan count is 276 corpus-wide. These rows sit outside this batch, so I did not repair them this round. Repair with `backfill-example-sentences.js --reconcile`.

## Promotion
`promote-discoverable.js --words=<batch> --apply`: Considered 25, Promoted 25, Not ready 0.

## Verification (§5)
| Check | Result |
|---|---|
| Batch rows discoverable | 25/25 |
| Batch rows missing POS / longDef / examples / freq / breakdown / difficulty | 0 |
| Reviewed fields touched since run start | 0 |
| discoverable_without_level | 0 |
| rows_with_orphaned_sense (corpus-wide) | 0 (4 before the reconcile) |
| zh discoverable (a moving subset, still being backfilled) | 32692 |

## Follow-ups for a human
- Cluster review flagged 大公无私 and 家私.
- 276 sentenceSenseOrphan rows are waiting for an example-sentence `--reconcile` pass.
- Forced breakdown-sense picks with no exact candidate:
  - 私了's 了 was tagged "to settle".
  - 自由 and 自由自在: 由 was tagged "to follow".
  - 自由自在: 在 was tagged "to exist".
