# Oracle run 20261206T114714Z (shard 3/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-06 11:47Z → ~12:25Z | 81% → 82% | 1 | none |

**Ended by:** convergence. The planner re-run over the batch returned 0 prompts across 0 scripts. This was a single-round invocation.

## Backup
`server/backups/det-20261206T114716Z-20261206T114714Z-shard3-new.sql.gz`. It has already been pruned by a later shard's backup (KEEP=1 is shared).
Restore: `gunzip -c <file> | psql -h 127.0.0.1 -U cow_user -d cow_db`

## Words promoted (25/25, none rejected)
终于 (84619, L3); 终极 (84623, L5); 终产物 (84627, L6); 终端用户 (84631, L6); 终声 (84635, L6); 终身大事 (84639, L5); 终点站 (84643, L4); 总参谋部 (86135, L6); 脑液 (90019, L6); 临床特征 (90643, L6); 自谋出路 (91119, L6); 花艺 (92447, L5); 艺术家 (95395, L3); 艺术馆 (95399, L4); 行为艺术 (97179, L5); 表扬 (97499, L4); 西艺 (98563, L6); 视艺 (98895, L6); 试液 (99943, L6); 谋反 (100891, L6); 谋得 (100895, L6); 谋杀 (100899, L5); 谋生 (100903, L5); 谋财害命 (100911, L6); 贝叶棕 (102011, L6)

Corpus after the round: 41,090 discoverable out of 114,701 zh rows. That count covers every shard, so it moves as other workers promote.

## Content-policy drops
None.

## Verification (§5)
| Check | Result |
|---|---|
| Validator guard (approved/flagged rows touched since run start) | 0 |
| Discoverable rows without a level in 1–6 (corpus-wide) | 0 |
| Batch rows discoverable | 25/25 |
| Batch rows missing POS, long definition, sentences, frequency or breakdown | 0 |
| Batch rows carrying the oracle mark in enrichmentLog | 25/25 |
| Breakdown-sense orphans (verify query, corpus-wide) | 0 |

## Cross-row drift (planner, not in this batch)
At the start of the round the planner reported `breakdownSenseOrphan` 12 and `sentenceSenseOrphan` 1. Neither is in this batch; both belong to the refresh worker's `--reconcile` scope. The round did not raise either.

## Per script
- **Converged without incident:** numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions and longdef-citations.
- **cluster-definitions:** 终于 has two clusters (finally / at last). 谋杀 has a verb and a noun cluster. Every other word has one cluster.
- **example-sentences:** sentences stored for all 25 words. The segment audit stored 8 exceptions across 69 audited sentences. Flags raised during the audit: 个人 (in 这个人), 受伤/害, 城/市中心, 小/明, 主/要是 (twice), 都会, 得了, 没/有人 and 云/南. No candidate sense fitted 一家 (num), so its sense was left out.
- **classifier:** 10 words got a classifier: 临床特征 种/个; 终产物 种; 终声 个; 终点站 个; 终端用户 个/位; 艺术家 位/个/名; 艺术馆 家/座/个; 行为艺术 种; 试液 瓶/种; 贝叶棕 棵. Every other word got `[]`.
- **breakdown-senses:** 25/25. These review notes were raised:
  - 参 in 总参谋部 was tagged "to counsel", to match 总参谋长.
  - 临 in 临床 was tagged "to face / overlook"; the real meaning is to be present at the bedside.
  - 于 in 终于 was tagged as the locative "in; at".
  - 生 in 谋生 was tagged "life", read as livelihood.
  - 贝 in 贝叶棕 transliterates Sanskrit *pattra*, so the closest literal label, shellfish, was used.
  - 行为艺术, 表扬 and 自谋出路 also carry review notes.
- **breakdown-elaboration:** 25 rows; 15 notes, 10 null.
  - No note for the transparent words 终产物, 终端用户, 脑液, 花艺, 艺术家, 艺术馆 and 视艺.
  - I rejected 试液, 谋反 and 谋生 as restates_definition, and each was repaired to null.
- **superposition-groups:** 0 prompts; all 49 characters were already current. Apply stamped 25/25.
