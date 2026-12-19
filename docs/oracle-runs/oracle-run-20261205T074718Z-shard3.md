# Oracle run 2026-12-05T07:47:18Z, shard 3/4, NEW worker (zh)

- **Ended by:** §6c case 1. I re-ran the planner over this batch with `--shard=3/4`, and it reports `0 prompt(s) total across 0 script(s)`. The first re-plan named `backfill-classifier` (21 rows); I ran it, and the second re-plan was 0/0. Not parked.
- **Budget:** weekly_all was 53% at the end (52.5% precise); it resets 2026-12-07T01:00Z. No five_hour/session window was returned. I completed one round.
- **Backup:** `server/backups/det-20261205T074718Z-20261205T074718Z-shard3-new.sql.gz`. That file was pruned by another shard's backup under the shared KEEP=1 rule. A copy survives at `/tmp/s34/det-20261205T074718Z-20261205T074718Z-shard3-new.sql.gz`.
- **§5:**
  - All 24 rows were promoted, and all 24 have a difficulty level.
  - Discoverable rows without a level, corpus-wide: 0.
  - Validations on batch rows: 0.
  - The orphan-drift probe was not run, because this NEW worker must not run `--discoverable`.
  - Corpus count is 38,474 discoverable of 114,701 zh rows. This is a moving subset.
- **§3c:** no drops.

## Promoted (24): id, difficulty, classifier

| Word | id | Diff. | Classifier | Word | id | Diff. | Classifier |
|---|---|---|---|---|---|---|---|
| 紫外光 | 84391 | 5 | — | 经纪 | 85215 | 5 | 位/个 |
| 紫斑 | 84399 | 6 | 块/片 | 群震 | 87303 | 6 | 次 |
| 紫水鸡 | 84407 | 6 | 只 | 老境 | 87731 | 6 | — |
| 紫石英号 | 84411 | 6 | 艘 | 考纪 | 87983 | 6 | — |
| 紫米 | 84415 | 5 | 粒 | 圣像 | 88323 | 6 | 尊/幅 |
| 紫草 | 84427 | 6 | 株/棵 | 声像 | 88683 | 6 | — |
| 紫菜 | 84431 | 4 | 张/片 | 自救 | 90931 | 5 | — |
| 紫苏属 | 84439 | 6 | — | 自由神像 | 91039 | 5 | 座/尊 |
| 紫金县 | 84447 | 6 | — | 自画像 | 91055 | 5 | 幅/张 |
| 紫阳 | 84451 | 6 | — | 虚像 | 95879 | 6 | 个 |
| 紫云英 | 84455 | 6 | 株/棵 | 视像 | 98855 | 6 | 段/个 |
| 亲临其境 | 98987 | 6 | — | 越境 | 103671 | 6 | — |

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin … frequency-score | Converged |
| cluster-definitions | Converged. Multi-sense words and their scores: 声像 (3/1), 经纪 (3/2), 考纪 (2/1), 圣像 (2/1). No SENSE SPLIT or RENAMED lines |
| long-definitions | Converged. 虚像 was revised, and the chooser picked opus |
| longdef-citations | Stamped |
| example-sentences | Converged. All 24 words have 3 sentences, with no empty POS or sense dicts. The reviewer flagged 3 sentences (老境, 声像, 亲临其境), and all 3 were rewritten |
| seg-audit | Reported glued tokens: 好去, 里加, 大地, 有人, 才能, 学生会, 百年, 得很 |
| breakdown senses | Updated 24 (22 + 2 already done). 紫石英号 was re-tagged with `--force` |
| breakdown elaboration | 10 notes, all accepted by the validator: 紫外光, 紫斑, 紫水鸡, 紫石英号, 紫草, 紫菜, 紫苏属, 紫云英, 经纪, 自由神像. The other 14 are null |
| superposition | 0 prompts. Apply stamped 24/24 |
| classifier | Updated 24; 14 got a classifier |

## Flags for a human
- **CLUSTER REVIEW:**
  - 紫草: arnebia vs Lithospermum.
  - 紫苏属: the source gloss says the genus "includes basil and mints", which is botanically inaccurate.
  - 经纪: placement of "manager".
  - 圣像: the Confucius-image sense split.
- **Breakdown senses (forced picks):**
  - 经纪: 经 has no "to manage" candidate, so it was tagged "to pass through".
  - 自由神像: 由 has no "freedom" candidate, so it was tagged "by (agent)".
  - 紫石英号: 英 was first tagged "Britain / English". I corrected it to "flower (literary)" with a `--force` re-run, because 英 here comes from 石英 "quartz".
- **Backup pruning:** this run's backup was deleted by another shard's KEEP=1 prune, the same pattern as earlier rounds.

## Sample content
- **Elaboration, 紫外光:** “Purple outside light”: light lying beyond the violet end of the spectrum, a calque of “ultra-violet”.
