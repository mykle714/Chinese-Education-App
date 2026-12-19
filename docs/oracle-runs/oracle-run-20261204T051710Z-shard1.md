# Oracle run 20261204T051710Z — shard 1/4, zh `--new`

- **Scope:** zh only. Worker role NEW, so no `--discoverable` scope was run. `--shard=1/4`.
- **Backup:** `server/backups/det-20261204T051718Z-shard1-4-new.sql.gz`. ⚠ This file has already been **rotated out** by shard 2's 05:32Z dump, because all shards share `DET_BACKUP_KEEP=1`.
- **Batch (25):** 将才, 有才干, 核问题, 标题新闻, 母题, 永, 永修县, 永胜, 永和, 永善县, 永宁, 永川区, 永平县, 永乐, 永泰县, 永济市, 永生, 永顺县, 没问题, 海待, 热情款待, 王永民, 留待, 皮具, 相待
- **§3c drops:** none.
- **Ended by:** convergence over the 24 promotable rows. The planner re-run still lists one prompt, for 将才, but the script cannot produce that prompt (see "Blocked" below). One round, as instructed.

## Result
| Check | Result |
|---|---|
| Planner re-run over the batch | 1 prompt / 1 script: `backfill-breakdown-senses --words=将才`. The script skips the row without making a prompt, so this does not count as real work. |
| Promotion | 24/25 promoted. **将才 is blocked again** (also blocked in round 041710Z). |
| Promoted rows with null enrichment | 0 |
| discoverable_without_level (corpus-wide) | 0 |
| Corpus after | 35,890 / 114,701 discoverable zh. This is a moving subset; see CLAUDE.md. |
| Usage at end | weekly_all 25% (resets 2026-12-07). five_hour was not reported. |

## Promoted (id · level)
有才干 54529 L5 · 核问题 56909 L5 · 标题新闻 58697 L5 · 母题 60909 L6 · 永 61997 L5 · 永修县 62013 L6 · 永胜 62017 L6 · 永和 62021 L6 · 永善县 62025 L6 · 永宁 62041 L6 · 永川区 62045 L6 · 永平县 62049 L6 · 永乐 62065 L6 · 永泰县 62069 L6 · 永济市 62073 L6 · 永生 62077 L5 · 永顺县 62101 L6 · 没问题 62653 L1 · 海待 64769 L6 · 热情款待 70101 L5 · 王永民 72373 L6 · 留待 74401 L6 · 皮具 76509 L5 · 相待 77265 L5

## Blocked: 将才 (pipeline gap, recurring)
将 and 才 are both non-discoverable, so neither character has `definitionClusters`.

The two pieces disagree about what this means:
- **The script.** `backfill-breakdown-senses.js` → `tagEntryBreakdown` returns null when no component character has clusters. The row then counts as `Skipped` and is **not stamped**.
- **The planner and promoter.** They still treat the step as pending.

As a result, the `--new` planner keeps selecting 将才, which is now its second shard-1 batch in a row, and the row can never pass the bar until 将 or 才 is shipped.

Suggested fix, not applied: pick one of these.
- Stamp the row on the "no clustered component chars" skip.
- Have the manifest's `when` clause for breakdown-senses require at least one clustered component character.

## Steps
| Step | Outcome |
|---|---|
| example-sentences | 24 updated. Segmentation audits re-split these wrongly-glued segments: 南大, 个人, 才能, 里人, 吃的, 存在. |
| long-definitions | 永 and 核问题 were rejected by the reviewer and repaired through the retry and adjudicator chain. |
| classifier | 24 updated. 标题新闻 got 条, 海待 got 个/名 and 皮具 got 件. All others got none. |
| breakdown-senses | 23 updated; 将才 was skipped (see above). Review notes: place-name characters in the 永… county/city names; 热情款待's 款, where no candidate fits "to entertain"; 王永民's 王, which is a surname; 标题新闻's 标. |
| breakdown-elaboration | 4 notes, all accepted by the validator. The other words got null. 母题 (image): "mother topic", plus an echo of the sound of "motif". 永川区 (origin): streams shaped like the character for "forever". 永乐 (image): an auspicious reign name. 海待 (image): "sea wait", a pun on kelp. |
| superposition-groups | 0 prompts. Apply was run to stamp the rows (23/23). |

## Flags for human review
- **CLUSTER REVIEW:** 母题 and 海待. 海待 is a rare dialect/pun term, so check that its clusters are not over-split.
- **Elaboration notes that rely on puns** (母题 and 海待) are worth a glance.
