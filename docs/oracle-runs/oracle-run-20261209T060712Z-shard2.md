# Oracle run 2026-12-09T05:32Z (shard 2/4, NEW, zh)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. The `--discoverable` scope was skipped (another worker owns it).
- **Backup:** `server/backups/det-20261209T053209Z-shard2-4.sql.gz`. It has since been pruned by the next shard's backup (KEEP=1 is shared across shards).
- **Batch (25):** 苏打饼干, 蛋饼, 补充品, 贵妇犬, 车轮饼, 逆旅, 还俗, 还原乳, 还口, 还席, 还书, 还清, 还阳, 钢琴家, 闪, 闪光, 闪光点, 闪存, 闪击, 闪石, 闪电, 闪灵, 间充, 关节囊, 降龙伏虎
- **Result:** Converged: the planner re-run over the batch returned 0 prompts across 0 scripts. Promoted 25 of 25 (0 not ready).

## Verification (§5)
| Check | Result |
|---|---|
| Validator-approved/flagged fields overwritten | 0 |
| Discoverable rows without a level (difficulty 1–6) | 0 |
| Batch rows missing an enrichment column | 0 |
| Orphaned breakdown senses (corpus-wide) | 0 |
| zh discoverable rows (moving subset) | 46,260 |
| Weekly usage at end of round | 59% (resets 2026-12-14T01:00Z) |

## Scripts
- **example-sentences:** 25 updated, 0 failed.
- **process-definitions-array (闪灵):** short gloss "The Shining". The parenthetical "(film)" was rejected.
- **classifier:** 13 words got a classifier, 12 did not.
- **breakdown-senses:** 24/24.
- **breakdown-elaboration:** 24/24. The validator rejected five:
  - set to null as restates_definition: 车轮饼, 关节囊
  - set to null as folk_etymology: 闪石
  - repaired after sense_correction: 逆旅
  - repaired after invented_imagery: 闪灵
- **superposition:** 24/24, 0 prompts.

## Review items
- **Clusters:**
  - 逆旅: literary register.
  - 闪: "shaken" is grouped with the sprain sense.
  - 闪光点: the gloss only approximates "highlight".
  - 闪灵: both senses are proper nouns.
- **Glosses:** 闪's slang gloss; 闪灵's short gloss.
- **Sentence segmentation:** 还俗's sentence "还俗以后，他开了一家小饭馆。" segments 一家 as the word "whole family". It should be 一 + 家 (classifier). The row is already written; this needs a reconcile or regeneration.
- **Breakdown senses:** 苏打饼干 (打), 逆旅 (逆), 还阳 (阳), 闪存, 闪击, 闪石, 关节囊.

## Lessons
- Answering seg-audits with a blanket `[]` misses real splits. Here it caught 都会 → 都/会 in time but missed 一家. Read every seg-audit.
- If `sense` and `targetPos` are swapped in one batch answer, the whole batch is invalid.
- The run helper's grep hides the "captured prompt" lines. Count the prompts file directly.
