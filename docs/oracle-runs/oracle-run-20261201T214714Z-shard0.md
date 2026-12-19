# Oracle run 20261201T214714Z — shard-0-2, REFRESH role (zh)

## Session budget
| Window | Utilization before → after | Rounds | Park |
|---|---|---|---|
| resets 2026-12-01T22:10Z | session 57% → 70%; weekly_all 49% → 50% | 1 | none |

The round ended at §6c case 1. The planner re-run over the batch's 25 words printed `0 prompt(s) total across 0 script(s)`.

## Backup
`server/backups/det-20261201T211713Z-shard0-refresh.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Scope
`--discoverable` reported nothing pending, so the round fell through to `--new --shard=0/2 --limit=25` (zh only):
隐藏, 隐血, 隐身, 隐隐作痛, 双管齐下, 云端, 顶端, 高端, 高职院校, 鬼计多端, 党校, 齐人之福, 齐天大圣, 齐家, 齐家治国, 齐心合力, 齐书, 齐次, 齐武成, 齐河, 齐活, 齐白石, 齐集, 齐鲁, 二奶.

Content screen (§3c): nothing was dropped. 二奶 ("mistress") and 齐人之福 ("having several partners") are ordinary dictionary vocabulary.

## Per script
Every manifest step ran export → author → apply until no unanswered prompts remained:
- pda, parts-of-speech, word-forms, hsk, frequency, clusters, long-definitions, citations
- example-sentences: generator, reviewer, 3× segmentation audit, 3× tagger. Updated 25, Flagged 0.
- classifier: Updated 25. 二奶 个, 高职院校 所, 党校 所, 齐书 部/本; all other rows empty.
- breakdown-senses: Updated 25, Failed 0. 6 review notes, listed below.
- breakdown-elaboration: 25 drafts and 17 validator passes. 3 notes were rejected for restates_definition (高端, 高职院校, 齐书) and repaired to no note. One over-cap retry (齐家) was rewritten to 74 characters and accepted.
- superposition-groups: 0 prompts (no word needed one). Apply was still run, which marked all 25 rows complete.

## Promotion
`promote-discoverable.js --words=<batch> --apply`: Considered 25, Promoted 25, Not ready 0.

## Verification (§5)
| Check | Result |
|---|---|
| Batch rows missing POS / longDef / examples / freq / breakdown / difficulty / classifier | 0 |
| Reviewed (approve/flag) fields touched since 21:17Z | 0 rows |
| `discoverable_without_level` | 0 |
| `rows_with_orphaned_sense` | 0 (start of round: 0) |
| zh discoverable (corpus-wide, both shards; a moving subset) | 32342 |

## For human review
- **Near-duplicate lead glosses from pda.** Each of these leads with near-identical text:
  - 云端 "the cloud; (computing) the cloud"
  - 隐血 "occult blood; occult blood (in medicine…)"
  - 党校 "party school; (political) party school"
  - 齐心合力 "to work as one; to work as one (idiom)"
  This is a pipeline-level pattern, not a one-off.
- **齐 has no dynasty or "complete" sense.** The breakdown fell back to the nearest available sense:
  - 齐书, 齐武成, 齐河 → "State of Qi"
  - 齐活 → "all together"
  - 齐家 / 齐家治国 → "neat / even" (true sense: "to put in order")
  All of these carry `BREAKDOWN SENSE REVIEW` notes.
- **Other nearest-sense fallbacks:**
  - 齐次: 次 → "order, sequence" (true sense: mathematical degree).
  - 二奶: 奶 → "breast". The note explains that 奶 here comes from 奶奶 (wife/mistress).
- **Cluster review:** 齐活 carries a CLUSTER REVIEW flag.
- **Segmenter glue fixed by the audit step:** 在外, 面包, 个人, 中的, 上车, 雨天, 最好是, 人们.
